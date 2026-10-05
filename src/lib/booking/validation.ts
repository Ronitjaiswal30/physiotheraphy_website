import { z } from "zod";

import { isKnownCondition } from "@/content/conditions";
import { PATIENT_RELATIONS } from "@/lib/domain/states";

/** Indian PIN code: 6 digits, first digit 1–9. */
export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code.");

/** Normalises Indian mobile numbers to E.164 (+91XXXXXXXXXX). */
export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const normalized = normalizeIndianPhone(v);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number." });
      return z.NEVER;
    }
    return normalized;
  });

export const nameSchema = z.string().trim().min(2, "Enter a name.").max(120);
export const emailSchema = z.email("Enter a valid email address.").max(254);
export const optionalEmailSchema = z
  .union([z.literal(""), emailSchema])
  .optional()
  .transform((v) => (v ? v : undefined));

export const conditionSlugSchema = z
  .string()
  .refine(isKnownCondition, "Choose a condition from the list.");

export const relationSchema = z.enum(PATIENT_RELATIONS);

/** Optional free-text notes. Encrypted at rest; never logged. */
export const notesSchema = z
  .string()
  .trim()
  .max(500, "Please keep notes under 500 characters.")
  .optional()
  .transform((v) => (v ? v : undefined));

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date.");

/** Current consent text version (docs/BOOKING_PAYMENT_ARCHITECTURE.md §1.5). Bump when wording changes. */
export const CONSENT_VERSION = "2026-10-05.draft";
