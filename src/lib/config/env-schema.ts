import { z } from "zod";

/**
 * Environment schema (pure; no server-only import so it can be unit-tested and
 * used by `npm run env:check`). The runtime accessor lives in `src/lib/env.ts`.
 *
 * Environments are separated by APP_ENV, not NODE_ENV: staging builds run with
 * NODE_ENV=production but must still use Razorpay TEST keys.
 */

export const APP_ENVS = ["development", "staging", "production"] as const;
export type AppEnv = (typeof APP_ENVS)[number];

/**
 * Delivery method for online consultations. Unresolved CORE input
 * (BUSINESS_RULES P-1.1). Only UNCONFIGURED exists until CORE decides; add the
 * confirmed method here, never a guessed one.
 */
export const ONLINE_CONSULTATION_DELIVERY_METHODS = ["UNCONFIGURED"] as const;

const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const DEV_DATABASE_URL = "pglite://.data/pglite";
// Development-only defaults. Rejected outside development by the refinements below.
const DEV_BOOKING_TOKEN_PEPPER = "dev-only-pepper-do-not-use-outside-development-0000";
const DEV_NOTES_ENCRYPTION_KEY = "ZGV2LW9ubHkta2V5LWRvLW5vdC11c2UtaW4tcHJvZCE="; // 32 bytes, dev only

