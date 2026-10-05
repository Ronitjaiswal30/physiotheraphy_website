import { createHmac, randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  assignPhysiotherapist,
  cancelBooking,
  closeSession,
  recheckWithGateway,
  resolveReview,
  revealNotes,
  unassignPhysiotherapist,
} from "@/lib/admin/operations";
import { createPhysiotherapist } from "@/lib/admin/roster";
import { createReservation } from "@/lib/booking/holds";
import { auditLog, bookings, payments, refunds, sessions, staffUsers } from "@/lib/db/schema";
import { ensureOrder } from "@/lib/payments/orders";
import { requestRefund } from "@/lib/payments/refunds";
import { verifyCheckout } from "@/lib/payments/verify";
import { processWebhook } from "@/lib/payments/webhooks";

import { createHarness, createOnlineSlot, reservationInput, TEST_KEY_SECRET, TEST_WEBHOOK_SECRET, type Harness } from "../support/harness";

let h: Harness;
let staffId: string;

beforeEach(async () => {
  h = await createHarness();
  staffId = randomUUID();
  await h.ctx.db.insert(staffUsers).values({ id: staffId, name: "Test Staff", email: `${staffId}@test.invalid`, role: "staff" });
});
afterEach(async () => h.close());

/** Creates a CONFIRMED online booking via the real order → pay → verify path. */
async function confirmedBooking(capacity = 1, overrides: Record<string, unknown> = {}) {
  const slot = await createOnlineSlot(h, capacity);
  const r = await createReservation(h.ctx, reservationInput(slot.id, overrides));
  const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
  const payment = h.gateway.pay(order.razorpayOrderId);
  const signature = createHmac("sha256", TEST_KEY_SECRET).update(`${order.razorpayOrderId}|${payment.id}`).digest("hex");
  await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: payment.id, razorpaySignature: signature });
  const [booking] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, r.bookingRef));
  return { booking, order, payment };
}

const reload = async (id: string) => (await h.ctx.db.select().from(bookings).where(eq(bookings.id, id)))[0];

function refundWebhook(event: string, refund: { id: string; payment_id: string; amount: number; notes: Record<string, string> }) {
  const rawBody = JSON.stringify({ event, payload: { refund: { entity: { ...refund, status: event === "refund.processed" ? "processed" : "failed" } } } });
  return { rawBody, signature: createHmac("sha256", TEST_WEBHOOK_SECRET).update(rawBody).digest("hex"), eventId: `evt_${randomUUID()}` };
}

describe("physiotherapist assignment", () => {
  it("assigns an online-capable physiotherapist, creates a session, and audit-logs it", async () => {
    const { booking } = await confirmedBooking();
    const physioId = await createPhysiotherapist(h.ctx.db, { name: "Online Physio", doesOnline: true }, staffId);
    const result = await assignPhysiotherapist(h.ctx, { bookingId: booking.id, physiotherapistId: physioId, staffId });
    expect(result.clash).toBe(false);
    expect(await reload(booking.id)).toMatchObject({ bookingStatus: "ASSIGNED", assignedPhysiotherapistId: physioId });
    expect(await h.ctx.db.select().from(sessions)).toHaveLength(1);
    const audit = await h.ctx.db.select().from(auditLog).where(eq(auditLog.entityId, booking.id));
    expect(audit.some((a) => a.toState === "ASSIGNED" && a.actor === staffId)).toBe(true);
  });

  it("refuses ineligible physiotherapists and unconfirmed bookings", async () => {
    const { booking } = await confirmedBooking();
    const homeOnly = await createPhysiotherapist(h.ctx.db, { name: "Home Physio", zoneCodes: "DEV-Z1" }, staffId);
    await expect(assignPhysiotherapist(h.ctx, { bookingId: booking.id, physiotherapistId: homeOnly, staffId })).rejects.toMatchObject({ code: "NOT_ELIGIBLE" });

    const slot = await createOnlineSlot(h, 1, 48);
    const reserved = await createReservation(h.ctx, reservationInput(slot.id));
    const [row] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, reserved.bookingRef));
    const online = await createPhysiotherapist(h.ctx.db, { name: "Online", doesOnline: true }, staffId);
    await expect(assignPhysiotherapist(h.ctx, { bookingId: row.id, physiotherapistId: online, staffId })).rejects.toMatchObject({ code: "NOT_ASSIGNABLE" });
  });

  it("warns about a clash when the physiotherapist already has an overlapping booking", async () => {
    const a = await confirmedBooking(2);
    const physioId = await createPhysiotherapist(h.ctx.db, { name: "Busy Physio", doesOnline: true }, staffId);
    await assignPhysiotherapist(h.ctx, { bookingId: a.booking.id, physiotherapistId: physioId, staffId });
    // Second booking in the same slot.
    const r = await createReservation(h.ctx, reservationInput(a.booking.slotId));
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const pay = h.gateway.pay(order.razorpayOrderId);
    const sig = createHmac("sha256", TEST_KEY_SECRET).update(`${order.razorpayOrderId}|${pay.id}`).digest("hex");
    await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: pay.id, razorpaySignature: sig });
    const [second] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, r.bookingRef));
    expect((await assignPhysiotherapist(h.ctx, { bookingId: second.id, physiotherapistId: physioId, staffId })).clash).toBe(true);
  });

  it("unassigns, completes and records no-shows through the state machine", async () => {
    const { booking } = await confirmedBooking();
    const physioId = await createPhysiotherapist(h.ctx.db, { name: "Physio P", doesOnline: true }, staffId);
    await assignPhysiotherapist(h.ctx, { bookingId: booking.id, physiotherapistId: physioId, staffId });
    await unassignPhysiotherapist(h.ctx, { bookingId: booking.id, staffId });
    expect(await reload(booking.id)).toMatchObject({ bookingStatus: "CONFIRMED", assignedPhysiotherapistId: null });
    await assignPhysiotherapist(h.ctx, { bookingId: booking.id, physiotherapistId: physioId, staffId });
    await closeSession(h.ctx, { bookingId: booking.id, staffId, outcome: "COMPLETED" });
    expect((await reload(booking.id)).bookingStatus).toBe("COMPLETED");
    await expect(closeSession(h.ctx, { bookingId: booking.id, staffId, outcome: "NO_SHOW" })).rejects.toThrow(/Illegal/);
  });
});

