import "server-only";

import { env } from "@/lib/env";

import { safeEqual } from "./crypto";

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. No secret configured → always denied. */
export function isAuthorizedCron(request: Request): boolean {
  const secret = env().CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return safeEqual(header, `Bearer ${secret}`);
}
