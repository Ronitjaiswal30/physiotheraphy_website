import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { generateSlots, listAvailableSlots } from "@/lib/booking/availability";
import { expireLapsedHolds } from "@/lib/booking/expire";
import { createReservation, extendHold, MAX_ACTIVE_HOLDS_PER_PHONE } from "@/lib/booking/holds";
import { createLead } from "@/lib/booking/leads";
import { checkServiceability } from "@/lib/booking/serviceability";
import { toIstDate } from "@/lib/booking/time";
import { auditLog, bookings, leads, slots } from "@/lib/db/schema";
import { decryptNotes } from "@/lib/security/crypto";

import {
  createDevServiceArea,
  createHarness,
  createOnlineSlot,
  createOnlineTemplate,
  reservationInput,
  TEST_NOTES_KEY,
  type Harness,
} from "../support/harness";

let h: Harness;
beforeEach(async () => {
  h = await createHarness();
});
afterEach(async () => h.close());

describe("serviceability", () => {
  it("maps a PIN code to its zone, and hides development fixtures in production", async () => {
    await createDevServiceArea(h);
    expect(await checkServiceability(h.ctx, h.ctx.db, "999991")).toMatchObject({ serviceable: true, zoneCode: "DEV-Z1" });
    expect(await checkServiceability(h.ctx, h.ctx.db, "110001")).toEqual({ serviceable: false, pincode: "110001" });
    expect(await checkServiceability({ appEnv: "production" }, h.ctx.db, "999991")).toEqual({ serviceable: false, pincode: "999991" });
  });
});

describe("availability", () => {
  it("generates slots from templates idempotently and never publishes dev slots in production", async () => {
    await createOnlineTemplate(h, 1); // Mondays 10:00–12:00, 30 min, capacity 2
    const first = await generateSlots(h.ctx, h.ctx.db, 8);
    const second = await generateSlots(h.ctx, h.ctx.db, 8);
    expect(first.created).toBeGreaterThan(0);
    expect(second.created).toBe(0);

    const date = toIstDate(h.clock.now); // Monday
    const devView = await listAvailableSlots(h.ctx, h.ctx.db, { serviceType: "ONLINE", zoneCode: null, date });
    expect(devView).toHaveLength(4);
    expect(devView[0].remaining).toBe(2);

    const prodView = await listAvailableSlots({ ...h.ctx, appEnv: "production" }, h.ctx.db, { serviceType: "ONLINE", zoneCode: null, date });
    expect(prodView).toEqual([]);
    expect(await generateSlots({ ...h.ctx, appEnv: "production" }, h.ctx.db, 8)).toEqual({ created: 0 });
  });
});

