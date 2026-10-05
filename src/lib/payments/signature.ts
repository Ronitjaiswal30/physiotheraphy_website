/**
 * Razorpay signature verification (BOOKING_PAYMENT_ARCHITECTURE §7).
 * Re-verify against Razorpay's current documentation before go-live (roadmap Step 12).
 */
import { hmacSha256Hex, safeEqual } from "@/lib/security/crypto";

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const expected = hmacSha256Hex(params.keySecret, `${params.orderId}|${params.paymentId}`);
  return safeEqual(expected, params.signature);
}

/** Webhook signature: HMAC_SHA256(raw request body, webhook secret) vs X-Razorpay-Signature. */
export function verifyWebhookSignature(params: { rawBody: string; signature: string; webhookSecret: string }): boolean {
  const expected = hmacSha256Hex(params.webhookSecret, params.rawBody);
  return safeEqual(expected, params.signature);
}
