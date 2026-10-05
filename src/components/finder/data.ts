import "server-only";

import { CONDITIONS } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { REGIONS } from "@/content/regions";
import { getPublicPricing } from "@/lib/pricing/public";

import type { FinderData } from "./types";

/** Builds the finder's props from the single content registry + pricing source. */
export async function getFinderData(): Promise<FinderData> {
  const pricing = await getPublicPricing();
  return {
    conditions: CONDITIONS.map(({ slug, name, domain, regions, recommendedServices }) => ({ slug, name, domain, regions, recommendedServices })),
    regions: REGIONS.map(({ id, label, view }) => ({ id, label, view })),
    domains: DOMAINS.map(({ slug, name, lens }) => ({ slug, name, lens })),
    prices: pricing.prices,
  };
}
