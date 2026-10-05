import { generateSlots } from "@/lib/booking/availability";
import { handle, jsonError, jsonOk } from "@/lib/http";
import { isAuthorizedCron } from "@/lib/security/cron";
import { getDomainContext } from "@/lib/server/context";

/**
 * GET /api/cron/generate-slots — materialises slots 21 days ahead from availability
 * templates (nightly). With no CORE templates in production this creates nothing.
 * Vercel Cron only (Bearer CRON_SECRET).
 */
export const GET = handle(async (request: Request) => {
  if (!isAuthorizedCron(request)) return jsonError(401, "UNAUTHORIZED", "Unauthorized.");
  const ctx = await getDomainContext();
  return jsonOk(await generateSlots(ctx, ctx.db, 21));
});
