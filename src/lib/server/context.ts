import "server-only";

import type { DomainContext } from "@/lib/booking/context";
import { getDb } from "@/lib/db/client";
import { env } from "@/lib/env";
import type { PaymentGateway } from "@/lib/payments/gateway";
import { createRazorpayGateway } from "@/lib/payments/razorpay";

let gateway: PaymentGateway | null | undefined;

function getGateway(): PaymentGateway | null {
  if (gateway === undefined) {
    const e = env();
    gateway = e.paymentsConfigured ? createRazorpayGateway(e.RAZORPAY_KEY_ID as string, e.RAZORPAY_KEY_SECRET as string) : null;
  }
  return gateway;
}

/** Builds the domain context for a request from validated env (server-only). */
export async function getDomainContext(): Promise<DomainContext> {
  const e = env();
  return {
    db: await getDb(),
    appEnv: e.APP_ENV,
    mode: e.paymentMode,
    bookingTokenPepper: e.BOOKING_TOKEN_PEPPER,
    notesKey: e.NOTES_ENCRYPTION_KEY,
    holdMinutes: e.HOLD_MINUTES,
    now: () => new Date(),
    gateway: getGateway(),
    razorpayKeyId: e.RAZORPAY_KEY_ID ?? null,
    razorpayKeySecret: e.RAZORPAY_KEY_SECRET ?? null,
    razorpayWebhookSecret: e.RAZORPAY_WEBHOOK_SECRET ?? null,
    refundsEnabled: e.refundsEnabled,
  };
}
