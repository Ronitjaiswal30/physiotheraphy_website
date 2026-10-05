import "server-only";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Verifies a Turnstile token. Outside development a secret is mandatory (env schema).
 * In development without a secret, verification is skipped with a warning.
 */
export async function verifyTurnstile(token: string | undefined, remoteIp?: string | null): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (env().APP_ENV === "development") {
      logger.warn("turnstile.skipped", { reason: "TURNSTILE_SECRET_KEY not set (development only)" });
      return true;
    }
    return false;
  }
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(5000) });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    logger.error("turnstile.error", { message: (error as Error).message });
    return false;
  }
}
