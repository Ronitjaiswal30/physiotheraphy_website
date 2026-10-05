import { after } from "next/server";

import { handle, jsonOk } from "@/lib/http";
import { logger } from "@/lib/logger";
import { sendBookingConfirmation } from "@/lib/notifications/email";
import { processWebhook } from "@/lib/payments/webhooks";
import { getDomainContext } from "@/lib/server/context";

/**
 * POST /api/webhooks/razorpay — reads the RAW body before any parsing, verifies
 * X-Razorpay-Signature, dedupes on x-razorpay-event-id and responds quickly.
 */
export const POST = handle(async (request: Request) => {
  const rawBody = await request.text();
  const ctx = await getDomainContext();
  const result = await processWebhook(ctx, {
    rawBody,
    signature: request.headers.get("x-razorpay-signature"),
    eventId: request.headers.get("x-razorpay-event-id"),
  });
  logger.info("webhook.processed", { event: result.event, result: result.result, duplicate: result.duplicate });
  const bookingId = result.applied?.newlyConfirmed ? result.applied.bookingId : null;
  if (bookingId) after(() => sendBookingConfirmation(ctx.db, bookingId));
  return jsonOk({ ok: true });
});
