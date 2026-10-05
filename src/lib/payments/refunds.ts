/**
 * Staff-initiated refunds (BOOKING_PAYMENT_ARCHITECTURE §10).
 *
 * The cancellation/refund POLICY is unresolved (BUSINESS_RULES P-4), so this module
 * implements only the technical mechanism: staff choose the amount (never more than
 * remains refundable), the action is gated by `refundsEnabled`, and final status
 * arrives by webhook. No policy-driven amount is computed here.
 */
import { and, eq, inArray, sql } from "drizzle-orm";

import type { DomainContext } from "@/lib/booking/context";
import type { Queryable } from "@/lib/db/core";
import { auditLog, bookings, payments, refunds } from "@/lib/db/schema";
import type { PaymentStatus } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";
import { logger } from "@/lib/logger";

/** Captured payments that failed amount/currency verification still hold real money and are refundable. */
const MISMATCH_CODES = ["AMOUNT_MISMATCH", "CURRENCY_MISMATCH"];

export function isRefundablePayment(p: { status: PaymentStatus; errorCode: string | null }): boolean {
  return p.status === "SUCCESS" || p.status === "PARTIALLY_REFUNDED" || (p.status === "PENDING" && MISMATCH_CODES.includes(p.errorCode ?? ""));
}

/** Sum of refunds that are processed or still in flight for a payment. */
export async function committedRefundTotal(db: Queryable, paymentId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${refunds.amountPaise}), 0)::int` })
    .from(refunds)
    .where(and(eq(refunds.paymentId, paymentId), inArray(refunds.status, ["PENDING", "PROCESSED"])));
  return Number(row.total);
}

/** Recomputes payment + booking payment status from PROCESSED refunds. */
export async function applyProcessedRefunds(db: Queryable, paymentId: string): Promise<PaymentStatus | null> {
  const [payment] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  if (!payment) return null;
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${refunds.amountPaise}), 0)::int` })
    .from(refunds)
    .where(and(eq(refunds.paymentId, paymentId), eq(refunds.status, "PROCESSED")));
  const processed = Number(row.total);
  if (processed <= 0) return payment.status;
  const status: PaymentStatus = processed >= payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED";
  await db.update(payments).set({ status, updatedAt: new Date() }).where(eq(payments.id, paymentId));
  const [booking] = await db.select({ paymentId: bookings.paymentId }).from(bookings).where(eq(bookings.id, payment.bookingId));
  // The booking's effective payment status follows its own (confirmed) payment, or this one if none.
  if (!booking.paymentId || booking.paymentId === payment.razorpayPaymentId) {
    await db.update(bookings).set({ paymentStatus: status, updatedAt: new Date() }).where(eq(bookings.id, payment.bookingId));
  }
  return status;
}

export interface RefundRequest {
  paymentRowId: string;
  amountPaise: number;
  reason: string;
  staffId: string;
}

export async function requestRefund(ctx: DomainContext, req: RefundRequest): Promise<{ refundId: string; status: "PENDING" | "PROCESSED" }> {
  if (!ctx.refundsEnabled) {
    throw new ApiError(403, "REFUNDS_DISABLED", "Refunds are disabled in this environment until CORE's refund policy is confirmed.");
  }
  if (!ctx.gateway) throw new ApiError(503, "PAYMENTS_NOT_CONFIGURED", "Payments are not configured.");
  if (!Number.isInteger(req.amountPaise) || req.amountPaise <= 0) throw new ApiError(422, "INVALID_AMOUNT", "Enter a refund amount.");
  const reason = req.reason.trim();
  if (reason.length < 3) throw new ApiError(422, "REASON_REQUIRED", "Enter a reason for the refund.");

  // 1. Record the refund (PENDING) under a row lock — idempotency + amount ceiling.
  const prepared = await ctx.db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, req.paymentRowId)).for("update");
    if (!payment) throw new ApiError(404, "PAYMENT_NOT_FOUND", "Payment not found.");
    if (!isRefundablePayment(payment)) throw new ApiError(409, "NOT_REFUNDABLE", "This payment was not captured, so there is nothing to refund.");

    const [booking] = await tx.select().from(bookings).where(eq(bookings.id, payment.bookingId));
    const isExtraPayment = booking.paymentId !== null && booking.paymentId !== payment.razorpayPaymentId;
    if (booking.bookingStatus !== "CANCELLED" && !isExtraPayment) {
      throw new ApiError(409, "CANCEL_FIRST", "Cancel the booking before refunding its payment.");
    }

    const [inFlight] = await tx
      .select({ id: refunds.id })
      .from(refunds)
      .where(and(eq(refunds.paymentId, payment.id), eq(refunds.status, "PENDING")))
      .limit(1);
    if (inFlight) throw new ApiError(409, "REFUND_IN_PROGRESS", "A refund for this payment is already in progress.");

    const available = payment.amountPaise - (await committedRefundTotal(tx, payment.id));
    if (req.amountPaise > available) {
      throw new ApiError(422, "AMOUNT_TOO_HIGH", `The most that can be refunded is ${available} paise.`);
    }

    const [refund] = await tx
      .insert(refunds)
      .values({ paymentId: payment.id, amountPaise: req.amountPaise, status: "PENDING", reason, initiatedBy: req.staffId })
      .returning({ id: refunds.id });
    await tx.insert(auditLog).values({
      actor: req.staffId,
      entity: "refund",
      entityId: refund.id,
      action: "request",
      toState: "PENDING",
      reason: `${req.amountPaise} paise for ${payment.razorpayPaymentId}: ${reason}`,
    });
    return { refundId: refund.id, razorpayPaymentId: payment.razorpayPaymentId, bookingRef: booking.bookingRef, paymentId: payment.id };
  });

  // 2. Call Razorpay outside the transaction. Our refund id travels in notes so the webhook can match it.
  try {
    const refund = await ctx.gateway.createRefund({
      paymentId: prepared.razorpayPaymentId,
      amountPaise: req.amountPaise,
      receipt: `refund_${prepared.refundId.replaceAll("-", "").slice(0, 24)}`,
      notes: { refund_id: prepared.refundId, booking_ref: prepared.bookingRef },
    });
    const status = refund.status === "processed" ? "PROCESSED" : refund.status === "failed" ? "FAILED" : "PENDING";
    await ctx.db.transaction(async (tx) => {
      await tx.update(refunds).set({ razorpayRefundId: refund.id, status, updatedAt: ctx.now() }).where(eq(refunds.id, prepared.refundId));
      if (status === "PROCESSED") await applyProcessedRefunds(tx, prepared.paymentId);
    });
    logger.info("refund.requested", { bookingRef: prepared.bookingRef, razorpayRefundId: refund.id, status });
    if (status === "FAILED") throw new ApiError(502, "REFUND_FAILED", "Razorpay rejected the refund.");
    return { refundId: prepared.refundId, status };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    await ctx.db.update(refunds).set({ status: "FAILED", updatedAt: ctx.now() }).where(eq(refunds.id, prepared.refundId));
    await ctx.db.insert(auditLog).values({
      actor: "system",
      entity: "refund",
      entityId: prepared.refundId,
      action: "gateway_error",
      fromState: "PENDING",
      toState: "FAILED",
      reason: (error as Error).message.slice(0, 200),
    });
    logger.error("refund.gateway_error", { bookingRef: prepared.bookingRef, message: (error as Error).message });
    throw new ApiError(502, "REFUND_FAILED", "The refund could not be created. Nothing was refunded; you can try again.");
  }
}
