import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { addBlackout, createTemplate, removeBlackout, setTemplateActive } from "@/lib/admin/availability";
import { listAvailableSlots } from "@/lib/booking/availability";
import { createReservation } from "@/lib/booking/holds";
import { addDays, toIstDate } from "@/lib/booking/time";
import { auditLog, slots, staffUsers } from "@/lib/db/schema";

import { createDevServiceArea, createHarness, reservationInput, type Harness } from "../support/harness";

let h: Harness;
let staffId: string;

beforeEach(async () => {
  h = await createHarness();
  staffId = randomUUID();
  await h.ctx.db.insert(staffUsers).values({ id: staffId, name: "Test Staff", email: `${staffId}@test.invalid`, role: "staff" });
});
afterEach(async () => h.close());

// Harness clock: Monday 2030-01-07 09:00 IST.
const tomorrow = () => addDays(toIstDate(h.clock.now), 1); // Tuesday
const onlineTuesday = { serviceType: "ONLINE" as const, weekday: 2, startTime: "10:00", endTime: "12:00", slotMinutes: 30, capacity: 2 };
const open = (date: string) => listAvailableSlots(h.ctx, h.ctx.db, { serviceType: "ONLINE", zoneCode: null, date });

describe("availability templates", () => {
  it("publishes slots immediately and audit-logs the change", async () => {
    const { id, createdSlots } = await createTemplate(h.ctx, onlineTuesday, staffId);
    expect(createdSlots).toBe(4 * 3); // 4 half-hour slots × 3 Tuesdays in 21 days
    expect(await open(tomorrow())).toHaveLength(4);
    const audit = await h.ctx.db.select().from(auditLog).where(eq(auditLog.entityId, id));
    expect(audit).toMatchObject([{ actor: staffId, entity: "availability_template", action: "create" }]);
  });

  it("rejects invalid hours and zones", async () => {
    await expect(createTemplate(h.ctx, { ...onlineTuesday, endTime: "09:00" }, staffId)).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(createTemplate(h.ctx, { ...onlineTuesday, serviceType: "HOME" }, staffId)).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(createTemplate(h.ctx, { ...onlineTuesday, serviceType: "HOME", zoneCode: "NOPE" }, staffId)).rejects.toMatchObject({ code: "UNKNOWN_ZONE" });
    await expect(createTemplate(h.ctx, { ...onlineTuesday, zoneCode: "DEV-Z1" }, staffId)).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
  });

  it("accepts a home template only for a known zone, and never a dev zone in production", async () => {
    await createDevServiceArea(h);
    const home = { ...onlineTuesday, serviceType: "HOME" as const, zoneCode: "DEV-Z1" };
    await expect(createTemplate(h.ctx, home, staffId)).resolves.toMatchObject({ createdSlots: 12 });
    await expect(createTemplate({ ...h.ctx, appEnv: "production" }, home, staffId)).rejects.toMatchObject({ code: "UNKNOWN_ZONE" });
  });

  it("pausing closes future slots but keeps existing bookings; re-activating reopens them", async () => {
    const { id } = await createTemplate(h.ctx, onlineTuesday, staffId);
    const [first] = await open(tomorrow());
    await createReservation(h.ctx, reservationInput(first.id));

    const paused = await setTemplateActive(h.ctx, id, false, staffId);
    expect(paused).toMatchObject({ closedSlots: 12, affectedBookings: 1 });
    expect(await open(tomorrow())).toHaveLength(0);

    const resumed = await setTemplateActive(h.ctx, id, true, staffId);
    expect(resumed.createdSlots).toBe(12);
    expect(await open(tomorrow())).toHaveLength(4); // first slot has capacity 2, one held
  });
});

describe("blackout dates", () => {
  it("closes the day's slots, and removing it reopens them", async () => {
    await createTemplate(h.ctx, onlineTuesday, staffId);
    const day = tomorrow();
    const added = await addBlackout(h.ctx, { date: day, reason: "Holiday" }, staffId);
    expect(added).toMatchObject({ closedSlots: 4, affectedBookings: 0 });
    expect(await open(day)).toHaveLength(0);
    expect(await open(addDays(day, 7))).toHaveLength(4); // other Tuesdays untouched

    expect(await removeBlackout(h.ctx, added.id, staffId)).toEqual({ reopenedSlots: 4 });
    expect(await open(day)).toHaveLength(4);
  });

  it("a service-scoped blackout leaves other services open, and overlapping blackouts both have to go", async () => {
    await createTemplate(h.ctx, onlineTuesday, staffId);
    const day = tomorrow();
    expect((await addBlackout(h.ctx, { date: day, serviceType: "HOME" }, staffId)).closedSlots).toBe(0);
    const all = await addBlackout(h.ctx, { date: day }, staffId);
    const online = await addBlackout(h.ctx, { date: day, serviceType: "ONLINE" }, staffId);

    await removeBlackout(h.ctx, all.id, staffId);
    expect(await open(day)).toHaveLength(0); // still covered by the ONLINE blackout
    await removeBlackout(h.ctx, online.id, staffId);
    expect(await open(day)).toHaveLength(4);
  });

  it("a blackout added before slots exist prevents them; removing it materialises them", async () => {
    const day = tomorrow();
    const b = await addBlackout(h.ctx, { date: day }, staffId);
    await createTemplate(h.ctx, onlineTuesday, staffId);
    expect(await open(day)).toHaveLength(0);
    await removeBlackout(h.ctx, b.id, staffId);
    expect(await open(day)).toHaveLength(4);
    const rows = await h.ctx.db.select().from(slots).where(and(eq(slots.serviceType, "ONLINE"), eq(slots.status, "CLOSED")));
    expect(rows).toHaveLength(0);
  });

  it("rejects past dates and online blackouts with a zone", async () => {
    await expect(addBlackout(h.ctx, { date: addDays(toIstDate(h.clock.now), -1) }, staffId)).rejects.toMatchObject({ code: "DATE_IN_PAST" });
    await expect(addBlackout(h.ctx, { date: tomorrow(), serviceType: "ONLINE", zoneCode: "DEV-Z1" }, staffId)).rejects.toMatchObject({
      code: "VALIDATION_FAILED",
    });
  });
});
