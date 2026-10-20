/**
 * Slot reservation (BOOKING_PAYMENT_ARCHITECTURE §5.2): one transaction that locks
 * the slot row, counts capacity in use, enforces the per-phone hold limit,
 * recomputes the price server-side and inserts the booking as RESERVED.
 */
import { and, eq, gt, sql } from "drizzle-orm";

import { getCondition } from "@/content/conditions";
import { auditLog, bookings, patients, slots } from "@/lib/db/schema";
import type { PatientRelation, ServiceType } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";
import { quote } from "@/lib/pricing/engine";
import { loadOffers, loadPricingRules } from "@/lib/pricing/repository";
import type { Quote } from "@/lib/pricing/types";
import { encryptNotes, generateBookingRef, hashAccessToken, hmacSha256Hex } from "@/lib/security/crypto";

import { authorizeBookingAccess } from "./access";
import { usedCapacitySql } from "./availability";
import { includeDevFixtures, type DomainContext } from "./context";
import { checkServiceability } from "./serviceability";
import { toIstDate } from "./time";

export const MAX_ACTIVE_HOLDS_PER_PHONE = 2;

export interface ReservationInput {
  idempotencyKey: string;
  serviceType: ServiceType;
  slotId: string;
  conditionSlug?: string;
  patient: { name: string; phone: string; email?: string; relation: PatientRelation };
  address?: string;
  pincode?: string;
  notes?: string;
  consentVersion: string;
  source?: string;
}

export interface ReservationResult {
  bookingRef: string;
  accessToken: string;
  holdExpiresAt: Date;
  finalAmountPaise: number;
  currency: "INR";
  reused: boolean;
}

/**
 * The patient access token is derived from the client's idempotency key with a
 * server-side pepper, so a retried request (same key) receives the same token
 * without the plaintext token ever being stored.
 */
export function deriveAccessToken(idempotencyKey: string, pepper: string): string {
  return Buffer.from(hmacSha256Hex(pepper, `access-token:${idempotencyKey}`), "hex").toString("base64url");
}

/** TEST-mode payments must never be offered to real patients on the production site. */
export function isCheckoutAvailable(ctx: Pick<DomainContext, "appEnv" | "mode">): boolean {
  return !(ctx.appEnv === "production" && ctx.mode === "test");
}

export async function createReservation(ctx: DomainContext, input: ReservationInput): Promise<ReservationResult> {
  if (!isCheckoutAvailable(ctx)) {
    throw new ApiError(409, "CHECKOUT_UNAVAILABLE", "Online booking isn't open yet. Please request a call-back instead.");
  }
  const accessToken = deriveAccessToken(input.idempotencyKey, ctx.bookingTokenPepper);
  const condition = input.conditionSlug ? getCondition(input.conditionSlug) : undefined;
  if (input.conditionSlug && !condition) throw new ApiError(422, "UNKNOWN_CONDITION", "Choose a condition from the list.");
  if (input.serviceType === "HOME" && !condition) {
    throw new ApiError(422, "CONDITION_REQUIRED", "Tell us what you need help with.");
  }

  return ctx.db.transaction(async (tx) => {
    // 0. Idempotency: a retried request returns the original booking.
    const [existing] = await tx.select().from(bookings).where(eq(bookings.idempotencyKey, input.idempotencyKey)).limit(1);
    if (existing) {
      return {
        bookingRef: existing.bookingRef,
        accessToken,
        holdExpiresAt: existing.holdExpiresAt,
        finalAmountPaise: existing.finalAmountPaise,
        currency: "INR" as const,
        reused: true,
      };
    }

    const now = ctx.now();

    // 1. Lock the slot row (serialises concurrent holds on the same slot).
    const slotFilters = [eq(slots.id, input.slotId), eq(slots.status, "OPEN")];
    if (!includeDevFixtures(ctx)) slotFilters.push(eq(slots.isDevFixture, false));
    const [slot] = await tx.select().from(slots).where(and(...slotFilters)).for("update");
    if (!slot || slot.serviceType !== input.serviceType || slot.startsAt <= now) {
      throw new ApiError(409, "SLOT_UNAVAILABLE", "That time is no longer available. Please choose another time.");
    }

    // Home visits: the slot's zone must be the zone of the patient's PIN code.
    let zoneCode: string | null = null;
    if (input.serviceType === "HOME") {
      if (!input.pincode || !input.address) throw new ApiError(422, "ADDRESS_REQUIRED", "Enter the visit address.");
      const area = await checkServiceability(ctx, tx, input.pincode);
      if (!area.serviceable || area.zoneCode !== slot.zoneCode) {
        throw new ApiError(409, "NOT_SERVICEABLE", "We don't yet visit this PIN code for that time.");
      }
      zoneCode = area.zoneCode;
    }

    // 2–3. Capacity check.
    const [{ used }] = await tx
      .select({ used: usedCapacitySql(now) })
      .from(slots)
      .where(eq(slots.id, slot.id));
    if (Number(used) >= slot.capacity) {
      throw new ApiError(409, "SLOT_UNAVAILABLE", "That time was just taken. Please choose another time.");
    }

    // 4. Per-phone active-hold limit.
    const [{ activeHolds }] = await tx
      .select({ activeHolds: sql<number>`count(*)::int` })
      .from(bookings)
      .where(
        and(
          eq(bookings.patientPhone, input.patient.phone),
          eq(bookings.bookingStatus, "RESERVED"),
          gt(bookings.holdExpiresAt, now),
        ),
      );
    if (Number(activeHolds) >= MAX_ACTIVE_HOLDS_PER_PHONE) {
      throw new ApiError(429, "TOO_MANY_HOLDS", "You already have bookings waiting for payment. Please complete or wait for them.");
    }

    // 5. Authoritative server-side quote.
    const [rules, offerRows] = await Promise.all([loadPricingRules(tx), loadOffers(tx)]);
    const q: Quote = quote(rules, offerRows, {
      serviceType: input.serviceType,
      facts: { domain: condition?.domain, zoneCode: zoneCode ?? undefined, conditionSlug: condition?.slug },
      at: now,
      mode: ctx.mode,
    });
    if (!q.chargeable) {
      throw new ApiError(
        409,
        input.serviceType === "HOME" ? "HOME_CHECKOUT_DISABLED" : "PRICE_UNAVAILABLE",
        "Online payment isn't available for this service yet. Please request a call-back instead.",
      );
    }

    // 6. Patient (deduplicated by phone).
    const [patient] = await tx
      .insert(patients)
      .values({ name: input.patient.name, phone: input.patient.phone, email: input.patient.email ?? null })
      .onConflictDoUpdate({
        target: patients.phone,
        set: { name: input.patient.name, email: input.patient.email ?? null, updatedAt: now },
      })
      .returning({ id: patients.id });

    // 7. Booking in RESERVED with a hold.
    const holdExpiresAt = new Date(now.getTime() + ctx.holdMinutes * 60_000);
    const bookingRef = generateBookingRef();
    const [created] = await tx
      .insert(bookings)
      .values({
        bookingRef,
        patientId: patient.id,
        patientName: input.patient.name,
        patientPhone: input.patient.phone,
        patientEmail: input.patient.email ?? null,
        patientRelation: input.patient.relation,
        serviceType: input.serviceType,
        conditionSlug: condition?.slug ?? null,
        slotId: slot.id,
        preferredDate: toIstDate(slot.startsAt),
        slotStartsAt: slot.startsAt,
        slotEndsAt: slot.endsAt,
        address: input.serviceType === "HOME" ? input.address : null,
        pincode: input.serviceType === "HOME" ? input.pincode : null,
        zoneCode,
        notesEncrypted: input.notes ? encryptNotes(input.notes, ctx.notesKey) : null,
        pricePaise: q.pricePaise,
        discountPaise: q.discountPaise,
        finalAmountPaise: q.finalAmountPaise,
        currency: "INR",
        priceSnapshot: q as unknown as Record<string, unknown>,
        pricingRuleVersion: q.ruleVersion,
        bookingStatus: "RESERVED",
        holdExpiresAt,
        idempotencyKey: input.idempotencyKey,
        accessTokenHash: hashAccessToken(accessToken, ctx.bookingTokenPepper),
        consentVersion: input.consentVersion,
        source: input.source ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: bookings.id });

    await tx.insert(auditLog).values({
      actor: "patient",
      entity: "booking",
      entityId: created.id,
      action: "create",
      toState: "RESERVED",
      reason: `hold until ${holdExpiresAt.toISOString()}`,
    });

    return {
      bookingRef,
      accessToken,
      holdExpiresAt,
      finalAmountPaise: q.finalAmountPaise,
      currency: "INR" as const,
      reused: false,
    };
  });
}

