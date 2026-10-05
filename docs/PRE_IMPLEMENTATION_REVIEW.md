# CORE — Pre-Implementation Review

> **Status:** Final pre-implementation review · **Version:** 1.0 · **Date:** 2026-10-05
> **Reviewed as:** Creative Director · Senior UX Designer · 3D WebGL Architect · Frontend Architect · Conversion Designer · Accessibility Engineer · Performance Engineer
> **Scope:** all nine planning documents in `docs/`, read as one integrated specification.

### Review basis (verified filesystem state)
- On 2026-10-05 the repository `D:\Projects_4th_year\Dr.Ashi_portfolio` was **empty**: no `docs/`, no planning files, no source code, no duplicates.
- Earlier conversation turns had *described* plans; no documents existed on disk.
- This review was therefore applied **while** the nine documents were written. The audit (§11–§13) was then run against the written files.
- No application code exists or was created.

---

## 1. Issues found

| ID | Issue | Severity | Area | Fix | Resolved in |
|---|---|---|---|---|---|
| I-01 | No clinical team, credentials or registration data | **Critical** (launch) | Trust | Trust components render only with verified data; T2 launch blocker | CONTENT_REQUIREMENTS §2; this doc §9 |
| I-02 | ₹749 is only a *starting* price; the chargeable home price is undefined | **Critical** (home payments) | Pricing | Home price matrix P-2a `DRAFT`; home checkout disabled until `ACTIVE`; interim call-back path | BUSINESS_RULES P-2a; BOOKING_PAYMENT §13.2 |
| I-03 | No cancellation/refund policy | **Critical** (live payments) | Legal/payments | P-4 `DRAFT`; blocks Razorpay live activation | BUSINESS_RULES P-4; BOOKING_PAYMENT §10, §15 |
| I-04 | Service area undefined | **Critical** (home booking) | Booking | `service_areas` table; pincode check; T1 question | CONTENT_REQUIREMENTS C-SA-1 |
| I-05 | Availability source undefined (who sets slots, hours, capacity) | **Critical** (booking) | Booking | Capacity-pool slot model; admin availability; T1 questions | BOOKING_PAYMENT §5; CONTENT_REQUIREMENTS §4.3 |
| I-06 | Legal entity, GSTIN, Razorpay KYC unknown | **Critical** (live payments) | Payments | Start KYC at Step 0; T1 | CONTENT_REQUIREMENTS §9; BUILD_ROADMAP Step 0 |
| I-07 | Online consultation delivery channel unknown | **Critical** (online launch) | Service | P-1.1; confirmation content depends on it | BUSINESS_RULES P-1; CONTENT_REQUIREMENTS C-SV-1 |
| I-08 | Earlier plan treated booking as form + email; the brief requires real booking and payment | **High** | Architecture | Full booking/payment architecture from v1 | BOOKING_PAYMENT (all) |
| I-09 | Prices risked being typed into many components | **High** | Pricing | One DB-backed pricing source; `<Price>`/`<OfferBadge>` only; lint/grep gate | TECHNICAL_ARCHITECTURE §7; BUILD_ROADMAP Step 4 |
| I-10 | Suggested booking order asked the condition before location; unserved patients would invest effort first | **High** | Booking UX | Home flow asks for the pincode first (step 2) | BOOKING_PAYMENT §1.2 |
| I-11 | Neurological and respiratory conditions cannot honestly be mapped to body regions | **High** | Atlas/medical accuracy | Three lenses: Body, Movement & Balance, Breathing | §5; WEBSITE_IMPLEMENTATION_PLAN §11 |
| I-12 | A 3D atlas could block discovery on weak devices | **High** | 3D/perf | 2D-first; 3D as progressive enhancement; capability tiers; silent fallback | §5.3; TECHNICAL_ARCHITECTURE §8 |
| I-13 | Health data collection risk (DPDP Act 2023) | **High** | Privacy | Minimal fields; category-only condition; encrypted optional notes; consent; no health data in analytics/logs | BOOKING_PAYMENT §1.4–1.5; TECHNICAL_ARCHITECTURE §10 |
| I-14 | Offer stacking and eligibility undefined | **High** | Pricing | Offers stay `DRAFT`; offer data shape requires eligibility, validity, stacking group, expiry | BUSINESS_RULES §3 |
| I-15 | "Dr." prefix and regulatory wording | **High** | Compliance | T1 question C-CL-8; copy rules | CONTENT_REQUIREMENTS §0, §2 |
| I-16 | Slot holds could be abused to exhaust inventory | **High** | Security | Turnstile, per-phone/IP limits, short holds | BOOKING_PAYMENT §5.5 |
| I-17 | Physiotherapist commercial rules could leak into patient surfaces | **High** | Scope | Confined to BUSINESS_RULES §4; excluded from schema, UI, pricing, payments; CI content gate | BUSINESS_RULES §4; BUILD_ROADMAP §4 |
| I-18 | Sticky/pinned Recovery Line breaks on mobile | Medium | Mobile UX | Desktop CSS sticky only; mobile vertical step list | §6 |
| I-19 | FAQs could be duplicated across pages | Medium | SEO | `/faq` general only; condition FAQs live once on their page | WEBSITE_IMPLEMENTATION_PLAN §13.2 |
| I-20 | Thin condition pages | Medium | SEO | Publish gate: reviewed + ≥ ~500 words; otherwise listed on hubs only | TECHNICAL_ARCHITECTURE §7 |
| I-21 | Hero animation could delay LCP | Medium | Performance | Text LCP; ~10 KB inline SVG; animation after first paint | WEBSITE_IMPLEMENTATION_PLAN §10 |
| I-22 | Components could hard-code colours or fonts | Medium | Design system | Three-tier tokens; lint bans literals | DESIGN_DIRECTION §3; TECHNICAL_ARCHITECTURE §6 |
| I-23 | Analytics could capture health data | Medium | Privacy | Cookieless tool; nine allowed events; category slugs only | §8.3 |
| I-24 | Payment captured after hold expiry | Medium | Payments | `EXPIRED` → `CONFIRMED` / `NEEDS_REVIEW` transitions | BOOKING_PAYMENT §2.2, §9.2 |
| I-25 | UI could claim WhatsApp/SMS notifications that don't exist | Medium | Trust | Email only at launch; others are post-launch | BOOKING_PAYMENT §15; BUILD_ROADMAP Step 21 |
| I-26 | Call-back leads (unserved area, interim home) had no admin surface | Medium | Operations | `/admin/leads` added to the canonical routes | TECHNICAL_ARCHITECTURE §4.1 |
| I-27 | Hold countdown is a time limit (WCAG 2.2.1) | Medium | Accessibility | "Need more time?" extension once; milestone announcements only | WEBSITE_IMPLEMENTATION_PLAN §20 |
| I-28 | Fonts and colours are provisional | Low | Brand | Labelled `PROVISIONAL — PENDING CORE BRAND ASSETS`; primitives-only swap | DESIGN_DIRECTION §3–4 |
| I-29 | Hindi not decided | Low | Reach | i18n-ready structure; T3 | CONTENT_REQUIREMENTS C-LN-1 |
| I-30 | Page transitions could slow navigation | Low | Performance | View Transitions cross-fade only, as an enhancement | DESIGN_DIRECTION §7.4 |

