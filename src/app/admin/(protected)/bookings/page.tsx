import { asc, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";

import { SERVICES } from "@/content/services";
import { requireStaff } from "@/lib/auth/staff";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { bookings, physiotherapists } from "@/lib/db/schema";
import { formatPaise } from "@/lib/pricing/format";

export const metadata = { title: "Bookings" };

/** v1 list (BOOKING_PAYMENT_ARCHITECTURE §11): needs-review first, then by appointment time. */
export default async function AdminBookings() {
  await requireStaff();
  const db = await getDb();
  const rows = await db
    .select({
      id: bookings.id,
      ref: bookings.bookingRef,
      patientName: bookings.patientName,
      service: bookings.serviceType,
      startsAt: bookings.slotStartsAt,
      pincode: bookings.pincode,
      zone: bookings.zoneCode,
      physio: physiotherapists.name,
      paymentStatus: bookings.paymentStatus,
      bookingStatus: bookings.bookingStatus,
      amount: bookings.finalAmountPaise,
    })
    .from(bookings)
    .leftJoin(physiotherapists, eq(physiotherapists.id, bookings.assignedPhysiotherapistId))
    .orderBy(sql`(${bookings.bookingStatus} = 'NEEDS_REVIEW') DESC`, asc(bookings.slotStartsAt), desc(bookings.createdAt))
    .limit(200);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl">Bookings</h1>
      {rows.length === 0 ? (
        <p className="text-secondary">No bookings yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-card shadow-1">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Bookings, items needing review first, then by appointment time</caption>
            <thead className="border-b border-hairline">
              <tr>
                {["Ref", "Patient", "Service", "Date", "Time", "Location", "Physiotherapist", "Amount", "Payment", "Booking"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ref} className="border-b border-hairline last:border-0">
                  <td className="px-3 py-3 font-mono">
                    <Link href={`/admin/bookings/${r.id}`} className="underline">
                      {r.ref}
                    </Link>
                  </td>
                  <td className="px-3 py-3">{r.patientName}</td>
                  <td className="px-3 py-3">{SERVICES[r.service].name}</td>
                  <td className="px-3 py-3">{formatIstDate(r.startsAt)}</td>
                  <td className="px-3 py-3">{formatIstTime(r.startsAt)}</td>
                  <td className="px-3 py-3">{r.service === "HOME" ? `${r.pincode} · ${r.zone}` : "Online"}</td>
                  <td className="px-3 py-3">{r.physio ?? "—"}</td>
                  <td className="px-3 py-3 font-mono">{formatPaise(r.amount)}</td>
                  <td className="px-3 py-3 font-mono">{r.paymentStatus ?? "—"}</td>
                  <td className={`px-3 py-3 font-mono ${r.bookingStatus === "NEEDS_REVIEW" ? "font-semibold text-error" : ""}`}>{r.bookingStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