/** The patient may ask for more time only in the hold's final minutes (WCAG 2.2.1). */
export const HOLD_EXTENSION_WINDOW_MS = 5 * 60_000;

/**
 * "Need more time?" — extends an unexpired hold once, to `holdMinutes` from now
 * (WEBSITE_IMPLEMENTATION_PLAN §20, PRE_IMPLEMENTATION_REVIEW I-27). Shares the
 * single `hold_extended` allowance with the payment-pending extension (§9.2), so
 * a hold can never be extended more than once in total.
 */
export async function extendHold(ctx: DomainContext, ref: string, token: string | null | undefined): Promise<{ holdExpiresAt: Date }> {
  const booking = await authorizeBookingAccess(ctx.db, ctx.bookingTokenPepper, ref, token);
  const now = ctx.now();
  if (booking.bookingStatus !== "RESERVED" || booking.holdExpiresAt <= now) {
    throw new ApiError(409, "HOLD_EXPIRED", "This hold has already ended. Please choose a time again.");
  }
  if (booking.holdExtended) throw new ApiError(409, "HOLD_ALREADY_EXTENDED", "This hold has already been extended once.");
  if (booking.holdExpiresAt.getTime() - now.getTime() > HOLD_EXTENSION_WINDOW_MS) {
    throw new ApiError(409, "HOLD_EXTENSION_TOO_EARLY", "You can ask for more time in the last few minutes of your hold.");
  }

  const holdExpiresAt = new Date(now.getTime() + ctx.holdMinutes * 60_000);
  // Conditional update: a concurrent payment, expiry or second click cannot double-extend.
  const updated = await ctx.db
    .update(bookings)
    .set({ holdExpiresAt, holdExtended: true, updatedAt: now })
    .where(and(eq(bookings.id, booking.id), eq(bookings.bookingStatus, "RESERVED"), eq(bookings.holdExtended, false), gt(bookings.holdExpiresAt, now)))
    .returning({ id: bookings.id });
  if (updated.length === 0) throw new ApiError(409, "HOLD_ALREADY_EXTENDED", "This hold has already been extended once.");

  await ctx.db.insert(auditLog).values({ actor: "patient", entity: "booking", entityId: booking.id, action: "hold_extended", reason: "patient requested more time" });
  return { holdExpiresAt };
}
