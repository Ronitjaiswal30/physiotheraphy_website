import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Alert } from "@/components/ui/Feedback";
import { getCondition } from "@/content/conditions";
import { SERVICES } from "@/content/services";
import { eligiblePhysiotherapists, getBookingDetail } from "@/lib/admin/operations";
import { requireStaff } from "@/lib/auth/staff";
import { allowedTransitions } from "@/lib/booking/state-machine";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { formatPaise } from "@/lib/pricing/format";
import { isRefundablePayment } from "@/lib/payments/refunds";
import { getDomainContext } from "@/lib/server/context";

import {
  assignAction,
  cancelAction,
  closeSessionAction,
  recheckAction,
  refundAction,
  resolveReviewAction,
  unassignAction,
} from "@/app/admin/booking-actions";
import { NotesReveal } from "@/app/admin/NotesReveal";

export const metadata = { title: "Booking" };

const field = "min-h-12 rounded-md border-[1.5px] border-control bg-card px-3";
const button = "min-h-12 rounded-pill border-[1.5px] border-action-secondary px-4 font-semibold";

export default async function AdminBookingDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { msg, error } = await searchParams;
  const ctx = await getDomainContext();
  const detail = await getBookingDetail(ctx, id);
  if (!detail) notFound();
  const { booking: b } = detail;
  const next = allowedTransitions(b.bookingStatus, "staff");
  const physios = next.includes("ASSIGNED") || b.bookingStatus === "ASSIGNED" ? await eligiblePhysiotherapists(ctx, b) : [];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/bookings" className="self-start font-semibold underline">
        ← All bookings
      </Link>
      <h1 className="font-mono text-3xl">{b.bookingRef}</h1>
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <section aria-labelledby="summary" className="rounded-lg bg-card p-5 shadow-1">
        <h2 id="summary" className="mb-3 text-xl">
          Summary
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-secondary">Booking status</dt>
          <dd className={`font-mono ${b.bookingStatus === "NEEDS_REVIEW" ? "font-semibold text-error" : ""}`}>{b.bookingStatus}</dd>
          <dt className="text-secondary">Payment status</dt>
          <dd className="font-mono">{b.paymentStatus ?? "—"}</dd>
          <dt className="text-secondary">Service</dt>
          <dd>{SERVICES[b.serviceType].name}</dd>
          <dt className="text-secondary">Condition category</dt>
          <dd>{b.conditionSlug ? (getCondition(b.conditionSlug)?.name ?? b.conditionSlug) : "—"}</dd>
          <dt className="text-secondary">Date</dt>
          <dd>{formatIstDate(b.slotStartsAt)}</dd>
          <dt className="text-secondary">Time</dt>
          <dd>
            {formatIstTime(b.slotStartsAt)}–{formatIstTime(b.slotEndsAt)} IST
          </dd>
          <dt className="text-secondary">Amount</dt>
          <dd className="font-mono">
            {formatPaise(b.finalAmountPaise)} <span className="text-secondary">({b.pricingRuleVersion})</span>
          </dd>
          <dt className="text-secondary">Created</dt>
          <dd>
            {formatIstDate(b.createdAt)}, {formatIstTime(b.createdAt)}
          </dd>
        </dl>
      </section>

      <section aria-labelledby="patient" className="rounded-lg bg-card p-5 shadow-1">
        <h2 id="patient" className="mb-3 text-xl">
          Patient contact
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-secondary">Name</dt>
          <dd>
            {b.patientName} <span className="text-secondary">({b.patientRelation === "FAMILY" ? "booked by family member" : "self"})</span>
          </dd>
          <dt className="text-secondary">Phone</dt>
          <dd>
            <a className="font-mono underline" href={`tel:${b.patientPhone}`}>
              {b.patientPhone}
            </a>
          </dd>
          <dt className="text-secondary">Email</dt>
          <dd>{b.patientEmail ?? "—"}</dd>
          {b.serviceType === "HOME" && (
            <>
              <dt className="text-secondary">Address</dt>
              <dd>
                {b.address} · PIN {b.pincode} · {b.zoneCode}
              </dd>
            </>
          )}
          <dt className="text-secondary">Notes</dt>
          <dd>{b.notesEncrypted ? <NotesReveal entity="booking" id={b.id} /> : "—"}</dd>
        </dl>
      </section>

      <section aria-labelledby="ops" className="flex flex-col gap-4 rounded-lg bg-card p-5 shadow-1">
        <h2 id="ops" className="text-xl">
          Actions
        </h2>
        {next.length === 0 && <p className="text-secondary">No further booking actions in this state.</p>}

        {physios.length > 0 && (
          <form action={assignAction} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="bookingId" value={b.id} />
            <label className="flex flex-col gap-1">
              <span className="font-semibold">{b.bookingStatus === "ASSIGNED" ? "Reassign physiotherapist" : "Assign physiotherapist"}</span>
              <select name="physiotherapistId" className={field} defaultValue={b.assignedPhysiotherapistId ?? undefined}>
                {physios.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={button}>
              {b.bookingStatus === "ASSIGNED" ? "Reassign" : "Assign"}
            </button>
          </form>
        )}
        {(next.includes("ASSIGNED") || b.bookingStatus === "ASSIGNED") && physios.length === 0 && (
          <p className="text-secondary">
            No eligible physiotherapists. Add one under <Link href="/admin/physiotherapists" className="underline">Physiotherapists</Link>.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {b.bookingStatus === "ASSIGNED" && next.includes("CONFIRMED") && (
            <form action={unassignAction}>
              <input type="hidden" name="bookingId" value={b.id} />
              <button type="submit" className={button}>
                Remove assignment
              </button>
            </form>
          )}
          {next.includes("COMPLETED") && (
            <form action={closeSessionAction}>
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="outcome" value="COMPLETED" />
              <button type="submit" className={button}>
                Mark completed
              </button>
            </form>
          )}
          {next.includes("NO_SHOW") && (
            <form action={closeSessionAction}>
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="outcome" value="NO_SHOW" />
              <button type="submit" className={button}>
                Mark no-show
              </button>
            </form>
          )}
          {b.paymentOrderId && (
            <form action={recheckAction}>
              <input type="hidden" name="bookingId" value={b.id} />
              <button type="submit" className={button}>
                Re-check with Razorpay
              </button>
            </form>
          )}
        </div>

        {b.bookingStatus === "NEEDS_REVIEW" && next.includes("CONFIRMED") && (
          <form action={resolveReviewAction} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="bookingId" value={b.id} />
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Confirm after review — what did you check?</span>
              <input name="reason" required minLength={3} className={field} />
            </label>
            <button type="submit" className={button}>
              Confirm booking
            </button>
          </form>
        )}

        {next.includes("CANCELLED") && (
          <form action={cancelAction} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="bookingId" value={b.id} />
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Cancel booking — reason</span>
              <input name="reason" required minLength={3} className={field} />
            </label>
            <button type="submit" className={`${button} border-error text-error`}>
              Cancel booking
            </button>
          </form>
        )}
      </section>

      <section aria-labelledby="payments" className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-1">
        <h2 id="payments" className="text-xl">
          Payments and refunds
        </h2>
        {!ctx.refundsEnabled && (
          <Alert tone="warning" title="Refunds are disabled in this environment">
            CORE&apos;s cancellation and refund policy is not yet confirmed (BUSINESS_RULES P-4). Set REFUNDS_ENABLED=true only once it is.
          </Alert>
        )}
        {detail.payments.length === 0 && <p className="text-secondary">No payment attempts.</p>}
        {detail.payments.map((p) => {
          const extra = b.paymentId !== null && b.paymentId !== p.razorpayPaymentId;
          const canRefund = ctx.refundsEnabled && isRefundablePayment(p) && (b.bookingStatus === "CANCELLED" || extra);
          return (
            <div key={p.id} className="flex flex-col gap-2 border-t border-hairline pt-3 first:border-0 first:pt-0">
              <p className="font-mono text-sm">
                {p.razorpayPaymentId} · {p.currency === "INR" ? formatPaise(p.amountPaise) : `${p.amountPaise} ${p.currency}`} · {p.status}
                {p.errorCode && ` · ${p.errorCode}`} {extra && " · EXTRA PAYMENT"}
              </p>
              {canRefund && (
                <form action={refundAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input type="hidden" name="paymentRowId" value={p.id} />
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">Refund amount (₹)</span>
                    <input name="amountRupees" type="number" min="1" step="0.01" max={p.amountPaise / 100} required className={field} />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">Reason</span>
                    <input name="reason" required minLength={3} className={field} />
                  </label>
                  <button type="submit" className={button}>
                    Refund
                  </button>
                </form>
              )}
            </div>
          );
        })}
        {detail.refunds.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm">
            {detail.refunds.map(({ refund: r, razorpayPaymentId }) => (
              <li key={r.id} className="font-mono">
                Refund {formatPaise(r.amountPaise)} of {razorpayPaymentId} · {r.status} · {r.razorpayRefundId ?? "awaiting id"} · {r.reason}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="history" className="rounded-lg bg-card p-5 shadow-1">
        <h2 id="history" className="mb-3 text-xl">
          History
        </h2>
        <ol className="flex flex-col gap-1 text-sm">
          {detail.audit.map((a) => (
            <li key={a.id}>
              <span className="font-mono">
                {formatIstDate(a.at)} {formatIstTime(a.at)}
              </span>{" "}
              · {a.action}
              {a.fromState && ` ${a.fromState} →`}
              {a.toState && ` ${a.toState}`}
              {a.reason && ` · ${a.reason}`} · <span className="text-secondary">{a.actor}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
