import "server-only";

import { unstable_cache } from "next/cache";

import { getDb } from "@/lib/db/client";
import type { ServiceType } from "@/lib/domain/states";
import { env } from "@/lib/env";

import { isServiceChargeable, publicPrices, type PublicServicePrice } from "./engine";
import { loadOffers, loadPricingRules } from "./repository";
import type { OfferRecord } from "./types";

export const PRICING_CACHE_TAG = "pricing";

export interface PublicPricing {
  prices: Partial<Record<ServiceType, PublicServicePrice>>;
  /** Only ACTIVE offers. DRAFT/CONFIRMED offers are never exposed. */
  activeOffers: Pick<OfferRecord, "id" | "name" | "kind" | "percent" | "paidSessions" | "bonusSessions">[];
  /** Whether a paid checkout exists for each service in the current payment mode. */
  checkoutEnabled: Record<ServiceType, boolean>;
  /** Exact prices whose rule is ACTIVE (live) — the only prices published as a schema.org Offer. */
  activePrices: Partial<Record<ServiceType, { amountPaise: number }>>;
}

async function load(): Promise<PublicPricing> {
  const db = await getDb();
  const [rules, allOffers] = await Promise.all([loadPricingRules(db), loadOffers(db)]);
  const mode = env().paymentMode;
  // TEST-mode checkout is never offered on the production site (no production payment is possible).
  const checkoutOpen = !(env().APP_ENV === "production" && mode === "test");
  return {
    prices: Object.fromEntries(publicPrices(rules).map((p) => [p.serviceType, p])),
    activeOffers: allOffers
      .filter((o) => o.status === "ACTIVE")
      .map(({ id, name, kind, percent, paidSessions, bonusSessions }) => ({ id, name, kind, percent, paidSessions, bonusSessions })),
    checkoutEnabled: {
      HOME: checkoutOpen && isServiceChargeable(rules, "HOME", mode),
      ONLINE: checkoutOpen && isServiceChargeable(rules, "ONLINE", mode),
    },
    activePrices: Object.fromEntries(
      rules
        .filter((r) => r.status === "ACTIVE" && r.kind === "BASE" && r.amountPaise !== null && Object.keys(r.dimensions).length === 0)
        .map((r) => [r.serviceType, { amountPaise: r.amountPaise as number }]),
    ),
  };
}

/** The one public pricing reader (TECHNICAL_ARCHITECTURE §7). Cached with tag "pricing". */
export const getPublicPricing = unstable_cache(load, ["public-pricing"], {
  tags: [PRICING_CACHE_TAG],
  revalidate: 3600,
});