## 2. Severity scale

| Severity | Definition |
|---|---|
| **Critical** | Blocks launch or payments. *Does not block starting development* (the architecture accommodates the answer) |
| **High** | Would cause a wrong architecture, a trust or compliance failure, or a broken journey if not addressed in the plan |
| **Medium** | Degrades UX, SEO, accessibility or operations; fixed in the plan |
| **Low** | Cosmetic or future-facing |

## 3. Recommended fixes (summary)
All High, Medium and Low issues are **fixed in the documents** (column "Resolved in" above). The Critical issues are **information blockers**: they need CORE's answers, not design changes. They are tracked in §9 and in [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) / [BUSINESS_RULES.md](BUSINESS_RULES.md).

---

## 4. Final UX decisions

### 4.1 Homepage audit
Each section was checked with six questions: Why does it exist? What does the user learn? What can they do? Does it need animation? Does it need 3D? Can it be understood without animation?

| Section | Why it exists | User learns | Action | Animation? | 3D? | Works without animation? | Verdict |
|---|---|---|---|---|---|---|---|
| Header + action bar | Orientation and constant contact | Where things are; how to reach CORE | Navigate, Call, WhatsApp, Book | No | No | Yes | **Keep** |
| Hero: Motion Study | WHO / WHAT / WHY TRUST / NEXT | CORE's scope, modes and prices | Book home / Talk online | Optional (plays once) | No | Yes (static pose) | **Keep** |
| Fact strip | Scannable facts | Domains, modes, transparent pricing | — | No | No | Yes | **Keep** (verifiable facts only) |
| Condition Finder | Problem → right care | Whether CORE treats my condition; the recommended first step | Select, read, book | Minimal (state change) | Optional (Body lens) | Yes | **Keep**: the core interaction |
| Ways to start | Choose a mode, see the price, check the area | Home vs online, cost, coverage | Pincode check, book | No | No | Yes | **Keep** (absorbs the caregiver band) |
| Recovery Line | Reduce uncertainty after booking | The five-step care process | Book an assessment | Line draw (enhancement) | No | Yes | **Keep** |
| Care team | Trust in people | Who will treat me; their qualifications | About | No | No | Yes | **Keep** (renders only with data) |
| Packages & offers | Value | Confirmed offers | See pricing | No | No | Yes | **Keep, conditional** (only `ACTIVE`) |
| Patient stories | Social proof | Others' real experiences | — | No | No | Yes | **Keep, conditional** (consented only) |
| FAQ preview | Objections | Practical answers | All FAQs | No | No | Yes | **Keep** |
| Service area + final CTA | Last decision point | Coverage; how to start | Book, call, WhatsApp | Subtle line draw | No | Yes | **Keep** |
| Footer | Completeness, legal, safety | Policies; emergency guidance | Links | No | No | Yes | **Keep** |
| ~~Separate caregiver band~~ | — | Duplicated "Ways to start" | — | — | — | — | **Removed** (merged) |
| ~~Animated statistics~~ | — | No verified data | — | — | — | — | **Removed** |
| ~~Parallax imagery, magnetic buttons, custom cursor~~ | — | Nothing | — | — | — | — | **Removed** |

