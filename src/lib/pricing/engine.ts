/**
 * Pricing engine — pure functions over rule data (BOOKING_PAYMENT_ARCHITECTURE §13).
 * The server computes every chargeable amount here; client-supplied amounts are never used.
 */
import type { ServiceType } from "@/lib/domain/states";

import type { OfferRecord, PaymentMode, PricingRuleRecord, Quote, QuoteInput, QuoteLine } from "./types";

/** A rule may be charged when ACTIVE, or when CONFIRMED and explicitly test-mode chargeable in TEST mode. */
export function isRuleChargeable(rule: PricingRuleRecord, mode: PaymentMode): boolean {
  if (rule.amountPaise === null) return false;
  if (rule.status === "ACTIVE") return true;
  return rule.status === "CONFIRMED" && rule.testModeChargeable && mode === "test";
}

/** A rule may be displayed publicly when CONFIRMED or ACTIVE (BUSINESS_RULES §1, rule 1). */
export function isRuleDisplayable(rule: PricingRuleRecord): boolean {
  return rule.amountPaise !== null && (rule.status === "CONFIRMED" || rule.status === "ACTIVE");
}

function dimensionsMatch(rule: PricingRuleRecord, facts: QuoteInput["facts"]): boolean {
  return Object.entries(rule.dimensions).every(([key, value]) => (facts as Record<string, unknown>)[key] === value);
}

const specificity = (rule: PricingRuleRecord) => Object.keys(rule.dimensions).length;

export function isOfferApplicable(offer: OfferRecord, input: QuoteInput): boolean {
  if (offer.status !== "ACTIVE") return false;
  if (offer.validFrom && input.at < offer.validFrom) return false;
  if (offer.validUntil && input.at > offer.validUntil) return false;
  if (!offer.appliesToServices?.includes(input.serviceType)) return false;
  // Bonus-session packages do not change a single-session price.
  if (offer.kind === "BONUS_SESSIONS") return false;
  return eligibilitySatisfied(offer.eligibility, input.eligibilityFacts ?? {});
}

/** Minimal, explicit eligibility vocabulary. Unknown keys fail closed. */
function eligibilitySatisfied(rule: Record<string, unknown> | null, facts: Record<string, unknown>): boolean {
  if (!rule) return false;
  for (const [key, expected] of Object.entries(rule)) {
    if (key === "minAge") {
      if (typeof facts.age !== "number" || typeof expected !== "number" || facts.age < expected) return false;
    } else if (key === "always") {
      if (expected !== true) return false;
    } else {
      return false;
    }
  }
  return true;
}

function offerDiscount(offer: OfferRecord, basePaise: number): number {
  if (offer.kind === "PERCENT" && offer.percent) return Math.floor((basePaise * offer.percent) / 100);
  if (offer.kind === "FIXED" && offer.amountPaise) return offer.amountPaise;
  return 0;
}

export function quote(rules: PricingRuleRecord[], offers: OfferRecord[], input: QuoteInput): Quote {
  const candidates = rules
    .filter((r) => r.serviceType === input.serviceType && r.kind === "BASE")
    .filter((r) => isRuleChargeable(r, input.mode) && dimensionsMatch(r, input.facts))
    .sort((a, b) => specificity(b) - specificity(a));

  const base = candidates[0];
  if (!base || base.amountPaise === null) {
    return { chargeable: false, serviceType: input.serviceType, reason: "NO_CHARGEABLE_PRICE" };
  }
  if (base.currency !== "INR") throw new Error(`Rule ${base.id} has unsupported currency.`);

  const adjustments: QuoteLine[] = rules
    .filter((r) => r.serviceType === input.serviceType && r.kind === "ADJUSTMENT" && r.status === "ACTIVE")
    .filter((r) => r.amountPaise !== null && dimensionsMatch(r, input.facts))
    .map((r) => ({ ruleId: r.id, label: r.description, amountPaise: r.amountPaise as number }));

  const pricePaise = base.amountPaise + adjustments.reduce((sum, a) => sum + a.amountPaise, 0);

  // At most one offer per stacking group: the one giving the largest discount.
  const bestPerGroup = new Map<string, { offer: OfferRecord; amount: number }>();
  for (const offer of offers.filter((o) => isOfferApplicable(o, input))) {
    const group = offer.stackingGroup ?? offer.id;
    const amount = offerDiscount(offer, pricePaise);
    const current = bestPerGroup.get(group);
    if (!current || amount > current.amount) bestPerGroup.set(group, { offer, amount });
  }
  const discounts: QuoteLine[] = [...bestPerGroup.values()]
    .filter((d) => d.amount > 0)
    .map((d) => ({ ruleId: d.offer.id, label: d.offer.name, amountPaise: d.amount }));
  const discountPaise = Math.min(pricePaise, discounts.reduce((sum, d) => sum + d.amountPaise, 0));

  const versions = [base, ...rules.filter((r) => adjustments.some((a) => a.ruleId === r.id))].map(
    (r) => `${r.id}@v${r.version}`,
  );
  for (const d of discounts) {
    const offer = offers.find((o) => o.id === d.ruleId);
    if (offer) versions.push(`${offer.id}@v${offer.version}`);
  }

  return {
    chargeable: true,
    serviceType: input.serviceType,
    currency: "INR",
    basePaise: base.amountPaise,
    adjustments,
    discounts,
    pricePaise,
    discountPaise,
    finalAmountPaise: pricePaise - discountPaise,
    ruleVersion: versions.join("+"),
  };
}

/** Whether checkout is possible for a service in the given mode (any chargeable BASE rule exists). */
export function isServiceChargeable(rules: PricingRuleRecord[], serviceType: ServiceType, mode: PaymentMode): boolean {
  return rules.some((r) => r.serviceType === serviceType && r.kind === "BASE" && isRuleChargeable(r, mode));
}

export interface PublicServicePrice {
  serviceType: ServiceType;
  display: "exact" | "from";
  amountPaise: number;
}

/**
 * Public display prices. A BASE rule displays as an exact price; a DISPLAY_FROM rule as "from".
 * If a service has a displayable BASE rule without dimensions it is shown exactly; otherwise the
 * lowest displayable amount is shown as "from".
 */
export function publicPrices(rules: PricingRuleRecord[]): PublicServicePrice[] {
  const result: PublicServicePrice[] = [];
  for (const serviceType of ["HOME", "ONLINE"] as const) {
    const displayable = rules.filter((r) => r.serviceType === serviceType && isRuleDisplayable(r));
    if (displayable.length === 0) continue;
    const exact = displayable.filter((r) => r.kind === "BASE" && specificity(r) === 0);
    if (exact.length === 1 && displayable.every((r) => r.kind !== "DISPLAY_FROM")) {
      result.push({ serviceType, display: "exact", amountPaise: exact[0].amountPaise as number });
    } else {
      const lowest = Math.min(...displayable.map((r) => r.amountPaise as number));
      result.push({ serviceType, display: "from", amountPaise: lowest });
    }
  }
  return result;
}
