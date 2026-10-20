import { and, asc, desc, eq, ilike, inArray, lt, or, type SQL } from "drizzle-orm";
import Link from "next/link";

import { requireStaff } from "@/lib/auth/staff";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { auditLog, bookings, staffUsers } from "@/lib/db/schema";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 100;
const field = "min-h-12 rounded-md border-[1.5px] border-control bg-card px-3";

/** Escapes LIKE wildcards so staff searches are literal. */
const literal = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Searchable audit log (BOOKING_PAYMENT_ARCHITECTURE §11). Read-only: rows are only
 * ever written by the domain layer. A booking reference search finds that booking's
 * whole history.
 */
export default async function AdminAudit({ searchParams }: { searchParams: Promise<{ q?: string; entity?: string; before?: string }> }) {
  await requireStaff();
  const { q = "", entity = "", before } = await searchParams;
  const db = await getDb();
  const query = q.trim().slice(0, 100);

  const filters: SQL[] = [];
  if (entity) filters.push(eq(auditLog.entity, entity));
  if (query) {
    const matchingBookings = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.bookingRef, query.toUpperCase())).limit(1);
    const text = literal(query);
    filters.push(
      or(
        ilike(auditLog.entityId, text),
        ilike(auditLog.actor, text),
        ilike(auditLog.action, text),
        ilike(auditLog.reason, text),
        ilike(auditLog.toState, text),
        ...(matchingBookings.length ? [inArray(auditLog.entityId, matchingBookings.map((b) => b.id))] : []),
      )!,
    );
  }
  const beforeDate = before ? new Date(before) : null;
  if (beforeDate && !Number.isNaN(beforeDate.getTime())) filters.push(lt(auditLog.at, beforeDate));

  const [rows, entities] = await Promise.all([
    db
      .select()
      .from(auditLog)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(auditLog.at))
      .limit(PAGE_SIZE + 1),
    db.selectDistinct({ entity: auditLog.entity }).from(auditLog).orderBy(asc(auditLog.entity)),
  ]);
  const page = rows.slice(0, PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;

  // Resolve staff names and booking references for display.
  const uuidLike = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
  const actorIds = [...new Set(page.map((r) => r.actor).filter(uuidLike))];
  const bookingIds = [...new Set(page.filter((r) => r.entity === "booking").map((r) => r.entityId).filter(uuidLike))];
  const [staff, refs] = await Promise.all([
    actorIds.length ? db.select({ id: staffUsers.id, name: staffUsers.name }).from(staffUsers).where(inArray(staffUsers.id, actorIds)) : [],
    bookingIds.length ? db.select({ id: bookings.id, ref: bookings.bookingRef }).from(bookings).where(inArray(bookings.id, bookingIds)) : [],
  ]);
  const actorName = (actor: string) => staff.find((s) => s.id === actor)?.name ?? actor;
  const bookingRef = (id: string) => refs.find((b) => b.id === id)?.ref;

  const olderHref = hasMore
    ? `/admin/audit?${new URLSearchParams({ ...(query && { q: query }), ...(entity && { entity }), before: page[page.length - 1].at.toISOString() }).toString()}`
    : null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">Audit log</h1>

      <form role="search" aria-label="Audit log" className="flex flex-col gap-4 rounded-lg bg-card p-5 shadow-1 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1">
          <span className="font-semibold">Search</span>
          <span className="text-sm text-secondary">Booking reference, action, state, actor or reason</span>
          <input name="q" type="search" defaultValue={query} maxLength={100} className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Record type</span>
          <select name="entity" defaultValue={entity} className={field}>
            <option value="">All</option>
            {entities.map((e) => (
              <option key={e.entity} value={e.entity}>
                {e.entity}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="min-h-12 rounded-pill bg-action px-6 font-semibold text-on-action">
          Search
        </button>
      </form>

      {page.length === 0 ? (
        <p className="text-secondary">No audit entries match.</p>
      ) : (
        <div className="relative overflow-x-auto rounded-lg bg-card shadow-1" role="region" aria-label="Audit entries" tabIndex={0}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline">
              <tr>
                {["When (India time)", "Actor", "Record", "Action", "Change", "Reason"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.map((r) => {
                const ref = r.entity === "booking" ? bookingRef(r.entityId) : undefined;
                return (
                  <tr key={r.id} className="border-b border-hairline align-top last:border-0">
                    <td className="px-3 py-3 whitespace-nowrap">
                      {formatIstDate(r.at)}, {formatIstTime(r.at)}
                    </td>
                    <td className="px-3 py-3">{actorName(r.actor)}</td>
                    <td className="px-3 py-3">
                      <span className="font-mono">{r.entity}</span>{" "}
                      {ref ? (
                        <Link href={`/admin/bookings/${r.entityId}`} className="font-mono underline">
                          {ref}
                        </Link>
                      ) : (
                        <span className="font-mono break-all text-secondary">{r.entityId}</span>
                      )}
                    </td>
                    <td className="px-3 py-3 font-mono">{r.action}</td>
                    <td className="px-3 py-3 font-mono">{r.fromState || r.toState ? `${r.fromState ?? "—"} → ${r.toState ?? "—"}` : "—"}</td>
                    <td className="px-3 py-3">{r.reason ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {olderHref && (
        <Link href={olderHref} className="self-start font-semibold underline">
          Show older entries
        </Link>
      )}
    </div>
  );
}
