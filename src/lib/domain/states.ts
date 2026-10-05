/**
 * Canonical status vocabularies (docs/BOOKING_PAYMENT_ARCHITECTURE.md §2, §3, §4.3;
 * docs/BUSINESS_RULES.md §1). These arrays are the single source for both the
 * database enums and the state machines. Do not add alternate names.
 */

export const BOOKING_STATUSES = [
  "RESERVED",
  "CONFIRMED",
  "ASSIGNED",
  "COMPLETED",
  "EXPIRED",
  "CANCELLED",
  "NO_SHOW",
  "NEEDS_REVIEW",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "CREATED",
  "PENDING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Offer / pricing-rule lifecycle. Only ACTIVE is visible or chargeable (with the documented exceptions). */
export const RULE_STATUSES = ["DRAFT", "CONFIRMED", "ACTIVE", "EXPIRED"] as const;
export type RuleStatus = (typeof RULE_STATUSES)[number];

export const ORDER_STATUSES = ["CREATED", "PAID", "CLOSED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const REFUND_STATUSES = ["PENDING", "PROCESSED", "FAILED"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export const LEAD_STATUSES = ["NEW", "CONTACTED", "CLOSED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_KINDS = ["UNSERVED_AREA", "HOME_REQUEST"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const SLOT_STATUSES = ["OPEN", "CLOSED"] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];

export const SERVICE_TYPES = ["HOME", "ONLINE"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const PATIENT_RELATIONS = ["SELF", "FAMILY"] as const;
export type PatientRelation = (typeof PATIENT_RELATIONS)[number];

export const STAFF_ROLES = ["owner", "staff"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const PAYMENT_VERIFIED_VIA = ["CHECKOUT", "WEBHOOK", "RECONCILE"] as const;
export type PaymentVerifiedVia = (typeof PAYMENT_VERIFIED_VIA)[number];

export const OFFER_KINDS = ["PERCENT", "FIXED", "BONUS_SESSIONS"] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];

/**
 * BASE         — a chargeable price.
 * DISPLAY_FROM — a "from ₹X" display price only; never charged (e.g. home physiotherapy P-2).
 * ADJUSTMENT   — a surcharge/discount dimension of a price matrix (zone, condition…).
 */
export const PRICING_RULE_KINDS = ["BASE", "DISPLAY_FROM", "ADJUSTMENT"] as const;
export type PricingRuleKind = (typeof PRICING_RULE_KINDS)[number];

export const REHAB_DOMAINS = ["orthopedic", "neurological", "cardiopulmonary"] as const;
export type RehabDomain = (typeof REHAB_DOMAINS)[number];

/** Booking statuses that consume slot capacity (holds count only while unexpired). */
export const CAPACITY_CONSUMING_STATUSES = [
  "CONFIRMED",
  "ASSIGNED",
  "COMPLETED",
  "NO_SHOW",
  "NEEDS_REVIEW",
] as const satisfies readonly BookingStatus[];
