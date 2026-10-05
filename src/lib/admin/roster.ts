/**
 * Physiotherapist roster used for assignment (BOOKING_PAYMENT_ARCHITECTURE §12).
 * Deliberately excludes any commercial / payout data (BUSINESS_RULES §4).
 */
import { eq } from "drizzle-orm";
import { z } from "zod";

import type { Queryable } from "@/lib/db/core";
import { auditLog, physiotherapists } from "@/lib/db/schema";
import { REHAB_DOMAINS } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";

export const physiotherapistInput = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  specialties: z.array(z.enum(REHAB_DOMAINS)).default([]),
  zoneCodes: z
    .string()
    .default("")
    .transform((v) => v.split(",").map((z) => z.trim()).filter(Boolean)),
  doesOnline: z.boolean().default(false),
});

export async function createPhysiotherapist(db: Queryable, input: z.input<typeof physiotherapistInput>, staffId: string): Promise<string> {
  const parsed = physiotherapistInput.safeParse(input);
  if (!parsed.success) throw new ApiError(422, "VALIDATION_FAILED", parsed.error.issues[0]?.message ?? "Invalid details.");
  const [row] = await db.insert(physiotherapists).values(parsed.data).returning({ id: physiotherapists.id });
  await db.insert(auditLog).values({ actor: staffId, entity: "physiotherapist", entityId: row.id, action: "create" });
  return row.id;
}

export async function setPhysiotherapistActive(db: Queryable, id: string, active: boolean, staffId: string): Promise<void> {
  await db.update(physiotherapists).set({ active }).where(eq(physiotherapists.id, id));
  await db.insert(auditLog).values({ actor: staffId, entity: "physiotherapist", entityId: id, action: active ? "activate" : "deactivate" });
}
