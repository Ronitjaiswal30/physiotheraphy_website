/**
 * Reference-data seed (safe in every environment; idempotent):
 *   - services
 *   - conditions (slug + domain) from src/content/conditions.ts — content is the source
 *   - pricing rules and offers from src/lib/pricing/seed-data.ts (BUSINESS_RULES.md)
 *
 * Pricing rows are inserted ON CONFLICT DO NOTHING so a seed never overwrites a state
 * change made later by staff. Changing a seeded rule after first insert is done by a
 * reviewed migration, per BUSINESS_RULES §1.
 */
import { CONDITIONS } from "../../content/conditions";
import { SERVICES } from "../../content/services";
import { OFFER_SEED, PRICING_RULE_SEED } from "../pricing/seed-data";

import type { Queryable } from "./core";
import { conditions, offers, pricingRules, services } from "./schema";

export async function seedReferenceData(db: Queryable): Promise<void> {
  for (const s of Object.values(SERVICES)) {
    await db.insert(services).values({ code: s.code, name: s.name }).onConflictDoUpdate({ target: services.code, set: { name: s.name } });
  }
  for (const c of CONDITIONS) {
    await db.insert(conditions).values({ slug: c.slug, domain: c.domain }).onConflictDoUpdate({ target: conditions.slug, set: { domain: c.domain } });
  }
  for (const r of PRICING_RULE_SEED) {
    await db.insert(pricingRules).values(r).onConflictDoNothing();
  }
  for (const o of OFFER_SEED) {
    await db.insert(offers).values(o).onConflictDoNothing();
  }
}
