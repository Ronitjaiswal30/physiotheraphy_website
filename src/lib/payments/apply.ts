/**
 * The single idempotent function that applies a gateway payment to CORE's
 * records. Used by checkout verification, webhooks and reconciliation alike
 * (BOOKING_PAYMENT_ARCHITECTURE §6–§9). Must be called inside a transaction.
 */
import { and, eq } from "drizzle-orm";

import { usedCapacitySql } from "@/lib/booking/availability";
import type { DomainContext } from "@/lib/booking/context";
import { transitionBooking } from "@/lib/booking/state-machine";
import type { Tx } from "@/lib/db/core";
import { auditLog, bookings, paymentOrders, payments, slots } from "@/lib/db/schema";
import type { BookingStatus, PaymentStatus, PaymentVerifiedVia } from "@/lib/domain/states";
import { logger } from "@/lib/logger";

import type { GatewayPayment } from "./gateway";
import { canAdvancePayment, effectivePaymentStatus, mapGatewayPaymentStatus } from "./status";

export type ApplyOutcome =
  | "CONFIRMED"
  | "ALREADY_CONFIRMED"
  | "NEEDS_REVIEW"
  | "FAILED_RECORDED"
  | "PENDING_RECORDED"
  | "NO_CHANGE"
  | "UNKNOWN_ORDER";

export interface ApplyResult {
  outcome: ApplyOutcome;
  bookingId: string | null;
  bookingStatus: BookingStatus | null;
  paymentStatus: PaymentStatus | null;
  /** True only on the transition into CONFIRMED (triggers the confirmation email). */
  newlyConfirmed: boolean;
}

