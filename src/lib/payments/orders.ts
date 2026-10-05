import { and, eq } from "drizzle-orm";

import { authorizeBookingAccess } from "@/lib/booking/access";
import type { DomainContext } from "@/lib/booking/context";
import { bookings, paymentOrders } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { logger } from "@/lib/logger";

export interface CheckoutOrder {
  bookingRef: string;
  razorpayOrderId: string;
  keyId: string;
  amountPaise: number;
  currency: "INR";
  holdExpiresAt: string;
  prefill: { name: string; email: string | null; contact: string };
}

/**
 * Creates — or reuses — the single open Razorpay order for a booking
 * (BOOKING_PAYMENT_ARCHITECTURE §6). The amount is read from the booking row,
 * never from the request. The booking row is locked so concurrent calls
 * (double click, two tabs, refresh) cannot create two orders.
 */
export async function ensureOrder(ctx: DomainContext, ref: string, token: string): Promise<CheckoutOrder> {
  if (!ctx.gateway || !ctx.razorpayKeyId) {
    throw new ApiError(503, "PAYMENTS_NOT_CONFIGURED", "Online payment is not available yet. Please contact CORE.");
  }
  const gateway = ctx.gateway;
  const keyId = ctx.razorpayKeyId;
  const unlocked = await authorizeBookingAccess(ctx.db, ctx.bookingTokenPepper, ref, token);

  return ctx.db.transaction(async (tx) => {
    const [booking] = await tx.select().from(bookings).where(eq(bookings.id, unlocked.id)).for("update");
    const now = ctx.now();

    if (booking.paymentStatus === "SUCCESS") throw new ApiError(409, "ALREADY_PAID", "This booking is already paid.");
    if (booking.bookingStatus !== "RESERVED" || booking.holdExpiresAt <= now) {
      throw new ApiError(409, "HOLD_EXPIRED", "Your slot hold has expired. Please choose a new time.");
    }

    const result = (orderId: string): CheckoutOrder => ({
      bookingRef: booking.bookingRef,
      razorpayOrderId: orderId,
      keyId,
      amountPaise: booking.finalAmountPaise,
      currency: "INR",
      holdExpiresAt: booking.holdExpiresAt.toISOString(),
      prefill: { name: booking.patientName, email: booking.patientEmail, contact: booking.patientPhone },
    });

    const [open] = await tx
      .select()
      .from(paymentOrders)
      .where(and(eq(paymentOrders.bookingId, booking.id), eq(paymentOrders.status, "CREATED")))
      .limit(1);
    if (open && open.amountPaise === booking.finalAmountPaise) return result(open.razorpayOrderId);
    if (open) {
      // Defensive: amounts never change after reservation; close a stale order if one exists.
      await tx.update(paymentOrders).set({ status: "CLOSED" }).where(eq(paymentOrders.id, open.id));
    }

    const order = await gateway.createOrder({
      amountPaise: booking.finalAmountPaise,
      currency: "INR",
      receipt: booking.bookingRef,
      notes: { booking_id: booking.id, booking_ref: booking.bookingRef },
    });
    if (order.amountPaise !== booking.finalAmountPaise || order.currency !== "INR") {
      logger.error("order.mismatch", { bookingRef: booking.bookingRef, razorpayOrderId: order.id });
      throw new ApiError(502, "ORDER_MISMATCH", "We couldn't start the payment. Please try again.");
    }

    await tx.insert(paymentOrders).values({
      bookingId: booking.id,
      razorpayOrderId: order.id,
      amountPaise: order.amountPaise,
      currency: "INR",
      receipt: booking.bookingRef,
      status: "CREATED",
    });
    await tx
      .update(bookings)
      .set({ paymentOrderId: order.id, paymentStatus: booking.paymentStatus ?? "CREATED", updatedAt: now })
      .where(eq(bookings.id, booking.id));

    logger.info("order.created", { bookingRef: booking.bookingRef, razorpayOrderId: order.id });
    return result(order.id);
  });
}
