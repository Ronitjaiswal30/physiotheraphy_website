import { desc, eq } from "drizzle-orm";

import { requireStaff } from "@/lib/auth/staff";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { bookings, paymentOrders, payments } from "@/lib/db/schema";
import { formatPaise } from "@/lib/pricing/format";

export const metadata = { title: "Payments" };

/** Payments and orders (read-only in this stage; refunds arrive in roadmap Step 14). */
export default async function AdminPayments() {
  await requireStaff();
  const db = await getDb();
  const [paymentRows, orderRows] = await Promise.all([
    db
      .select({
        ref: bookings.bookingRef,
        razorpayPaymentId: payments.razorpayPaymentId,
        amount: payments.amountPaise,
        currency: payments.currency,
        method: payments.method,
        status: payments.status,
        verifiedVia: payments.verifiedVia,
        errorCode: payments.errorCode,
        at: payments.updatedAt,
      })
      .from(payments)
      .innerJoin(bookings, eq(bookings.id, payments.bookingId))
      .orderBy(desc(payments.updatedAt))
      .limit(200),
    db
      .select({ ref: bookings.bookingRef, orderId: paymentOrders.razorpayOrderId, amount: paymentOrders.amountPaise, status: paymentOrders.status, at: paymentOrders.createdAt })
      .from(paymentOrders)
      .innerJoin(bookings, eq(bookings.id, paymentOrders.bookingId))
      .orderBy(desc(paymentOrders.createdAt))
      .limit(200),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl">Payments</h1>
      <p className="text-sm text-secondary">All payments in this build are Razorpay TEST mode.</p>

      <section aria-labelledby="payments-title" className="flex flex-col gap-3">
        <h2 id="payments-title" className="text-xl">
          Payment attempts
        </h2>
        {paymentRows.length === 0 ? (
          <p className="text-secondary">No payment attempts yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-card shadow-1">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline">
                <tr>
                  {["Booking", "Razorpay payment", "Amount", "Method", "Status", "Verified via", "Error", "Updated"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paymentRows.map((p) => (
                  <tr key={p.razorpayPaymentId} className="border-b border-hairline last:border-0">
                    <td className="px-3 py-3 font-mono">{p.ref}</td>
                    <td className="px-3 py-3 font-mono">{p.razorpayPaymentId}</td>
                    <td className="px-3 py-3 font-mono">{p.currency === "INR" ? formatPaise(p.amount) : `${p.amount} ${p.currency}`}</td>
                    <td className="px-3 py-3">{p.method ?? "—"}</td>
                    <td className="px-3 py-3 font-mono">{p.status}</td>
                    <td className="px-3 py-3 font-mono">{p.verifiedVia ?? "—"}</td>
                    <td className="px-3 py-3 font-mono">{p.errorCode ?? "—"}</td>
                    <td className="px-3 py-3">
                      {formatIstDate(p.at)} {formatIstTime(p.at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="orders-title" className="flex flex-col gap-3">
        <h2 id="orders-title" className="text-xl">
          Orders
        </h2>
        {orderRows.length === 0 ? (
          <p className="text-secondary">No orders yet.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {orderRows.map((o) => (
              <li key={o.orderId} className="rounded-md bg-card p-3 font-mono shadow-1">
                {o.ref} · {o.orderId} · {formatPaise(o.amount)} · {o.status}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