export const serverEnvSchema = z
  .object({
    APP_ENV: z.enum(APP_ENVS).default("development"),

    DATABASE_URL: optionalString,

    RAZORPAY_KEY_ID: optionalString,
    RAZORPAY_KEY_SECRET: optionalString,
    RAZORPAY_WEBHOOK_SECRET: optionalString,
    NEXT_PUBLIC_RAZORPAY_KEY_ID: optionalString,

    SUPABASE_URL: optionalString,
    SUPABASE_ANON_KEY: optionalString,

    ADMIN_DEV_PASSWORD: optionalString,
    ADMIN_SESSION_SECRET: optionalString,

    RESEND_API_KEY: optionalString,
    EMAIL_FROM: optionalString,
    STAFF_ALERT_EMAIL: optionalString,

    TURNSTILE_SECRET_KEY: optionalString,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,

    CRON_SECRET: optionalString,
    BOOKING_TOKEN_PEPPER: optionalString,
    NOTES_ENCRYPTION_KEY: optionalString,

    SENTRY_DSN: optionalString,
    NEXT_PUBLIC_SENTRY_DSN: optionalString,
    NEXT_PUBLIC_SITE_URL: optionalString,

    ONLINE_CONSULTATION_DELIVERY_METHOD: z
      .enum(ONLINE_CONSULTATION_DELIVERY_METHODS)
      .default("UNCONFIGURED"),

    /**
     * Refund action gate. The cancellation/refund policy is unresolved (BUSINESS_RULES P-4),
     * so refunds default OFF in production and ON in development/staging (TEST mode).
     */
    REFUNDS_ENABLED: z.enum(["true", "false"]).optional(),

    HOLD_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
    CHECKOUT_TIMEOUT_SECONDS: z.coerce.number().int().min(120).max(1800).default(600),
  })
  .superRefine((env, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const deployed = env.APP_ENV !== "development";

    // --- Payments: TEST MODE ONLY in this build -------------------------------
    if (env.RAZORPAY_KEY_ID && !env.RAZORPAY_KEY_ID.startsWith("rzp_test_")) {
      issue(
        "RAZORPAY_KEY_ID",
        "Only Razorpay TEST keys (rzp_test_…) are accepted. Live payments are not enabled in this build.",
      );
    }
    if (env.RAZORPAY_KEY_ID && !env.RAZORPAY_KEY_SECRET) {
      issue("RAZORPAY_KEY_SECRET", "Required when RAZORPAY_KEY_ID is set.");
    }
    if (env.NEXT_PUBLIC_RAZORPAY_KEY_ID !== env.RAZORPAY_KEY_ID) {
      issue("NEXT_PUBLIC_RAZORPAY_KEY_ID", "Must equal RAZORPAY_KEY_ID (the public key id).");
    }
    if (env.RAZORPAY_KEY_SECRET && env.RAZORPAY_KEY_SECRET === env.RAZORPAY_KEY_ID) {
      issue("RAZORPAY_KEY_SECRET", "Secret must not equal the key id.");
    }

    // --- Database ----------------------------------------------------------------
    if (deployed) {
      if (!env.DATABASE_URL) issue("DATABASE_URL", "Required outside development.");
      else if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL)) {
        issue("DATABASE_URL", "Must be a postgres:// URL outside development (PGlite is dev/test only).");
      }
    }

    // --- Admin auth --------------------------------------------------------------
    if (env.ADMIN_DEV_PASSWORD) {
      if (deployed) issue("ADMIN_DEV_PASSWORD", "Development-only admin login must not be set outside development.");
      if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 32) {
        issue("ADMIN_SESSION_SECRET", "Required (≥ 32 chars) when ADMIN_DEV_PASSWORD is set.");
      }
      if (env.ADMIN_DEV_PASSWORD.length < 12) issue("ADMIN_DEV_PASSWORD", "Use at least 12 characters.");
    }

    // --- Secrets that have dev defaults must be explicit when deployed ---------
    if (deployed) {
      for (const key of ["CRON_SECRET", "BOOKING_TOKEN_PEPPER", "NOTES_ENCRYPTION_KEY", "TURNSTILE_SECRET_KEY"] as const) {
        if (!env[key]) issue(key, "Required outside development.");
      }
      if (env.BOOKING_TOKEN_PEPPER === DEV_BOOKING_TOKEN_PEPPER) issue("BOOKING_TOKEN_PEPPER", "Dev default not allowed.");
      if (env.NOTES_ENCRYPTION_KEY === DEV_NOTES_ENCRYPTION_KEY) issue("NOTES_ENCRYPTION_KEY", "Dev default not allowed.");
      if (!env.NEXT_PUBLIC_SITE_URL) issue("NEXT_PUBLIC_SITE_URL", "Required outside development.");
    }
    if (env.CRON_SECRET && env.CRON_SECRET.length < 16) issue("CRON_SECRET", "Use at least 16 characters.");
    if (env.BOOKING_TOKEN_PEPPER && env.BOOKING_TOKEN_PEPPER.length < 32) {
      issue("BOOKING_TOKEN_PEPPER", "Use at least 32 characters.");
    }
    if (env.NOTES_ENCRYPTION_KEY && Buffer.from(env.NOTES_ENCRYPTION_KEY, "base64").length !== 32) {
      issue("NOTES_ENCRYPTION_KEY", "Must be 32 bytes, base64-encoded.");
    }
  })
  .transform((env) => ({
    ...env,
    DATABASE_URL: env.DATABASE_URL ?? DEV_DATABASE_URL,
    BOOKING_TOKEN_PEPPER: env.BOOKING_TOKEN_PEPPER ?? DEV_BOOKING_TOKEN_PEPPER,
    NOTES_ENCRYPTION_KEY: env.NOTES_ENCRYPTION_KEY ?? DEV_NOTES_ENCRYPTION_KEY,
    NEXT_PUBLIC_SITE_URL: env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    paymentsConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
    webhooksConfigured: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
    supabaseAuthConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
    devAdminLoginEnabled: env.APP_ENV === "development" && Boolean(env.ADMIN_DEV_PASSWORD),
    refundsEnabled: env.REFUNDS_ENABLED ? env.REFUNDS_ENABLED === "true" : env.APP_ENV !== "production",
    /** Payment mode is TEST in every environment of this build. */
    paymentMode: "test" as const,
  }));

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join("\n")}`);
  }
  return result.data;
}

/** Public (browser-safe) variables. Only these may be prefixed NEXT_PUBLIC_. */
export const PUBLIC_ENV_KEYS = [
  "NEXT_PUBLIC_RAZORPAY_KEY_ID",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "NEXT_PUBLIC_SENTRY_DSN",
  "NEXT_PUBLIC_SITE_URL",
] as const;

/** Server-only secrets. Used by the client-bundle secret scan. */
export const SERVER_SECRET_KEYS = [
  "DATABASE_URL",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "SUPABASE_ANON_KEY",
  "ADMIN_DEV_PASSWORD",
  "ADMIN_SESSION_SECRET",
  "RESEND_API_KEY",
  "TURNSTILE_SECRET_KEY",
  "CRON_SECRET",
  "BOOKING_TOKEN_PEPPER",
  "NOTES_ENCRYPTION_KEY",
  "SENTRY_DSN",
] as const;
