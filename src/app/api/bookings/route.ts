import { z } from "zod";

import { createReservation } from "@/lib/booking/holds";
import {
  CONSENT_VERSION,
  conditionSlugSchema,
  nameSchema,
  notesSchema,
  optionalEmailSchema,
  phoneSchema,
  pincodeSchema,
  relationSchema,
} from "@/lib/booking/validation";
import { ApiError, clientIp, handle, jsonOk, parseJson } from "@/lib/http";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { getDomainContext } from "@/lib/server/context";

const bodySchema = z
  .object({
    idempotencyKey: z.uuid(),
    service: z.enum(["home", "online"]),
    slotId: z.uuid(),
    conditionSlug: conditionSlugSchema.optional(),
    name: nameSchema,
    phone: phoneSchema,
    email: optionalEmailSchema,
    relation: relationSchema,
    address: z.string().trim().min(5).max(300).optional(),
    pincode: pincodeSchema.optional(),
    notes: notesSchema,
    consent: z.literal(true, { error: "Please agree to the privacy terms to continue." }),
    familyConsent: z.boolean().optional(),
    turnstileToken: z.string().optional(),
    source: z.string().max(40).optional(),
  })
  .refine((b) => b.relation !== "FAMILY" || b.familyConsent === true, {
    message: "Please confirm you have the patient's permission to share their details.",
  });

/**
 * POST /api/bookings — creates a RESERVED booking with a slot hold.
 * Any amount sent by the client is ignored; the server quotes the price.
 */
export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, bodySchema);
  if (!(await verifyTurnstile(body.turnstileToken, clientIp(request)))) {
    throw new ApiError(403, "BOT_CHECK_FAILED", "Please complete the security check and try again.");
  }
  const ctx = await getDomainContext();
  const result = await createReservation(ctx, {
    idempotencyKey: body.idempotencyKey,
    serviceType: body.service === "home" ? "HOME" : "ONLINE",
    slotId: body.slotId,
    conditionSlug: body.conditionSlug,
    patient: { name: body.name, phone: body.phone, email: body.email, relation: body.relation },
    address: body.address,
    pincode: body.pincode,
    notes: body.notes,
    consentVersion: CONSENT_VERSION,
    source: body.source,
  });
  return jsonOk(
    {
      bookingRef: result.bookingRef,
      accessToken: result.accessToken,
      holdExpiresAt: result.holdExpiresAt.toISOString(),
      finalAmountPaise: result.finalAmountPaise,
      currency: result.currency,
    },
    result.reused ? 200 : 201,
  );
});
