# CORE — Booking & Payment Architecture

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Related:** [BUSINESS_RULES.md](BUSINESS_RULES.md) (prices, offers, policies) · [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §4.2 (API surface), §10 (security) · [BUILD_ROADMAP.md](BUILD_ROADMAP.md) Steps 10–14, 20

This is a **real** booking and payment system from v1. It is not a placeholder. Razorpay's official documentation and security guidance are the source of truth at implementation time. The Razorpay behaviours described below **must be re-verified against the current docs in Step 12**.

---

## 1. Patient journey

### 1.1 Entry points (booking is one tap away from discovery)
Hero CTA · Condition Finder recommendation · every condition, rehabilitation and service page · `/pricing` · final homepage CTA · header "Book" · mobile action bar "Book".

Each entry deep-links with whatever it knows, e.g. `/book?service=home&condition=knee-osteoarthritis`.

### 1.2 Steps (`/book`; step state in query params so Back works)

| # | Step | Home Physiotherapy | Online Consultation | Server call |
|---|---|---|---|---|
| 1 | **What do you need?** | Choose Home | Choose Online | — (skipped if `service` is in the URL) |
| 2 | **Where?** | Pincode → serviceability. **Unserved → callback/WhatsApp lead form; flow ends without payment** | Skipped | `GET /api/serviceability` |
| 3 | **What are you looking for?** | Condition category (from the content list; required) | Condition category (optional) | — |
| 4 | **When?** | Date → available slots for the zone | Date → available online slots | `GET /api/availability` |
| 5 | **Your details** | Name, phone, email, who the patient is (self / family member), **full address**, optional notes, consents | Name, phone, email, who the patient is, optional notes, consents | — (client validation; re-validated at step 6) |
| 6 | **Review** | Service, date, time window, address, price, discount, **final amount**, cancellation summary. **Entering this step creates the hold** (countdown shown) | Same, minus address | `POST /api/quote`, then `POST /api/bookings` (Turnstile) |
| 7 | **Pay** | Razorpay Checkout | Razorpay Checkout | `POST /api/bookings/[ref]/order`, then `POST /api/payments/verify` |
| 8 | **Confirmation** | "Booking confirmed", booking ID, service, date and time, amount paid, help/contact | Same, plus how the consultation will be delivered (P-1.1) | `GET /api/bookings/[ref]/status` (polls until terminal) |

**Why "Where?" comes before "What?" for home visits.** A patient outside the service area must find out *before* investing effort. This order also lets availability be scoped to the zone.

**Why the hold starts at Review, not at slot selection.** It avoids holding inventory while a patient is still typing details. If the chosen slot fills in between, the Review step shows "That time was just taken" with the nearest alternatives and no data is lost.

### 1.3 UX rules for the booking flow
- **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.** The immersive experience belongs to discovery; the booking experience belongs to conversion.
- Calm and utilitarian: **no 3D**, no decorative motion. Only functional transitions (≤ `--dur-moderate`) and the step progress line.
- One question per screen on mobile; 48 px controls; labels always visible; inline errors.
- Prices come only from the server quote. The client never computes an amount.
- The persistent mobile action bar is hidden in this flow and replaced by a minimal "Need help? Call / WhatsApp" link in the header.
- Hold countdown: shown from Review. At 2 minutes left: "Your slot is held for 2 more minutes". On expiry: "Your hold expired" with a one-tap "Find a new time" (details are kept).

### 1.4 Data minimisation in the flow

| Class | Collected | Purpose | Storage |
|---|---|---|---|
| **Contact** | Name, phone (E.164), email | Confirmation, coordination | `patients` |
| **Booking** | Service, date/slot, address and pincode (home only), who the patient is | Delivering the service | `bookings` |
| **Health** | Condition **category** (required for home), optional free-text notes | Matching the right physiotherapist | `bookings.condition_slug`; `bookings.notes_encrypted` (AES-256-GCM) |
| **Payment** | None of the card or UPI details; only Razorpay ids, status, amount | Reconciliation | `payment_orders`, `payments` |

- The notes field has a hint: "Briefly describe what you need help with. Please don't include sensitive medical history here; your physiotherapist will ask during the assessment."
- **No** diagnosis, medications, reports or uploads in v1.

### 1.5 Consents (Details step)
- **Required checkbox:** "I agree to CORE processing these details to arrange my physiotherapy, as described in the Privacy Policy." *(Exact wording to be approved by CORE's lawyer, C-LG-6.)*
- **Required checkbox when the patient is a family member:** "I have the patient's permission to share their details."
- **Optional, unticked:** WhatsApp updates (shown only when WhatsApp notifications are actually live).

---

## 2. Booking states

### 2.1 Canonical states
**Main path:** `RESERVED` → `CONFIRMED` → `ASSIGNED` → `COMPLETED`
**Side states:** `EXPIRED`, `CANCELLED`, `NO_SHOW`, `NEEDS_REVIEW`

| State | Meaning | Slot capacity consumed? |
|---|---|---|
| `RESERVED` | Booking created and slot held until `hold_expires_at`; awaiting verified payment | Yes, while `now() < hold_expires_at` |
| `CONFIRMED` | Payment verified by the server (signature + API fetch, or webhook) | Yes |
| `ASSIGNED` | A physiotherapist has been assigned by staff | Yes |
| `COMPLETED` | Session delivered | Yes (historical) |
| `EXPIRED` | Hold lapsed without verified payment | No |
| `CANCELLED` | Cancelled by staff (v1) or the patient (later), with refund per policy | No |
| `NO_SHOW` | Patient unavailable at the visit or call | Yes (historical) |
| `NEEDS_REVIEW` | An anomaly needs a human: amount/currency mismatch, late payment with no capacity left, or a conflicting event | Yes (until resolved) |

### 2.2 Transition table (enforced server-side in `src/lib/booking/state-machine.ts`)

| From | To | Trigger | Actor |
|---|---|---|---|
| — | `RESERVED` | `POST /api/bookings` succeeds | Patient |
| `RESERVED` | `CONFIRMED` | Payment verified **and** amount/currency match | System |
| `RESERVED` | `EXPIRED` | Hold lapsed (lazy check or cron) and no verified payment | System |
| `RESERVED` | `NEEDS_REVIEW` | Amount or currency mismatch | System |
| `EXPIRED` | `CONFIRMED` | Late verified payment **and** capacity still available | System |
| `EXPIRED` | `NEEDS_REVIEW` | Late verified payment **and** no capacity | System |
| `CONFIRMED` | `ASSIGNED` | Physiotherapist assigned | Staff |
| `ASSIGNED` | `CONFIRMED` | Assignment removed (to reassign) | Staff |
| `ASSIGNED` | `COMPLETED` | Session marked done | Staff |
| `ASSIGNED` | `NO_SHOW` | Patient unavailable | Staff |
| `CONFIRMED`, `ASSIGNED` | `CANCELLED` | Cancellation (refund handled separately, §10) | Staff |
| `NEEDS_REVIEW` | `CONFIRMED` | Staff resolves (e.g. reschedules into a slot with capacity) | Staff |
| `NEEDS_REVIEW` | `CANCELLED` | Staff resolves with a refund | Staff |

Any other transition is rejected and logged. Every transition writes `audit_log` (actor, from, to, reason, timestamp).

---

## 3. Payment states

### 3.1 Canonical states
`CREATED` · `PENDING` · `SUCCESS` · `FAILED` · `REFUNDED` · `PARTIALLY_REFUNDED`

Payment status is **separate** from booking status. A booking can have several payment attempts (e.g. one `FAILED`, then one `SUCCESS`).

| State | Meaning | Set by |
|---|---|---|
| `CREATED` | Razorpay order created; no payment attempt recorded yet | Order creation |
| `PENDING` | Attempt in progress or authorised but not yet captured and verified | Webhook `payment.authorized`, or a client callback before server verification completes |
| `SUCCESS` | Captured **and** verified by the server (signature + API fetch, or webhook `payment.captured` / `order.paid`) with matching amount and currency | Server only |
| `FAILED` | Attempt failed | Webhook `payment.failed`, or the reconciliation fetch |
| `REFUNDED` | Fully refunded (refund processed) | Webhook `refund.processed` |
| `PARTIALLY_REFUNDED` | Partially refunded | Webhook `refund.processed` (amount < captured) |

**Monotonic rule:** status never moves backwards (e.g. `SUCCESS` → `PENDING`), even when webhooks arrive out of order. The rank order is `CREATED < PENDING < FAILED | SUCCESS < PARTIALLY_REFUNDED < REFUNDED`. `FAILED` → `SUCCESS` is allowed only for a different payment id on the same order.

`bookings.payment_status` holds the **effective** status: the status of the successful payment if one exists, otherwise the latest attempt.

---

## 4. Data model

### 4.1 Entity overview

```
patients 1─* bookings *─1 slots *─1 service_areas
                │  └─* payment_orders 1─* payments 1─* refunds
                ├─0..1 assignments *─1 physiotherapists
                └─* sessions                    (future: package_purchases 1─* sessions)
services 1─* pricing_rules        offers (applied via pricing engine)
conditions (slug, domain; seeded from content)   availability_templates → slots
webhook_events   leads   audit_log   staff_users   blackout_dates
```

### 4.2 `bookings` (all fields required by the brief, plus integrity fields)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | Internal id |
| `booking_ref` | text unique | Human-readable, e.g. `CORE-7KQ2-91` (no ambiguous characters) |
| `patient_id` | uuid FK → patients | |
| `patient_name` | text | Snapshot at booking time |
| `patient_phone` | text | E.164 snapshot |
| `patient_email` | text | Snapshot |
| `patient_relation` | enum `SELF`/`FAMILY` | Who the patient is |
| `service_type` | enum `HOME`/`ONLINE` | |
| `condition_slug` | text FK → conditions (nullable for online) | Category only |
| `slot_id` | uuid FK → slots | |
| `preferred_date` | date | Derived from the slot (kept for querying) |
| `slot_starts_at` / `slot_ends_at` | timestamptz ×2 | Derived from the slot (implemented as two columns instead of one `tstzrange` for portability; updated 2026-10-05) |
| `address` | text (nullable) | Home only; access restricted |
| `pincode` | text (nullable) | Home only |
| `zone_id` | uuid FK → service_areas.zone (nullable) | |
| `notes_encrypted` | bytea (nullable) | AES-256-GCM |
| `assigned_physiotherapist_id` | uuid (nullable) | Denormalised from `assignments` for listing |
| `price` | integer (paise) | Base from the quote |
| `discount` | integer (paise) | From the quote |
| `final_amount` | integer (paise) | **Authoritative amount for the order** |
| `currency` | char(3) | `INR` |
| `price_snapshot` | jsonb | Full quote breakdown |
| `pricing_rule_version` | text | Rule/offer versions used |
| `booking_status` | enum (§2) | |
| `payment_status` | enum (§3) | Effective status |
| `payment_id` | text (nullable) | Successful Razorpay payment id |
| `payment_order_id` | text (nullable) | Current Razorpay order id |
| `hold_expires_at` | timestamptz | |
| `hold_extended` | boolean | The hold may be extended once while a payment is `PENDING` (§9.2) |
| `idempotency_key` | text unique | From the client per booking attempt |
| `access_token_hash` | bytea | SHA-256 of the patient access token |
| `consent_version` | text | Privacy notice version accepted |
| `source` | text | Entry point (e.g. `finder`, `hero`) for analytics joins; no PII |
| `created_at` / `updated_at` | timestamptz | |

**Indexes:** `(slot_id, booking_status)`, `(booking_status, hold_expires_at)`, `(patient_phone)`, `(created_at)`.

### 4.3 Other tables (key columns)

| Table | Key columns |
|---|---|
| `patients` | `id`, `name`, `phone` (unique, E.164), `email`, `created_at`. Dedupe by phone |
| `services` | `id`, `code` (`HOME`, `ONLINE`), `name`, `active` |
| `conditions` | `slug` PK, `domain`. Seeded from content |
| `service_areas` | `pincode` PK, `zone_id`, `zone_name`, `active` |
| `physiotherapists` | `id`, `name`, `specialties[]`, `zones[]`, `does_online`, `active`. **No payout or commercial fields in v1** |
| `availability_templates` | `id`, `service_type`, `zone_id` (null for online), `weekday`, `start_time`, `end_time`, `slot_minutes`, `capacity`, `active` |
| `blackout_dates` | `date`, `service_type`, `zone_id` (nullable), `reason` |
| `slots` | `id`, `service_type`, `zone_id`, `starts_at`, `ends_at`, `capacity`, `status` (`OPEN`/`CLOSED`). Unique `(service_type, zone_id, starts_at)` |
| `payment_orders` | `id`, `booking_id`, `razorpay_order_id` unique, `amount`, `currency`, `receipt`, `status` (`CREATED`/`PAID`/`CLOSED`), `created_at` |
| `payments` | `id`, `booking_id`, `payment_order_id`, `razorpay_payment_id` unique, `amount`, `currency`, `method`, `status` (§3), `error_code`, `error_description`, `verified_via` (`CHECKOUT`/`WEBHOOK`/`RECONCILE`), timestamps |
| `refunds` | `id`, `payment_id`, `razorpay_refund_id` unique, `amount`, `status` (`PENDING`/`PROCESSED`/`FAILED`), `reason`, `initiated_by`, timestamps |
| `webhook_events` | `event_id` PK (from `x-razorpay-event-id`), `event_type`, `payload` (jsonb, PII-minimised), `received_at`, `processed_at`, `result` |
| `offers` / `pricing_rules` | As defined in [BUSINESS_RULES.md](BUSINESS_RULES.md) §1 and §3.1 (`status`: `DRAFT`/`CONFIRMED`/`ACTIVE`/`EXPIRED`) |
| `assignments` | `id`, `booking_id`, `physiotherapist_id`, `assigned_by`, `assigned_at`, `active`; later: exclusion constraint (§5.4) |
| `sessions` | `id`, `booking_id`, `physiotherapist_id`, `starts_at`, `ends_at`, `status`. One per booking in v1 (packages later) |
| `package_purchases` | Modelled for O-1/O-2 (bonus sessions); **not built until the offers are `ACTIVE`** |
| `leads` | `id`, `kind` (`UNSERVED_AREA`/`HOME_REQUEST`), `name`, `phone`, `email` (nullable), `pincode`, `service_type`, `condition_slug` (nullable), `patient_relation` (nullable), `preferred_date` (nullable), `preferred_window` (nullable), `notes_encrypted` (nullable), `consent`, `consent_version`, `source`, `status` (`NEW`/`CONTACTED`/`CLOSED`), `created_at`, `updated_at`. Call-back requests; the server (not the client) decides the kind from serviceability |
| `audit_log` | `id`, `actor` (staff id / `system` / `patient`), `entity`, `entity_id`, `action`, `from`, `to`, `reason`, `at` |
| `staff_users` | `id` (= Supabase auth user id), `name`, `role` (`owner`/`staff`), `active` |

**Status enums are separate types.** Some words appear in more than one enum; each is a distinct Postgres enum, so they can never be confused in code:

| Enum | Values |
|---|---|
| `booking_status` | `RESERVED`, `CONFIRMED`, `ASSIGNED`, `COMPLETED`, `EXPIRED`, `CANCELLED`, `NO_SHOW`, `NEEDS_REVIEW` |
| `payment_status` | `CREATED`, `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED` |
| `rule_status` (offers, pricing rules) | `DRAFT`, `CONFIRMED`, `ACTIVE`, `EXPIRED` |
| `order_status` (Razorpay orders) | `CREATED`, `PAID`, `CLOSED` |
| `refund_status` | `PENDING`, `PROCESSED`, `FAILED` |
| `lead_status` | `NEW`, `CONTACTED`, `CLOSED` |
| `slot_status` | `OPEN`, `CLOSED` |

**Not in the v1 schema:** the separate future physiotherapist module (see [BUSINESS_RULES.md](BUSINESS_RULES.md) §4).

---

## 5. Slot reservation

### 5.1 Slot model (v1: capacity pools)
- In v1 a patient books a **slot in a pool** (service × zone × time window). They do not pick a physiotherapist. `capacity` = the number of physiotherapists available for that pool and window (C-OP-4).
- Online consultations use pools with `zone_id = NULL`.
- Slots are **materialised** 21 days ahead from `availability_templates` minus `blackout_dates` by the nightly `generate-slots` cron. This gives a row that can be locked.
- The earliest bookable slot respects the minimum notice (C-SV-8).

### 5.2 Hold algorithm (`POST /api/bookings`, one DB transaction)

```
BEGIN;
  -- 0. Idempotency: if a booking with this idempotency_key exists, return it (no new hold).
  -- 1. Lock the slot row.
  SELECT capacity FROM slots WHERE id = :slot_id AND status = 'OPEN' FOR UPDATE;
  -- 2. Count capacity in use.
  SELECT count(*) FROM bookings
   WHERE slot_id = :slot_id
     AND ( booking_status IN ('CONFIRMED','ASSIGNED','COMPLETED','NO_SHOW','NEEDS_REVIEW')
        OR (booking_status = 'RESERVED' AND hold_expires_at > now()) );
  -- 3. If used >= capacity → ROLLBACK, respond 409 SLOT_UNAVAILABLE (+ nearest alternatives).
  -- 4. Enforce per-phone active-hold limit (≤ 2) → 429 if exceeded.
  -- 5. Recompute the quote server-side (never trust the client amount).
  -- 6. INSERT booking: status RESERVED, hold_expires_at = now() + interval '15 minutes',
  --    final_amount from quote, idempotency_key, access_token_hash.
COMMIT;
```

`SELECT … FOR UPDATE` on the slot row serialises concurrent holds for the same slot. Two simultaneous requests for the last unit of capacity cannot both succeed.

### 5.3 Timeouts

| Item | Value | Rationale |
|---|---|---|
| Hold duration | **15 minutes** from entering Review | Covers review + checkout + verification |
| Razorpay Checkout `timeout` | **600 s (10 min)** | Checkout closes before the hold lapses |
| Expiry | Lazy (queries ignore lapsed holds) **plus** the `expire-holds` cron every 5 min marks them `EXPIRED` | Capacity frees instantly; state is tidied periodically |
| Late payment grace | Handled by the `EXPIRED` → `CONFIRMED` / `NEEDS_REVIEW` transitions | Never lose a captured payment |

These values are configuration (env/DB), confirmed with CORE in Step 10.

### 5.4 Future: physiotherapist-specific slots
When patients or staff book a named physiotherapist, add to `assignments` a Postgres exclusion constraint: `EXCLUDE USING gist (physiotherapist_id WITH =, during WITH &&) WHERE (active)` (requires `btree_gist`). The database then makes double-booking a physiotherapist impossible.

### 5.5 Abuse protection
Turnstile token required for `POST /api/bookings`; at most 2 active holds per phone; per-IP limits via Vercel Firewall; holds are short. Together these stop bots from exhausting inventory.

---

## 6. Razorpay architecture

```
Browser                         CORE server (bom1)                        Razorpay
  │ Review: POST /api/bookings ───► create RESERVED + hold
  │ Pay:   POST /bookings/[ref]/order ─► load booking (token) ─► Orders API: create
  │                                     amount = booking.final_amount  ◄── order_id
  │ ◄──────── { order_id, key_id, amount, prefill }   store payment_orders(CREATED)
  │ open Checkout.js (order_id) ───────────────────────────────────────────► payment
  │ ◄───── handler: {razorpay_payment_id, razorpay_order_id, razorpay_signature}
  │ POST /api/payments/verify ───► 1. HMAC-SHA256(order_id|payment_id, key_secret) == signature
  │                               2. Payments API: fetch payment → status captured,
  │                                  amount == final_amount, currency == INR, order_id matches
  │                               3. booking RESERVED→CONFIRMED, payment SUCCESS (idempotent)
  │ ◄──── { status }                                                        │
  │                               ◄──── webhook (payment.captured / order.paid / payment.failed …)
  │                                     verify X-Razorpay-Signature on RAW body; dedupe event id;
  │                                     apply the same idempotent confirmation logic
  │ Confirmation: polls GET /api/bookings/[ref]/status until CONFIRMED / NEEDS_REVIEW / EXPIRED
```

**Order creation** (`POST /api/bookings/[ref]/order`)
- `amount`: `bookings.final_amount` in paise, read **from the database**. `currency: "INR"`. `receipt: booking_ref`. `notes: { booking_id, booking_ref }`.
- **One open order per booking.** If an unpaid `CREATED` order exists for the same amount, reuse it. Refreshing the page never creates a new order.
- Rejects the request if the booking is not `RESERVED` or its hold has expired (respond with "hold expired, choose a new time").

**Payment capture:** configure **automatic capture** in the Razorpay Dashboard so authorised payments are captured. Verify the current capture-settings mechanism in Razorpay's docs during Step 12. The server treats only *captured* payments as `SUCCESS`.

**Checkout options (client):** `key` (public key id), `order_id`, `amount`, `currency`, `name` ("CORE"), `prefill` (name, email, contact), `notes.booking_ref`, `theme.color` (from the token via `getComputedStyle`), `timeout: 600`, `retry` enabled, `modal.ondismiss` → show "Payment not completed. Your slot is held until HH:MM" with a retry button.

---

## 7. Security

| Requirement | Implementation |
|---|---|
| Server-side order creation | Only `POST /api/bookings/[ref]/order` creates orders; the amount comes from the DB |
| Server-side verification | `POST /api/payments/verify` (signature + API fetch); the client callback alone never confirms |
| Signature verification | `HMAC_SHA256(order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` compared in constant time to `razorpay_signature` |
| Webhook verification | `HMAC_SHA256(raw_request_body, RAZORPAY_WEBHOOK_SECRET)` compared in constant time to `X-Razorpay-Signature`; the **raw** body is read before any JSON parsing |
| Idempotency | `bookings.idempotency_key` unique; one open order per booking; `payments.razorpay_payment_id` unique; `webhook_events.event_id` PK; confirmation logic is a no-op if the booking is already `CONFIRMED` for that payment |
| Duplicate webhooks | `INSERT … ON CONFLICT (event_id) DO NOTHING`; zero rows inserted → acknowledge with 200 and skip |
| Reconciliation | Cron (§9.3) plus a staff "Re-check with Razorpay" action |
| Amount verification | `payment.amount == booking.final_amount` and `payment.order_id == booking.payment_order_id` |
| Currency verification | `payment.currency == 'INR'` |
| Trusted records | Booking/payment status changes only through server code paths; client-submitted amounts and statuses are ignored |
| Failed payments | Recorded as `FAILED`; the booking stays `RESERVED` until expiry; the patient can retry within the hold |
| Abandoned checkout | The hold lapses → `EXPIRED`; the order is left unpaid (no action needed) |
| Refunds | Staff-only (§10); idempotent via the refund `receipt`/notes; status from webhooks |
| Secrets | `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` live only in server env; only the key id is public |
| PCI scope | Card/UPI details are entered only in Razorpay Checkout; CORE never sees or stores them |

---

## 8. Webhooks

**Endpoint:** `POST /api/webhooks/razorpay` (Node runtime; raw body; region `bom1`).

**Subscribed events:** `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`. Confirm the event names against the current Razorpay docs in Step 12.

**Processing:**
1. Read the raw body; verify the signature → on failure respond 400, log, and count toward an alert threshold.
2. Insert into `webhook_events` (`event_id` from the `x-razorpay-event-id` header). On conflict → 200 and stop (duplicate).
3. Resolve the booking via `order_id` → `payment_orders` → `bookings` (fallback: `notes.booking_id`).
4. Apply the event through the **same** idempotent domain functions used by `/api/payments/verify`:
   - `payment.captured` / `order.paid` → fetch the payment (amount, currency, order) → `SUCCESS` → booking `CONFIRMED` (or `NEEDS_REVIEW` per §2.2).
   - `payment.failed` → `FAILED` (monotonic rule).
   - `refund.processed` → `REFUNDED` / `PARTIALLY_REFUNDED`; `refund.failed` → refund `FAILED` + staff alert.
5. Mark the event processed; respond 200 quickly (< 5 s). Heavy work such as email is queued after the response (`waitUntil`).

Razorpay retries unacknowledged webhooks. Verify the current retry policy in Step 12; idempotency makes retries safe.

---

## 9. Failure recovery

### 9.1 Required cases

| # | Case | Expected behaviour | Mechanism |
|---|---|---|---|
| 1 | Payment succeeds but the browser closes | Booking becomes `CONFIRMED` | Webhook `payment.captured`/`order.paid`, plus reconciliation cron |
| 2 | Payment fails | Booking stays unpaid (`RESERVED`); the slot is released at hold expiry (`EXPIRED`) | `payment.failed` → `FAILED`; expiry by lazy check and cron |
| 3 | Payment succeeds but the frontend gets no callback | Booking becomes `CONFIRMED` | Webhook plus reconciliation; the confirmation page polls status |
| 4 | Patient refreshes the payment page | No duplicate booking, order or charge | Idempotency key; one open order per booking; a paid order cannot be paid again |
| 5 | Webhook arrives twice | Processed once | `webhook_events.event_id` PK |
| 6 | Amount mismatch | **No confirmation**; booking `NEEDS_REVIEW`; staff alerted | Amount/currency/order checks in the verify and webhook paths |
| 7 | Booking cancelled after payment | Refund per the cancellation policy | §10 |

### 9.2 Additional cases

| Case | Behaviour |
|---|---|
| Payment captured **after** the hold expired | Capacity available → `EXPIRED` → `CONFIRMED`; otherwise → `NEEDS_REVIEW` (staff reschedules or refunds) |
| Network drop during `/api/payments/verify` | The client retries verify (idempotent); the confirmation page polls status; webhook/reconcile settle it |
| Two tabs paying the same booking | One open order per booking → only one payment can capture it |
| Webhook before verify | Whichever arrives first confirms; the other is a no-op |
| Razorpay API outage during verify | Respond "Payment received, confirming…"; the booking stays `RESERVED` with payment `PENDING`; reconciliation confirms later. **The hold is extended once by 15 min when a payment is `PENDING`** |
| Hold expired before payment started | The order endpoint refuses; the patient picks a new time (details are kept) |

### 9.3 Reconciliation cron (`/api/cron/reconcile-payments`, every 10 min)
For bookings in `RESERVED` with an order, or with payment `PENDING`, older than 5 minutes: fetch the order's payments from the Razorpay API → apply the same domain functions. A daily report lists any `NEEDS_REVIEW` bookings and any mismatches to staff.

---

## 10. Refund and cancellation flow

**Policy:** **not yet defined** ([BUSINESS_RULES.md](BUSINESS_RULES.md) P-4, `DRAFT`). Live payments do not launch without it.

**Flow (v1: staff-initiated only):**
1. Staff opens the booking → "Cancel booking" → chooses a reason → the system proposes the refund amount from the active policy (staff can lower it, never raise it above the captured amount).
2. Server: booking → `CANCELLED` (audit-logged); create a `refunds` row `PENDING`; call the Razorpay Refunds API for the payment with `amount` (paise) and `notes.booking_ref`, guarded by an idempotency check (no second refund while one is `PENDING` for the same amount).
3. Webhook `refund.processed` → refund `PROCESSED`; payment → `REFUNDED` or `PARTIALLY_REFUNDED`. `refund.failed` → staff alert.
4. The patient receives a cancellation email with the refund amount and the timeline CORE communicates (P-4.6).

**Implementation notes (added 2026-10-05).**
- The refund *mechanism* exists; the *policy* does not. Staff enter the amount (never more than what remains refundable); no policy-driven amount is computed.
- The action is gated by `REFUNDS_ENABLED`: **off by default in production**, on in development/staging (TEST mode).
- Refunds require the booking to be `CANCELLED` first, except for an extra (duplicate) captured payment.
- One refund may be in flight per payment.
- Our refund id is sent in Razorpay refund `notes.refund_id`, so a `refund.processed` webhook that arrives before the Razorpay refund id is stored still matches.
- A gateway error marks the refund `FAILED`; staff can retry.

**Later:** patient self-service cancellation via the tokenized booking link, once the policy is `ACTIVE` and encoded as rules.

---

## 11. Admin workflow (`/admin`; staff only; MFA)

| Screen | v1 capabilities |
|---|---|
| `/admin/bookings` | Upcoming bookings first; filters for date, service, zone, `booking_status`, `payment_status`; columns: ref, patient name, service, date, time, location (pincode/zone), assigned physiotherapist, payment status, booking status |
| `/admin/bookings/[id]` | Full detail, including decrypted notes (logged when viewed); allowed transitions only (§2.2); assign/unassign physiotherapist; cancel + refund; "Re-check with Razorpay"; audit timeline |
| `/admin/payments` | Orders, payments, refunds; status; Razorpay ids linking to the Dashboard |
| `/admin/leads` | Call-back requests (unserved areas, home requests while home checkout is disabled); mark contacted/closed |
| `/admin/availability` | Availability templates (hours, slot length, capacity per zone/service); blackout dates |
| `/admin/physiotherapists` | Roster used for assignment (name, specialties, zones, online yes/no, active) |
| `/admin/offers` | Read-only view of offers and pricing rules with their states (`DRAFT`/`CONFIRMED`/`ACTIVE`/`EXPIRED`) |
| `/admin/audit` | Searchable audit log |

**Daily operations:**
1. New `CONFIRMED` bookings trigger a staff email.
2. A coordinator assigns a physiotherapist → `ASSIGNED`.
3. The physiotherapist is informed offline (v1).
4. After the visit the coordinator marks `COMPLETED` or `NO_SHOW`.
5. `NEEDS_REVIEW` items appear at the top of the bookings list.

The public website never exposes admin data. Admin routes are server-rendered, auth-gated, `noindex` and excluded from the sitemap.

---

## 12. Physiotherapist assignment

```
Booking (CONFIRMED) → Assignment (staff selects physiotherapist) → ASSIGNED
      → Session (scheduled at the slot time) → COMPLETED / NO_SHOW
```

- v1: manual assignment by staff. The roster is filtered by zone, specialty matching `condition_slug`'s domain, and existing assignments in the same window (a warning shown if there is a clash).
- v1 has **no physiotherapist login**; physiotherapists are notified offline.
- The patient never sees or needs to understand CORE's internal commercial arrangements with physiotherapists. The separate future physiotherapist module (see [BUSINESS_RULES.md](BUSINESS_RULES.md) §4) would read `assignments` and `sessions` and is not part of this system.

---

## 13. Pricing architecture

### 13.1 Components
- **Data:** `services`, `pricing_rules`, `offers`, seeded from `src/lib/db/seed/pricing.seed.ts` mirroring [BUSINESS_RULES.md](BUSINESS_RULES.md).
- **Engine:** `quote({ service, conditionSlug?, pincode?, slotId, offerCodes? })` → `{ base, adjustments[], discount, finalAmount, currency, ruleVersion, displayNotes[] }`. A pure function over rules loaded server-side, with unit tests per rule.
- **Public display:** `getPublicPricing()` returns "from" prices and `ACTIVE` offers only. It is cached with ISR tag `pricing` and rendered only through `<Price>` / `<OfferBadge>`.
- **Authoritative charge:** the quote computed inside `POST /api/bookings` is stored as `price_snapshot` and becomes `final_amount`. The order uses only `final_amount`.

### 13.2 Initial rule states (from [BUSINESS_RULES.md](BUSINESS_RULES.md))

| Item | State | Effect |
|---|---|---|
| Online Consultation ₹250 (P-1) | `CONFIRMED` | Displayed; chargeable in test mode; live once P-1.1/P-1.2 are answered and the rule is set `ACTIVE` |
| Home Physiotherapy from ₹749 (P-2) | `CONFIRMED` (display "from" only) | Displayed as "from ₹749"; **home checkout disabled** until the P-2a matrix is `CONFIRMED` → `ACTIVE` |
| Home price matrix (P-2a) | `DRAFT` | Engine supports condition, zone, session-type, seniority, duration and time dimensions |
| 10 + 2 package (O-1) | `DRAFT` | Invisible, not applied |
| 20 + 4 package (O-2) | `DRAFT` | Invisible, not applied |
| Senior citizen 30% (O-3) | `DRAFT` | Invisible, not applied; no age shown |

**While home checkout is disabled:** the home flow runs through pincode, condition and preferred date/time, then shows "Request a call-back to confirm your visit and price". This creates a **`leads` row** (with the requested service, pincode and preferred time) and **no booking**: no capacity is consumed and no payment is taken. Staff call back and, once P-2a is `ACTIVE`, the full paid flow replaces this step. *(This interim behaviour needs CORE's approval; the alternative is to hide home booking entirely until P-2a is confirmed.)*

**TEST-mode guard (added 2026-10-05 during implementation).** While this build only supports Razorpay TEST mode, paid checkout is **disabled when `APP_ENV=production`** for every service (server-enforced in reservation creation and reflected in `checkoutEnabled`). On the production site both services use the call-back path, so no real patient can ever "pay" in test mode. Staging and development keep the TEST checkout.

### 13.3 Stacking and eligibility
Each offer has `stackingGroup`. The engine applies at most one offer per group and evaluates eligibility server-side. Self-declared eligibility (e.g. age) is recorded on the booking for verification at the visit.

---

## 14. Testing

Razorpay **test mode** is used for all of these before production.

| # | Test | Level | Expected |
|---|---|---|---|
| T-1 | Valid booking (home and online) end to end | E2E (mobile + desktop) | `CONFIRMED`; payment `SUCCESS`; email sent |
| T-2 | Unavailable slot | Integration + E2E | 409 + alternatives; no booking created |
| T-3 | Simultaneous booking attempts for the last capacity unit (N = 20 parallel) | Integration | Exactly `capacity` holds succeed; the rest get 409 |
| T-4 | Successful payment | E2E (test card / UPI success) | Confirmed via verify |
| T-5 | Failed payment | E2E (test failure) | Payment `FAILED`; booking `RESERVED`; retry works |
| T-6 | Abandoned payment | Integration (clock control) | Hold lapses → `EXPIRED`; capacity freed |
| T-7 | Duplicate client callback | Integration | Second verify is a no-op |
| T-8 | Duplicate webhook | Integration (signed fixture ×2) | Processed once |
| T-9 | Out-of-order webhooks (`failed` after `captured`) | Integration | Status stays `SUCCESS` |
| T-10 | Browser refresh at Pay | E2E | Same booking, same order |
| T-11 | Network interruption during verify | E2E (route abort) | Confirmation page resolves via polling/webhook |
| T-12 | Amount mismatch | Integration (tampered fixture) | `NEEDS_REVIEW`; no confirmation; alert |
| T-13 | Currency mismatch | Integration | `NEEDS_REVIEW` |
| T-14 | Invalid webhook signature | Integration | 400; no state change |
| T-15 | Invalid checkout signature | Integration | Rejected; booking unchanged |
| T-16 | Late payment after expiry (capacity / no capacity) | Integration | `CONFIRMED` / `NEEDS_REVIEW` |
| T-17 | Booking cancellation + full refund | Integration + manual (test mode) | `CANCELLED`; `REFUNDED` via webhook |
| T-18 | Partial refund | Integration | `PARTIALLY_REFUNDED` |
| T-19 | Mobile checkout (iOS Safari, Android Chrome; UPI intent flow) | Manual on devices | Completes; returns to the confirmation page |
| T-20 | Desktop checkout (Chrome, Firefox, Safari) | E2E + manual | Completes |
| T-21 | Admin visibility: new booking appears with correct statuses | E2E | Visible; transitions enforced |
| T-22 | Unauthorised access to `/admin`, `/api/bookings/[ref]/status` without a token | E2E | 401/redirect; no data leaked |
| T-23 | Unserved pincode | E2E | Lead form; no payment path |
| T-24 | Pricing engine rules (each rule, stacking, `DRAFT` offers ignored) | Unit | Exact paise amounts |
| T-25 | Client tampering (modified amount/status in requests) | Integration | Ignored; the server quote is used |
| T-26 | Turnstile failure / hold-limit exceeded | Integration | 403 / 429 |
| T-27 | State machine: every illegal transition rejected | Unit | Throws; logged |

---

## 15. Production launch checklist

**Business and legal**
- [ ] P-2a home price matrix `CONFIRMED` → `ACTIVE` (or CORE has approved the interim home behaviour in writing)
- [ ] P-1 online consultation delivery details answered → `ACTIVE`
- [ ] Cancellation & Refund policy (P-4) approved and published at `/cancellation-refund`
- [ ] Privacy Policy, Terms, Medical Disclaimer approved and published
- [ ] Legal entity, GSTIN (if applicable) and invoice/receipt requirement settled (P-3.2)

**Razorpay**
- [ ] KYC complete; account activated for **live** mode
- [ ] Website verification passed (Razorpay needs the policy pages, contact details and pricing visible on the site)
- [ ] Live key id/secret set in production env only
- [ ] Live webhook configured to the production URL with its own secret; events subscribed as in §8
- [ ] Automatic capture configured; payment methods per P-3.3
- [ ] One real low-value live payment + refund executed by CORE and reconciled

**System**
- [ ] All T-1 … T-27 passing in staging (test mode)
- [ ] Crons running in production (`expire-holds`, `reconcile-payments`, `generate-slots`)
- [ ] Availability templates and service areas loaded with CORE's real data
- [ ] Staff accounts created with MFA enforced; at least 2 staff can operate admin
- [ ] Staff alert email verified; `EMAIL_FROM` domain authenticated (SPF/DKIM/DMARC)
- [ ] Sentry receiving events; PII scrubbing verified
- [ ] Backups and point-in-time recovery enabled; restore drill done
- [ ] No notification channel is claimed in the UI unless it is live (email only at launch)