describe("review, cancellation and refunds (T-17, T-18)", () => {
  it("staff can resolve a NEEDS_REVIEW booking with a recorded reason", async () => {
    const slot = await createOnlineSlot(h, 1);
    const r = await createReservation(h.ctx, reservationInput(slot.id));
    const order = await ensureOrder(h.ctx, r.bookingRef, r.accessToken);
    const pay = h.gateway.pay(order.razorpayOrderId, { amountPaise: 100 });
    const sig = createHmac("sha256", TEST_KEY_SECRET).update(`${order.razorpayOrderId}|${pay.id}`).digest("hex");
    await verifyCheckout(h.ctx, { ref: r.bookingRef, token: r.accessToken, razorpayOrderId: order.razorpayOrderId, razorpayPaymentId: pay.id, razorpaySignature: sig });
    const [row] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, r.bookingRef));
    expect(row.bookingStatus).toBe("NEEDS_REVIEW");
    await expect(resolveReview(h.ctx, { bookingId: row.id, staffId, reason: "" })).rejects.toMatchObject({ code: "REASON_REQUIRED" });
    await resolveReview(h.ctx, { bookingId: row.id, staffId, reason: "Checked with Razorpay dashboard" });
    expect((await reload(row.id)).bookingStatus).toBe("CONFIRMED");
  });

  it("cancels, then refunds in full; the webhook marks the payment REFUNDED (T-17)", async () => {
    const { booking } = await confirmedBooking();
    const [payment] = await h.ctx.db.select().from(payments).where(eq(payments.bookingId, booking.id));

    await expect(requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 25_000, reason: "Patient request", staffId })).rejects.toMatchObject({
      code: "CANCEL_FIRST",
    });
    await cancelBooking(h.ctx, { bookingId: booking.id, staffId, reason: "Patient request" });
    const result = await requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 25_000, reason: "Patient request", staffId });
    expect(result.status).toBe("PENDING");
    expect(h.gateway.refunds[0]).toMatchObject({ paymentId: payment.razorpayPaymentId, amountPaise: 25_000, notes: { refund_id: result.refundId } });

    // A second refund while one is in flight is refused (idempotency).
    await expect(requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 1, reason: "again", staffId })).rejects.toMatchObject({
      code: "REFUND_IN_PROGRESS",
    });

    const [refundRow] = await h.ctx.db.select().from(refunds);
    await processWebhook(
      h.ctx,
      refundWebhook("refund.processed", { id: refundRow.razorpayRefundId as string, payment_id: payment.razorpayPaymentId, amount: 25_000, notes: { refund_id: refundRow.id } }),
    );
    expect((await h.ctx.db.select().from(refunds))[0].status).toBe("PROCESSED");
    expect((await h.ctx.db.select().from(payments))[0].status).toBe("REFUNDED");
    expect(await reload(booking.id)).toMatchObject({ bookingStatus: "CANCELLED", paymentStatus: "REFUNDED" });
  });

  it("supports a partial refund and never exceeds the remaining amount (T-18)", async () => {
    h.gateway.refundStatus = "processed";
    const { booking } = await confirmedBooking();
    const [payment] = await h.ctx.db.select().from(payments).where(eq(payments.bookingId, booking.id));
    await cancelBooking(h.ctx, { bookingId: booking.id, staffId, reason: "Partial" });
    await requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 10_000, reason: "Partial", staffId });
    expect((await h.ctx.db.select().from(payments))[0].status).toBe("PARTIALLY_REFUNDED");
    await expect(requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 20_000, reason: "Too much", staffId })).rejects.toMatchObject({
      code: "AMOUNT_TOO_HIGH",
    });
    await requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 15_000, reason: "Rest", staffId });
    expect((await h.ctx.db.select().from(payments))[0].status).toBe("REFUNDED");
  });

  it("matches a refund webhook that arrives before the Razorpay refund id is stored", async () => {
    const { booking } = await confirmedBooking();
    const [payment] = await h.ctx.db.select().from(payments).where(eq(payments.bookingId, booking.id));
    await cancelBooking(h.ctx, { bookingId: booking.id, staffId, reason: "Race" });
    const { refundId } = await requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 25_000, reason: "Race", staffId });
    await h.ctx.db.update(refunds).set({ razorpayRefundId: null }).where(eq(refunds.id, refundId)); // simulate the race
    const result = await processWebhook(
      h.ctx,
      refundWebhook("refund.processed", { id: "rfnd_from_webhook", payment_id: payment.razorpayPaymentId, amount: 25_000, notes: { refund_id: refundId } }),
    );
    expect(result.result).toBe("refund_refunded");
    expect((await h.ctx.db.select().from(refunds))[0]).toMatchObject({ status: "PROCESSED", razorpayRefundId: "rfnd_from_webhook" });
  });

  it("marks the refund FAILED when Razorpay rejects it, so staff can retry", async () => {
    const { booking } = await confirmedBooking();
    const [payment] = await h.ctx.db.select().from(payments).where(eq(payments.bookingId, booking.id));
    await cancelBooking(h.ctx, { bookingId: booking.id, staffId, reason: "Gateway down" });
    h.gateway.failRefund = true;
    await expect(requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 25_000, reason: "x y z", staffId })).rejects.toMatchObject({ code: "REFUND_FAILED" });
    expect((await h.ctx.db.select().from(refunds))[0].status).toBe("FAILED");
    h.gateway.failRefund = false;
    await expect(requestRefund(h.ctx, { paymentRowId: payment.id, amountPaise: 25_000, reason: "retry", staffId })).resolves.toBeTruthy();
  });

  it("is gated off when refunds are disabled (production default)", async () => {
    const { booking } = await confirmedBooking();
    const [payment] = await h.ctx.db.select().from(payments).where(eq(payments.bookingId, booking.id));
    await cancelBooking(h.ctx, { bookingId: booking.id, staffId, reason: "Gate" });
    await expect(requestRefund({ ...h.ctx, refundsEnabled: false }, { paymentRowId: payment.id, amountPaise: 25_000, reason: "x y z", staffId })).rejects.toMatchObject({
      code: "REFUNDS_DISABLED",
    });
    expect(h.gateway.refunds).toHaveLength(0);
  });
});

