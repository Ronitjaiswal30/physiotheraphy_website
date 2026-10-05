/**
 * Razorpay webhook processing (BOOKING_PAYMENT_ARCHITECTURE §8).
 *   - signature verified on the RAW body before parsing
 *   - event id deduplicated in the SAME transaction as processing, so a failure
 *     rolls back the dedupe row and Razorpay's retry is processed again
 *   - payload stored PII-minimised
 */
import { eq } from "drizzle-orm";

import type { DomainContext } from "@/lib/booking/context";
import type { Tx } from "@/lib/db/core";
import { bookings, payments, refunds, webhookEvents } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { logger } from "@/lib/logger";

import { applyGatewayPayment, type ApplyResult } from "./apply";
import type { GatewayPayment, GatewayPaymentStatus } from "./gateway";
import { verifyWebhookSignature } from "./signature";

export const SUBSCRIBED_EVENTS = [
  "payment.authorized",
  "payment.captured",
  "payment.failed",
  "order.paid",
  "refund.created",
  "refund.processed",
  "refund.failed",
] as const;

interface RawPaymentEntity {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: GatewayPaymentStatus;
  method?: string;
  error_code?: string | null;
  error_description?: string | null;
  amount_refunded?: number;
}

interface RawRefundEntity {
  id: string;
  payment_id: string;
  amount: number;
  status: string;
}

interface WebhookBody {
  event: string;
  payload?: {
    payment?: { entity: RawPaymentEntity };
    refund?: { entity: RawRefundEntity };
  };
}

export interface WebhookResult {
  duplicate: boolean;
  event: string;
  result: string;
  applied?: ApplyResult;
}

const toGatewayPayment = (p: RawPaymentEntity): GatewayPayment => ({
  id: p.id,
  orderId: p.order_id,
  amountPaise: Number(p.amount),
  currency: p.currency,
  status: p.status,
  method: p.method ?? null,
  errorCode: p.error_code ?? null,
  errorDescription: p.error_description ?? null,
});

export async function processWebhook(
  ctx: DomainContext,
  params: { rawBody: string; signature: string | null; eventId: string | null },
): Promise<WebhookResult> {
  if (!ctx.razorpayWebhookSecret) throw new ApiError(503, "WEBHOOKS_NOT_CONFIGURED", "Webhooks are not configured.");
  if (!params.signature || !verifyWebhookSignature({ rawBody: params.rawBody, signature: params.signature, webhookSecret: ctx.razorpayWebhookSecret })) {
    logger.warn("webhook.invalid_signature", {});
    throw new ApiError(400, "INVALID_SIGNATURE", "Invalid signature.");
  }
  if (!params.eventId) throw new ApiError(400, "MISSING_EVENT_ID", "Missing event id.");

  let body: WebhookBody;
  try {
    body = JSON.parse(params.rawBody) as WebhookBody;
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Invalid payload.");
  }
  const paymentEntity = body.payload?.payment?.entity;
  const refundEntity = body.payload?.refund?.entity;

  // Fetch authoritative payment state before opening the transaction (network outside the lock).
  let authoritative: GatewayPayment | null = paymentEntity ? toGatewayPayment(paymentEntity) : null;
  if (paymentEntity && ctx.gateway && (body.event === "payment.captured" || body.event === "order.paid")) {
    try {
      authoritative = await ctx.gateway.fetchPayment(paymentEntity.id);
    } catch (error) {
      // Fall back to the signed webhook entity (authentic via HMAC).
      logger.warn("webhook.fetch_failed", { razorpayPaymentId: paymentEntity.id, message: (error as Error).message });
    }
  }

  return ctx.db.transaction(async (tx) => {
    const inserted = await tx
      .insert(webhookEvents)
      .values({
        eventId: params.eventId as string,
        eventType: body.event,
        payload: {
          event: body.event,
          payment_id: paymentEntity?.id ?? null,
          order_id: paymentEntity?.order_id ?? null,
          refund_id: refundEntity?.id ?? null,
          status: paymentEntity?.status ?? refundEntity?.status ?? null,
          amount: paymentEntity?.amount ?? refundEntity?.amount ?? null,
          currency: paymentEntity?.currency ?? null,
        },
      })
      .onConflictDoNothing()
      .returning({ eventId: webhookEvents.eventId });
    if (inserted.length === 0) return { duplicate: true, event: body.event, result: "duplicate" };

    let result = "ignored";
    let applied: ApplyResult | undefined;

    if (authoritative && ["payment.authorized", "payment.captured", "payment.failed", "order.paid"].includes(body.event)) {
      applied = await applyGatewayPayment(ctx, tx, authoritative, "WEBHOOK");
      result = applied.outcome;
    } else if (refundEntity && (body.event === "refund.processed" || body.event === "refund.failed")) {
      result = await applyRefundEvent(tx, body.event, refundEntity, paymentEntity);
    }

    await tx
      .update(webhookEvents)
      .set({ processedAt: ctx.now(), result })
      .where(eq(webhookEvents.eventId, params.eventId as string));
    return { duplicate: false, event: body.event, result, applied };
  });
}

/** Refunds are initiated by staff (later phase); this keeps records correct if one is processed. */
async function applyRefundEvent(
  tx: Tx,
  event: "refund.processed" | "refund.failed",
  refund: RawRefundEntity,
  paymentEntity: RawPaymentEntity | undefined,
): Promise<string> {
  const [row] = await tx.select().from(refunds).where(eq(refunds.razorpayRefundId, refund.id)).limit(1);
  if (!row) {
    logger.warn("refund.unknown", { razorpayRefundId: refund.id });
    return "unknown_refund";
  }
  await tx.update(refunds).set({ status: event === "refund.processed" ? "PROCESSED" : "FAILED", updatedAt: new Date() }).where(eq(refunds.id, row.id));
  if (event === "refund.failed") {
    logger.error("refund.failed", { razorpayRefundId: refund.id });
    return "refund_failed";
  }
  const [payment] = await tx.select().from(payments).where(eq(payments.id, row.paymentId)).limit(1);
  if (!payment) return "refund_processed";
  const refundedTotal = paymentEntity?.amount_refunded ?? refund.amount;
  const status = refundedTotal >= payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED";
  await tx.update(payments).set({ status, updatedAt: new Date() }).where(eq(payments.id, payment.id));
  await tx.update(bookings).set({ paymentStatus: status, updatedAt: new Date() }).where(eq(bookings.id, payment.bookingId));
  return `refund_${status.toLowerCase()}`;
}
