# CORE — Build Roadmap (Exact Implementation Order)

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Related:** [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) (structure; canonical routes §4.1) · [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) · [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §10 (Definition of Done)

Build **sequentially**. A step starts only when the previous step's **test gate passes** and its commit is merged. Steps marked *(parallel-safe)* may overlap with the step before them, but never skip their own gate.

Routes are those in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §4.1. This roadmap names them per step but does not redefine them.

---

## 1. Working rules

1. **Mobile-first in every step:** build at 390 px, then enhance. Every gate includes a 360 px and a 390 px check.
2. **No literal colours, fonts or prices in components** (lint-enforced from Step 2).
3. **No invented content.** Use empty-state rendering; any placeholder is marked `PLACEHOLDER` and blocked from production builds.
4. **Every gate runs:** typecheck, lint, unit tests, a build, axe on new routes, and a Lighthouse check on new marketing routes.
5. **Business rules** come only from [BUSINESS_RULES.md](BUSINESS_RULES.md). Nothing is marked `ACTIVE` without CORE's written confirmation.
6. **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.** This is why the 2D finder (Step 6) ships before, and independently of, the 3D atlas (Step 9).

---

## 2. Steps

### Step 0 — Content & business kickoff (no code)
- **Objective:** Unblock T1 items and start long lead-time tasks.
- **Tasks:**
  - Send [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) and [BUSINESS_RULES.md](BUSINESS_RULES.md) to CORE.
  - Start Razorpay KYC (C-LG-3) and the domain purchase (C-BR-7).
  - Brief the 3D artist (A-3D-*) and the designer (A-DS-2, A-DS-3, A-DS-9).
  - Schedule the photo shoot (A-PH-*).
  - Request lawyer drafts of the policies (C-LG-5, C-LG-6).
- **Files:** `docs/*` (answers recorded).
- **Dependencies:** none.
- **Output:** answered T1 list (or a dated list of what is outstanding).
- **Acceptance criteria:** every T1 item has an owner and a due date.
- **Test gate:** n/a.
- **Commit:** `docs: record CORE answers to T1 questions` (as answers arrive).

### Step 1 — Project setup
- **Objective:** A clean, typed, linted, deployable skeleton.
- **Tasks:**
  - `git init`; Next.js App Router + TypeScript (strict) + Tailwind v4.
  - ESLint, Prettier, Stylelint.
  - `env.ts` (zod).
  - Vitest and Playwright set up.
  - GitHub Actions (typecheck → lint → unit → build).
  - Sentry.
  - Vercel project (`bom1`) with preview deployments.
  - Choose the cookieless analytics tool.
- **Files:** `package.json`, `next.config.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/lib/env.ts`, `.github/workflows/ci.yml`, `vitest.config.ts`, `playwright.config.ts`, `vercel.json`.
- **Dependencies:** Step 0 started.
- **Output:** a "Hello CORE" page deployed to a preview URL.
- **Acceptance criteria:** CI green; preview URL live; Sentry receives a test error.
- **Test gate:** CI pipeline passes on a PR.
- **Commit:** `chore: initialize next.js project with typescript, tailwind, lint and ci`

### Step 2 — Design system & tokens
- **Objective:** Token pipeline and base UI primitives with enforcement.
- **Tasks:**
  - `primitives.css` (labelled `PROVISIONAL — PENDING CORE BRAND ASSETS`), `semantic.css`, `components.css`.
  - Tailwind `@theme` mapping semantic tokens only.
  - `next/font` setup.
  - Lint rules banning colour and font literals.
  - Build `components/ui/*`: Button, LinkButton, Card, Badge, Chip, Field, Input, Select, RadioGroup, Checkbox, Accordion, Tabs, Sheet, Skeleton, VisuallyHidden, LiveRegion.
  - Re-run the contrast checks.
- **Files:** `src/styles/tokens/*`, `src/app/globals.css`, `src/components/ui/*`, the lint configs.
- **Dependencies:** Step 1; A-CO-2 if available (otherwise provisional).
- **Output:** a development-only primitives page at `/_dev/ui`. It is **not** part of the canonical route list: it is excluded from production builds (it returns 404 when `NODE_ENV=production`) and from the sitemap.
- **Acceptance criteria:** zero literals in components (lint); every primitive keyboard-operable with a visible focus ring; contrast table matches [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) §3.2.
- **Test gate:** unit snapshots for primitives; axe on `/_dev/ui`; a lint rule test (a fixture with a hex literal fails).
- **Commit:** `feat: add design tokens and ui primitives`

### Step 3 — Layout & navigation
- **Objective:** Global shells for `(marketing)`, `(booking)` and `admin`.
- **Tasks:**
  - `SiteHeader`, `MobileMenu` (sheet), `MobileActionBar` (Call · WhatsApp · Book; hidden in `(booking)`), `SiteFooter` (legal links, emergency disclaimer, reduce-motion toggle).
  - `Container`, `Section`.
  - Skip link.
  - `site.ts` content with zod; UI hides gracefully when a field is empty.
- **Files:** `src/components/layout/*`, `src/app/(marketing)/layout.tsx`, `src/app/(booking)/layout.tsx`, `src/content/site.ts`.
- **Dependencies:** Step 2.
- **Output:** navigable empty pages for all v1 marketing routes.
- **Acceptance criteria:** the action bar is visible on every marketing page at < 768 px and absent in `(booking)`; keyboard focus order is correct; menu traps focus and closes on Escape.
- **Test gate:** Playwright navigation test (mobile + desktop); axe on all shells.
- **Commit:** `feat: build navigation, footer and mobile action bar`

### Step 4 — Content model, database schema & pricing source
- **Objective:** Single sources of truth for content and prices.
- **Tasks:**
  - MDX pipeline with zod frontmatter and the publish gate.
  - `regions.ts`.
  - Drizzle schema for **all v1 tables** ([BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §4).
  - Supabase staging project with RLS deny-all.
  - Seeds: `pricing.seed.ts` (P-1 `CONFIRMED`, P-2 `CONFIRMED` display-only, P-2a/O-1/O-2/O-3 `DRAFT`), `conditions.seed.ts` (from MDX), `service-areas.seed.ts` (empty until C-SA-1).
  - `getPublicPricing()` with ISR tag `pricing`.
  - `<Price>` and `<OfferBadge>`.
- **Files:** `src/lib/content/*`, `src/content/**`, `src/lib/db/*`, `src/lib/pricing/getPublicPricing.ts`, `src/components/pricing/Price.tsx`, `src/components/pricing/OfferBadge.tsx`.
- **Dependencies:** Step 1; C-CO-1, C-SA-1/2 for service-area data (schema does not wait).
- **Output:** migrations applied to staging; prices render from the DB.
- **Acceptance criteria:** a grep finds no `749`/`250` literals in `src/components` or `src/app`; `DRAFT` offers never render; the publish gate blocks an unreviewed condition.
- **Test gate:** unit tests for the publish gate, seed validation and `getPublicPricing` (`DRAFT` excluded); migration up/down on a fresh DB.
- **Commit:** `feat: add content model, database schema and central pricing source`

### Step 5 — Static homepage (2D, no motion)
- **Objective:** The full homepage narrative, readable and functional with zero animation.
- **Tasks:**
  - Hero (static final pose of the figure).
  - FactStrip.
  - WaysToStart with `PincodeCheck` UI, wired to `GET /api/serviceability`.
  - RecoveryJourney (static).
  - CareTeam / OffersBand / PatientStories (render nothing when the data is empty).
  - FaqPreview.
  - FinalCta.
- **Files:** `src/components/home/*`, `src/app/(marketing)/page.tsx`, `src/app/api/serviceability/route.ts`.
- **Dependencies:** Steps 3–4; A-DS-9 (Home mockup), A-DS-4.
- **Output:** the complete homepage without motion.
- **Acceptance criteria:**
  - Every section is understandable with CSS animations disabled.
  - Both CTAs appear above the fold at 390 px.
  - LCP element is text.
  - Lighthouse mobile Performance ≥ 95 and Accessibility = 100 on `/`.
- **Test gate:** Playwright visual check at 360/390/768/1280; axe; Lighthouse CI budget for `/`.
- **Commit:** `feat: build static homepage sections`

### Step 6 — Condition Finder (2D atlas + lenses)
- **Objective:** The functional heart of discovery, without 3D.
- **Tasks:**
  - `RegionPicker` (radio group, the source of truth) and the shared store.
  - `BodyMap2D` (front/back).
  - `LensTabs`, `ConditionList`, `ConditionSummaryCard`, `ServiceRecommendation` (deep links to `/book`).
  - `MovementLens` and `BreathingLens` (static visuals).
  - JS-off fallback (links).
- **Files:** `src/components/finder/*`, `src/content/regions.ts`.
- **Dependencies:** Step 5; A-DS-2; C-CD-1…4, C-CD-6 (provisional mappings allowed, marked).
- **Output:** a working finder on `/` and `/conditions`.
- **Acceptance criteria:**
  - Every region flow in [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §5.2 works by mouse, touch and keyboard.
  - The live region announces each selection.
  - Neurological conditions are never mapped to body regions.
  - Prefilled `/book` URLs are correct.
- **Test gate:** Playwright keyboard-only finder test; screen-reader smoke test (NVDA); axe; unit test validating `regions.ts` against the condition files.
- **Commit:** `feat: add condition finder with 2d body atlas and lenses`

### Step 7 — Condition, rehabilitation & service pages; base SEO
- **Objective:** Crawlable content pages and baseline metadata.
- **Tasks:**
  - `/conditions/[slug]` (published only), `/rehabilitation/[domain]`, `/services/home-physiotherapy`, `/services/online-consultation`, `/pricing`, `/about`, `/contact`, `/faq`.
  - `metadata.ts` title/description templates; breadcrumbs; `ReviewedBy`, `SafetyNote`.
- **Files:** `src/app/(marketing)/**`, `src/content/**`, `src/lib/seo/metadata.ts`, `src/components/content/*`.
- **Dependencies:** Step 6; clinician-reviewed copy for the published conditions (C-CD-7, C-CL-4). Pages build with whatever is published.
- **Output:** all v1 marketing routes live in preview.
- **Acceptance criteria:** one H1 per page; titles and descriptions follow the templates; no thin pages generated; internal links finder → condition → service → book work.
- **Test gate:** a crawl test (all links resolve; no orphan pages); axe per route; Lighthouse per template.
- **Commit:** `feat: add condition, rehabilitation, service and info pages with base seo`

### Step 8 — Motion primitives, hero Motion Study, Recovery Line
- **Objective:** Add meaningful motion on top of complete static pages.
- **Tasks:**
  - `components/motion/*` (`reveal`, `drawLine`, `stagger`, `jointArc`, `balanceSettle`, `breathe`) via `LazyMotion`.
  - `ReducedMotionProvider` plus the footer toggle.
  - Hero sit-to-stand animation.
  - Desktop scroll-linked peel into the Recovery Line (transform only).
  - Mobile per-step draw.
  - Animate the lens rhythms.
- **Files:** `src/components/motion/*`, `src/components/brand/*`, `src/components/home/MotionStudy.tsx`, `src/components/home/RecoveryJourney.tsx`.
- **Dependencies:** Step 5; A-DS-3.
- **Output:** the animated homepage.
- **Acceptance criteria:**
  - Reduced motion shows static end states everywhere.
  - No CLS from animation.
  - INP < 200 ms.
  - Motion adds ≤ ~30 KB gz to `/`.
- **Test gate:** Playwright with `reducedMotion: 'reduce'` (snapshots match the static end states); Lighthouse CI; a bundle-size check.
- **Commit:** `feat: add motion primitives, hero motion study and recovery line`

### Step 9 — 3D Body Atlas (progressive enhancement) *(parallel-safe after Step 6)*
- **Objective:** An optional 3D layer mirroring the 2D atlas state.
- **Tasks:**
  - `capability.ts` (tiers `full` / `optin` / `none`).
  - `Atlas3DGate` (IntersectionObserver + idle + `next/dynamic`).
  - `AtlasCanvas` (DPR clamp, `frameloop="demand"`, matcap + AO, pause offscreen).
  - `CameraRig` presets, `RegionHighlight`.
  - `FpsGuard`.
  - Error boundary, 8 s timeout, `webglcontextlost` handling.
  - Mobile opt-in sheet.
  - `gltf-transform` pipeline + size check.
- **Files:** `src/components/three/*`, `src/components/finder/Atlas3DGate.tsx`, `src/lib/device/capability.ts`, `public/models/atlas/*`, `public/textures/atlas/*`, `scripts/optimize-model.*`.
- **Dependencies:** Step 6; A-3D-1…7.
- **Output:** 3D atlas on capable devices.
- **Acceptance criteria:**
  - Initial JS on `/` unchanged (3D chunk excluded).
  - Assets ≤ 600 KB.
  - Each failure mode falls back silently to 2D.
  - Selection stays in sync between DOM, 2D and 3D.
  - Back regions rotate the camera to the back view.
- **Test gate:** Playwright with WebGL disabled (2D only, no errors); a simulated model 404 (2D, Sentry event); a Save-Data header (opt-in shown); a real low-end Android check; a bundle analyser check.
- **Commit:** `feat: add progressive 3d body atlas with fallbacks` then `perf: optimize 3d assets`

### Step 10 — Booking backend (no payments yet)
- **Objective:** Server-authoritative availability, quotes, holds and state machines.
- **Tasks:**
  - `availability.ts` + `generate-slots` cron.
  - `GET /api/availability`.
  - Pricing engine `quote()` + `POST /api/quote`.
  - `POST /api/bookings`: transaction with `FOR UPDATE`, idempotency key, Turnstile, per-phone hold limit, access token.
  - `state-machine.ts` (canonical states only).
  - `expire-holds` cron.
  - `POST /api/leads`.
  - Notes encryption.
- **Files:** `src/lib/booking/*`, `src/lib/pricing/engine.ts`, `src/lib/security/*`, `src/app/api/{availability,quote,bookings,leads,cron}/**`.
- **Dependencies:** Step 4; C-OP-1…5, C-SV-8 (templates can be seeded provisionally on staging).
- **Output:** a working booking API on staging.
- **Acceptance criteria:** client-sent amounts ignored; illegal transitions rejected; lapsed holds free capacity immediately.
- **Test gate:** unit tests (T-24, T-27); integration tests T-2, T-3 (20 parallel attempts), T-6, T-25, T-26.
- **Commit:** `feat: add availability, pricing engine, slot holds and booking state machine`

### Step 11 — Booking UI (`/book`, without payment)
- **Objective:** A calm multi-step flow up to Review.
- **Tasks:**
  - `BookingShell` (query-param steps), `StepIndicator`.
  - Steps: Service, Location (unserved → lead form), Need, When, Details (consents), Review (quote + hold + countdown + "need more time").
  - Prefill from the URL.
  - Loading, empty and error states.
- **Files:** `src/app/(booking)/book/page.tsx`, `src/components/booking/**`.
- **Dependencies:** Step 10; A-DS-9 (booking mockups).
- **Output:** a complete flow ending at the Pay placeholder.
- **Acceptance criteria:** Back/forward keeps state; every input has a visible label and autocomplete; errors are announced; one question per screen on mobile; no 3D or decorative motion.
- **Test gate:** Playwright flows (home served, home unserved → lead, online); T-23; axe on every step; keyboard-only run.
- **Commit:** `feat: build multi-step booking flow`

### Step 12 — Razorpay integration (test mode)
- **Objective:** A secure, idempotent payment path with full failure recovery.
- **Tasks:**
  - **Re-verify current Razorpay docs** (orders, checkout, signature, webhooks, capture, refunds, retry policy).
  - `POST /api/bookings/[ref]/order` (one open order per booking).
  - `RazorpayCheckout` (lazy script, `timeout: 600`, `ondismiss`).
  - `POST /api/payments/verify` (signature + API fetch + amount/currency/order checks).
  - `POST /api/webhooks/razorpay` (raw-body HMAC, event-id dedupe, monotonic statuses).
  - `reconcile-payments` cron.
  - Late-payment and `NEEDS_REVIEW` logic.
  - CSP update.
- **Files:** `src/lib/payments/*`, `src/app/api/{bookings/[ref]/order,payments/verify,webhooks/razorpay,cron/reconcile-payments}/**`, `src/components/booking/RazorpayCheckout.tsx`, `src/lib/security/headers.ts`, `tests/fixtures/webhooks/*`.
- **Dependencies:** Step 11; Razorpay test account (C-LG-3).
- **Output:** end-to-end test-mode payments for online consultations, and for home visits **only if** P-2a is `ACTIVE` (otherwise the interim call-back path).
- **Acceptance criteria:** all failure cases 1–7 and the §9.2 cases in [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) behave as specified; no secret in the client bundle (grep the build output).
- **Test gate:** T-1, T-4, T-5, T-7 … T-16, T-19, T-20 (test mode); webhook tested through a tunnel.
- **Commit:** `feat: integrate razorpay orders, verification, webhooks and reconciliation`

### Step 13 — Confirmation page & email
- **Objective:** A trustworthy post-payment experience.
- **Tasks:**
  - `/booking/[ref]` (token-checked, polling status, all terminal states).
  - `GET /api/bookings/[ref]/status`.
  - Resend email (patient confirmation; staff alert).
  - Online consultation delivery details (from P-1.1).
- **Files:** `src/app/(booking)/booking/[ref]/page.tsx`, `src/components/booking/ConfirmationView.tsx`, `src/lib/notifications/*`.
- **Dependencies:** Step 12; A-DS-8; C-OP-7, C-SV-1.
- **Output:** confirmation page and email.
- **Acceptance criteria:** the page never claims WhatsApp/SMS notifications; an invalid token returns 404 with no data; the email contains no health notes.
- **Test gate:** T-11, T-22; email render test; axe.
- **Commit:** `feat: add booking confirmation page and email notifications`

### Step 14 — Admin v1
- **Objective:** CORE staff can operate bookings safely.
- **Tasks:**
  - Supabase Auth with mandatory TOTP; `staff_users` roles.
  - `/admin/bookings`, `/admin/bookings/[id]` (transitions, assign, cancel + refund, re-check with Razorpay), `/admin/payments`, `/admin/leads`, `/admin/availability`, `/admin/physiotherapists`, `/admin/offers` (read-only), `/admin/audit`.
  - Refund flow via the Refunds API.
  - Audit logging.
- **Files:** `src/app/admin/**`, `src/components/admin/*`, `src/lib/auth/*`, `src/lib/payments/refunds.ts`.
- **Dependencies:** Steps 12–13.
- **Output:** a working admin on staging.
- **Acceptance criteria:** unauthenticated access is impossible; every mutation is audit-logged; only allowed transitions are offered; refunds are idempotent.
- **Test gate:** T-17, T-18, T-21, T-22; an authorisation test matrix (anon, staff, owner).
- **Commit:** `feat: add admin bookings, payments, leads, availability and refunds`

### Step 15 — Legal pages & consent
- **Objective:** Compliance surfaces required for launch and Razorpay activation.
- **Tasks:**
  - `/privacy`, `/terms`, `/cancellation-refund`, `/medical-disclaimer` from lawyer-approved text.
  - Consent versions stored on bookings.
  - Data retention job (C-LG-8).
  - Cancellation summary at the Review step pulled from the policy.
- **Files:** `src/content/legal/*`, `src/app/(marketing)/{privacy,terms,cancellation-refund,medical-disclaimer}/page.tsx`.
- **Dependencies:** C-LG-5…9, P-4.
- **Output:** legal pages live.
- **Acceptance criteria:** pages are linked from the footer and from the booking consent; the Review step shows the policy summary.
- **Test gate:** link checks; content gate (no confirmation markers).
- **Commit:** `feat: add legal pages and consent tracking`

### Step 16 — Complete SEO
- **Objective:** Full structured data and crawl hygiene.
- **Tasks:**
  - JSON-LD builders (`Physiotherapy`, conditional `MedicalClinic`, `MedicalWebPage`, `MedicalCondition`, `Service`, `Offer` (`ACTIVE` only), `Person`, `BreadcrumbList`, `FAQPage`, `WebSite`).
  - `sitemap.ts`, `robots.ts`, OG images.
  - Canonical rules.
  - Google Search Console setup.
- **Files:** `src/lib/seo/schema.ts`, `src/components/seo/JsonLd.tsx`, `src/app/{sitemap,robots,opengraph-image}.ts*`.
- **Dependencies:** Step 7; A-DS-7; C-SA-3, C-CO-*.
- **Output:** SEO-complete site.
- **Acceptance criteria:** Rich Results Test passes for each template; no `Physician` type anywhere; `/admin`, `/booking/`, `/api/` and `/join` are excluded.
- **Test gate:** schema validation unit tests; sitemap snapshot; robots test.
- **Commit:** `feat: add structured data, sitemap, robots and open graph`

### Step 17 — Accessibility audit
- **Objective:** WCAG 2.2 AA verified by humans, not only by tools.
- **Tasks:** manual NVDA/Firefox, VoiceOver iOS/macOS and TalkBack passes over the full journey; fixes.
- **Files:** as needed.
- **Dependencies:** Steps 1–16.
- **Output:** audit report in `docs/` (appendix) plus fixes.
- **Acceptance criteria:** no AA failures; atlas, booking and payment fully usable without sight, mouse or motion.
- **Test gate:** axe zero violations across all routes; a manual checklist signed off.
- **Commit:** `fix: resolve accessibility audit findings`

### Step 18 — Performance pass
- **Objective:** Meet the budgets on real devices.
- **Tasks:** bundle analysis; image audit; font subsetting; route-level Lighthouse; a real mid-range Android test on 4G; 3D on a real tablet and a low-end phone.
- **Files:** as needed.
- **Dependencies:** Step 17.
- **Output:** a performance report.
- **Acceptance criteria:** LCP < 2.0 s, CLS < 0.05, INP < 200 ms on the target device; home initial JS ≤ ~120 KB gz.
- **Test gate:** Lighthouse CI budgets enforced; a WebPageTest run (Mumbai, Moto G-class, 4G).
- **Commit:** `perf: optimize bundles, images and fonts`

### Step 19 — Full test matrix
- **Objective:** Release confidence.
- **Tasks:** run §4 below in full on staging, including all T-1 … T-27.
- **Dependencies:** Step 18.
- **Output:** a signed test report.
- **Acceptance criteria:** every test passes or has an accepted, documented waiver.
- **Test gate:** this step *is* the gate.
- **Commit:** `test: complete cross-device and payment test matrix`

### Step 20 — Production launch
- **Objective:** Go live safely.
- **Tasks:**
  - Complete [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §15.
  - Swap the provisional tokens for CORE brand assets (if not already done).
  - Connect the domain.
  - Configure the live Razorpay keys and webhook.
  - Load real availability and service areas.
  - Make one live payment and refund.
  - Submit to Search Console.
  - Set up monitoring alerts.
- **Dependencies:** Step 19; all T1/T2 blockers resolved ([PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §9).
- **Output:** the production site.
- **Acceptance criteria:** the Definition of Done ([PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §10) is fully met.
- **Test gate:** a production smoke test (book + pay + refund a low-value live booking by CORE staff).
- **Commit:** `chore: production launch configuration` (tag `v1.0.0`)

### Step 21 — Post-launch (each item is its own mini-roadmap)
| Item | Prerequisite |
|---|---|
| WhatsApp Cloud API / SMS (MSG91 + DLT) notifications | Provider accounts and templates approved |
| Offer activation (O-1, O-2, O-3) and `package_purchases` | [BUSINESS_RULES.md](BUSINESS_RULES.md) confirmations |
| Patient self-service cancellation | P-4 encoded as rules |
| Hindi localisation | C-LN-1 |
| Photographic hero H3 | A-PH-3 |
| `/join` and the separate future physiotherapist module | [BUSINESS_RULES.md](BUSINESS_RULES.md) §4 resolved + legal review |
| `/admin/patients` | Data retention policy in place |

---

## 3. Git strategy

- **Branches:** `main` (production), `staging`, and short-lived `feat/*`, `fix/*`, `perf/*`, `docs/*` branches. PRs required; CI must pass; squash merge.
- **Conventional commits**, in roadmap order:

```
docs: add pre-implementation planning documents
chore: initialize next.js project with typescript, tailwind, lint and ci
feat: add design tokens and ui primitives
feat: build navigation, footer and mobile action bar
feat: add content model, database schema and central pricing source
feat: build static homepage sections
feat: add condition finder with 2d body atlas and lenses
feat: add condition, rehabilitation, service and info pages with base seo
feat: add motion primitives, hero motion study and recovery line
feat: add progressive 3d body atlas with fallbacks
perf: optimize 3d assets
feat: add availability, pricing engine, slot holds and booking state machine
feat: build multi-step booking flow
feat: integrate razorpay orders, verification, webhooks and reconciliation
feat: add booking confirmation page and email notifications
feat: add admin bookings, payments, leads, availability and refunds
feat: add legal pages and consent tracking
feat: add structured data, sitemap, robots and open graph
fix: resolve accessibility audit findings
perf: optimize bundles, images and fonts
fix: mobile responsiveness   (as needed, any step)
test: complete cross-device and payment test matrix
chore: production launch configuration
```

- **Migrations:** each in its own commit; backward-compatible (expand → migrate → contract).
- **Tags:** `v1.0.0` at launch; semantic versioning after.

---

## 4. Test matrix (run in full at Step 19)

| Dimension | Matrix |
|---|---|
| Desktop | Windows 11 (Chrome, Edge, Firefox), macOS (Safari, Chrome): 1280, 1440 px |
| Mobile | iPhone (iOS Safari), mid-range Android (Chrome), low-end Android ≤ 4 GB RAM (Chrome), Samsung Internet spot-check: 360, 390 px |
| Tablet | iPad (Safari), Android tablet (Chrome): 768, 1024 px |
| Low-end | CPU 4× throttle + Slow 4G; real low-end device (atlas `none` tier) |
| Reduced motion | OS setting and site toggle on every animated surface |
| No WebGL / Save-Data / JS off | Atlas fallbacks; finder links work |
| Keyboard | Full journey including payment (test mode) |
| Screen readers | NVDA + Firefox, VoiceOver + Safari (iOS, macOS), TalkBack + Chrome |
| Accessibility tooling | axe on every route and booking step |
| Lighthouse | Per route template; budgets enforced in CI |
| Core Web Vitals | Lab (Lighthouse/WebPageTest) pre-launch; field (analytics) post-launch |
| Booking & payment | T-1 … T-27 ([BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §14) in Razorpay test mode |
| Security | Secrets not in the client bundle; auth matrix; CSP report-only, then enforced; webhook signature negative tests |
| Content gates | No `PLACEHOLDER`, no confirmation markers in published content, no `DRAFT` offers rendered, no physiotherapist-module values anywhere in `src/` |
