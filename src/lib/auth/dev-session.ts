import { hmacSha256Hex, safeEqual } from "@/lib/security/crypto";

/**
 * DEVELOPMENT-ONLY admin session (APP_ENV=development + ADMIN_DEV_PASSWORD).
 * The env schema rejects ADMIN_DEV_PASSWORD in staging/production, and
 * `requireStaff` ignores this cookie outside development.
 */
export const DEV_SESSION_COOKIE = "core_admin_dev";
const TTL_MS = 8 * 60 * 60 * 1000;

export function signDevSession(staffId: string, secret: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ sub: staffId, exp: now + TTL_MS })).toString("base64url");
  return `${payload}.${hmacSha256Hex(secret, payload)}`;
}

export function verifyDevSession(value: string | undefined, secret: string, now = Date.now()): string | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature || !safeEqual(hmacSha256Hex(secret, payload), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    return typeof data.sub === "string" && typeof data.exp === "number" && data.exp > now ? data.sub : null;
  } catch {
    return null;
  }
}
