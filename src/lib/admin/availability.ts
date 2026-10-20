/**
 * Availability management (BOOKING_PAYMENT_ARCHITECTURE §5.1, §11 `/admin/availability`).
 * Templates and blackout dates are CORE's operating hours (C-OP-1…5); nothing here
 * invents them. Changes take effect immediately on the materialised slots:
 *   - a new template generates its slots for the booking window;
 *   - deactivating a template or adding a blackout CLOSES future open slots
 *     (existing bookings keep their slot — staff are told how many need attention);
 *   - removing a blackout reopens slots that nothing else blocks.
 * Every mutation is audit-logged.
 */
import { and, count, eq, gt, gte, inArray, lt, or, type SQL } from "drizzle-orm";
import { z } from "zod";

import { generateSlots } from "@/lib/booking/availability";
import { includeDevFixtures, type DomainContext } from "@/lib/booking/context";
import { istDayBounds, toIstDate } from "@/lib/booking/time";
import type { Queryable } from "@/lib/db/core";
import { auditLog, availabilityTemplates, blackoutDates, bookings, serviceAreas, slots } from "@/lib/db/schema";
import { CAPACITY_CONSUMING_STATUSES, SERVICE_TYPES, type ServiceType } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";

export const BOOKING_WINDOW_DAYS = 21;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time like 09:30.");
const zone = z
  .string()
  .trim()
  .transform((v) => v || null)
  .nullable()
  .default(null);

export const templateInput = z
  .object({
    serviceType: z.enum(SERVICE_TYPES),
    zoneCode: zone,
    weekday: z.coerce.number().int().min(0).max(6),
    startTime: hhmm,
    endTime: hhmm,
    slotMinutes: z.coerce.number().int().min(15, "Slots must be at least 15 minutes.").max(240, "Slots can be at most 4 hours."),
    capacity: z.coerce.number().int().min(1, "Capacity must be at least 1.").max(50),
  })
  .refine((t) => t.startTime < t.endTime, { message: "The end time must be after the start time.", path: ["endTime"] })
  .refine((t) => (t.serviceType === "HOME" ? Boolean(t.zoneCode) : t.zoneCode === null), {
    message: "Home visits need a zone; online consultations have none.",
    path: ["zoneCode"],
  });

export const blackoutInput = z
  .object({
    date: z.iso.date("Choose a date."),
    serviceType: z.enum(SERVICE_TYPES).nullable().default(null),
    zoneCode: zone,
    reason: z
      .string()
      .trim()
      .max(200)
      .transform((v) => v || null)
      .nullable()
      .default(null),
  })
  .refine((b) => !(b.serviceType === "ONLINE" && b.zoneCode), { message: "Online consultations have no zone.", path: ["zoneCode"] });

type Ctx = Pick<DomainContext, "db" | "appEnv" | "now">;

function invalid(error: z.ZodError): never {
  throw new ApiError(422, "VALIDATION_FAILED", error.issues[0]?.message ?? "Invalid details.");
}

async function assertZoneExists(ctx: Ctx, zoneCode: string) {
  const filters = [eq(serviceAreas.zoneCode, zoneCode), eq(serviceAreas.active, true)];
  if (!includeDevFixtures(ctx)) filters.push(eq(serviceAreas.isDevFixture, false));
  const [row] = await ctx.db.select({ zoneCode: serviceAreas.zoneCode }).from(serviceAreas).where(and(...filters)).limit(1);
  if (!row) throw new ApiError(422, "UNKNOWN_ZONE", `Zone ${zoneCode} isn't in the service-area list.`);
}

/** Number of live bookings (holds included) on the given slots — they keep their slot when it closes. */
async function bookingsOnSlots(db: Queryable, slotIds: string[], now: Date): Promise<number> {
  if (slotIds.length === 0) return 0;
  const rows = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        inArray(bookings.slotId, slotIds),
        or(inArray(bookings.bookingStatus, [...CAPACITY_CONSUMING_STATUSES]), and(eq(bookings.bookingStatus, "RESERVED"), gt(bookings.holdExpiresAt, now))),
      ),
    );
  return rows.length;
}

export interface ClosureResult {
  closedSlots: number;
  affectedBookings: number;
}

export async function createTemplate(ctx: Ctx, input: z.input<typeof templateInput>, staffId: string): Promise<{ id: string; createdSlots: number }> {
  const parsed = templateInput.safeParse(input);
  if (!parsed.success) invalid(parsed.error);
  if (parsed.data.zoneCode) await assertZoneExists(ctx, parsed.data.zoneCode);

  const [row] = await ctx.db.insert(availabilityTemplates).values(parsed.data).returning({ id: availabilityTemplates.id });
  await ctx.db.insert(auditLog).values({
    actor: staffId,
    entity: "availability_template",
    entityId: row.id,
    action: "create",
    reason: `${parsed.data.serviceType}${parsed.data.zoneCode ? ` ${parsed.data.zoneCode}` : ""} weekday ${parsed.data.weekday} ${parsed.data.startTime}–${parsed.data.endTime}`,
  });
  const { created } = await generateSlots(ctx, ctx.db, BOOKING_WINDOW_DAYS);
  return { id: row.id, createdSlots: created };
}

