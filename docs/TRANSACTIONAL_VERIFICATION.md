# CORE — Transactional Verification (Razorpay TEST + Staging)

> **Status (2026-10-05): INCOMPLETE — real-environment verification NOT RUN.**
> The required credentials are not available in this environment (§1).
> Nothing in this document reports a real Razorpay or Supabase result that did not happen. Every real-environment check below is marked **NOT RUN**. The evidence tables must be filled in from an actual run.
>
> **Stop condition:** the gate in §9 is **not met**. Visual / 3D work must not start.

---

## 1. Environment check (values never printed)

Checked with `node --env-file-if-exists=.env.local --env-file-if-exists=.env.staging` (presence only).

| Variable | Purpose | Status |
|---|---|---|
| `RAZORPAY_KEY_ID` (`rzp_test_…`) | Razorpay TEST key id | ❌ MISSING |
| `RAZORPAY_KEY_SECRET` | Razorpay TEST secret | ❌ MISSING |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay TEST webhook secret | ❌ MISSING |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public key id for Checkout | ❌ MISSING |
| `DATABASE_URL` (`postgres://…`) | Supabase staging Postgres | ❌ MISSING |
| `SUPABASE_URL` | Supabase Auth (staff) | ❌ MISSING |
| `SUPABASE_ANON_KEY` | Supabase Auth (staff, server-side) | ❌ MISSING |
| `.env.staging` | Staging environment file | ❌ not present |

**Needed from the project team:** a Razorpay account in TEST mode (keys and webhook secret), a Supabase staging project (pooled connection string, URL, anon key), at least one staff user created in Supabase Auth, and a public HTTPS URL for webhooks (staging deploy or a tunnel such as cloudflared/ngrok).

---

## 2. What IS verified now (without credentials)

| Area | Evidence | Result |
|---|---|---|
| Server-determined amount (₹250) | `POST /api/quote` → 25000 paise; reservation stores `final_amount_paise` 25000 even when the client sends `finalAmountPaise: 1` (manual API run, foundation milestone) | ✅ |
| Client cannot override amount | Same run + `tests/integration/payments.test.ts` (order amount read from the DB) | ✅ |
| Order created server-side, linked to booking, one open order per booking | `ensureOrder` with fake gateway; DB partial unique index | ✅ (fake gateway) |
| Signature, API fetch, order/amount/currency match, `SUCCESS` + `CONFIRMED` only after server verification | `tests/integration/payments.test.ts` (T-1, T-4, T-7, T-12, T-13, T-15) | ✅ (fake gateway) |
| Webhook signature on raw body, event-id dedupe, out-of-order safety, unknown event ignored | `payments.test.ts` (T-8, T-9, T-14) and `admin-operations.test.ts` (unknown event) | ✅ (signed fixtures) |
| Failed payment, refresh, duplicate callback, duplicate webhook, amount mismatch → `NEEDS_REVIEW`, invalid signature | Integration suite + E2E refresh test | ✅ (fake gateway / browser) |
| Reconciliation after a lost callback | `payments.test.ts` (T-11) | ✅ (fake gateway) |
| Refund mechanism (full, partial, idempotent, gated, gateway failure, webhook race) | `tests/integration/admin-operations.test.ts` (T-17, T-18) | ✅ (fake gateway) |
| Admin assignment / completion / no-show / review resolution, audit log | `admin-operations.test.ts` | ✅ |
| Browser E2E: home call-back, online booking to review, security | `npm run test:e2e` — 20 passed, 2 skipped (real-Razorpay tests skip without keys) | ✅ |
| RLS deny-all | `tests/integration/database.test.ts` (non-owner role sees 0 rows) on PGlite | ✅ (PGlite) · ❌ NOT RUN on Supabase |

The fake gateway proves CORE's logic, not Razorpay's behaviour. The sections below are what remains.

---

## 3. Real Razorpay TEST transaction — NOT RUN

