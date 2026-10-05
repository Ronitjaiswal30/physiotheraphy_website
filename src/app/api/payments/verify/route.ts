import { after } from "next/server";
import { z } from "zod";

import { handle, jsonOk, parseJson } from "@/lib/http";
import { sendBookingConfirmation } from "@/lib/notifications/email";
import { verifyCheckout } from "@/lib/payments/verify";
import { getDomainContext } from "@/lib/server/context";

const bodySchema = z.object({
  ref: z.string().max(20),
  token: z.string().max(100),
  razorpay_order_id: z.string().min(1).max(60),
  razorpay_payment_id: z.string().min(1).max(60),
  razorpay_signature: z.string().min(1).max(200),
});

/** POST /api/payments/verify — server-side verification of the Razorpay Checkout callback. */
export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, bodySchema);
  const ctx = await getDomainContext();
  const result = await verifyCheckout(ctx, {
    ref: body.ref,
    token: body.token,
    razorpayOrderId: body.razorpay_order_id,
    razorpayPaymentId: body.razorpay_payment_id,
    razorpaySignature: body.razorpay_signature,
  });
  if (result.newlyConfirmed) after(() => sendBookingConfirmation(ctx.db, result.bookingId));
  return jsonOk({ bookingStatus: result.bookingStatus, paymentStatus: result.paymentStatus, processing: result.processing });
});