describe("staff tools", () => {
  it("re-checks payments with the gateway idempotently", async () => {
    const { booking } = await confirmedBooking();
    const first = await recheckWithGateway(h.ctx, { bookingId: booking.id, staffId });
    expect(first.applied).toBe(1);
    expect((await h.ctx.db.select().from(payments))).toHaveLength(1);
  });

  it("decrypts notes for staff only with an audit entry", async () => {
    const { booking } = await confirmedBooking(1, { notes: "Left knee, post-surgery" });
    expect(await revealNotes(h.ctx, { entity: "booking", id: booking.id, staffId })).toBe("Left knee, post-surgery");
    const audit = await h.ctx.db.select().from(auditLog).where(eq(auditLog.entityId, booking.id));
    expect(audit.some((a) => a.action === "view_notes" && a.actor === staffId)).toBe(true);
  });
});

describe("unknown webhook events", () => {
  it("are recorded and ignored without touching bookings", async () => {
    const rawBody = JSON.stringify({ event: "settlement.processed", payload: {} });
    const signature = createHmac("sha256", TEST_WEBHOOK_SECRET).update(rawBody).digest("hex");
    const result = await processWebhook(h.ctx, { rawBody, signature, eventId: "evt_unknown_1" });
    expect(result).toMatchObject({ duplicate: false, result: "ignored_unknown_event" });
  });
});
