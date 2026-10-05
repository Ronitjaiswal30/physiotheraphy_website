/**
 * Call-back leads (BOOKING_PAYMENT_ARCHITECTURE §13.2, interim home flow):
 *   - UNSERVED_AREA: PIN code outside the service area.
 *   - HOME_REQUEST:  serviceable home request while home checkout is disabled.
 * A lead never consumes slot capacity and never takes payment.
 */
import { auditLog, leads } from "@/lib/db/schema";
import type { PatientRelation, ServiceType } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";
import { encryptNotes } from "@/lib/security/crypto";

import type { DomainContext } from "./context";
import { checkServiceability } from "./serviceability";

export interface LeadInput {
  serviceType: ServiceType;
  name: string;
  phone: string;
  email?: string;
  pincode?: string;
  conditionSlug?: string;
  relation?: PatientRelation;
  preferredDate?: string;
  preferredWindow?: "MORNING" | "AFTERNOON" | "EVENING";
  notes?: string;
  consent: boolean;
  consentVersion: string;
  source?: string;
}

export async function createLead(ctx: DomainContext, input: LeadInput): Promise<{ id: string; kind: "UNSERVED_AREA" | "HOME_REQUEST" }> {
  if (!input.consent) throw new ApiError(422, "CONSENT_REQUIRED", "Please agree so we can contact you.");

  let kind: "UNSERVED_AREA" | "HOME_REQUEST" = "UNSERVED_AREA";
  if (input.serviceType === "HOME") {
    if (!input.pincode) throw new ApiError(422, "PINCODE_REQUIRED", "Enter your PIN code.");
    const area = await checkServiceability(ctx, ctx.db, input.pincode);
    // The server decides the lead kind; the client cannot claim serviceability.
    kind = area.serviceable ? "HOME_REQUEST" : "UNSERVED_AREA";
  }

  return ctx.db.transaction(async (tx) => {
    const [lead] = await tx
      .insert(leads)
      .values({
        kind,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        pincode: input.pincode ?? null,
        serviceType: input.serviceType,
        conditionSlug: input.conditionSlug ?? null,
        patientRelation: input.relation ?? null,
        preferredDate: input.preferredDate ?? null,
        preferredWindow: input.preferredWindow ?? null,
        notesEncrypted: input.notes ? encryptNotes(input.notes, ctx.notesKey) : null,
        consent: true,
        consentVersion: input.consentVersion,
        source: input.source ?? null,
      })
      .returning({ id: leads.id });
    await tx.insert(auditLog).values({ actor: "patient", entity: "lead", entityId: lead.id, action: "create", toState: "NEW", reason: kind });
    return { id: lead.id, kind };
  });
}
