/**
 * `npm run check:client-secrets` — run AFTER `next build`. Scans every file that
 * can reach the browser (.next/static) for:
 *   - the NAMES of server-only secrets (a sign that server code leaked into a client bundle)
 *   - the actual VALUES of any server secrets present in the current environment
 *   - server-only modules (Razorpay Node SDK, postgres, PGlite, Drizzle)
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const SECRET_NAMES = [
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "DATABASE_URL",
  "SUPABASE_ANON_KEY",
  "ADMIN_DEV_PASSWORD",
  "ADMIN_SESSION_SECRET",
  "RESEND_API_KEY",
  "TURNSTILE_SECRET_KEY",
  "CRON_SECRET",
  "BOOKING_TOKEN_PEPPER",
  "NOTES_ENCRYPTION_KEY",
];
const SERVER_MODULE_MARKERS = ["razorpay/dist/razorpay", "@electric-sql/pglite", "postgres-js", "drizzle-orm/pg-core", "node:crypto"];

const dir = path.join(process.cwd(), ".next", "static");
if (!existsSync(dir)) {
  console.error("✗ .next/static not found — run `npm run build` first.");
  process.exit(1);
}

function walk(d, out = []) {
  for (const name of readdirSync(d)) {
    const full = path.join(d, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(js|mjs|css|json|html|map)$/.test(name)) out.push(full);
  }
  return out;
}

const values = SECRET_NAMES.map((n) => [n, process.env[n]]).filter(([, v]) => v && v.length >= 8);
const findings = [];
const files = walk(dir);
for (const file of files) {
  const content = readFileSync(file, "utf8");
  for (const name of SECRET_NAMES) if (content.includes(name)) findings.push(`${file}: contains secret name ${name}`);
  for (const [name, value] of values) if (content.includes(value)) findings.push(`${file}: contains the VALUE of ${name}`);
  for (const marker of SERVER_MODULE_MARKERS) if (content.includes(marker)) findings.push(`${file}: contains server module marker "${marker}"`);
}

if (findings.length) {
  console.error(`✗ Possible secret/server-code exposure in client bundles:\n  ${findings.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ No server secrets or server-only modules in ${files.length} client files (${values.length} secret values checked).`);