export async function applyGatewayPayment(
  ctx: DomainContext,
  tx: Tx,
  payment: GatewayPayment,
  via: PaymentVerifiedVia,
): Promise<ApplyResult> {
  const [order] = await tx.select().from(paymentOrders).where(eq(paymentOrders.razorpayOrderId, payment.orderId)).limit(1);
  if (!order) {
    logger.warn("payment.unknown_order", { razorpayOrderId: payment.orderId, razorpayPaymentId: payment.id });
    return { outcome: "UNKNOWN_ORDER", bookingId: null, bookingStatus: null, paymentStatus: null, newlyConfirmed: false };
  }

  const [booking] = await tx.select().from(bookings).where(eq(bookings.id, order.bookingId)).for("update");
  const now = ctx.now();

  // Verify amount / currency / order against CORE's authoritative records.
  let target = mapGatewayPaymentStatus(payment.status);
  let mismatch: string | null = null;
  if (target === "SUCCESS") {
    if (payment.currency !== "INR" || booking.currency !== "INR") mismatch = "CURRENCY_MISMATCH";
    else if (payment.amountPaise !== booking.finalAmountPaise || order.amountPaise !== booking.finalAmountPaise) {
      mismatch = "AMOUNT_MISMATCH";
    }
    // A captured payment that fails verification is not SUCCESS (§3: SUCCESS requires matching amount/currency).
    if (mismatch) target = "PENDING";
  }

  // Upsert the payment row, respecting monotonic status.
  const [existing] = await tx.select().from(payments).where(eq(payments.razorpayPaymentId, payment.id)).limit(1);
  if (!existing) {
    await tx.insert(payments).values({
      bookingId: booking.id,
      paymentOrderId: order.id,
      razorpayPaymentId: payment.id,
      amountPaise: payment.amountPaise,
      currency: payment.currency,
      method: payment.method,
      status: target,
      errorCode: mismatch ?? payment.errorCode,
      errorDescription: mismatch ? "Captured payment did not match the booking" : payment.errorDescription,
      verifiedVia: target === "SUCCESS" ? via : null,
    });
  } else if (canAdvancePayment(existing.status, target) || (mismatch && existing.errorCode !== mismatch)) {
    await tx
      .update(payments)
      .set({
        status: canAdvancePayment(existing.status, target) ? target : existing.status,
        errorCode: mismatch ?? payment.errorCode,
        errorDescription: mismatch ? "Captured payment did not match the booking" : payment.errorDescription,
        verifiedVia: target === "SUCCESS" ? via : existing.verifiedVia,
        updatedAt: now,
      })
      .where(eq(payments.id, existing.id));
  }

  const attempts = await tx
    .select({ status: payments.status, updatedAt: payments.updatedAt })
    .from(payments)
    .where(eq(payments.bookingId, booking.id));
  const paymentStatus = effectivePaymentStatus(attempts, true);

  let bookingStatus: BookingStatus = booking.bookingStatus;
  let outcome: ApplyOutcome = "NO_CHANGE";
  let newlyConfirmed = false;

  if (mismatch) {
    if (bookingStatus === "RESERVED" || bookingStatus === "EXPIRED") {
      await transitionBooking(tx, { bookingId: booking.id, from: bookingStatus, to: "NEEDS_REVIEW", actor: "system", reason: mismatch });
      bookingStatus = "NEEDS_REVIEW";
    }
    logger.error("payment.mismatch", { bookingRef: booking.bookingRef, razorpayPaymentId: payment.id, reason: mismatch });
    outcome = "NEEDS_REVIEW";
  } else if (target === "SUCCESS") {
    await tx.update(paymentOrders).set({ status: "PAID" }).where(eq(paymentOrders.id, order.id));

    if (bookingStatus === "RESERVED" || bookingStatus === "EXPIRED") {
      const holdValid = bookingStatus === "RESERVED" && booking.holdExpiresAt > now;
      let hasCapacity = holdValid;
      if (!holdValid) {
        // Late payment: confirm only if capacity remains (excluding this booking).
        const [slot] = await tx
          .select({ capacity: slots.capacity, used: usedCapacitySql(now, booking.id) })
          .from(slots)
          .where(eq(slots.id, booking.slotId))
          .for("update");
        hasCapacity = Number(slot.used) < slot.capacity;
      }
      const to: BookingStatus = hasCapacity ? "CONFIRMED" : "NEEDS_REVIEW";
      await transitionBooking(tx, {
        bookingId: booking.id,
        from: bookingStatus,
        to,
        actor: "system",
        reason: hasCapacity ? `payment ${payment.id} verified via ${via}` : "late payment, no capacity",
        extra: { paymentId: payment.id },
      });
      bookingStatus = to;
      newlyConfirmed = to === "CONFIRMED";
      outcome = to === "CONFIRMED" ? "CONFIRMED" : "NEEDS_REVIEW";
    } else if (booking.paymentId === payment.id) {
      outcome = "ALREADY_CONFIRMED";
    } else if (booking.paymentId && booking.paymentId !== payment.id) {
      // A second successful payment for an already-paid booking: needs a human (refund).
      logger.error("payment.duplicate_success", { bookingRef: booking.bookingRef, razorpayPaymentId: payment.id });
      await tx.insert(auditLog).values({
        actor: "system",
        entity: "booking",
        entityId: booking.id,
        action: "duplicate_payment",
        reason: `extra successful payment ${payment.id} requires staff review`,
      });
      outcome = "NEEDS_REVIEW";
    } else {
      outcome = "ALREADY_CONFIRMED";
    }
  } else if (target === "FAILED") {
    outcome = "FAILED_RECORDED";
  } else if (target === "PENDING") {
    outcome = "PENDING_RECORDED";
    // An authorised-but-not-captured payment extends the hold once (§9.2).
    if (bookingStatus === "RESERVED" && !booking.holdExtended) {
      const base = booking.holdExpiresAt > now ? booking.holdExpiresAt : now;
      await tx
        .update(bookings)
        .set({ holdExpiresAt: new Date(base.getTime() + ctx.holdMinutes * 60_000), holdExtended: true })
        .where(and(eq(bookings.id, booking.id), eq(bookings.bookingStatus, "RESERVED")));
    }
  }

  await tx
    .update(bookings)
    .set({
      paymentStatus,
      paymentId: paymentStatus === "SUCCESS" && !mismatch && booking.paymentId === null ? payment.id : undefined,
      updatedAt: now,
    })
    .where(eq(bookings.id, booking.id));

  return { outcome, bookingId: booking.id, bookingStatus, paymentStatus, newlyConfirmed };
}
