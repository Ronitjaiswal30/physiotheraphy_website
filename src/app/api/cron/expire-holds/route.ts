import { handle, jsonError, jsonOk } from "@/lib/http";
import { expireLapsedHolds } from "@/lib/booking/expire";
import { isAuthorizedCron } from "@/lib/security/cron";
import { getDomainContext } from "@/lib/server/context";

/** GET /api/cron/expire-holds — Marks lapsed holds EXPIRED (every 5 min). Vercel Cron only (Bearer CRON_SECRET). */
export const GET = handle(async (request: Request) => {
  if (!isAuthorizedCron(request)) return jsonError(401, "UNAUTHORIZED", "Unauthorized.");
  return jsonOk(await expireLapsedHolds(await getDomainContext()));
});
