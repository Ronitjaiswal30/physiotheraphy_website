import type { Queryable } from "@/lib/db/core";
import { offers, pricingRules } from "@/lib/db/schema";

import type { OfferRecord, PricingRuleRecord } from "./types";

export async function loadPricingRules(db: Queryable): Promise<PricingRuleRecord[]> {
  const rows = await db.select().from(pricingRules);
  return rows.map((r) => ({
    id: r.id,
    serviceType: r.serviceType,
    kind: r.kind,
    amountPaise: r.amountPaise,
    currency: r.currency,
    status: r.status,
    testModeChargeable: r.testModeChargeable,
    dimensions: r.dimensions,
    version: r.version,
    description: r.description,
  }));
}

export async function loadOffers(db: Queryable): Promise<OfferRecord[]> {
  const rows = await db.select().from(offers);
  return rows.map((o) => ({
    id: o.id,
    name: o.name,
    status: o.status,
    kind: o.kind,
    percent: o.percent,
    amountPaise: o.amountPaise,
    paidSessions: o.paidSessions,
    bonusSessions: o.bonusSessions,
    eligibility: o.eligibility,
    validFrom: o.validFrom,
    validUntil: o.validUntil,
    appliesToServices: o.appliesToServices,
    stackingGroup: o.stackingGroup,
    version: o.version,
  }));
}
