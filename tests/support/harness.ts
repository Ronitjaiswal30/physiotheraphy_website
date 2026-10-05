/**
 * Integration-test harness: in-memory PGlite (real Postgres 17 in WASM) with the
 * real migrations, the real pricing seed, development fixtures, a controllable
 * clock and a fake payment gateway. No network, no Docker.
 */
import { randomUUID } from "node:crypto";

import type { DomainContext } from "@/lib/booking/context";
import { createDb, migrateDb, type DbHandle } from "@/lib/db/core";
import { availabilityTemplates, serviceAreas, slots } from "@/lib/db/schema";
import type { GatewayOrder, GatewayPayment, GatewayRefund, PaymentGateway } from "@/lib/payments/gateway";
import { seedReferenceData } from "@/lib/db/seed";

export const TEST_KEY_ID = "rzp_test_harness";
export const TEST_KEY_SECRET = "harness_key_secret_value";
export const TEST_WEBHOOK_SECRET = "harness_webhook_secret_value";
export const TEST_PEPPER = "test-pepper-test-pepper-test-pepper-0000";
export const TEST_NOTES_KEY = Buffer.alloc(32, 7).toString("base64");

export class FakeGateway implements PaymentGateway {
  orders = new Map<string, GatewayOrder>();
  payments = new Map<string, GatewayPayment>();
  failFetch = false;
  failRefund = false;
  refundStatus: GatewayRefund["status"] = "pending";
  refunds: { paymentId: string; amountPaise: number; notes: Record<string, string> }[] = [];
  private n = 0;

  async createRefund(params: { paymentId: string; amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<GatewayRefund> {
    if (this.failRefund) throw new Error("refund rejected");
    this.refunds.push({ paymentId: params.paymentId, amountPaise: params.amountPaise, notes: params.notes });
    return { id: `rfnd_fake_${++this.n}`, paymentId: params.paymentId, amountPaise: params.amountPaise, status: this.refundStatus };
  }

  async createOrder(params: { amountPaise: number; currency: "INR"; receipt: string }): Promise<GatewayOrder> {
    const order = { id: `order_fake_${++this.n}`, amountPaise: params.amountPaise, currency: params.currency, receipt: params.receipt, status: "created" };
    this.orders.set(order.id, order);
    return order;
  }
  async fetchPayment(id: string): Promise<GatewayPayment> {
    if (this.failFetch) throw new Error("gateway unavailable");
    const p = this.payments.get(id);
    if (!p) throw new Error("payment not found");
    return p;
  }
  async fetchOrderPayments(orderId: string): Promise<GatewayPayment[]> {
    if (this.failFetch) throw new Error("gateway unavailable");
    return [...this.payments.values()].filter((p) => p.orderId === orderId);
  }
  /** Simulates the patient paying in Razorpay Checkout. */
  pay(orderId: string, overrides: Partial<GatewayPayment> = {}): GatewayPayment {
    const order = this.orders.get(orderId);
    if (!order) throw new Error("unknown order");
    const payment: GatewayPayment = {
      id: `pay_fake_${++this.n}`,
      orderId,
      amountPaise: order.amountPaise,
      currency: "INR",
      status: "captured",
      method: "upi",
      errorCode: null,
      errorDescription: null,
      ...overrides,
    };
    this.payments.set(payment.id, payment);
    return payment;
  }
}

export interface Harness {
  handle: DbHandle;
  ctx: DomainContext;
  gateway: FakeGateway;
  clock: { now: Date };
  close: () => Promise<void>;
}

export async function createHarness(options: { appEnv?: DomainContext["appEnv"] } = {}): Promise<Harness> {
  const handle = await createDb("pglite://memory");
  await migrateDb(handle);
  await seedReferenceData(handle.db);
  const gateway = new FakeGateway();
  const clock = { now: new Date("2030-01-07T03:30:00.000Z") }; // Monday 09:00 IST
  const ctx: DomainContext = {
    db: handle.db,
    appEnv: options.appEnv ?? "development",
    mode: "test",
    bookingTokenPepper: TEST_PEPPER,
    notesKey: TEST_NOTES_KEY,
    holdMinutes: 15,
    now: () => clock.now,
    gateway,
    razorpayKeyId: TEST_KEY_ID,
    razorpayKeySecret: TEST_KEY_SECRET,
    razorpayWebhookSecret: TEST_WEBHOOK_SECRET,
    refundsEnabled: true,
  };
  return { handle, ctx, gateway, clock, close: () => handle.close() };
}

/** Creates one OPEN online slot starting `hoursAhead` after the harness clock. */
export async function createOnlineSlot(h: Harness, capacity = 1, hoursAhead = 24, isDevFixture = true) {
  const startsAt = new Date(h.clock.now.getTime() + hoursAhead * 3_600_000);
  const [slot] = await h.ctx.db
    .insert(slots)
    .values({ serviceType: "ONLINE", zoneCode: null, startsAt, endsAt: new Date(startsAt.getTime() + 1_800_000), capacity, isDevFixture })
    .returning();
  return slot;
}

export async function createDevServiceArea(h: Harness, pincode = "999991", zoneCode = "DEV-Z1") {
  await h.ctx.db.insert(serviceAreas).values({ pincode, zoneCode, zoneName: "DEV ONLY — test zone", isDevFixture: true });
}

export async function createOnlineTemplate(h: Harness, weekday: number, isDevFixture = true) {
  await h.ctx.db.insert(availabilityTemplates).values({
    serviceType: "ONLINE",
    zoneCode: null,
    weekday,
    startTime: "10:00",
    endTime: "12:00",
    slotMinutes: 30,
    capacity: 2,
    isDevFixture,
  });
}

export function reservationInput(slotId: string, overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: randomUUID(),
    serviceType: "ONLINE" as const,
    slotId,
    patient: { name: "Test Patient", phone: `+9198${Math.floor(10_000_000 + Math.random() * 89_999_999)}`, relation: "SELF" as const },
    consentVersion: "test",
    ...overrides,
  };
}
