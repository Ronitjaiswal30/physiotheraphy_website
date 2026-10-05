/**
 * pricing.seed — the data encoding of docs/BUSINESS_RULES.md (§2 prices, §3 offers).
 * This file is the ONLY place in the codebase where rupee amounts are written.
 * Changing a state here requires a dated confirmation in BUSINESS_RULES §6.
 *
 * Deliberately absent: the separate future physiotherapist module (BUSINESS_RULES §4).
 */
import type { OfferRecord, PricingRuleRecord } from "./types";

export const PRICING_RULE_SEED: PricingRuleRecord[] = [
  {
    id: "P-1",
    serviceType: "ONLINE",
    kind: "BASE",
    amountPaise: 25_000, // ₹250
    currency: "INR",
    status: "CONFIRMED",
    // Chargeable in Razorpay TEST mode only, until P-1.1/P-1.2 are answered and the rule is ACTIVE.
    testModeChargeable: true,
    dimensions: {},
    version: 1,
    description: "Online Consultation — ₹250 per consultation (BUSINESS_RULES P-1).",
  },
  {
    id: "P-2",
    serviceType: "HOME",
    kind: "DISPLAY_FROM",
    amountPaise: 74_900, // from ₹749
    currency: "INR",
    status: "CONFIRMED",
    testModeChargeable: false,
    dimensions: {},
    version: 1,
    description: "Home Physiotherapy — display 'from ₹749' only; never charged (BUSINESS_RULES P-2).",
  },
  {
    id: "P-2a",
    serviceType: "HOME",
    kind: "BASE",
    amountPaise: null, // unknown — CORE has not supplied the home price matrix
    currency: "INR",
    status: "DRAFT",
    testModeChargeable: false,
    dimensions: {},
    version: 1,
    description:
      "Home price matrix — chargeable home price. DRAFT: dimensions and amounts not supplied (BUSINESS_RULES P-2a).",
  },
];

const draftOffer = (o: Pick<OfferRecord, "id" | "name" | "kind"> & Partial<OfferRecord>): OfferRecord => ({
  status: "DRAFT",
  percent: null,
  amountPaise: null,
  paidSessions: null,
  bonusSessions: null,
  eligibility: null,
  validFrom: null,
  validUntil: null,
  appliesToServices: null,
  stackingGroup: null,
  version: 1,
  ...o,
});

export const OFFER_SEED: OfferRecord[] = [
  draftOffer({ id: "O-1", name: "10-session package (10 paid + 2 complimentary)", kind: "BONUS_SESSIONS", paidSessions: 10, bonusSessions: 2 }),
  draftOffer({ id: "O-2", name: "20-session package (20 paid + 4 complimentary)", kind: "BONUS_SESSIONS", paidSessions: 20, bonusSessions: 4 }),
  // No age threshold, applicable services or stacking rule — all unconfirmed (BUSINESS_RULES O-3).
  draftOffer({ id: "O-3", name: "Senior Citizen Rehabilitation Offer", kind: "PERCENT", percent: 30 }),
];
