import { z } from "zod";

import { getCondition } from "@/content/conditions";
import { checkServiceability } from "@/lib/booking/serviceability";
import { conditionSlugSchema, pincodeSchema } from "@/lib/booking/validation";
import { handle, jsonOk, parseJson } from "@/lib/http";
import { quote } from "@/lib/pricing/engine";
import { loadOffers, loadPricingRules } from "@/lib/pricing/repository";
import { getDomainContext } from "@/lib/server/context";

const bodySchema = z.object({
  service: z.enum(["home", "online"]),
  conditionSlug: conditionSlugSchema.optional(),
  pincode: pincodeSchema.optional(),
});

/**
 * POST /api/quote — the authoritative price for display at the Review step.
 * The amount actually charged is recomputed inside POST /api/bookings.
 */
export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, bodySchema);
  const ctx = await getDomainContext();
  const serviceType = body.service === "home" ? "HOME" : "ONLINE";
  const zone = body.pincode ? await checkServiceability(ctx, ctx.db, body.pincode) : null;
  const [rules, offers] = await Promise.all([loadPricingRules(ctx.db), loadOffers(ctx.db)]);
  const q = quote(rules, offers, {
    serviceType,
    facts: {
      domain: body.conditionSlug ? getCondition(body.conditionSlug)?.domain : undefined,
      zoneCode: zone?.serviceable ? zone.zoneCode : undefined,
      conditionSlug: body.conditionSlug,
    },
    at: ctx.now(),
    mode: ctx.mode,
  });
  return jsonOk(
    q.chargeable
      ? { chargeable: true, pricePaise: q.pricePaise, discountPaise: q.discountPaise, finalAmountPaise: q.finalAmountPaise, currency: q.currency, discounts: q.discounts.map((d) => d.label) }
      : { chargeable: false, reason: q.reason },
  );
});
