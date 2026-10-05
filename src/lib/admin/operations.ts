/**
 * Staff operations on bookings (BOOKING_PAYMENT_ARCHITECTURE §11–§12).
 * Every state change goes through the booking state machine and the audit log.
 * No physiotherapist commercial/payout logic exists here (BUSINESS_RULES §4).
 */
import { and, desc, eq, ne, sql } from "drizzle-orm";

import type { DomainContext } from "@/lib/booking/context";
import { transitionBooking } from "@/lib/booking/state-machine";
import type { Tx } from "@/lib/db/core";
import { assignments, auditLog, bookings, leads, paymentOrders, payments, physiotherapists, refunds, sessions } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { applyGatewayPayment } from "@/lib/payments/apply";
import { decryptNotes } from "@/lib/security/crypto";

async function lockBooking(tx: Tx, bookingId: string) {
  const [booking] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for("update");
  if (!booking) throw new ApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  return booking;
}

export async function getBookingDetail(ctx: DomainContext, bookingId: string) {
  const [booking] = await ctx.db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!booking) return null;
  const [paymentRows, orderRows, refundRows, assignmentRows, audit] = await Promise.all([
    ctx.db.select().from(payments).where(eq(payments.bookingId, bookingId)).orderBy(desc(payments.updatedAt)),
    ctx.db.select().from(paymentOrders).where(eq(paymentOrders.bookingId, bookingId)).orderBy(desc(paymentOrders.createdAt)),
    ctx.db
      .select({ refund: refunds, razorpayPaymentId: payments.razorpayPaymentId })
      .from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(eq(payments.bookingId, bookingId))
      .orderBy(desc(refunds.createdAt)),
    ctx.db
      .select({ id: assignments.id, active: assignments.active, assignedAt: assignments.assignedAt, physio: physiotherapists.name })
      .from(assignments)
      .innerJoin(physiotherapists, eq(physiotherapists.id, assignments.physiotherapistId))
      .where(eq(assignments.bookingId, bookingId))
      .orderBy(desc(assignments.assignedAt)),
    ctx.db.select().from(auditLog).where(eq(auditLog.entityId, bookingId)).orderBy(desc(auditLog.at)).limit(50),
  ]);
  return { booking, payments: paymentRows, orders: orderRows, refunds: refundRows, assignments: assignmentRows, audit };
}

/** Physiotherapists eligible for a booking: active, and serving its zone (home) or doing online sessions. */
export async function eligiblePhysiotherapists(ctx: DomainContext, booking: { serviceType: "HOME" | "ONLINE"; zoneCode: string | null }) {
  const rows = await ctx.db.select().from(physiotherapists).where(eq(physiotherapists.active, true)).orderBy(physiotherapists.name);
  return rows.filter((p) => (booking.serviceType === "ONLINE" ? p.doesOnline : booking.zoneCode !== null && p.zoneCodes.includes(booking.zoneCode)));
}

export async function assignPhysiotherapist(
  ctx: DomainContext,
  params: { bookingId: string; physiotherapistId: string; staffId: string },
): Promise<{ clash: boolean }> {
  return ctx.db.transaction(async (tx) => {
    const booking = await lockBooking(tx, params.bookingId);
    if (booking.bookingStatus !== "CONFIRMED" && booking.bookingStatus !== "ASSIGNED") {
      throw new ApiError(409, "NOT_ASSIGNABLE", "Only confirmed bookings can be assigned.");
    }
    const [physio] = await tx.select().from(physiotherapists).where(eq(physiotherapists.id, params.physiotherapistId));
    const eligible =
      physio?.active &&
      (booking.serviceType === "ONLINE" ? physio.doesOnline : booking.zoneCode !== null && physio.zoneCodes.includes(booking.zoneCode));
    if (!physio || !eligible) throw new ApiError(422, "NOT_ELIGIBLE", "This physiotherapist doesn't cover this booking.");

    // Clash: another active assignment for the same physiotherapist overlapping this slot (warning, not a block).
    const [overlap] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(assignments)
      .innerJoin(bookings, eq(bookings.id, assignments.bookingId))
      .where(
        and(
          eq(assignments.physiotherapistId, physio.id),
          eq(assignments.active, true),
          ne(assignments.bookingId, booking.id),
          sql`${bookings.slotStartsAt} < ${booking.slotEndsAt} AND ${bookings.slotEndsAt} > ${booking.slotStartsAt}`,
        ),
      );

    await tx.update(assignments).set({ active: false }).where(and(eq(assignments.bookingId, booking.id), eq(assignments.active, true)));
    await tx.insert(assignments).values({ bookingId: booking.id, physiotherapistId: physio.id, assignedBy: params.staffId });

    const [session] = await tx.select({ id: sessions.id }).from(sessions).where(eq(sessions.bookingId, booking.id)).limit(1);
    if (session) {
      await tx.update(sessions).set({ physiotherapistId: physio.id, status: "SCHEDULED" }).where(eq(sessions.id, session.id));
    } else {
      await tx
        .insert(sessions)
        .values({ bookingId: booking.id, physiotherapistId: physio.id, startsAt: booking.slotStartsAt, endsAt: booking.slotEndsAt });
    }

    if (booking.bookingStatus === "CONFIRMED") {
      await transitionBooking(tx, {
        bookingId: booking.id,
        from: "CONFIRMED",
        to: "ASSIGNED",
        actor: "staff",
        actorId: params.staffId,
        reason: `assigned ${physio.name}`,
        extra: { assignedPhysiotherapistId: physio.id },
      });
    } else {
      await tx.update(bookings).set({ assignedPhysiotherapistId: physio.id, updatedAt: new Date() }).where(eq(bookings.id, booking.id));
      await tx
        .insert(auditLog)
        .values({ actor: params.staffId, entity: "booking", entityId: booking.id, action: "reassign", reason: `reassigned to ${physio.name}` });
    }
    return { clash: Number(overlap.n) > 0 };
  });
}

