/**
 * CORE v1 database schema — docs/BOOKING_PAYMENT_ARCHITECTURE.md §4 and
 * docs/TECHNICAL_ARCHITECTURE.md §9 (21 tables).
 *
 * Not in this schema by design: the separate future physiotherapist module
 * (docs/BUSINESS_RULES.md §4). No payout/commercial fields exist here.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import {
  BOOKING_STATUSES,
  LEAD_KINDS,
  LEAD_STATUSES,
  OFFER_KINDS,
  ORDER_STATUSES,
  PATIENT_RELATIONS,
  PAYMENT_STATUSES,
  PAYMENT_VERIFIED_VIA,
  PRICING_RULE_KINDS,
  REFUND_STATUSES,
  REHAB_DOMAINS,
  RULE_STATUSES,
  SERVICE_TYPES,
  SLOT_STATUSES,
  STAFF_ROLES,
} from "../domain/states";

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => Buffer.from(value),
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// ── Enums ────────────────────────────────────────────────────────────────────
export const bookingStatusEnum = pgEnum("booking_status", BOOKING_STATUSES);
export const paymentStatusEnum = pgEnum("payment_status", PAYMENT_STATUSES);
export const ruleStatusEnum = pgEnum("rule_status", RULE_STATUSES);
export const orderStatusEnum = pgEnum("order_status", ORDER_STATUSES);
export const refundStatusEnum = pgEnum("refund_status", REFUND_STATUSES);
export const leadStatusEnum = pgEnum("lead_status", LEAD_STATUSES);
export const leadKindEnum = pgEnum("lead_kind", LEAD_KINDS);
export const slotStatusEnum = pgEnum("slot_status", SLOT_STATUSES);
export const serviceTypeEnum = pgEnum("service_type", SERVICE_TYPES);
export const patientRelationEnum = pgEnum("patient_relation", PATIENT_RELATIONS);
export const staffRoleEnum = pgEnum("staff_role", STAFF_ROLES);
export const paymentVerifiedViaEnum = pgEnum("payment_verified_via", PAYMENT_VERIFIED_VIA);
export const offerKindEnum = pgEnum("offer_kind", OFFER_KINDS);
export const pricingRuleKindEnum = pgEnum("pricing_rule_kind", PRICING_RULE_KINDS);
export const rehabDomainEnum = pgEnum("rehab_domain", REHAB_DOMAINS);

// ── Reference data ───────────────────────────────────────────────────────────
export const services = pgTable("services", {
  code: serviceTypeEnum("code").primaryKey(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
});

/** Seeded from src/content/conditions.ts (slug + domain only). */
export const conditions = pgTable("conditions", {
  slug: text("slug").primaryKey(),
  domain: rehabDomainEnum("domain").notNull(),
});

/**
 * Pincode → zone. Production rows come only from CORE (C-SA-1).
 * Rows with is_dev_fixture = true are development fixtures and are never served in production.
 */
export const serviceAreas = pgTable(
  "service_areas",
  {
    pincode: text("pincode").primaryKey(),
    zoneCode: text("zone_code").notNull(),
    zoneName: text("zone_name").notNull(),
    active: boolean("active").notNull().default(true),
    isDevFixture: boolean("is_dev_fixture").notNull().default(false),
  },
  (t) => [index("service_areas_zone_idx").on(t.zoneCode)],
);

