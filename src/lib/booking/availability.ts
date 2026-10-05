/**
 * Availability (BOOKING_PAYMENT_ARCHITECTURE §5.1). Slots are capacity pools
 * (service × zone × time window), materialised from availability templates.
 * No real CORE schedule exists yet (C-OP-1…5): production has no templates
 * until CORE supplies them, so no slots are published.
 */
import { and, eq, gt, gte, isNull, lt, sql } from "drizzle-orm";

import type { Queryable } from "@/lib/db/core";
import { availabilityTemplates, blackoutDates, bookings, slots } from "@/lib/db/schema";
import { CAPACITY_CONSUMING_STATUSES, type ServiceType } from "@/lib/domain/states";

import { includeDevFixtures, type DomainContext } from "./context";
import { addDays, istDateAt, istDayBounds, istWeekday, toIstDate } from "./time";

export interface AvailableSlot {
  id: string;
  startsAt: Date;
  endsAt: Date;
  remaining: number;
}

/**
 * SQL expression: number of capacity units in use for the outer query's `slots` row
 * (unexpired holds + capacity-consuming states). Must be selected `.from(slots)`.
 *
 * Identifiers are written fully qualified on purpose: Drizzle renders column refs
 * unqualified inside `sql` templates, which in this correlated subquery would bind
 * `"id"` to bookings.id instead of slots.id (covered by the T-3 concurrency test).
 */
export function usedCapacitySql(now: Date, excludeBookingId?: string) {
  const exclude = excludeBookingId ? sql` AND b.id <> ${excludeBookingId}` : sql``;
  const consuming = sql.join(
    CAPACITY_CONSUMING_STATUSES.map((s) => sql`${s}`),
    sql`, `,
  );
  return sql<number>`(
    SELECT count(*)::int FROM ${bookings} AS b
    WHERE b.slot_id = "slots"."id"
      AND (
        b.booking_status IN (${consuming})
        OR (b.booking_status = 'RESERVED' AND b.hold_expires_at > ${now})
      )${exclude}
  )`;
}

export async function listAvailableSlots(
  ctx: Pick<DomainContext, "appEnv" | "now">,
  db: Queryable,
  params: { serviceType: ServiceType; zoneCode: string | null; date: string },
): Promise<AvailableSlot[]> {
  const { start, end } = istDayBounds(params.date);
  const now = ctx.now();
  const used = usedCapacitySql(now);
  const filters = [
    eq(slots.serviceType, params.serviceType),
    params.zoneCode ? eq(slots.zoneCode, params.zoneCode) : isNull(slots.zoneCode),
    eq(slots.status, "OPEN"),
    gte(slots.startsAt, start),
    lt(slots.startsAt, end),
    gt(slots.startsAt, now),
  ];
  if (!includeDevFixtures(ctx)) filters.push(eq(slots.isDevFixture, false));

  const rows = await db
    .select({ id: slots.id, startsAt: slots.startsAt, endsAt: slots.endsAt, capacity: slots.capacity, used })
    .from(slots)
    .where(and(...filters))
    .orderBy(slots.startsAt);

  return rows
    .map((r) => ({ id: r.id, startsAt: r.startsAt, endsAt: r.endsAt, remaining: r.capacity - Number(r.used) }))
    .filter((r) => r.remaining > 0);
}

/**
 * Materialises slots for the next `days` days from active templates minus blackout
 * dates. Idempotent (unique pool/start constraint → ON CONFLICT DO NOTHING).
 */
export async function generateSlots(
  ctx: Pick<DomainContext, "appEnv" | "now">,
  db: Queryable,
  days = 21,
): Promise<{ created: number }> {
  const templateFilters = [eq(availabilityTemplates.active, true)];
  if (!includeDevFixtures(ctx)) templateFilters.push(eq(availabilityTemplates.isDevFixture, false));
  const templates = await db.select().from(availabilityTemplates).where(and(...templateFilters));
  if (templates.length === 0) return { created: 0 };

  const firstDate = toIstDate(ctx.now());
  const lastDate = addDays(firstDate, days);
  const blackouts = await db
    .select()
    .from(blackoutDates)
    .where(and(gte(blackoutDates.date, firstDate), lt(blackoutDates.date, lastDate)));

  const rows: (typeof slots.$inferInsert)[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(firstDate, i);
    const weekday = istWeekday(date);
    for (const t of templates.filter((tpl) => tpl.weekday === weekday)) {
      const blocked = blackouts.some(
        (b) =>
          b.date === date &&
          (b.serviceType === null || b.serviceType === t.serviceType) &&
          (b.zoneCode === null || b.zoneCode === t.zoneCode),
      );
      if (blocked) continue;
      let cursor = istDateAt(date, t.startTime);
      const close = istDateAt(date, t.endTime);
      while (cursor.getTime() + t.slotMinutes * 60_000 <= close.getTime()) {
        const endsAt = new Date(cursor.getTime() + t.slotMinutes * 60_000);
        rows.push({
          serviceType: t.serviceType,
          zoneCode: t.zoneCode,
          startsAt: cursor,
          endsAt,
          capacity: t.capacity,
          templateId: t.id,
          isDevFixture: t.isDevFixture,
        });
        cursor = endsAt;
      }
    }
  }
  if (rows.length === 0) return { created: 0 };
  const inserted = await db.insert(slots).values(rows).onConflictDoNothing().returning({ id: slots.id });
  return { created: inserted.length };
}