export async function unassignPhysiotherapist(ctx: DomainContext, params: { bookingId: string; staffId: string }): Promise<void> {
  await ctx.db.transaction(async (tx) => {
    const booking = await lockBooking(tx, params.bookingId);
    await tx.update(assignments).set({ active: false }).where(and(eq(assignments.bookingId, booking.id), eq(assignments.active, true)));
    await tx.update(sessions).set({ physiotherapistId: null, status: "UNASSIGNED" }).where(eq(sessions.bookingId, booking.id));
    await transitionBooking(tx, {
      bookingId: booking.id,
      from: booking.bookingStatus,
      to: "CONFIRMED",
      actor: "staff",
      actorId: params.staffId,
      reason: "assignment removed",
      extra: { assignedPhysiotherapistId: null },
    });
  });
}

export async function closeSession(
  ctx: DomainContext,
  params: { bookingId: string; staffId: string; outcome: "COMPLETED" | "NO_SHOW" },
): Promise<void> {
  await ctx.db.transaction(async (tx) => {
    const booking = await lockBooking(tx, params.bookingId);
    await transitionBooking(tx, { bookingId: booking.id, from: booking.bookingStatus, to: params.outcome, actor: "staff", actorId: params.staffId });
    await tx.update(sessions).set({ status: params.outcome }).where(eq(sessions.bookingId, booking.id));
  });
}

export async function resolveReview(ctx: DomainContext, params: { bookingId: string; staffId: string; reason: string }): Promise<void> {
  if (params.reason.trim().length < 3) throw new ApiError(422, "REASON_REQUIRED", "Enter what was checked.");
  await ctx.db.transaction(async (tx) => {
    const booking = await lockBooking(tx, params.bookingId);
    await transitionBooking(tx, {
      bookingId: booking.id,
      from: booking.bookingStatus,
      to: "CONFIRMED",
      actor: "staff",
      actorId: params.staffId,
      reason: params.reason.trim(),
    });
  });
}

export async function cancelBooking(ctx: DomainContext, params: { bookingId: string; staffId: string; reason: string }): Promise<void> {
  if (params.reason.trim().length < 3) throw new ApiError(422, "REASON_REQUIRED", "Enter a cancellation reason.");
  await ctx.db.transaction(async (tx) => {
    const booking = await lockBooking(tx, params.bookingId);
    await transitionBooking(tx, {
      bookingId: booking.id,
      from: booking.bookingStatus,
      to: "CANCELLED",
      actor: "staff",
      actorId: params.staffId,
      reason: params.reason.trim(),
    });
    await tx.update(assignments).set({ active: false }).where(and(eq(assignments.bookingId, booking.id), eq(assignments.active, true)));
    await tx.update(sessions).set({ status: "CANCELLED" }).where(eq(sessions.bookingId, booking.id));
  });
}

/** "Re-check with Razorpay": pulls the order's payments from the gateway and applies them idempotently. */
export async function recheckWithGateway(ctx: DomainContext, params: { bookingId: string; staffId: string }): Promise<{ applied: number }> {
  if (!ctx.gateway) throw new ApiError(503, "PAYMENTS_NOT_CONFIGURED", "Payments are not configured.");
  const orders = await ctx.db.select().from(paymentOrders).where(eq(paymentOrders.bookingId, params.bookingId));
  let applied = 0;
  for (const order of orders) {
    for (const payment of await ctx.gateway.fetchOrderPayments(order.razorpayOrderId)) {
      await ctx.db.transaction((tx) => applyGatewayPayment(ctx, tx, payment, "RECONCILE"));
      applied++;
    }
  }
  await ctx.db
    .insert(auditLog)
    .values({ actor: params.staffId, entity: "booking", entityId: params.bookingId, action: "recheck_gateway", reason: `${applied} payment(s) applied` });
  return { applied };
}

/** Decrypts health notes for staff. Every view is audit-logged (BOOKING_PAYMENT_ARCHITECTURE §11). */
export async function revealNotes(
  ctx: DomainContext,
  params: { entity: "booking" | "lead"; id: string; staffId: string },
): Promise<string | null> {
  const table = params.entity === "booking" ? bookings : leads;
  const [row] = await ctx.db.select({ notes: table.notesEncrypted }).from(table).where(eq(table.id, params.id)).limit(1);
  if (!row) throw new ApiError(404, "NOT_FOUND", "Not found.");
  await ctx.db.insert(auditLog).values({ actor: params.staffId, entity: params.entity, entityId: params.id, action: "view_notes" });
  return row.notes ? decryptNotes(row.notes, ctx.notesKey) : null;
}
