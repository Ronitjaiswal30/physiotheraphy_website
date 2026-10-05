/**
 * Booking state machine — docs/BOOKING_PAYMENT_ARCHITECTURE.md §2.2.
 * Every booking status change goes through `transitionBooking`, which enforces
 * this table and writes the audit log.
 */
import { and, eq } from "drizzle-orm";

import type { Queryable } from "@/lib/db/core";
import { auditLog, bookings } from "@/lib/db/schema";
import type { BookingStatus } from "@/lib/domain/states";

export type Actor = "system" | "staff" | "patient";

interface Transition {
  from: BookingStatus;
  to: BookingStatus;
  actors: readonly Actor[];
  trigger: string;
}

export const BOOKING_TRANSITIONS: readonly Transition[] = [
  { from: "RESERVED", to: "CONFIRMED", actors: ["system"], trigger: "Payment verified and amount/currency match" },
  { from: "RESERVED", to: "EXPIRED", actors: ["system"], trigger: "Hold lapsed without verified payment" },
  { from: "RESERVED", to: "NEEDS_REVIEW", actors: ["system"], trigger: "Amount or currency mismatch" },
  { from: "EXPIRED", to: "CONFIRMED", actors: ["system"], trigger: "Late verified payment, capacity available" },
  { from: "EXPIRED", to: "NEEDS_REVIEW", actors: ["system"], trigger: "Late verified payment, no capacity" },
  { from: "CONFIRMED", to: "ASSIGNED", actors: ["staff"], trigger: "Physiotherapist assigned" },
  { from: "ASSIGNED", to: "CONFIRMED", actors: ["staff"], trigger: "Assignment removed" },
  { from: "ASSIGNED", to: "COMPLETED", actors: ["staff"], trigger: "Session marked done" },
  { from: "ASSIGNED", to: "NO_SHOW", actors: ["staff"], trigger: "Patient unavailable" },
  { from: "CONFIRMED", to: "CANCELLED", actors: ["staff"], trigger: "Cancellation" },
  { from: "ASSIGNED", to: "CANCELLED", actors: ["staff"], trigger: "Cancellation" },
  { from: "NEEDS_REVIEW", to: "CONFIRMED", actors: ["staff"], trigger: "Staff resolves" },
  { from: "NEEDS_REVIEW", to: "CANCELLED", actors: ["staff"], trigger: "Staff resolves with refund" },
];

export class IllegalTransitionError extends Error {
  constructor(
    public readonly from: BookingStatus,
    public readonly to: BookingStatus,
    public readonly actor: Actor,
  ) {
    super(`Illegal booking transition ${from} → ${to} by ${actor}`);
  }
}

export class ConcurrentTransitionError extends Error {
  constructor(bookingId: string) {
    super(`Booking ${bookingId} changed state concurrently`);
  }
}

export function canTransition(from: BookingStatus, to: BookingStatus, actor: Actor): boolean {
  return BOOKING_TRANSITIONS.some((t) => t.from === from && t.to === to && t.actors.includes(actor));
}

export function assertTransition(from: BookingStatus, to: BookingStatus, actor: Actor): void {
  if (!canTransition(from, to, actor)) throw new IllegalTransitionError(from, to, actor);
}

export function allowedTransitions(from: BookingStatus, actor: Actor): BookingStatus[] {
  return BOOKING_TRANSITIONS.filter((t) => t.from === from && t.actors.includes(actor)).map((t) => t.to);
}

/**
 * Applies a transition with an optimistic guard (`WHERE booking_status = from`), so two
 * concurrent writers can never both move the same booking.
 */
export async function transitionBooking(
  db: Queryable,
  params: {
    bookingId: string;
    from: BookingStatus;
    to: BookingStatus;
    actor: Actor;
    actorId?: string;
    reason?: string;
    extra?: Partial<typeof bookings.$inferInsert>;
  },
): Promise<void> {
  assertTransition(params.from, params.to, params.actor);
  const updated = await db
    .update(bookings)
    .set({ ...params.extra, bookingStatus: params.to, updatedAt: new Date() })
    .where(and(eq(bookings.id, params.bookingId), eq(bookings.bookingStatus, params.from)))
    .returning({ id: bookings.id });
  if (updated.length !== 1) throw new ConcurrentTransitionError(params.bookingId);
  await db.insert(auditLog).values({
    actor: params.actorId ?? params.actor,
    entity: "booking",
    entityId: params.bookingId,
    action: "transition",
    fromState: params.from,
    toState: params.to,
    reason: params.reason ?? null,
  });
}
