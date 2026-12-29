# CORE physiotherapy: website, booking and payments

Website and booking platform for CORE, a physiotherapy practice offering online consultations and home physiotherapy.

**Status: built and tested in Razorpay TEST mode against a fake gateway. Not deployed.** The project needs a deploy
target, a database and Razorpay TEST keys from the project team before a real test-mode run (see
[What the client must provide](#what-the-client-must-provide)). The build rejects live Razorpay keys (`rzp_live_…`),
so no real payment is possible.

## What's in it

- **Public site:** service pages, a condition finder with a progressive 3D body atlas (2D fallback without WebGL,
  opt-in under Save-Data), pricing from one source, FAQ with structured data, and WCAG 2.2 AA checks (axe).
- **Online booking:** slot selection, a 15-minute hold with a "need more time?" extension, a server-quoted price and
  Razorpay Checkout (TEST mode). Home physiotherapy uses PIN-code serviceability and a call-back request.
- **Payments:** order creation for the server-side amount; checkout signature verification plus an API re-check;
  HMAC-verified webhooks; duplicate callbacks and events processed once; amount or currency mismatches sent to
  `NEEDS_REVIEW`; a reconciliation cron for payments whose browser closed or whose Razorpay call timed out; late
  payments handled against remaining capacity.
- **Admin:** bookings, payments, leads, availability and closed dates, offers, physiotherapist roster and an audit log.
  Staff sign-in uses Supabase Auth with TOTP MFA (a dev-only password login exists for local work and E2E).
- **Data:** PostgreSQL via Drizzle. Row-level security is deny-all on every table, and bookings use `SELECT … FOR UPDATE`
  slot locking (an integration test shows 20 concurrent attempts never exceed capacity).

Stack: Next.js 16, React 19, TypeScript, Tailwind 4, Drizzle ORM, PGlite (dev/test) / Supabase Postgres (deployed),
Razorpay, Supabase Auth, Resend, Cloudflare Turnstile, Three.js, Sentry hooks, Vitest, Playwright + axe.

## Run locally

```bash
npm ci
cp .env.example .env.local   # leave DATABASE_URL empty → embedded PGlite at .data/pglite
npm run db:seed:dev          # development fixtures
npm run dev
```

No accounts are needed locally: PGlite replaces Postgres, Turnstile is skipped in development when its secret is
empty, and emails are logged instead of sent.

## Tests

| Command | What it runs |
|---|---|
| `npm run verify` | typecheck, lint, content/route guards, Drizzle schema check, Vitest unit + integration (115 tests) |
| `npm run build && npm run check:client-secrets` | production build, then a scan proving no server secret reaches the client bundle |
| `npm run test:e2e` | Playwright on the production build (mobile + desktop): public pages, booking flow, admin, security, axe |

The payment cases in `tests/integration/payments.test.ts` (IDs T-1…T-16 from
[docs/TRANSACTIONAL_VERIFICATION.md](docs/TRANSACTIONAL_VERIFICATION.md)) run against a fake Razorpay gateway. They
have **not** yet been run against Razorpay's real TEST environment; that needs the keys below.

CI (GitHub Actions, `.github/workflows/ci.yml`) runs all three on every push and pull request.

## Deploying a test-mode staging site

Everything in the code is ready. These steps need accounts the project team owns:

1. **Database and staff auth:** create a Supabase project (free tier works for staging; Mumbai region matches
   `vercel.json`). Copy the pooled connection string, the project URL and the anon key. Run
   `DATABASE_URL=… npm run db:migrate && npm run db:seed`. Create one staff user in Supabase Auth.
2. **Razorpay TEST keys:** in the Razorpay dashboard in TEST mode, create an API key pair and a webhook pointing at
   `https://<staging-host>/api/webhooks/razorpay` with a webhook secret.
3. **Host:** import the repository into Vercel (or run `npx vercel login` then `npx vercel --prod` from this folder)
   and set the environment variables from `.env.example` with `APP_ENV=staging`. The env schema refuses to start
   staging without every required secret.
4. **Crons:** `vercel.json` runs `expire-holds` every 5 minutes and `reconcile-payments` every 10 minutes. **Vercel's
   Hobby plan only allows daily cron jobs and is for non-commercial use**, so a client site needs a Pro plan on the
   client's account, or an external scheduler calling those routes with `Authorization: Bearer $CRON_SECRET`.
5. Run the manual checks in [docs/TRANSACTIONAL_VERIFICATION.md](docs/TRANSACTIONAL_VERIFICATION.md) (real TEST
   payment, webhook delivery, reconciliation, Supabase MFA sign-in), then record the results.

## What the client must provide

| Item | Used for |
|---|---|
| Razorpay TEST key id + key secret, webhook secret | Payments in staging (`RAZORPAY_*`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`) |
| Supabase pooled DB URL, project URL, anon key; one staff account | Database and admin sign-in (`DATABASE_URL`, `SUPABASE_*`) |
| A Vercel project (or other Node host) and the staging domain | Hosting and the webhook URL |
| Cloudflare Turnstile site key + secret | Spam protection on public forms |
| Resend API key, sender address, staff alert email | Booking and lead emails (optional; skipped when empty) |
| Business decisions in [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md) (online consultation delivery method, refund policy) | Turning on online consultations and refunds |
| Before going live: Razorpay **live** keys and KYC, plus a code change to allow them | Real payments (intentionally blocked in this build) |

More detail: [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) (what is done, verified and blocked) and
[docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md).