// ── People ───────────────────────────────────────────────────────────────────
export const patients = pgTable("patients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(), // E.164
  email: text("email"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const physiotherapists = pgTable("physiotherapists", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  specialties: rehabDomainEnum("specialties").array().notNull().default(sql`'{}'`),
  zoneCodes: text("zone_codes").array().notNull().default(sql`'{}'`),
  doesOnline: boolean("does_online").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

/** id equals the Supabase auth user id (or a fixed id for the development-only login). */
export const staffUsers = pgTable("staff_users", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: staffRoleEnum("role").notNull().default("staff"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

// ── Availability ─────────────────────────────────────────────────────────────
export const availabilityTemplates = pgTable("availability_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  serviceType: serviceTypeEnum("service_type").notNull(),
  zoneCode: text("zone_code"), // null for ONLINE
  weekday: smallint("weekday").notNull(), // 0 = Sunday … 6 = Saturday (Asia/Kolkata)
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  slotMinutes: integer("slot_minutes").notNull(),
  capacity: integer("capacity").notNull(),
  active: boolean("active").notNull().default(true),
  isDevFixture: boolean("is_dev_fixture").notNull().default(false),
  createdAt: createdAt(),
});

export const blackoutDates = pgTable("blackout_dates", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: date("date").notNull(),
  serviceType: serviceTypeEnum("service_type"), // null = all services
  zoneCode: text("zone_code"), // null = all zones
  reason: text("reason"),
});

export const slots = pgTable(
  "slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceType: serviceTypeEnum("service_type").notNull(),
    zoneCode: text("zone_code"), // null for ONLINE
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull(),
    status: slotStatusEnum("status").notNull().default("OPEN"),
    templateId: uuid("template_id").references(() => availabilityTemplates.id, { onDelete: "set null" }),
    isDevFixture: boolean("is_dev_fixture").notNull().default(false),
  },
  (t) => [
    unique("slots_pool_start_uq").on(t.serviceType, t.zoneCode, t.startsAt).nullsNotDistinct(),
    index("slots_lookup_idx").on(t.serviceType, t.startsAt),
  ],
);

// ── Pricing ──────────────────────────────────────────────────────────────────
/** Encodes docs/BUSINESS_RULES.md §2. Seeded from src/lib/pricing/seed-data.ts. */
export const pricingRules = pgTable("pricing_rules", {
  id: text("id").primaryKey(), // register id, e.g. "P-1"
  serviceType: serviceTypeEnum("service_type").notNull(),
  kind: pricingRuleKindEnum("kind").notNull(),
  amountPaise: integer("amount_paise"), // null while the rule's value is unknown
  currency: text("currency").notNull().default("INR"),
  status: ruleStatusEnum("status").notNull().default("DRAFT"),
  /** BUSINESS_RULES P-1: chargeable in Razorpay TEST mode while CONFIRMED. */
  testModeChargeable: boolean("test_mode_chargeable").notNull().default(false),
  dimensions: jsonb("dimensions").$type<Record<string, unknown>>().notNull().default({}),
  version: integer("version").notNull().default(1),
  description: text("description").notNull(),
  confirmedBy: text("confirmed_by"),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  updatedAt: updatedAt(),
});

/** Encodes docs/BUSINESS_RULES.md §3. DRAFT offers may have null terms; they cannot leave DRAFT until complete. */
export const offers = pgTable("offers", {
  id: text("id").primaryKey(), // register id, e.g. "O-1"
  name: text("name").notNull(),
  status: ruleStatusEnum("status").notNull().default("DRAFT"),
  kind: offerKindEnum("kind").notNull(),
  percent: integer("percent"),
  amountPaise: integer("amount_paise"),
  paidSessions: integer("paid_sessions"),
  bonusSessions: integer("bonus_sessions"),
  eligibility: jsonb("eligibility").$type<Record<string, unknown>>(),
  validFrom: timestamp("valid_from", { withTimezone: true }),
  validUntil: timestamp("valid_until", { withTimezone: true }),
  appliesToServices: serviceTypeEnum("applies_to_services").array(),
  stackingGroup: text("stacking_group"),
  sessionExpiryDays: integer("session_expiry_days"),
  transferable: boolean("transferable"),
  refundPolicyRef: text("refund_policy_ref"),
  version: integer("version").notNull().default(1),
  confirmedBy: text("confirmed_by"),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  updatedAt: updatedAt(),
});

// ── Bookings ─────────────────────────────────────────────────────────────────
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingRef: text("booking_ref").notNull().unique(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id),
    patientName: text("patient_name").notNull(),
    patientPhone: text("patient_phone").notNull(),
    patientEmail: text("patient_email"),
    patientRelation: patientRelationEnum("patient_relation").notNull(),
    serviceType: serviceTypeEnum("service_type").notNull(),
    conditionSlug: text("condition_slug").references(() => conditions.slug),
    slotId: uuid("slot_id")
      .notNull()
      .references(() => slots.id),
    preferredDate: date("preferred_date").notNull(),
    slotStartsAt: timestamp("slot_starts_at", { withTimezone: true }).notNull(),
    slotEndsAt: timestamp("slot_ends_at", { withTimezone: true }).notNull(),
    address: text("address"),
    pincode: text("pincode"),
    zoneCode: text("zone_code"),
    notesEncrypted: bytea("notes_encrypted"),
    assignedPhysiotherapistId: uuid("assigned_physiotherapist_id").references(() => physiotherapists.id),
    pricePaise: integer("price_paise").notNull(),
    discountPaise: integer("discount_paise").notNull().default(0),
    finalAmountPaise: integer("final_amount_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    priceSnapshot: jsonb("price_snapshot").$type<Record<string, unknown>>().notNull(),
    pricingRuleVersion: text("pricing_rule_version").notNull(),
    bookingStatus: bookingStatusEnum("booking_status").notNull().default("RESERVED"),
    paymentStatus: paymentStatusEnum("payment_status"),
    paymentId: text("payment_id"),
    paymentOrderId: text("payment_order_id"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
    holdExtended: boolean("hold_extended").notNull().default(false),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    accessTokenHash: text("access_token_hash").notNull(),
    consentVersion: text("consent_version").notNull(),
    source: text("source"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("bookings_slot_status_idx").on(t.slotId, t.bookingStatus),
    index("bookings_status_hold_idx").on(t.bookingStatus, t.holdExpiresAt),
    index("bookings_phone_idx").on(t.patientPhone),
    index("bookings_created_idx").on(t.createdAt),
  ],
);

export const paymentOrders = pgTable("payment_orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id),
  razorpayOrderId: text("razorpay_order_id").notNull().unique(),
  amountPaise: integer("amount_paise").notNull(),
  currency: text("currency").notNull(),
  receipt: text("receipt").notNull(),
  status: orderStatusEnum("status").notNull().default("CREATED"),
  createdAt: createdAt(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id),
  paymentOrderId: uuid("payment_order_id")
    .notNull()
    .references(() => paymentOrders.id),
  razorpayPaymentId: text("razorpay_payment_id").notNull().unique(),
  amountPaise: integer("amount_paise").notNull(),
  currency: text("currency").notNull(),
  method: text("method"),
  status: paymentStatusEnum("status").notNull(),
  errorCode: text("error_code"),
  errorDescription: text("error_description"),
  verifiedVia: paymentVerifiedViaEnum("verified_via"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const refunds = pgTable("refunds", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id),
  razorpayRefundId: text("razorpay_refund_id").unique(),
  amountPaise: integer("amount_paise").notNull(),
  status: refundStatusEnum("status").notNull().default("PENDING"),
  reason: text("reason"),
  initiatedBy: uuid("initiated_by").references(() => staffUsers.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const webhookEvents = pgTable("webhook_events", {
  eventId: text("event_id").primaryKey(), // x-razorpay-event-id
  eventType: text("event_type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  result: text("result"),
});

// ── Operations ───────────────────────────────────────────────────────────────
export const assignments = pgTable("assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id),
  physiotherapistId: uuid("physiotherapist_id")
    .notNull()
    .references(() => physiotherapists.id),
  assignedBy: uuid("assigned_by").references(() => staffUsers.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  active: boolean("active").notNull().default(true),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id),
  physiotherapistId: uuid("physiotherapist_id").references(() => physiotherapists.id),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("SCHEDULED"),
});

/** Modelled for offers O-1/O-2. Not used until those offers are ACTIVE (BUSINESS_RULES §3). */
export const packagePurchases = pgTable("package_purchases", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id),
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  paidSessions: integer("paid_sessions").notNull(),
  bonusSessions: integer("bonus_sessions").notNull(),
  createdAt: createdAt(),
});

/** Call-back requests: unserved areas, and home requests while home checkout is disabled. */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: leadKindEnum("kind").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    pincode: text("pincode"),
    serviceType: serviceTypeEnum("service_type").notNull(),
    conditionSlug: text("condition_slug").references(() => conditions.slug),
    patientRelation: patientRelationEnum("patient_relation"),
    preferredDate: date("preferred_date"),
    preferredWindow: text("preferred_window"),
    notesEncrypted: bytea("notes_encrypted"),
    consent: boolean("consent").notNull(),
    consentVersion: text("consent_version").notNull(),
    source: text("source"),
    status: leadStatusEnum("status").notNull().default("NEW"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("leads_status_created_idx").on(t.status, t.createdAt)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actor: text("actor").notNull(), // staff user id | "system" | "patient"
    entity: text("entity").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    fromState: text("from_state"),
    toState: text("to_state"),
    reason: text("reason"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId)],
);