export async function setTemplateActive(ctx: Ctx, id: string, active: boolean, staffId: string): Promise<ClosureResult & { createdSlots: number }> {
  const [template] = await ctx.db.update(availabilityTemplates).set({ active }).where(eq(availabilityTemplates.id, id)).returning();
  if (!template) throw new ApiError(404, "NOT_FOUND", "That template no longer exists.");
  await ctx.db.insert(auditLog).values({ actor: staffId, entity: "availability_template", entityId: id, action: active ? "activate" : "deactivate" });

  if (active) {
    // Reopen this template's future slots that no blackout covers, then fill any gaps.
    const reopened = await reopenSlots(ctx, and(eq(slots.templateId, id), gt(slots.startsAt, ctx.now()))!);
    const { created } = await generateSlots(ctx, ctx.db, BOOKING_WINDOW_DAYS);
    return { closedSlots: 0, affectedBookings: 0, createdSlots: created + reopened };
  }
  const closed = await ctx.db
    .update(slots)
    .set({ status: "CLOSED" })
    .where(and(eq(slots.templateId, id), eq(slots.status, "OPEN"), gt(slots.startsAt, ctx.now())))
    .returning({ id: slots.id });
  const ids = closed.map((s) => s.id);
  return { closedSlots: ids.length, affectedBookings: await bookingsOnSlots(ctx.db, ids, ctx.now()), createdSlots: 0 };
}

/** Slots a blackout row covers: its IST day, optionally narrowed to a service and/or zone. */
function blackoutScope(b: { date: string; serviceType: ServiceType | null; zoneCode: string | null }): SQL {
  const { start, end } = istDayBounds(b.date);
  const filters = [gte(slots.startsAt, start), lt(slots.startsAt, end)];
  if (b.serviceType) filters.push(eq(slots.serviceType, b.serviceType));
  if (b.zoneCode) filters.push(eq(slots.zoneCode, b.zoneCode));
  return and(...filters)!;
}

export async function addBlackout(ctx: Ctx, input: z.input<typeof blackoutInput>, staffId: string): Promise<ClosureResult & { id: string }> {
  const parsed = blackoutInput.safeParse(input);
  if (!parsed.success) invalid(parsed.error);
  if (parsed.data.date < toIstDate(ctx.now())) throw new ApiError(422, "DATE_IN_PAST", "Choose today or a future date.");
  if (parsed.data.zoneCode) await assertZoneExists(ctx, parsed.data.zoneCode);

  const [row] = await ctx.db.insert(blackoutDates).values(parsed.data).returning({ id: blackoutDates.id });
  const closed = await ctx.db
    .update(slots)
    .set({ status: "CLOSED" })
    .where(and(blackoutScope(parsed.data), eq(slots.status, "OPEN")))
    .returning({ id: slots.id });
  const ids = closed.map((s) => s.id);
  await ctx.db.insert(auditLog).values({
    actor: staffId,
    entity: "blackout_date",
    entityId: row.id,
    action: "create",
    reason: [parsed.data.date, parsed.data.serviceType ?? "all services", parsed.data.zoneCode ?? "all zones", parsed.data.reason].filter(Boolean).join(" · "),
  });
  return { id: row.id, closedSlots: ids.length, affectedBookings: await bookingsOnSlots(ctx.db, ids, ctx.now()) };
}

export async function removeBlackout(ctx: Ctx, id: string, staffId: string): Promise<{ reopenedSlots: number }> {
  const [removed] = await ctx.db.delete(blackoutDates).where(eq(blackoutDates.id, id)).returning();
  if (!removed) throw new ApiError(404, "NOT_FOUND", "That blackout date no longer exists.");
  await ctx.db.insert(auditLog).values({ actor: staffId, entity: "blackout_date", entityId: id, action: "delete", reason: removed.date });
  const reopened = await reopenSlots(ctx, and(blackoutScope(removed), gt(slots.startsAt, ctx.now()))!);
  // Dates that were blacked out before the slots were materialised have no rows yet.
  const { created } = await generateSlots(ctx, ctx.db, BOOKING_WINDOW_DAYS);
  return { reopenedSlots: reopened + created };
}

/**
 * Reopens CLOSED slots in `scope` whose template is active and which no remaining
 * blackout covers. Slots without a template (manually created) stay as they are.
 */
async function reopenSlots(ctx: Ctx, scope: SQL): Promise<number> {
  const candidates = await ctx.db
    .select({ id: slots.id, startsAt: slots.startsAt, serviceType: slots.serviceType, zoneCode: slots.zoneCode })
    .from(slots)
    .innerJoin(availabilityTemplates, eq(slots.templateId, availabilityTemplates.id))
    .where(and(scope, eq(slots.status, "CLOSED"), eq(availabilityTemplates.active, true)));
  if (candidates.length === 0) return 0;

  const dates = [...new Set(candidates.map((c) => toIstDate(c.startsAt)))];
  const blackouts = await ctx.db.select().from(blackoutDates).where(inArray(blackoutDates.date, dates));
  const reopen = candidates
    .filter(
      (c) =>
        !blackouts.some(
          (b) =>
            b.date === toIstDate(c.startsAt) &&
            (b.serviceType === null || b.serviceType === c.serviceType) &&
            (b.zoneCode === null || b.zoneCode === c.zoneCode),
        ),
    )
    .map((c) => c.id);
  if (reopen.length === 0) return 0;
  await ctx.db.update(slots).set({ status: "OPEN" }).where(inArray(slots.id, reopen));
  return reopen.length;
}

/** Open future slots, for the admin summary. */
export async function upcomingOpenSlotCount(ctx: Ctx): Promise<number> {
  const filters = [eq(slots.status, "OPEN"), gt(slots.startsAt, ctx.now())];
  if (!includeDevFixtures(ctx)) filters.push(eq(slots.isDevFixture, false));
  const [row] = await ctx.db.select({ n: count() }).from(slots).where(and(...filters));
  return row.n;
}