**Runbook**
1. Put the TEST keys in `.env.local` (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_WEBHOOK_SECRET`).
2. `npm run env:check` must show "Razorpay TEST configured".
3. `npm run build && npm start`, then book an online consultation at `/book?service=online`.
4. Pay in Razorpay Checkout using one of Razorpay's documented TEST methods (test card / `success@razorpay` UPI).
5. Fill in the evidence below from the app logs, `/admin/bookings/<id>` and the Razorpay TEST dashboard.

**Evidence** (record ids; never secrets)

| # | Check | Expected | Observed | Result |
|---|---|---|---|---|
| R-1 | Server quote | 25000 paise, INR | | NOT RUN |
| R-2 | Order created server-side | `order_…`, amount 25000, receipt = booking ref | | NOT RUN |
| R-3 | Checkout opened with that order id | same `order_…` | | NOT RUN |
| R-4 | Payment response returned | `razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature` | | NOT RUN |
| R-5 | Server signature verification | pass (log `order.created` → verify OK) | | NOT RUN |
| R-6 | Server payment fetch | status `captured` | | NOT RUN |
| R-7 | Order id matches booking | equal | | NOT RUN |
| R-8 | Booking ref matches (`notes.booking_ref`, receipt) | equal | | NOT RUN |
| R-9 | Amount = server quote | 25000 | | NOT RUN |
| R-10 | Currency | INR | | NOT RUN |
| R-11 | Payment state | `SUCCESS` (`verified_via` CHECKOUT or WEBHOOK) | | NOT RUN |
| R-12 | Booking state | `CONFIRMED` | | NOT RUN |
| R-13 | Confirmation page | "Booking confirmed" via server status | | NOT RUN |

---

## 4. Real webhook — NOT RUN

**Runbook**
1. Expose the app over HTTPS: a staging URL, or `cloudflared tunnel --url http://localhost:3000`.
2. In the Razorpay TEST dashboard, add a webhook to `https://<host>/api/webhooks/razorpay` with secret = `RAZORPAY_WEBHOOK_SECRET`. Subscribe to `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`.
3. Make a TEST payment, and close the browser before the callback for case 1.
4. Resend the same event from the dashboard to prove duplicate handling.
5. Re-verify Razorpay's current documentation on event names, retry policy, capture settings and CSP origins (BUILD_ROADMAP Step 12).

| # | Check | Expected | Observed | Result |
|---|---|---|---|---|
| W-1 | Signature verified on the raw body | 200; `webhook.processed` log | | NOT RUN |
| W-2 | `x-razorpay-event-id` stored | row in `webhook_events` | | NOT RUN |
| W-3 | Booking/payment reconciled from the webhook alone | `CONFIRMED` / `SUCCESS` | | NOT RUN |
| W-4 | Same event re-sent | `duplicate: true`; no state change; still one `payments` row | | NOT RUN |
| W-5 | Invalid signature (curl with a wrong header) | 400; no `webhook_events` row | | NOT RUN |
| W-6 | Unknown event type | recorded, `ignored_unknown_event` | | NOT RUN |

---

## 5. Real failure tests — NOT RUN

| # | Scenario | How | Expected | Observed | Result |
|---|---|---|---|---|---|
| F-1 | Failed payment | Razorpay test failure method | Payment `FAILED`; booking stays `RESERVED` → `EXPIRED` | | NOT RUN |
| F-2 | Refresh during checkout | Reload the Review page mid-payment | Same booking ref, same order id | | NOT RUN (E2E proves same booking without keys) |
| F-3 | Duplicate payment callback | Re-POST `/api/payments/verify` with the same body | `newlyConfirmed: false`; one payment row | | NOT RUN |
| F-4 | Duplicate webhook | §4 W-4 | Idempotent | | NOT RUN |
| F-5 | Amount mismatch | Not reproducible against real Razorpay (orders fix the amount) | Covered by the integration test T-12 | | N/A (simulated) |
| F-6 | Invalid webhook signature | §4 W-5 | Rejected | | NOT RUN |
| F-7 | Unknown webhook event | §4 W-6 | Ignored / logged | | NOT RUN |
| F-8 | Refund (TEST) | `/admin/bookings/<id>` → Cancel → Refund | Refund `PENDING` → `PROCESSED` via webhook; payment `REFUNDED` | | NOT RUN |

---

## 6. Supabase staging — NOT RUN

**Runbook**
1. Create a Supabase project in the Mumbai region (`ap-south-1`).
2. Set `APP_ENV=staging`, `DATABASE_URL` (pooled connection string), `SUPABASE_URL`, `SUPABASE_ANON_KEY` and the required secrets in the Vercel staging environment (or `.env.staging` locally; never committed).
3. Run `npm run db:migrate`, then `npm run db:seed` (reference data only).
4. **Do not** run `db:seed:dev` (it refuses outside development). Staging availability and service areas must be entered as clearly-labelled staging data or come from CORE.
5. In Supabase Auth, create the staff user and insert the matching `staff_users` row (`id` = auth user id).
6. Sign in at `/admin/login`, enrol TOTP at `/admin/mfa`, then verify.

| # | Check | Expected | Observed | Result |
|---|---|---|---|---|
| S-1 | Migrations applied | `0000_init`, `0001_security_and_integrity` | | NOT RUN |
| S-2 | Schema | 21 tables (`tests/integration/database.test.ts` queries, run against staging) | | NOT RUN |
| S-3 | RLS | All 21 tables `relrowsecurity = true`; anon/authenticated have no grants; PostgREST `select` from `bookings` with the anon key returns nothing | | NOT RUN |
| S-4 | Connection from app (`bom1`) | `/api/serviceability` responds | | NOT RUN |
| S-5 | Staff sign-in (password) | Redirect to `/admin/mfa` | | NOT RUN |
| S-6 | MFA enrolment + verify | AAL2 → `/admin` | | NOT RUN |
| S-7 | Session without MFA | `/admin` redirects to `/admin/mfa` | | NOT RUN |
| S-8 | Non-staff Supabase user | Redirect with "not an active CORE staff account" | | NOT RUN |

---

## 7. Admin (built and tested locally)

| Capability | Status |
|---|---|
| Booking detail (reference, service, date, time, payment state, booking state, patient contact, audited notes reveal, history) | ✅ `/admin/bookings/[id]` |
| Physiotherapist roster + assignment / reassignment / unassignment, overlap warning, session record | ✅ `/admin/physiotherapists`, booking detail |
| Complete / no-show / resolve `NEEDS_REVIEW` / cancel — state machine only | ✅ |
| Re-check with Razorpay | ✅ (fake gateway) · NOT RUN against Razorpay |
| Refund (mechanism only; policy unresolved; `REFUNDS_ENABLED` gate, default off in production) | ✅ (fake gateway) · NOT RUN against Razorpay |
| Supabase staff login + TOTP MFA | Built · NOT RUN (no Supabase project) |

## 8. Home physiotherapy

Unchanged and verified by E2E: Home Physiotherapy → serviceability → call-back request → admin lead. There is no payment path; `POST /api/bookings` for HOME returns `409 HOME_CHECKOUT_DISABLED`.

## 9. Gate status

| Gate | Status |
|---|---|
| REAL RAZORPAY TEST PAYMENT | ❌ NOT RUN (no TEST keys) |
| WEBHOOK | ❌ NOT RUN (no webhook secret / public URL) |
| SUPABASE STAGING | ❌ NOT RUN (no Supabase project) |
| ADMIN AUTH/MFA | ⚠️ Dev-login path verified by E2E; Supabase + MFA path NOT RUN |
| BROWSER E2E | ✅ 20 passed · ⚠️ 2 real-Razorpay tests skipped until keys exist |

**Result: the transactional system is NOT yet ready for visual implementation.**
