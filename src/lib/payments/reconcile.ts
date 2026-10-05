import { and, gt, inArray, isNotNull, lt } from "drizzle-orm";

import type { DomainContext } from "@/lib/booking/context";
import { bookings } from "@/lib/db/schema";
import { logger } from "@/lib/logger";

import { applyGatewayPayment } from "./apply";

/**
 * Reconciliation (BOOKING_PAYMENT_ARCHITECTURE §9.3, cron every 10 min): asks Razorpay
 * about bookings whose payment is unsettled, so a closed browser or a lost webhook
 * can never lose a captured payment.
 */
export async function reconcilePayments(ctx: DomainContext, limit = 50): Promise<{ checked: number; confirmed: number }> {
  if (!ctx.gateway) return { checked: 0, confirmed: 0 };
  const now = ctx.now();
  const candidates = await ctx.db
    .select({ id: bookings.id, ref: bookings.bookingRef, orderId: bookings.paymentOrderId })
    .from(bookings)
    .where(
      and(
        isNotNull(bookings.paymentOrderId),
        inArray(bookings.bookingStatus, ["RESERVED", "EXPIRED"]),
        inArray(bookings.paymentStatus, ["CREATED", "PENDING", "FAILED"]),
        lt(bookings.createdAt, new Date(now.getTime() - 5 * 60_000)),
        gt(bookings.createdAt, new Date(now.getTime() - 48 * 60 * 60_000)),
      ),
    )
    .limit(limit);

  let confirmed = 0;
  for (const candidate of candidates) {
    try {
      const gatewayPayments = await ctx.gateway.fetchOrderPayments(candidate.orderId as string);
      for (const payment of gatewayPayments) {
        const result = await ctx.db.transaction((tx) => applyGatewayPayment(ctx, tx, payment, "RECONCILE"));
        if (result.newlyConfirmed) confirmed++;
      }
    } catch (error) {
      logger.error("reconcile.failed", { bookingRef: candidate.ref, message: (error as Error).message });
    }
  }
  return { checked: candidates.length, confirmed };
}