### 4.2 Other final UX decisions
- Mobile-first everywhere (§6).
- Booking is calm and utilitarian, with no 3D and only functional motion ([BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §1.3).
- No patient accounts in v1; tokenized booking link.
- Domains are always labelled in text, never by colour alone.

---

## 5. Final 3D decisions

### 5.1 Principle
**2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.**

3D is used in **one place only**: the Body lens of the Condition Finder. It is not used in the hero, services, process, team, pricing, booking, payment or CTA.

### 5.2 Body Atlas: interaction flow per region

**Generic flow (every region):**

```
User action      : select region (tap/click on 2D map or 3D model, or arrow keys / Space on the region radio group)
→ Visual response: region highlighted (2D: fill + 2 px outline; 3D: camera focuses 700 ms + region tint; reduced motion: instant)
→ Announcement   : live region "Knee — 4 conditions"
→ Information    : condition list for that region (buttons)
→ Next action    : choose a condition
→ Information    : condition summary card (2–3 clinician-reviewed sentences; no outcome claims)
→ Recommendation : recommended first step(s) with price from the pricing source
→ Conversion     : "Book home physiotherapy" → /book?service=home&condition=<slug>
                   "Talk to a physiotherapist online" → /book?service=online&condition=<slug>
                   "Read about <condition>" → /conditions/<slug> (if published) or the domain hub
```

**Region table** (conditions exactly as supplied by CORE; recommendations are proposed defaults, **all `[REQUIRES DOCTOR CONFIRMATION]`**, C-CD-6):

| Region | View | Conditions shown | Proposed recommendation (primary / secondary) | Notes |
|---|---|---|---|---|
| Neck | Front/back | Cervical radiculopathy; Migraine (neck-related headache) | Home / Online | Migraine categorisation: C-CD-1 |
| Upper back | Back | Upper back pain | Home / Online | 3D rotates to the back; 2D switches to the back view |
| Lower back | Back | Lower back pain | Home / Online | Same |
| Shoulder | Front | Joint pain (no shoulder-specific condition supplied) + "Not sure? Talk to a physiotherapist online" | Online / Home | Shoulder conditions: C-CD-3 |
| Elbow | Front | Tennis elbow | Home / Online | |
| Wrist | Front | Wrist pain | Home / Online | |
| Hip | Front | Pre-/post-total hip replacement rehabilitation; Osteoarthritis; Joint pain | Home / Online | Post-surgical: home likely primary |
| Knee | Front | Knee pain; Osteoarthritis; Pre-/post-ACL rehabilitation; Pre-/post-total knee replacement rehabilitation | Home / Online | |
| Pelvis & core | Front | Postnatal rehabilitation | Home / Online | Categorisation: C-CD-2 |
| *(chips beside the map)* | — | Post-fracture recovery; Joint pain; Other orthopedic and musculoskeletal conditions | Online / Home | Region-agnostic |

**Other lenses (no body mapping, by design):**

| Lens | Conditions | Visual | Proposed recommendation |
|---|---|---|---|
| Movement & Balance (neurological) | Stroke rehabilitation; Parkinson's disease; Ataxia; Multiple sclerosis; Spinal cord injury; Traumatic brain injury; Cerebral palsy; Guillain-Barré syndrome (GBS); Peripheral nerve injury; Balance and mobility rehabilitation | Balance-path SVG | Home / Online (caregiver guidance) `[REQUIRES DOCTOR CONFIRMATION]` |
| Breathing (cardiopulmonary) | Post-ventilator rehabilitation; COPD rehabilitation | Breath-wave SVG | Home / Online `[REQUIRES DOCTOR CONFIRMATION]` |

### 5.3 Fallback behaviour

| Context | Behaviour |
|---|---|
| **Desktop (capable)** | 2D map server-rendered first → 3D chunk loads near the viewport when idle → cross-fades after its first frame |
| **Tablet** | Same as desktop if capable; horizontal drag only (`touch-action: pan-y`) plus front/back buttons; LOD1 model |
| **Mobile** | 2D map by default; "View in 3D · ~0.8 MB" opens an opt-in full-screen sheet (LOD1) |
| **Low-end device** (deviceMemory < 4, cores < 4, or sustained < 30 fps) | 2D only; no 3D button; auto-downgrade if FPS drops |
| **No WebGL** | 2D only; no 3D button |
| **Save-Data / 2G** | 2D; 3D opt-in only, with its size shown |
| **Reduced motion** | 2D by default; 3D opt-in with instant camera cuts and no auto-rotation |
| **JS disabled** | Region list rendered as plain links to condition pages / hubs |
| **3D loading** | The 2D map *is* the loading state + a quiet "Preparing 3D view" label |
| **3D failure** (error, 8 s timeout, context lost) | Remains on 2D silently; Sentry event; mobile sheet says "3D view isn't available on this device" |

---

## 6. Final mobile decisions

| Feature | Final mobile behaviour |
|---|---|
| Navigation | Logo + menu sheet; **persistent bottom bar: Call · WhatsApp · Book** (hidden in `/book`, replaced by a header help link) |
| Body Atlas | 2D front/back map, tap regions; 3D is opt-in only |
| Condition Finder | Full-width lens tabs; condition list below the map; summary in a bottom sheet with CTAs |
| Recovery Line | Vertical steps; line draws per step; no pinning |
| Booking | One question per screen; 48 px controls; sticky Continue; autocomplete; UPI-friendly Razorpay Checkout |
| Pricing | Stacked cards; `<Price>` only |
| FAQ | Native accordion |
| CTA | Primary + secondary in the hero above the fold at 390 px; bottom bar always present outside `/book` |

The 3D experience is **optional, never mandatory**, on every device.

---

## 7. Final performance decisions

- **Budgets:** LCP < 2.0 s (mid-range Android, 4G) · CLS < 0.05 · INP < 200 ms · home initial JS ≤ ~120 KB gz · Lighthouse mobile Performance ≥ 90 on marketing routes.
- **Kept:** lightweight initial JS; dynamic 3D import; lazy loading; compressed model (≤ 600 KB); DPR clamp `[1, 1.5]`; `frameloop="demand"`; no realtime shadows; pause when offscreen.
- **Added:** explicit **loading / empty / error** states for every async surface ([WEBSITE_IMPLEMENTATION_PLAN.md](WEBSITE_IMPLEMENTATION_PLAN.md) §18); Razorpay and Turnstile scripts load only on the steps that need them; FpsGuard auto-downgrade; a model-size CI check.
- **The site is complete if the 3D model fails to load:** verified by Step 9's test gate.

## 8. Final conversion journey

### 8.1 Journey
```
Problem → Find relevant rehabilitation (Condition Finder / condition page / hub)
        → Understand CORE (Recovery Line, team, policies)
        → Choose Home / Online → See price (pricing source)
        → Book (/book prefilled) → Pay (Razorpay) → Confirmed
```

### 8.2 CTAs
| Level | CTA |
|---|---|
| Primary | **Book Home Physiotherapy — from ₹749** (price via `<Price>`) |
| Secondary | **Talk to a Physiotherapist Online — ₹250** (price via `<Price>`) |
| Mobile utility | **Call + WhatsApp**, always one tap away outside `/book` |

Booking is reachable in one tap from: hero, Condition Finder, every service/condition/rehabilitation page, pricing, the final CTA and the header. 3D never sits between the user and booking.

### 8.3 Analytics events (privacy-conscious)
`condition_selected` · `service_selected` · `booking_started` · `slot_selected` · `booking_details_completed` · `payment_started` · `payment_success` · `payment_failed` · `booking_confirmed`.

Properties are limited to `service` (`home`/`online`), the condition **category slug** and `source` (entry point). There are no names, phones, emails, addresses, notes, booking refs or user ids, and no cookies.

---

## 9. Final content blockers

### 9.1 Blocking (needed before real implementation of the affected step, or before launch)

| Blocker | Blocks | Reference |
|---|---|---|
| Clinical team: names, qualifications, experience | Launch (trust) | C-CL-1, C-CL-3 |
| Credentials and registration details | Launch | C-CL-2, A-CO-5 |
| Use of the "Dr." prefix (regulatory guidance) | Copy across the site | C-CL-8 |
| Founder-led vs team-led About | About page | C-CL-11 |
| Service area (pincodes/zones) | Home booking | C-SA-1, C-SA-2 |
| SEO target city/region | Metadata, schema | C-SA-3 |
| Home-visit price matrix | Home payments | BUSINESS_RULES P-2a |
| Availability rules (who manages, hours, slot length, capacity, notice) | Booking | C-OP-1…5, C-SV-8 |
| Cancellation & refund policy | Live payments, Razorpay activation | BUSINESS_RULES P-4, C-LG-5 |
| Legal entity, GSTIN, Razorpay KYC | Live payments | C-LG-1…3 |
| Online consultation delivery method | Online launch, confirmation content | BUSINESS_RULES P-1.1, C-SV-1 |
| Physical clinic? Address and hours | Contact, schema, local SEO | C-CO-1…3 |
| Phone and WhatsApp numbers | Action bar, contact | C-CO-4, C-CO-5 |
| Logo and brand assets | Final tokens (provisional until then) | C-BR-1, C-BR-2, A-CO-1 |
| Public brand name and domain | Titles, schema, deployment | C-BR-6, C-BR-7 |
| Condition categorisation (migraine, postnatal, shoulder) | Atlas mapping | C-CD-1…3 |
| Cardiovascular rehab scope | Cardiopulmonary hub | C-CD-4 |
| Per-condition recommended service | Finder recommendations | C-CD-6 |
| Clinical content reviewer | Condition pages | C-CL-4 |
| Lawyer-approved Privacy, Terms, Disclaimer | Launch | C-LG-6, C-LG-7 |
| Who receives booking alerts | Operations | C-OP-7 |

### 9.2 Non-blocking (can be added later without architectural change)
Testimonials (C-TR-1) · Google rating (C-TR-2) · verified statistics (C-TR-3) · photography shoot and the H3 hero (A-PH-*) · offer activation (O-1, O-2, O-3) · Hindi (C-LN-1) · WhatsApp/SMS providers · additional condition pages beyond the launch set · awards and certifications (C-CL-6, C-CL-7) · social links (C-SO-1) · tagline (C-BR-4) · partner hospitals (C-TR-5) · the separate future physiotherapist module and `/join` (BUSINESS_RULES §4).

**Nothing missing has been invented.** Every gap is marked `[REQUIRES DOCTOR CONFIRMATION]` or `[BUSINESS RULE REQUIRES CLARIFICATION]` where it appears.

---

## 10. Final Definition of Done (v1 launch)

**Trust & content**
- [ ] Every published fact (team, credentials, prices, offers, policies) is traceable to a CORE answer; no invented claims; no confirmation markers or `PLACEHOLDER` strings in production.
- [ ] Care team shows at least the clinical lead with verified qualification and registration.
- [ ] Every published condition page is clinician-reviewed, with the reviewer and date visible.

**Conversion & booking**
- [ ] From any condition, a patient reaches a prefilled `/book` in one tap.
- [ ] Online consultation: date → slot → details → review → Razorpay → confirmation works on mobile and desktop.
- [ ] Home physiotherapy: either the full paid flow (P-2a `ACTIVE`) **or** the CORE-approved interim call-back path.
- [ ] Booking T-1 … T-27 pass in test mode; one live payment + refund done by CORE.
- [ ] Admin: staff with MFA can view, assign, complete, cancel and refund; all actions audit-logged.

**3D & motion**
- [ ] The site is fully functional with 3D disabled, failed or unsupported, and with reduced motion.
- [ ] 3D never appears in `/book` or the payment flow.

**Mobile, performance, accessibility, SEO**
- [ ] Mobile-first verified at 360/390 px on real iOS and Android devices.
- [ ] Budgets met: LCP < 2.0 s, CLS < 0.05, INP < 200 ms; home initial JS ≤ ~120 KB gz.
- [ ] WCAG 2.2 AA: axe zero violations; manual screen-reader passes signed off.
- [ ] Structured data valid; sitemap and robots correct; no `Physician` schema; private routes excluded.

**Security & privacy**
- [ ] No secrets in the client bundle; webhook and checkout signatures verified; amounts server-authoritative.
- [ ] Health data minimised, notes encrypted, excluded from analytics, logs and Sentry.
- [ ] Legal pages published (Privacy, Terms, Cancellation & Refund, Medical Disclaimer).

**Scope**
- [ ] No physiotherapist-module values (BUSINESS_RULES §4) anywhere in patient UI, pricing, schema, payments or marketing.
- [ ] No `DRAFT` offer visible or applied.
- [ ] Design tokens are CORE's brand values, or are explicitly still marked `PROVISIONAL — PENDING CORE BRAND ASSETS` with CORE's approval to launch provisionally.

---

## 11. Requirements cross-reference matrix

**Sources:**
- **B1** = first brief (creative director / 25-section plan)
- **B2** = second brief (23 phases, 5 concepts)
- **CB** = CORE business brief
- **AR** = audit request (12 points)
- **BP** = booking/payment specification
- **FA** = final completion and consistency audit

**Status:**
- **Covered** = fully specified.
- **Covered — blocked on CORE** = architecture specified; needs CORE information.
- **Deferred (by design)** = intentionally post-launch.

| Requirement | Source | Document | Section | Status |
|---|---|---|---|---|
| CORE identity: Cognitive and Orthopedic Rehabilitation Excellence Center | CB | WEBSITE_IMPLEMENTATION_PLAN | Header, §1–2 | Covered |
| Public brand name decision | CB | CONTENT_REQUIREMENTS | C-BR-6 | Covered — blocked on CORE |
| Orthopedic rehabilitation | CB | WEBSITE_IMPLEMENTATION_PLAN; CONTENT_REQUIREMENTS | §4.1, §11; §5.1 | Covered |
| Neurological rehabilitation | CB | WEBSITE_IMPLEMENTATION_PLAN; CONTENT_REQUIREMENTS | §4.1, §11; §5.2 | Covered |
| Cardiopulmonary / respiratory rehabilitation | CB | WEBSITE_IMPLEMENTATION_PLAN; CONTENT_REQUIREMENTS | §4.1, §11; §5.3, C-CD-4 | Covered — scope blocked on CORE |
| Online consultation ₹250 | CB, BP | BUSINESS_RULES | P-1 | Covered (`CONFIRMED`) |
| Home physiotherapy from ₹749 (starting price) | CB, BP | BUSINESS_RULES | P-2, P-2a | Covered; charging blocked on P-2a |
| 10 + 2 package | CB, BP | BUSINESS_RULES | O-1 | Covered (`DRAFT`) |
| 20 + 4 package | CB, BP | BUSINESS_RULES | O-2 | Covered (`DRAFT`) |
| Senior citizen 30% offer | CB, BP | BUSINESS_RULES | O-3 | Covered (`DRAFT`) |
| No hard-coded prices; central pricing | AR6, BP | TECHNICAL_ARCHITECTURE; BOOKING_PAYMENT | §7; §13 | Covered |
| Offer fields: eligibility, validity, amount, services, stacking, expiry | BP | BUSINESS_RULES | §3.1 | Covered |
| Business analysis (who / what / target / trust / action) | B2 P1 | WEBSITE_IMPLEMENTATION_PLAN | §2 | Covered |
| Reference analysis (content only, no copying) | B1, B2 P2 | WEBSITE_IMPLEMENTATION_PLAN | §3 | Covered |
| Content inventory with importance | B1, B2 P2 | WEBSITE_IMPLEMENTATION_PLAN | §4.1 | Covered |
| Five concepts with full attributes + ranking | B2 P4 | WEBSITE_IMPLEMENTATION_PLAN | §5 | Covered |
| Winning concept and rationale | B2 P5 | WEBSITE_IMPLEMENTATION_PLAN; DESIGN_DIRECTION | §6; §1 | Covered |
| The Recovery Line protected (joint arc / balance path / breath wave) | AR1 | DESIGN_DIRECTION | §1.3 | Covered |
| Condition Finder | AR1, FA | WEBSITE_IMPLEMENTATION_PLAN; this doc | §11; §5 | Covered |
| Body Atlas per-region flow | AR2 | this doc | §5.2 | Covered |
| 2D fallback | AR2, FA | this doc; TECHNICAL_ARCHITECTURE | §5.3; §8 | Covered |
| Mobile fallback | AR2, AR8 | this doc | §5.3, §6 | Covered |
| Low-end fallback | AR2 | this doc; TECHNICAL_ARCHITECTURE | §5.3; §8.2 | Covered |
| Reduced-motion fallback | AR2 | this doc; DESIGN_DIRECTION | §5.3; §7.2 | Covered |
| No-WebGL fallback | AR2 | this doc; TECHNICAL_ARCHITECTURE | §5.3; §8.2 | Covered |
| Save-Data fallback | AR2 | this doc | §5.3 | Covered |
| 3D loading and failure states | AR9 | TECHNICAL_ARCHITECTURE | §8.3–8.4 | Covered |
| 3D section classification (REQUIRED / USEFUL / 2D / DO NOT ANIMATE) | B2 P6 | WEBSITE_IMPLEMENTATION_PLAN | §7.1 | Covered |
| 3D technology evaluation | B1, B2 P7 | TECHNICAL_ARCHITECTURE | §2 | Covered |
| Interaction system ("what does the user learn") | B2 P8 | WEBSITE_IMPLEMENTATION_PLAN | §8 | Covered |
| Homepage narrative + section specs | B1, B2 P9 | WEBSITE_IMPLEMENTATION_PLAN | §9 | Covered |
| Homepage audit (six questions) | AR3 | this doc | §4.1 | Covered |
| Three hero concepts | B1, B2 P10 | WEBSITE_IMPLEMENTATION_PLAN | §10 | Covered |
| Service experience | B2 P11 | WEBSITE_IMPLEMENTATION_PLAN | §11 | Covered |
| Trust experience | B2 P12 | WEBSITE_IMPLEMENTATION_PLAN | §12 | Covered — data blocked on CORE |
| Conversion journey + CTA hierarchy | AR4, CB | WEBSITE_IMPLEMENTATION_PLAN; this doc | §2.1–2.2; §8 | Covered |
| Call + WhatsApp always accessible on mobile | AR4 | DESIGN_DIRECTION; this doc | §6; §6 | Covered |
| Service selection | BP | BOOKING_PAYMENT | §1.2 step 1 | Covered |
| Serviceability (pincode) | BP, FA | BOOKING_PAYMENT | §1.2 step 2; §4.3 | Covered — area blocked on CORE |
| Slot availability | BP | BOOKING_PAYMENT | §5.1 | Covered — rules blocked on CORE |
| Slot hold | BP | BOOKING_PAYMENT | §5.2 | Covered |
| Hold expiry | BP | BOOKING_PAYMENT | §5.3 | Covered |
| Double-booking prevention | BP | BOOKING_PAYMENT | §5.2, §5.4 | Covered |
| Booking state machine | BP, FA | BOOKING_PAYMENT | §2 | Covered |
| Payment states (separate from booking) | BP, FA | BOOKING_PAYMENT | §3 | Covered |
| Booking data model (all listed fields) | BP | BOOKING_PAYMENT | §4.2 | Covered |
| Database choice | BP | TECHNICAL_ARCHITECTURE | §2, §9 | Covered |
| Razorpay | BP | BOOKING_PAYMENT | §6 | Covered |
| Server-created order | BP | BOOKING_PAYMENT | §6, §7 | Covered |
| Signature verification | BP | BOOKING_PAYMENT | §7 | Covered |
| API verification (fetch payment) | BP | BOOKING_PAYMENT | §6, §7 | Covered |
| Webhook verification | BP | BOOKING_PAYMENT | §8 | Covered |
| Idempotency | BP | BOOKING_PAYMENT | §7, §8 | Covered |
| Payment failure handling (cases 1–7 + extras) | BP | BOOKING_PAYMENT | §9 | Covered |
| Refunds | BP | BOOKING_PAYMENT | §10 | Covered — policy blocked on CORE |
| Confirmation (page + email; no unconfigured channels) | BP | BOOKING_PAYMENT | §1.2 step 8; §15 | Covered |
| Admin: booking management | BP | BOOKING_PAYMENT | §11 | Covered |
| Admin: payment visibility | BP | BOOKING_PAYMENT | §11 | Covered |
| Admin: assignment support | BP | BOOKING_PAYMENT | §11, §12 | Covered |
| Admin: audit log | BP, FA | BOOKING_PAYMENT; TECHNICAL_ARCHITECTURE | §2.2, §11; §10 | Covered |
| Admin authentication | BP | TECHNICAL_ARCHITECTURE | §10 | Covered |
| API / server routes | BP | TECHNICAL_ARCHITECTURE | §4.2 | Covered |
| Privacy & medical data classes | BP | BOOKING_PAYMENT | §1.4 | Covered |
| Legal pages (Privacy, Terms, Cancellation/Refund, Disclaimer) | BP | TECHNICAL_ARCHITECTURE; BUILD_ROADMAP | §4.1; Step 15 | Covered — text blocked on CORE |
| 3D never in booking/payment | BP | BOOKING_PAYMENT | §1.3 | Covered |
| Analytics events (9) | BP | this doc | §8.3 | Covered |
| Booking/payment tests | BP | BOOKING_PAYMENT | §14 | Covered |
| Production launch checklist | BP | BOOKING_PAYMENT | §15 | Covered |
| Mobile-first strategy | B1, B2 P13, AR8 | WEBSITE_IMPLEMENTATION_PLAN; this doc | §17; §6 | Covered |
| Performance strategy | B1, B2 P14, AR9 | WEBSITE_IMPLEMENTATION_PLAN; this doc | §18; §7 | Covered |
| SEO | B1, B2 P15 | WEBSITE_IMPLEMENTATION_PLAN | §19 | Covered |
| Accessibility | B1, B2 P16 | WEBSITE_IMPLEMENTATION_PLAN | §20 | Covered |
| Tech stack | B1, B2 P17 | TECHNICAL_ARCHITECTURE | §2 | Covered |
| Component architecture | B1, B2 P18 | TECHNICAL_ARCHITECTURE | §5 | Covered |
| Asset requirements (by provider) | B2 P19 | ASSET_REQUIREMENTS | §1–6 | Covered |
| Doctor questionnaire (required vs later) | B1, B2 P20 | CONTENT_REQUIREMENTS | §0–12 | Covered |
| Implementation phases with acceptance criteria | B1, B2 P21 | BUILD_ROADMAP | §2 | Covered |
| Exact build order | B1, B2 P22 | BUILD_ROADMAP | §2 | Covered |
| Git strategy | B1 | BUILD_ROADMAP | §3 | Covered |
| Testing plan | B1 | BUILD_ROADMAP; WEBSITE_IMPLEMENTATION_PLAN | §4; §25 | Covered |
| Deployment strategy | B1 | TECHNICAL_ARCHITECTURE | §13 | Covered |
| Risks and mitigation | B1 | WEBSITE_IMPLEMENTATION_PLAN | §27 | Covered |
| Definition of Done | B1, AR12 | this doc | §10 | Covered |
| Design decisions and why | B1 | DESIGN_DIRECTION; WEBSITE_IMPLEMENTATION_PLAN | §1–2, §7.4; §5–7 | Covered |
| Design tokens, never literals | AR10 | DESIGN_DIRECTION; TECHNICAL_ARCHITECTURE | §3; §6 | Covered |
| Provisional brand label | AR10, FA | DESIGN_DIRECTION | §3.1, §4 | Covered |
| IA distinct purposes; no thin pages | AR11 | WEBSITE_IMPLEMENTATION_PLAN | §13.2 | Covered |
| Content audit: no invented facts | AR5 | CONTENT_REQUIREMENTS | §0 | Covered |
| Business-rules document | AR7 | BUSINESS_RULES | (all) | Covered |
| `/join` separated from the patient experience | AR7, CB | TECHNICAL_ARCHITECTURE; WEBSITE_IMPLEMENTATION_PLAN | §4.1; §13.2 | Deferred (by design) |
| Future physiotherapist rules PR-1 … PR-4 (unresolved, do-not-publish) | CB, AR7, FA | BUSINESS_RULES | §4 | Covered — `UNRESOLVED — DO NOT PUBLISH` |
| Two distinct user flows (patient vs physiotherapist) | CB | BOOKING_PAYMENT; BUSINESS_RULES | §12; §4 | Covered |

---

## 12. Consistency audit (A–G)

Evidence comes from scripted greps run over `docs/*.md` on 2026-10-05, after all nine documents were written. Contradictions found were fixed in every affected document and the checks re-run. Results below are **after** the fixes.

| Check | What was verified | Result | Fixes made |
|---|---|---|---|
| **A. Routes** | The route table in WEBSITE_IMPLEMENTATION_PLAN §13.1 is a byte-identical copy of TECHNICAL_ARCHITECTURE §4.1 (script comparison); every route path mentioned anywhere appears in the canonical list | **Pass.** 29 rows, identical. Only non-canonical mentions: `/booking/` (robots-disallow prefix for `/booking/[ref]`), `/rehabilitation/[domain]` (the file-system segment implementing the three canonical hub routes), and `/_dev/ui` (development-only) | Added `/admin/leads` to the canonical list (call-back leads needed an admin surface). Marked `/_dev/ui` as development-only, excluded from production and the sitemap |
| **B. Booking states** | Only `RESERVED`, `CONFIRMED`, `ASSIGNED`, `COMPLETED`, `EXPIRED`, `CANCELLED`, `NO_SHOW`, `NEEDS_REVIEW` are used for bookings; none of `PENDING_BOOKING`, `PENDING_PAYMENT`, `PAYMENT_PENDING`, `PAYMENT_VERIFIED`, `SESSION_COMPLETED`, `BOOKED`, `DONE`, `IN_PROGRESS` appears | **Pass.** Zero alternates | `CONFIRMED`/`EXPIRED` also exist in the offer-rule enum. Added an explicit enum table (BOOKING_PAYMENT §4.3) showing each status family is a separate type |
| **C. Payment states** | Only `CREATED`, `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`; none of `CAPTURED`, `AUTHORIZED`, `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `REFUND_PENDING` used as a payment status | **Pass.** Defined once (BOOKING_PAYMENT §3) | Refund, order and lead statuses documented as separate enums |
| **D. Pricing** | Rupee values across all docs; offer states | **Pass.** Only three rupee values exist: ₹250 (12 mentions), ₹749 (16), and the physiotherapist fee (2, BUSINESS_RULES only). All ₹250/₹749 mentions outside BUSINESS_RULES are planning references to P-1/P-2; in code they are rendered only via `<Price>` from the DB (lint/grep gate, BUILD_ROADMAP Step 4). O-1, O-2, O-3 are `DRAFT` everywhere; no document marks any offer `ACTIVE` (the only "ACTIVE" mentions are conditions like "once `ACTIVE`") | None needed |
| **E. Physiotherapist rules** | The PR-1…PR-4 values (enrollment fee, revenue-share percentage, increment rule, payout timing) appear in no document other than BUSINESS_RULES | **Pass.** The only percentage hits elsewhere are visual values (alpha 45%, figure size 60%), not the revenue share. Other documents refer only to "the separate future physiotherapist module (see BUSINESS_RULES §4)" | None needed |
| **F. 3D principle** | The canonical sentence appears in every document that discusses 3D; no document says 3D is required, mandatory or blocking | **Pass.** Present in DESIGN_DIRECTION, TECHNICAL_ARCHITECTURE (×2), WEBSITE_IMPLEMENTATION_PLAN, BOOKING_PAYMENT, BUILD_ROADMAP, ASSET_REQUIREMENTS and this document. BUSINESS_RULES and CONTENT_REQUIREMENTS do not discuss 3D. The only "3D REQUIRED" text is "3D REQUIRED: none" | Added the sentence to BOOKING_PAYMENT §1.3, BUILD_ROADMAP §1 and ASSET_REQUIREMENTS §4 |
| **G. Provisional design system** | Colour and font values are labelled `PROVISIONAL — PENDING CORE BRAND ASSETS` | **Pass.** Label on DESIGN_DIRECTION header, §3.1 (colours) and §4 (type); repeated in TECHNICAL_ARCHITECTURE §6, BUILD_ROADMAP Step 2, CONTENT_REQUIREMENTS C-BR-2, WEBSITE_IMPLEMENTATION_PLAN §15 and this document's DoD | None needed |

**Additional cross-checks**

| Check | Result |
|---|---|
| DB table list: TECHNICAL_ARCHITECTURE §9 vs BOOKING_PAYMENT §4.3 | **Pass.** The same 21 tables |
| Hold 15 min / Checkout 600 s / expire cron 5 min / reconcile cron 10 min / slots 21 days nightly | **Pass.** Identical in TECHNICAL_ARCHITECTURE §4.2 and BOOKING_PAYMENT §5, §9 |
| Analytics events | **Pass.** Exactly 9, listed once (§8.3); TECHNICAL_ARCHITECTURE references "the 9 allowed events" |
| Atlas region table | **Pass.** Defined once (§5.2); WEBSITE_IMPLEMENTATION_PLAN §11 links to it rather than copying; code source is `src/content/regions.ts` |
| Claim words ("best", "No. 1", "guaranteed", "100%", "cure", "cheapest") | **Pass.** Appear only inside avoid/do-not lists (BUSINESS_RULES §5, CONTENT_REQUIREMENTS §0, DESIGN_DIRECTION §9, WEBSITE_IMPLEMENTATION_PLAN §10) |
| Concept scoring arithmetic (WEBSITE_IMPLEMENTATION_PLAN §5.1) | **Fixed.** Recomputed by script (254 / 171 / 205 / 146 / 94); four totals were corrected; ranking unchanged |
| Application code present | **None.** Only `docs/*.md` exist |

## 13. Missing information
See §9.1 (blocking) and §9.2 (non-blocking).
