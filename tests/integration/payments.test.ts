import { createHmac, randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createReservation } from "@/lib/booking/holds";
import { bookings, paymentOrders, payments, webhookEvents } from "@/lib/db/schema";
import { ensureOrder } from "@/lib/payments/orders";
import { reconcilePayments } from "@/lib/payments/reconcile";
import { verifyCheckout } from "@/lib/payments/verify";
import { processWebhook } from "@/lib/payments/webhooks";

import { createHarness, createOnlineSlot, reservationInput, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET, type Harness } from "../support/harness";

let h: Harness;
beforeEach(async () => {
  h = await createHarness();
});
afterEach(async () => h.close());

const sign = (orderId: string, paymentId: string, secret = TEST_KEY_SECRET) =>
  createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

function webhook(event: string, payment: { id: string; orderId: string; amountPaise: number; currency: string; status: string }) {
  const rawBody = JSON.stringify({
    event,
    payload: { payment: { entity: { id: payment.id, order_id: payment.orderId, amount: payment.amountPaise, currency: payment.currency, status: payment.status } } },
  });
  return { rawBody, signature: createHmac("sha256", TEST_WEBHOOK_SECRET).update(rawBody).digest("hex"), eventId: `evt_${randomUUID()}` };
}

async function reserved(capacity = 1) {
  const slot = await createOnlineSlot(h, capacity);
  const r = await createReservation(h.ctx, reservationInput(slot.id));
  return { slot, ...r };
}

const bookingByRef = async (ref: string) => (await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, ref)))[0];

describe("order creation", () => {
  it("creates a TEST order for the server-side amount and reuses it on refresh (T-10)", async () => {
    const r = await reserved();
    const a = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const b = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    expect(a.amountPaise).toBe(25_000);
    expect(a.currency).toBe("INR");
    expect(b.razorpayOrderId).toBe(a.razorpayOrderId);
    expect(h.gateway.orders.size).toBe(1);
    expect((await bookingByRef(r.bookingRef)).paymentStatus).toBe("CREATED");
  });

  it("rejects a wrong access token without revealing the booking", async () => {
    const r = await reserved();
    await expect(ensureOrder(h.ctx, r.bookingRef, "wrong")).rejects.toMatchObject({ status: 404 });
  });

  it("refuses to start payment after the hold expires", async () => {
    const r = await reserved();
    h.clock.now = new Date(h.clock.now.getTime() + 16 * 60_000);
    await expect(ensureOrder(h.ctx, r.bookingRef, r.accessToken)).rejects.toMatchObject({ code: "HOLD_EXPIRED" });
  });

  it("fails clearly when payments are not configured", async () => {
    const r = await reserved();
    await expect(ensureOrder({ ...h.ctx, gateway: null }, r.bookingRef, r.accessToken)).rejects.toMatchObject({ code: "PAYMENTS_NOT_CONFIGURED" });
  });
});

