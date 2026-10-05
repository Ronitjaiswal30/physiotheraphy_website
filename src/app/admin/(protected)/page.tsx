import { count, eq } from "drizzle-orm";
import Link from "next/link";

import { requireStaff } from "@/lib/auth/staff";
import { getDb } from "@/lib/db/client";
import { bookings, leads } from "@/lib/db/schema";
import { env } from "@/lib/env";

export const metadata = { title: "Overview" };

export default async function AdminOverview() {
  await requireStaff();
  const db = await getDb();
  const e = env();
  const [[review], [confirmed], [newLeads]] = await Promise.all([
    db.select({ n: count() }).from(bookings).where(eq(bookings.bookingStatus, "NEEDS_REVIEW")),
    db.select({ n: count() }).from(bookings).where(eq(bookings.bookingStatus, "CONFIRMED")),
    db.select({ n: count() }).from(leads).where(eq(leads.status, "NEW")),
  ]);

  const cards = [
    { label: "Needs review", value: review.n, href: "/admin/bookings" },
    { label: "Confirmed, awaiting assignment", value: confirmed.n, href: "/admin/bookings" },
    { label: "New call-back requests", value: newLeads.n, href: "/admin/leads" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">Overview</h1>
      <ul className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className="flex flex-col gap-1 rounded-lg bg-card p-5 shadow-1">
              <span className="font-mono text-3xl">{c.value}</span>
              <span className="text-secondary">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="config-title" className="rounded-lg bg-card p-5 shadow-1">
        <h2 id="config-title" className="mb-3 text-xl">
          Configuration
        </h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-secondary">Environment</dt>
          <dd className="font-mono">{e.APP_ENV}</dd>
          <dt className="text-secondary">Payments</dt>
          <dd>{e.paymentsConfigured ? "Razorpay TEST mode" : "Not configured"}</dd>
          <dt className="text-secondary">Webhooks</dt>
          <dd>{e.webhooksConfigured ? "Configured" : "Not configured"}</dd>
          <dt className="text-secondary">Email</dt>
          <dd>{e.RESEND_API_KEY ? "Resend" : "Not configured (emails skipped)"}</dd>
          <dt className="text-secondary">Online consultation delivery</dt>
          <dd className="font-mono">{e.ONLINE_CONSULTATION_DELIVERY_METHOD}</dd>
        </dl>
      </section>
    </div>
  );
}
