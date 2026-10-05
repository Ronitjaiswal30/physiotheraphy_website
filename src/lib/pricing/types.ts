import type { OfferKind, PricingRuleKind, RuleStatus, ServiceType } from "@/lib/domain/states";

export interface PricingRuleRecord {
  id: string;
  serviceType: ServiceType;
  kind: PricingRuleKind;
  amountPaise: number | null;
  currency: string;
  status: RuleStatus;
  testModeChargeable: boolean;
  /** Dimension constraints, e.g. { domain: "neurological" } or { zoneCode: "Z1" }. Empty = applies to all. */
  dimensions: Record<string, unknown>;
  version: number;
  description: string;
}

export interface OfferRecord {
  id: string;
  name: string;
  status: RuleStatus;
  kind: OfferKind;
  percent: number | null;
  amountPaise: number | null;
  paidSessions: number | null;
  bonusSessions: number | null;
  eligibility: Record<string, unknown> | null;
  validFrom: Date | null;
  validUntil: Date | null;
  appliesToServices: ServiceType[] | null;
  stackingGroup: string | null;
  version: number;
}

export type PaymentMode = "test" | "live";

export interface QuoteInput {
  serviceType: ServiceType;
  /** Facts used to match rule dimensions. */
  facts: { domain?: string; zoneCode?: string; conditionSlug?: string };
  /** Self-declared eligibility facts (e.g. age) — verified at the visit. */
  eligibilityFacts?: Record<string, unknown>;
  at: Date;
  mode: PaymentMode;
}

export interface QuoteLine {
  ruleId: string;
  label: string;
  amountPaise: number;
}

export type Quote =
  | {
      chargeable: true;
      serviceType: ServiceType;
      currency: "INR";
      basePaise: number;
      adjustments: QuoteLine[];
      discounts: QuoteLine[];
      pricePaise: number;
      discountPaise: number;
      finalAmountPaise: number;
      /** e.g. "P-1@v1" or "P-2a@v2+O-3@v1" — stored on the booking. */
      ruleVersion: string;
    }
  | {
      chargeable: false;
      serviceType: ServiceType;
      reason: "NO_CHARGEABLE_PRICE";
    };
