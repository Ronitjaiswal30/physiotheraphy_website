import { and, eq } from "drizzle-orm";

import { authorizeBookingAccess } from "@/lib/booking/access";
import type { DomainContext } from "@/lib/booking/context";
import { auditLog, bookings, paymentOrders } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { logger } from "@/lib/logger";

import { applyGatewayPayment, type ApplyResult } from "./apply";
import { verifyCheckoutSignature } from "./signature";

export interface VerifyInput {
  ref: string;
  token: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export type VerifyResult = Pick<ApplyResult, "bookingStatus" | "paymentStatus" | "newlyConfirmed"> & {
  bookingId: string;
  processing: boolean;
};

/**
 * Checkout callback verification (BOOKING_PAYMENT_ARCHITECTURE §6–§7):
 *   1. booking access token, 2. order belongs to booking, 3. HMAC signature,
 *   4. fetch the payment from Razorpay and check order/amount/currency, 5. apply.
 * The browser callback alone never confirms a booking.
 */
export async function verifyCheckout(ctx: DomainContext, input: VerifyInput): Promise<VerifyResult> {
  if (!ctx.gateway || !ctx.razorpayKeySecret) {
    throw new ApiError(503, "PAYMENTS_NOT_CONFIGURED", "Online payment is not available yet.");
  }
  const booking = await authorizeBookingAccess(ctx.db, ctx.bookingTokenPepper, input.ref, input.token);

  const [order] = await ctx.db
    .select()
    .from(paymentOrders)
    .where(and(eq(paymentOrders.razorpayOrderId, input.razorpayOrderId), eq(paymentOrders.bookingId, booking.id)))
    .limit(1);
  if (!order) throw new ApiError(400, "ORDER_MISMATCH", "This payment does not belong to this booking.");

  const signatureValid = verifyCheckoutSignature({
    orderId: input.razorpayOrderId,
    paymentId: input.razorpayPaymentId,
    signature: input.razorpaySignature,
    keySecret: ctx.razorpayKeySecret,
  });
  if (!signatureValid) {
    await ctx.db.insert(auditLog).values({
      actor: "patient",
      entity: "booking",
      entityId: booking.id,
      action: "invalid_checkout_signature",
      reason: input.razorpayPaymentId,
    });
    logger.warn("payment.invalid_signature", { bookingRef: booking.bookingRef });
    throw new ApiError(400, "INVALID_SIGNATURE", "We couldn't verify this payment.");
  }

  let gatewayPayment;
  try {
    gatewayPayment = await ctx.gateway.fetchPayment(input.razorpayPaymentId);
  } catch (error) {
    // Razorpay unreachable: keep the booking RESERVED with payment PENDING; extend the hold once;
    // webhook / reconciliation will settle it (§9.2).
    logger.warn("payment.fetch_failed", { bookingRef: booking.bookingRef, message: (error as Error).message });
    await ctx.db
      .update(bookings)
      .set({
        paymentStatus: booking.paymentStatus === "SUCCESS" ? "SUCCESS" : "PENDING",
        ...(booking.bookingStatus === "RESERVED" && !booking.holdExtended
          ? { holdExpiresAt: new Date(Math.max(booking.holdExpiresAt.getTime(), ctx.now().getTime()) + ctx.holdMinutes * 60_000), holdExtended: true }
          : {}),
      })
      .where(eq(bookings.id, booking.id));
    return { bookingId: booking.id, bookingStatus: booking.bookingStatus, paymentStatus: "PENDING", newlyConfirmed: false, processing: true };
  }

  if (gatewayPayment.orderId !== input.razorpayOrderId) {
    throw new ApiError(400, "ORDER_MISMATCH", "This payment does not belong to this booking.");
  }

  const applied = await ctx.db.transaction((tx) => applyGatewayPayment(ctx, tx, gatewayPayment, "CHECKOUT"));
  return {
    bookingId: booking.id,
    bookingStatus: applied.bookingStatus,
    paymentStatus: applied.paymentStatus,
    newlyConfirmed: applied.newlyConfirmed,
    processing: applied.paymentStatus === "PENDING" || applied.paymentStatus === "CREATED",
  };
}