describe("reservations (slot holds)", () => {
  it("creates a RESERVED booking with a 15-minute hold and a server-side price", async () => {
    const slot = await createOnlineSlot(h);
    const result = await createReservation(h.ctx, reservationInput(slot.id, { notes: "Neck stiffness" }));
    expect(result.finalAmountPaise).toBe(25_000);
    expect(result.holdExpiresAt.getTime() - h.clock.now.getTime()).toBe(15 * 60_000);

    const [row] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, result.bookingRef));
    expect(row.bookingStatus).toBe("RESERVED");
    expect(row.paymentStatus).toBeNull();
    expect(row.accessTokenHash).not.toContain(result.accessToken);
    expect(decryptNotes(row.notesEncrypted as Buffer, TEST_NOTES_KEY)).toBe("Neck stiffness");
    const audit = await h.ctx.db.select().from(auditLog).where(eq(auditLog.entityId, row.id));
    expect(audit.map((a) => a.action)).toEqual(["create"]);
  });

  it("is idempotent: the same key returns the same booking and token (T-10)", async () => {
    const slot = await createOnlineSlot(h, 3);
    const input = reservationInput(slot.id);
    const a = await createReservation(h.ctx, input);
    const b = await createReservation(h.ctx, input);
    expect(b).toMatchObject({ bookingRef: a.bookingRef, accessToken: a.accessToken, reused: true });
    expect(await h.ctx.db.select().from(bookings)).toHaveLength(1);
  });

  it("never exceeds capacity under 20 simultaneous attempts (T-3)", async () => {
    const slot = await createOnlineSlot(h, 3);
    const attempts = await Promise.allSettled(Array.from({ length: 20 }, () => createReservation(h.ctx, reservationInput(slot.id))));
    const ok = attempts.filter((a) => a.status === "fulfilled");
    const rejected = attempts.filter((a) => a.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(3);
    expect(rejected.every((r) => r.reason.code === "SLOT_UNAVAILABLE")).toBe(true);
  });

  it("frees capacity as soon as a hold lapses, and the cron marks it EXPIRED (T-6)", async () => {
    const slot = await createOnlineSlot(h, 1);
    await createReservation(h.ctx, reservationInput(slot.id));
    await expect(createReservation(h.ctx, reservationInput(slot.id))).rejects.toMatchObject({ code: "SLOT_UNAVAILABLE" });

    h.clock.now = new Date(h.clock.now.getTime() + 16 * 60_000);
    await expect(createReservation(h.ctx, reservationInput(slot.id))).resolves.toBeTruthy();
    expect(await expireLapsedHolds(h.ctx)).toEqual({ expired: 1 });
    const statuses = (await h.ctx.db.select().from(bookings)).map((b) => b.bookingStatus).sort();
    expect(statuses).toEqual(["EXPIRED", "RESERVED"]);
  });

  it("limits active holds per phone (T-26)", async () => {
    const slot = await createOnlineSlot(h, 10);
    const phone = "+919812345678";
    for (let i = 0; i < MAX_ACTIVE_HOLDS_PER_PHONE; i++) {
      await createReservation(h.ctx, reservationInput(slot.id, { patient: { name: "P", phone, relation: "SELF" } }));
    }
    await expect(createReservation(h.ctx, reservationInput(slot.id, { patient: { name: "P", phone, relation: "SELF" } }))).rejects.toMatchObject({
      code: "TOO_MANY_HOLDS",
    });
  });

  it("rejects closed, past and wrong-service slots (T-2)", async () => {
    const past = await createOnlineSlot(h, 1, -1);
    await expect(createReservation(h.ctx, reservationInput(past.id))).rejects.toMatchObject({ code: "SLOT_UNAVAILABLE" });
    const closed = await createOnlineSlot(h, 1, 30);
    await h.ctx.db.update(slots).set({ status: "CLOSED" }).where(eq(slots.id, closed.id));
    await expect(createReservation(h.ctx, reservationInput(closed.id))).rejects.toMatchObject({ code: "SLOT_UNAVAILABLE" });
  });

  it("does not let development slots be booked in production", async () => {
    const slot = await createOnlineSlot(h, 1, 24, true);
    // mode "live" isolates the dev-fixture filter from the TEST-mode production guard.
    await expect(createReservation({ ...h.ctx, appEnv: "production", mode: "live" }, reservationInput(slot.id))).rejects.toMatchObject({
      code: "SLOT_UNAVAILABLE",
    });
  });

  it("refuses home checkout while the home price matrix is unconfirmed", async () => {
    await createDevServiceArea(h);
    const startsAt = new Date(h.clock.now.getTime() + 24 * 3_600_000);
    const [slot] = await h.ctx.db
      .insert(slots)
      .values({ serviceType: "HOME", zoneCode: "DEV-Z1", startsAt, endsAt: new Date(startsAt.getTime() + 3_600_000), capacity: 1, isDevFixture: true })
      .returning();
    await expect(
      createReservation(
        h.ctx,
        reservationInput(slot.id, { serviceType: "HOME", conditionSlug: "knee-pain", pincode: "999991", address: "Dev address" }),
      ),
    ).rejects.toMatchObject({ code: "HOME_CHECKOUT_DISABLED" });
    expect(await h.ctx.db.select().from(bookings)).toHaveLength(0);
  });
});

