import { after } from "next/server";
import { z } from "zod";

import { createLead } from "@/lib/booking/leads";
import {
  CONSENT_VERSION,
  conditionSlugSchema,
  isoDateSchema,
  nameSchema,
  notesSchema,
  optionalEmailSchema,
  phoneSchema,
  pincodeSchema,
  relationSchema,
} from "@/lib/booking/validation";
import { ApiError, clientIp, handle, jsonOk, parseJson } from "@/lib/http";
import { sendLeadAlert } from "@/lib/notifications/email";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { getDomainContext } from "@/lib/server/context";

const bodySchema = z.object({
  service: z.enum(["home", "online"]),
  name: nameSchema,
  phone: phoneSchema,
  email: optionalEmailSchema,
  pincode: pincodeSchema.optional(),
  conditionSlug: conditionSlugSchema.optional(),
  relation: relationSchema.optional(),
  preferredDate: isoDateSchema.optional(),
  preferredWindow: z.enum(["MORNING", "AFTERNOON", "EVENING"]).optional(),
  notes: notesSchema,
  consent: z.literal(true, { error: "Please agree so we can contact you." }),
  turnstileToken: z.string().optional(),
  source: z.string().max(40).optional(),
});

/** POST /api/leads — call-back request (unserved area, or home request while home checkout is disabled). */
export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, bodySchema);
  if (!(await verifyTurnstile(body.turnstileToken, clientIp(request)))) {
    throw new ApiError(403, "BOT_CHECK_FAILED", "Please complete the security check and try again.");
  }
  const ctx = await getDomainContext();
  const lead = await createLead(ctx, {
    serviceType: body.service === "home" ? "HOME" : "ONLINE",
    name: body.name,
    phone: body.phone,
    email: body.email,
    pincode: body.pincode,
    conditionSlug: body.conditionSlug,
    relation: body.relation,
    preferredDate: body.preferredDate,
    preferredWindow: body.preferredWindow,
    notes: body.notes,
    consent: body.consent,
    consentVersion: CONSENT_VERSION,
    source: body.source,
  });
  after(() => sendLeadAlert(lead.kind));
  return jsonOk({ received: true, kind: lead.kind }, 201);
});
