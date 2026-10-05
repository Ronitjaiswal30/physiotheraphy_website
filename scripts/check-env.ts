/**
 * `npm run env:check` — validates the current environment against the schema
 * without printing any values.
 */
import { parseServerEnv } from "../src/lib/config/env-schema";

try {
  const env = parseServerEnv(process.env);
  console.log(`Environment OK (APP_ENV=${env.APP_ENV})`);
  console.log(`  database:         ${env.DATABASE_URL.startsWith("pglite://") ? "PGlite (dev)" : "Postgres"}`);
  console.log(`  payments:         ${env.paymentsConfigured ? "Razorpay TEST configured" : "not configured"}`);
  console.log(`  webhooks:         ${env.webhooksConfigured ? "configured" : "not configured"}`);
  console.log(`  admin auth:       ${env.supabaseAuthConfigured ? "Supabase" : env.devAdminLoginEnabled ? "dev login (development only)" : "NOT CONFIGURED (admin locked)"}`);
  console.log(`  email:            ${env.RESEND_API_KEY ? "Resend" : "not configured (skipped)"}`);
  console.log(`  online delivery:  ${env.ONLINE_CONSULTATION_DELIVERY_METHOD}`);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