describe("checkout verification", () => {
  it("confirms a booking only after signature + API verification (T-1, T-4)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    const result = await verifyCheckout(h.ctx, {
      ref: r.bookingRef,
      token: r.accessToken,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: payment.id,
      razorpaySignature: sign(order.razorpayOrderId, payment.id),
    });
    expect(result).toMatchObject({ bookingStatus: "CONFIRMED", paymentStatus: "SUCCESS", newlyConfirmed: true });
    const row = await bookingByRef(r.bookingRef);
    expect(row).toMatchObject({ bookingStatus: "CONFIRMED", paymentStatus: "SUCCESS", paymentId: payment.id });
    const [orderRow] = await h.ctx.db.select().from(paymentOrders);
    expect(orderRow.status).toBe("PAID");
  });

  it("is idempotent for a duplicate callback (T-7)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    const input = { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: sign(order.razorpayOrderId, payment.id) };
    await verifyCheckout(h.ctx, input);
    const second = await verifyCheckout(h.ctx, input);
    expect(second.newlyConfirmed).toBe(false);
    expect(await h.ctx.db.select().from(payments)).toHaveLength(1);
  });

  it("rejects an invalid signature and leaves the booking unchanged (T-15)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    await expect(
      verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: sign(order.razorpayOrderId, payment.id, "forged") }),
    ).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
    expect((await bookingByRef(r.bookingRef)).bookingStatus).toBe("RESERVED");
  });

  it("sends an amount mismatch to NEEDS_REVIEW and never confirms it (T-12)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId, { amountPaise: 100 });
    const result = await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: sign(order.razorpayOrderId, payment.id) });
    expect(result.bookingStatus).toBe("NEEDS_REVIEW");
    const [p] = await h.ctx.db.select().from(payments);
    expect(p).toMatchObject({ status: "PENDING", errorCode: "AMOUNT_MISMATCH" });
  });

  it("sends a currency mismatch to NEEDS_REVIEW (T-13)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId, { currency: "USD" });
    const result = await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: sign(order.razorpayOrderId, payment.id) });
    expect(result.bookingStatus).toBe("NEEDS_REVIEW");
  });

  it("keeps the booking held when Razorpay is unreachable, then reconciliation confirms it (T-11)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    h.gateway.failFetch = true;
    const result = await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: sign(order.razorpayOrderId, payment.id) });
    expect(result).toMatchObject({ processing: true, paymentStatus: "PENDING" });
    const held = await bookingByRef(r.bookingRef);
    expect(held.holdExtended).toBe(true);

    h.gateway.failFetch = false;
    h.clock.now = new Date(h.clock.now.getTime() + 10 * 60_000);
    expect(await reconcilePayments(h.ctx)).toEqual({ checked: 1, confirmed: 1 });
    expect((await bookingByRef(r.bookingRef)).bookingStatus).toBe("CONFIRMED");
  });

  it("records a failed attempt and still allows a retry within the hold (T-5)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const failed = h.gateway.pay(order.razorpayOrderId, { status: "failed", errorCode: "BAD_REQUEST_ERROR" });
    await processWebhook(h.ctx, webhook("payment.failed", failed));
    expect(await bookingByRef(r.bookingRef)).toMatchObject({ bookingStatus: "RESERVED", paymentStatus: "FAILED" });

    const ok = h.gateway.pay(order.razorpayOrderId);
    await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: ok.id, razorpaySignature: sign(order.razorpayOrderId, ok.id) });
    expect(await bookingByRef(r.bookingRef)).toMatchObject({ bookingStatus: "CONFIRMED", paymentStatus: "SUCCESS" });
  });
});

describe("webhooks", () => {
  it("confirms a booking when the browser closed after paying (Case 1 / T-1)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    const result = await processWebhook(h.ctx, webhook("payment.captured", payment));
    expect(result).toMatchObject({ duplicate: false, result: "CONFIRMED" });
    expect((await bookingByRef(r.bookingRef)).bookingStatus).toBe("CONFIRMED");
  });

  it("processes a duplicate event only once (T-8)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    const event = webhook("payment.captured", payment);
    await processWebhook(h.ctx, event);
    const again = await processWebhook(h.ctx, event);
    expect(again.duplicate).toBe(true);
    expect(await h.ctx.db.select().from(webhookEvents)).toHaveLength(1);
  });

  it("keeps SUCCESS when a stale 'failed' event arrives after 'captured' (T-9)", async () => {
    const r = await reserved();
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    await processWebhook(h.ctx, webhook("payment.captured", payment));
    await processWebhook(h.ctx, webhook("payment.failed", { ...payment, status: "failed" }));
    const [p] = await h.ctx.db.select().from(payments);
    expect(p.status).toBe("SUCCESS");
    expect((await bookingByRef(r.bookingRef)).bookingStatus).toBe("CONFIRMED");
  });

  it("rejects an invalid webhook signature without recording the event (T-14)", async () => {
    const event = webhook("payment.captured", { id: "pay_x", orderId: "order_x", amountPaise: 1, currency: "INR", status: "captured" });
    await expect(processWebhook(h.ctx, { ...event, signature: "bad" })).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
    expect(await h.ctx.db.select().from(webhookEvents)).toHaveLength(0);
  });
});

describe("late payments (T-16)", () => {
  it("confirms a payment captured after hold expiry when capacity remains", async () => {
    const r = await reserved(1);
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);
    h.clock.now = new Date(h.clock.now.getTime() + 20 * 60_000);
    await processWebhook(h.ctx, webhook("payment.captured", payment));
    expect((await bookingByRef(r.bookingRef)).bookingStatus).toBe("CONFIRMED");
  });

  it("sends a late payment to NEEDS_REVIEW when the slot was taken meanwhile", async () => {
    const first = await reserved(1);
    const order = await ensureOrder(h.ctx, first.bookingRef, first.accessToken);
    const payment = h.gateway.pay(order.razorpayOrderId);

    h.clock.now = new Date(h.clock.now.getTime() + 20 * 60_000);
    const second = await createReservation(h.ctx, reservationInput(first.slot.id));
    expect(second.bookingRef).not.toBe(first.bookingRef);

    await processWebhook(h.ctx, webhook("payment.captured", payment));
    expect((await bookingByRef(first.bookingRef)).bookingStatus).toBe("NEEDS_REVIEW");
  });
});
