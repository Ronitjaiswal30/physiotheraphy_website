import { desc, sql } from "drizzle-orm";

import { getCondition } from "@/content/conditions";
import { SERVICES } from "@/content/services";
import { requireStaff } from "@/lib/auth/staff";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { leads } from "@/lib/db/schema";
import { LEAD_STATUSES } from "@/lib/domain/states";

import { setLeadStatus } from "@/app/admin/actions";
import { NotesReveal } from "@/app/admin/NotesReveal";

export const metadata = { title: "Leads" };

const WINDOWS: Record<string, string> = { MORNING: "Morning", AFTERNOON: "Afternoon", EVENING: "Evening" };

/**
 * Call-back requests (interim home flow + unserved areas). Notes stay encrypted
 * until staff reveal them; each reveal is audit-logged.
 */
export default async function AdminLeads() {
  await requireStaff();
  const db = await getDb();
  const rows = await db
    .select()
    .from(leads)
    .orderBy(sql`(${leads.status} = 'NEW') DESC`, desc(leads.createdAt))
    .limit(200);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl">Call-back requests</h1>
      {rows.length === 0 ? (
        <p className="text-secondary">No call-back requests yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((l) => (
            <li key={l.id} className="flex flex-col gap-2 rounded-lg bg-card p-4 shadow-1 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <p className="font-semibold">
                  {l.name} · <a className="font-mono underline" href={`tel:${l.phone}`}>{l.phone}</a>
                </p>
                <p className="text-sm text-secondary">
                  <span className="font-mono">{l.kind === "UNSERVED_AREA" ? "UNSERVED AREA" : "HOME REQUEST"}</span> · {SERVICES[l.serviceType].name}
                  {l.pincode && ` · PIN ${l.pincode}`}
                  {l.conditionSlug && ` · ${getCondition(l.conditionSlug)?.name ?? l.conditionSlug}`}
                  {l.preferredDate && ` · prefers ${l.preferredDate}`}
                  {l.preferredWindow && ` (${WINDOWS[l.preferredWindow] ?? l.preferredWindow})`}
                </p>
                {l.notesEncrypted && <NotesReveal entity="lead" id={l.id} />}
                <p className="text-sm text-secondary">
                  Received {formatIstDate(l.createdAt)}, {formatIstTime(l.createdAt)}
                </p>
              </div>
              <form action={setLeadStatus} className="flex items-center gap-2">
                <input type="hidden" name="id" value={l.id} />
                <label className="sr-only" htmlFor={`status-${l.id}`}>
                  Status
                </label>
                <select id={`status-${l.id}`} name="status" defaultValue={l.status} className="min-h-12 rounded-md border-[1.5px] border-control bg-card px-3">
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button type="submit" className="min-h-12 rounded-pill border-[1.5px] border-action-secondary px-4 font-semibold">
                  Update
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
