import type { AppEnv } from "@/lib/config/env-schema";
import type { Db } from "@/lib/db/core";
import type { PaymentGateway } from "@/lib/payments/gateway";
import type { PaymentMode } from "@/lib/pricing/types";

/**
 * Everything domain logic needs, injected — so the same code runs in route
 * handlers (built from env) and in tests (PGlite + fake gateway + fixed clock).
 */
export interface DomainContext {
  db: Db;
  appEnv: AppEnv;
  mode: PaymentMode;
  bookingTokenPepper: string;
  notesKey: string;
  holdMinutes: number;
  now: () => Date;
  gateway: PaymentGateway | null;
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
  razorpayWebhookSecret: string | null;
  /** Refund action gate (BUSINESS_RULES P-4 unresolved): off in production unless explicitly enabled. */
  refundsEnabled: boolean;
}

/** Development fixtures are never served in production. */
export function includeDevFixtures(ctx: Pick<DomainContext, "appEnv">): boolean {
  return ctx.appEnv !== "production";
}