describe("hold extension — \"Need more time?\" (WCAG 2.2.1)", () => {
  const minutes = (n: number) => n * 60_000;

  it("extends once in the final minutes, audit-logs it, and refuses a second extension", async () => {
    const slot = await createOnlineSlot(h);
    const r = await createReservation(h.ctx, reservationInput(slot.id));
    h.clock.now = new Date(r.holdExpiresAt.getTime() - minutes(3));

    const { holdExpiresAt } = await extendHold(h.ctx, r.bookingRef, r.accessToken);
    expect(holdExpiresAt.getTime()).toBe(h.clock.now.getTime() + minutes(h.ctx.holdMinutes));
    const [row] = await h.ctx.db.select().from(bookings).where(eq(bookings.bookingRef, r.bookingRef));
    expect(row).toMatchObject({ bookingStatus: "RESERVED", holdExtended: true });
    const audit = await h.ctx.db.select().from(auditLog).where(eq(auditLog.entityId, row.id));
    expect(audit.some((a) => a.action === "hold_extended" && a.actor === "patient")).toBe(true);

    h.clock.now = new Date(holdExpiresAt.getTime() - minutes(1));
    await expect(extendHold(h.ctx, r.bookingRef, r.accessToken)).rejects.toMatchObject({ code: "HOLD_ALREADY_EXTENDED" });
  });

  it("refuses early, expired and unauthorised requests", async () => {
    const slot = await createOnlineSlot(h);
    const r = await createReservation(h.ctx, reservationInput(slot.id));
    await expect(extendHold(h.ctx, r.bookingRef, r.accessToken)).rejects.toMatchObject({ code: "HOLD_EXTENSION_TOO_EARLY" });
    await expect(extendHold(h.ctx, r.bookingRef, "wrong-token")).rejects.toMatchObject({ status: 404 });
    h.clock.now = new Date(r.holdExpiresAt.getTime() + 1);
    await expect(extendHold(h.ctx, r.bookingRef, r.accessToken)).rejects.toMatchObject({ code: "HOLD_EXPIRED" });
  });

  it("allows only one of two concurrent extension requests", async () => {
    const slot = await createOnlineSlot(h);
    const r = await createReservation(h.ctx, reservationInput(slot.id));
    h.clock.now = new Date(r.holdExpiresAt.getTime() - minutes(2));
    const results = await Promise.allSettled([extendHold(h.ctx, r.bookingRef, r.accessToken), extendHold(h.ctx, r.bookingRef, r.accessToken)]);
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });
});

describe("home interim flow — call-back leads (T-23)", () => {
  const base = { serviceType: "HOME" as const, name: "Caregiver", phone: "+919811111111", consent: true, consentVersion: "test" };

  it("creates a HOME_REQUEST lead for a serviceable PIN code without touching capacity", async () => {
    await createDevServiceArea(h);
    const lead = await createLead(h.ctx, { ...base, pincode: "999991", conditionSlug: "stroke-rehabilitation", preferredWindow: "MORNING", notes: "Mother, 72" });
    expect(lead.kind).toBe("HOME_REQUEST");
    const [row] = await h.ctx.db.select().from(leads);
    expect(row).toMatchObject({ status: "NEW", kind: "HOME_REQUEST", conditionSlug: "stroke-rehabilitation" });
    expect(row.notesEncrypted).not.toBeNull();
    expect(await h.ctx.db.select().from(bookings)).toHaveLength(0);
  });

  it("classifies an unserved PIN code as UNSERVED_AREA regardless of what the client claims", async () => {
    const lead = await createLead(h.ctx, { ...base, pincode: "560001" });
    expect(lead.kind).toBe("UNSERVED_AREA");
  });

  it("requires consent", async () => {
    await expect(createLead(h.ctx, { ...base, pincode: "560001", consent: false })).rejects.toMatchObject({ code: "CONSENT_REQUIRED" });
  });
});

describe("production safety", () => {
  it("refuses to create paid bookings on production while payments are TEST-mode only", async () => {
    const slot = await createOnlineSlot(h, 1, 24, false); // a non-fixture slot, as if CORE had published it
    await expect(createReservation({ ...h.ctx, appEnv: "production" }, reservationInput(slot.id))).rejects.toMatchObject({
      code: "CHECKOUT_UNAVAILABLE",
    });
  });
});
