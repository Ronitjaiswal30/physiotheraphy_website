import { handle, jsonError, jsonOk } from "@/lib/http";
import { reconcilePayments } from "@/lib/payments/reconcile";
import { isAuthorizedCron } from "@/lib/security/cron";
import { getDomainContext } from "@/lib/server/context";

/** GET /api/cron/reconcile-payments — Reconciles unsettled payments with Razorpay (every 10 min). Vercel Cron only (Bearer CRON_SECRET). */
export const GET = handle(async (request: Request) => {
  if (!isAuthorizedCron(request)) return jsonError(401, "UNAUTHORIZED", "Unauthorized.");
  return jsonOk(await reconcilePayments(await getDomainContext()));
});
