# CORE — Business Rules Register

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Owner:** CORE management (business decisions) · Engineering (encoding rules as data)
> **Related:** [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §13 (pricing architecture) · [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) · [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md)

This document is the **single source of truth for every price, offer and business rule** CORE has supplied so far. It also holds the open questions that must be answered before each rule can be shown to patients or charged.

Rules in this register are encoded as **data** (the `services`, `pricing_rules` and `offers` tables, seeded from `src/lib/db/seed/pricing.seed.ts`). They are **never** literal values inside UI components. See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §7.

---

## 1. Rule lifecycle (canonical)

Every patient-facing price, pricing rule and offer has exactly one of these states:

| State | Meaning | Visible on website? | Chargeable in checkout? |
|---|---|---|---|
| `DRAFT` | Supplied by CORE but its terms are incomplete or ambiguous | No | No |
| `CONFIRMED` | CORE has answered every open question in writing; not yet switched on | Display only where this register says so | No, unless this register says so |
| `ACTIVE` | Live: shown and applied by the pricing engine | Yes | Yes |
| `EXPIRED` | Past its validity date or withdrawn | No (history only) | No |

**Rules of the lifecycle**
1. Only `ACTIVE` rules are visible or chargeable. The single exception is a `CONFIRMED` base price used as a *"from ₹X" display price*, where this register explicitly allows it.
2. A state change requires a dated written confirmation from CORE, recorded in §6 (Change log).
3. Changing a rule's state does not need a code deploy. Staff change it in data (admin, later phase) or engineering updates it through a seed migration. Every change is written to `audit_log`.
4. A booking stores a `priceSnapshot` and `pricingRuleVersion`. Later rule changes never change the price of an existing booking.

---

## 2. Patient service prices

### P-1 · Online Consultation — ₹250

| Field | Value |
|---|---|
| Price | ₹250 per consultation |
| State | **`CONFIRMED`** (price stated by CORE) |
| Website display | "Talk to a Physiotherapist Online — ₹250" |
| Chargeable | Only after open questions P-1.1 and P-1.2 are answered. Until then the online flow runs in Razorpay **test mode** only. |
| Currency | INR |

**Open questions** `[REQUIRES DOCTOR CONFIRMATION]`
- **P-1.1** How is the consultation delivered: video (Google Meet / Zoom / WhatsApp video), phone call, or something else? *(Blocks the confirmation-message design.)*
- **P-1.2** How long is the consultation (minutes)?
- **P-1.3** Is a follow-up included or charged separately?
- **P-1.4** Is ₹250 inclusive of all taxes? *(Confirm the GST treatment with CORE's accountant; do not assume an exemption.)*
- **P-1.5** Can the ₹250 be credited against a later home-physiotherapy booking?
- **P-1.6** Which physiotherapists conduct online consultations, and during which hours?

### P-2 · Home Physiotherapy — from ₹749

| Field | Value |
|---|---|
| Display price | "from ₹749" per session |
| State | **`CONFIRMED` as a "from" display price only** |
| Chargeable | **No.** Charging stays disabled until the **home price matrix (P-2a)** is `CONFIRMED`. |
| Currency | INR |

₹749 is a **starting** price. The website must never imply that every home visit costs ₹749.

### P-2a · Home price matrix (the chargeable price)

| Field | Value |
|---|---|
| State | **`DRAFT`** |
| Purpose | Defines the **actual** amount charged for a home session |

The pricing engine supports all of these dimensions. CORE must say which ones apply:

| Dimension | Example of a rule CORE might confirm | Applies? |
|---|---|---|
| Condition category | Neurological sessions priced differently from orthopedic | `[REQUIRES DOCTOR CONFIRMATION]` |
| Zone / pincode | Some zones carry a travel surcharge | `[REQUIRES DOCTOR CONFIRMATION]` |
| Session type | First assessment visit vs follow-up session | `[REQUIRES DOCTOR CONFIRMATION]` |
| Physiotherapist seniority | Senior physiotherapist at a higher rate | `[REQUIRES DOCTOR CONFIRMATION]` |
| Session duration | 45 vs 60 minutes | `[REQUIRES DOCTOR CONFIRMATION]` |
| Time of day / weekend | Weekend or evening surcharge | `[REQUIRES DOCTOR CONFIRMATION]` |

**Open questions** `[REQUIRES DOCTOR CONFIRMATION]`
- **P-2.1** Is ₹749 the price of the *first visit*, of *every* standard session, or the lowest price of any session?
- **P-2.2** What session duration does ₹749 cover?
- **P-2.3** Which pincodes or areas are served? (See also C-SA in [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md).)
- **P-2.4** Are there travel charges, and how are they calculated?
- **P-2.5** Does the price differ by physiotherapist?
- **P-2.6** Does the price differ by condition?
- **P-2.7** Booking, rescheduling and cancellation policy for home visits (see P-4).
- **P-2.8** Should the first booking be a single assessment session, with packages offered only after assessment?

> **Interim launch option (needs CORE's decision).** If P-2a cannot be confirmed before launch, a home booking could charge only a confirmed, fixed *assessment visit* price, with all later sessions priced after assessment. This requires CORE to confirm one fixed assessment price. **Engineering must not choose this price.**

### P-3 · Payment handling (applies to P-1 and P-2)

| Question | State |
|---|---|
| **P-3.1** Who absorbs Razorpay transaction fees: CORE, or the patient as a convenience fee? | `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| **P-3.2** Are invoices or receipts required? If so, what legal entity name and GSTIN go on them? | `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| **P-3.3** Which payment methods are allowed: UPI, cards, netbanking, wallets? Any to disable? | `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| **P-3.4** Is pay-after-visit or cash ever allowed? If so, it is a separate, unpaid booking path that must be designed explicitly. | `[BUSINESS RULE REQUIRES CLARIFICATION]` |

### P-4 · Cancellation, rescheduling & refunds

| Field | Value |
|---|---|
| State | **`DRAFT`: no policy supplied** |
| Blocks | Razorpay live activation (a published Cancellation & Refund page is required), refund automation, and the cancellation summary shown at the Review step |

**Open questions** `[BUSINESS RULE REQUIRES CLARIFICATION]`
- **P-4.1** Cancellation window for a full refund (for example, X hours before the slot).
- **P-4.2** Refund amount for late cancellations, if any.
- **P-4.3** Patient no-show policy.
- **P-4.4** CORE-initiated cancellation (physiotherapist unavailable): full refund or reschedule choice?
- **P-4.5** Rescheduling: allowed? How many times? With what notice?
- **P-4.6** Refund method and timeline. Razorpay refunds go back to the original payment method; CORE must state the timeline it communicates to patients.
- **P-4.7** Who is authorised to approve refunds?

---

## 3. Offers

All offers below are **`DRAFT`**. They are **not visible** on the website and **not applied** by the pricing engine until every open question is answered and CORE confirms in writing.

### O-1 · 10-session package (10 paid + 2 complimentary)

| Field | Value |
|---|---|
| Structure | 10 paid sessions + 2 complimentary sessions = 12 sessions |
| State | **`DRAFT`** |
| Eligibility | `[REQUIRES DOCTOR CONFIRMATION]` |
| Validity (start / end / usage window) | `[REQUIRES DOCTOR CONFIRMATION]` |
| Amount | Per-session price × 10 (which per-session price? see P-2a) `[REQUIRES DOCTOR CONFIRMATION]` |
| Applicable services | Home / clinic / both? `[REQUIRES DOCTOR CONFIRMATION]` |
| Stacking rule | With O-3? With other discounts? `[REQUIRES DOCTOR CONFIRMATION]` |
| Expiry of unused sessions | `[REQUIRES DOCTOR CONFIRMATION]` |
| Transferability | Same patient only? `[REQUIRES DOCTOR CONFIRMATION]` |
| Refund of unused sessions | `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| Currently active? | `[REQUIRES DOCTOR CONFIRMATION]` |

### O-2 · 20-session package (20 paid + 4 complimentary)

| Field | Value |
|---|---|
| Structure | 20 paid sessions + 4 complimentary sessions = 24 sessions |
| State | **`DRAFT`** |
| Eligibility, validity, amount, applicable services, stacking, expiry, transferability, refunds | Same open questions as O-1 `[REQUIRES DOCTOR CONFIRMATION]` |

### O-3 · Senior Citizen Rehabilitation Offer (30%)

| Field | Value |
|---|---|
| Source wording | "30% discount on every 10 sessions for older-aged patients" |
| Public name (proposed) | Senior Citizen Rehabilitation Offer |
| State | **`DRAFT`** |
| Minimum age | **Do not publish any age** until confirmed `[REQUIRES DOCTOR CONFIRMATION]` |
| Meaning of "on every 10 sessions" | 30% off a 10-session block? 30% off each session when 10 are bought? `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| Applicable services | Home physiotherapy? Online? `[REQUIRES DOCTOR CONFIRMATION]` |
| Stacking with O-1 / O-2 | `[REQUIRES DOCTOR CONFIRMATION]` |
| Eligibility verification | Self-declared at booking and verified at the first visit (ID)? `[REQUIRES DOCTOR CONFIRMATION]` |
| Validity | `[REQUIRES DOCTOR CONFIRMATION]` |

### 3.1 Offer data shape (how every offer is encoded)

Every offer is stored with these fields. An offer is invalid, and cannot leave `DRAFT`, while any of them is empty:

`id` · `name` · `status` · `eligibility` (rule expression, e.g. `patientAge >= N`) · `validFrom` · `validUntil` · `kind` (`PERCENT` | `FIXED` | `BONUS_SESSIONS`) · `amount` or `percent` or `bonusSessions` · `appliesToServices[]` · `stackingGroup` (offers in the same group never combine) · `sessionExpiryDays` · `transferable` · `refundPolicyRef` · `confirmedBy` · `confirmedAt`.

---

## 4. Future physiotherapist module — UNRESOLVED · DO NOT PUBLISH

> **Scope boundary.** The rules below describe a *possible future* physiotherapist enrollment and payout system.
> - They are **not** part of the patient website, the patient pricing, the booking UI, the payment flow, the v1 database schema, or any marketing copy.
> - Other documents refer to them only as **"the separate future physiotherapist module (see BUSINESS_RULES.md §4)"** and do not restate their values.
> - The `/join` page shows **none** of these values until each rule is `CONFIRMED` and legally reviewed.

| ID | Rule as supplied | Status |
|---|---|---|
| **PR-1** | Physiotherapist enrollment fee: **₹117** | `UNRESOLVED — DO NOT PUBLISH` |
| **PR-2** | **60%** of patient payment paid to the physiotherapist | `UNRESOLVED — DO NOT PUBLISH` (internal rule) |
| **PR-3** | "**5%** payment will be increased in every **20 days** of same patient consecutive days" | `UNRESOLVED — DO NOT PUBLISH` · `[BUSINESS RULE REQUIRES CLARIFICATION]` |
| **PR-4** | "Payment will be paid on every **5th day** of physiotherapy" | `UNRESOLVED — DO NOT PUBLISH` · `[BUSINESS RULE REQUIRES CLARIFICATION]` |

### PR-1 · Enrollment fee — open questions
1. Is ₹117 a one-time fee or recurring?
2. Is it GST-inclusive?
3. Is it mandatory for all physiotherapists?
4. What does enrollment provide (verification, profile, patient leads, insurance, training)?
5. Is it refundable if verification fails?
6. Is it collected through the same Razorpay account as patient payments, or a separate one? *(This affects accounting and the KYC scope.)*

### PR-2 · Revenue share — open questions
1. "Patient payment" means the gross amount, or net of Razorpay fees, taxes and discounts?
2. Does the share apply to complimentary sessions (O-1 / O-2)? If so, how is the value of a free session calculated?
3. Does the share apply to discounted sessions (O-3) on the discounted or the original amount?
4. Does the share apply to online consultations?
5. Does CORE intend to publish this on a recruitment page? *(This requires legal review and is not decided.)*

### PR-3 · 5% / 20-day rule — open questions
1. Does the **patient's** session price increase by 5%, or does the **physiotherapist's** payout increase by 5%?
2. Is it counted on consecutive **treatment days**, **sessions**, or **calendar days**?
3. Does a missed day reset the counter?
4. Is the increase cumulative (5% → 10% → 15% …) or one-time?
5. Is there a maximum?
6. Who absorbs the increase: patient, CORE, or physiotherapist?
7. If the patient's price changes, how is that disclosed to the patient in advance? *(Consumer-protection concern.)*

### PR-4 · Payout schedule — open questions
1. Does "5th day" mean every 5 days, the 5th calendar day of each month, or after every 5 sessions?
2. Is it based on the patient's treatment duration?
3. How are refunds and chargebacks after a payout handled (clawback)?
4. Payout method (bank transfer, Razorpay Route/Payouts) and the KYC needed for physiotherapists.

### Architectural note (no values)
When these rules are confirmed, they will be implemented as a **separate module** with its own tables (for example, physiotherapist ledger and payouts). It reads completed sessions; it does not modify bookings. Patient-facing tables and flows need no change, because v1 already records `assignments` and `sessions`, which are the only inputs such a module needs.

---

## 5. Claims & wording rules (business-level)

| Rule | Detail |
|---|---|
| No superlatives | Do not use "best", "No. 1", "leading", "top-rated" unless CORE supplies verifiable evidence **and** approves the wording in writing |
| No outcome promises | Do not use "guaranteed recovery", "100% cure", "pain-free in X days" or similar |
| No invented numbers | No patient counts, success rates, ratings or years of experience unless supplied and verifiable |
| Offer wording | Offers may be described only with their confirmed terms; "limited time" only with a real `validUntil` date |
| Senior offer | Never state an age threshold until O-3 is confirmed |

---

## 6. Change log

| Date | Rule | From → To | Confirmed by | Evidence |
|---|---|---|---|---|
| 2026-10-05 | P-1 | — → `CONFIRMED` | CORE brief | Initial brief (price only) |
| 2026-10-05 | P-2 | — → `CONFIRMED` (display "from" only) | CORE brief | Initial brief |
| 2026-10-05 | P-2a, P-4, O-1, O-2, O-3 | — → `DRAFT` | — | Open questions outstanding |
| 2026-10-05 | PR-1 … PR-4 | — → `UNRESOLVED — DO NOT PUBLISH` | — | Ambiguous wording |
