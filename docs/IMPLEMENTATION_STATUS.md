# CORE — Implementation Status

> **Updated:** 2026-10-20
> **Milestone 1 — transactional foundation:** ✅ committed as `7857405` (`feat: transactional foundation`).
> **Milestone 2 — real Razorpay TEST + staging verification:** ⚠️ **IN PROGRESS / BLOCKED on credentials.** Code and local verification are complete; real Razorpay, webhook and Supabase checks are **NOT RUN** (see §11 and [TRANSACTIONAL_VERIFICATION.md](TRANSACTIONAL_VERIFICATION.md)).
> **Milestone 3 — frontend-first launch:** ✅ public website built (§12). **Re-prioritised by the project owner on 2026-10-06:** frontend work proceeds while the external transactional gates (Razorpay TEST, webhook, Supabase staging, Supabase MFA) remain **open and unverified** — they are not claimed as passed.
> **Milestone 4 — roadmap completion pass (2026-10-20):** ✅ every remaining step that can be built without CORE input or external accounts (§13): hold extension, admin availability/offers/audit, CI, reduce-motion switch, complete structured data + share image, and the progressive 3D Body Atlas (with a **provisional procedural model** until the artist's asset exists).
> **Still blocked:** live payments (until the §11 gates pass) and everything listed in §13.4 that needs CORE, a lawyer, an artist, accounts or real devices.
> Source of truth for design and architecture remains the planning documents in `docs/`.

---

## 1. Completed (this stage)

Mapped to the implementation order agreed for this stage. Roadmap step numbers refer to [BUILD_ROADMAP.md](BUILD_ROADMAP.md).

| # | Stage item | Status | Roadmap step |
|---|---|---|---|
| 1 | Project scaffold (Next.js 16.3 App Router, TypeScript strict, Tailwind v4, Turbopack) | ✅ Done | 1 |
| 2 | Development configuration (env schema, `.env.example`, ESLint, Prettier, Vitest, Drizzle Kit, Vercel crons, Sentry hooks) | ✅ Done | 1 |
| 3 | Design token system (primitive → semantic → component; Tailwind sees semantic only) | ✅ Done | 2 (primitives page `/_dev/ui` not built) |
| 4 | Database foundation (21 tables, enums, constraints, RLS deny-all) | ✅ Done | 4 |
| 5 | Content/data model (services, conditions, domains, regions, site — typed, single source) | ✅ Done | 4 |
| 6 | Pricing engine (server-side, rules as data, offers `DRAFT`) | ✅ Done | 4, 10 |
| 7 | Booking / serviceability architecture (pincode → zone, capacity-pool slots, dev fixtures isolated) | ✅ Done | 10 |
| 8 | Booking backend (holds with row locks, idempotency, state machine, expiry, leads) | ✅ Done | 10 |
| 9 | Booking UI (`/book`: online paid flow, home call-back flow, unserved-area call-back) | ✅ Done (functional, not visually polished) | 11 |
| 10 | Razorpay TEST integration (orders, signature + API verification, webhooks, reconciliation) | ✅ Built and tested with a fake gateway · ⏳ **not yet exercised against Razorpay's TEST API** (no test keys supplied) | 12 |
| 11 | Confirmation (`/booking/[ref]`, status polling, email when configured) | ✅ Done | 13 (partial) |
| 12 | Admin foundation (`/admin`, `/admin/bookings`, `/admin/leads`, `/admin/payments`, login, MFA) | ✅ Done | 14 (partial) |
| 13–17 | Public website, 2D Condition Finder, Motion, 3D Atlas, production hardening | ⏸ Not started — by design | 5–9, 15–18 |

**Current phase:** end of the transactional foundation. Ready for the TEST-keys verification run (§8, step 1).

---

## 2. Files created

```
.env.example  .prettierrc.json  .prettierignore  drizzle.config.ts  eslint.config.mjs
next.config.ts  vercel.json  vitest.config.mts  package.json (scripts)  .gitignore (updated)
AGENTS.md / CLAUDE.md (Next.js 16 agent rules, from create-next-app)

scripts/   check-env.ts  check-literals.mjs  check-routes.mjs  check-client-secrets.mjs
           db-migrate.mts  db-seed.mts  db-seed-dev.mts

src/proxy.ts  src/instrumentation.ts  src/instrumentation-client.ts

src/app/   layout.tsx  globals.css  error.tsx  not-found.tsx  robots.ts
           (marketing)/layout.tsx  (marketing)/page.tsx            ← foundation home, not final design
           (booking)/layout.tsx  (booking)/book/{page,loading}.tsx  (booking)/booking/[ref]/page.tsx
           admin/layout.tsx  admin/actions.ts
           admin/(auth)/login/{page,forms}.tsx  admin/(auth)/mfa/{page,forms}.tsx
           admin/(protected)/{layout,page}.tsx  admin/(protected)/{bookings,leads,payments}/page.tsx
           api/{serviceability,availability,quote,bookings,leads}/route.ts
           api/bookings/[ref]/{order,status}/route.ts  api/payments/verify/route.ts
           api/webhooks/razorpay/route.ts  api/cron/{expire-holds,reconcile-payments,generate-slots}/route.ts

src/components/ ui/{Button,Field,Feedback}.tsx
                layout/{Container,SiteHeader,SiteFooter,MobileActionBar,SkipLink}.tsx
                pricing/{Price,Amount}.tsx
                booking/{BookingFlow,PatientFields,HoldCountdown,ConfirmationStatus,Turnstile}.tsx
                booking/{client-api,razorpay-checkout,types}.ts

src/content/  services.ts  conditions.ts  domains.ts  regions.ts  site.ts  confirmation.ts

src/lib/  env.ts  config/env-schema.ts  domain/states.ts  http.ts  logger.ts  cn.ts
          db/{schema,core,client,seed,seed-dev}.ts  db/migrations/0000_init.sql  0001_security_and_integrity.sql
          pricing/{types,seed-data,engine,format,repository,public}.ts
          booking/{context,validation,time,serviceability,availability,holds,access,leads,expire,state-machine}.ts
          payments/{gateway,razorpay,signature,status,apply,orders,verify,webhooks,reconcile}.ts
          security/{crypto,turnstile,cron}.ts  auth/{dev-session,supabase,staff}.ts
          notifications/email.ts  analytics/events.ts  server/context.ts
          styles: src/styles/tokens/{primitives,semantic,components}.css

tests/    support/{harness,empty}.ts
          unit/{env,pricing,state-machines,security,content}.test.ts
          integration/{database,booking,payments}.test.ts
```

`.env.local` was also created **locally only** (gitignored) with randomly generated development values, for the manual verification run.

---

## 3. Database work completed

- **21 tables**, exactly as documented: `patients`, `services`, `conditions`, `service_areas`, `physiotherapists`, `availability_templates`, `blackout_dates`, `slots`, `bookings`, `payment_orders`, `payments`, `refunds`, `webhook_events`, `offers`, `pricing_rules`, `assignments`, `sessions`, `package_purchases`, `leads`, `audit_log`, `staff_users`.
- **Canonical enums**: `booking_status`, `payment_status`, `rule_status`, `order_status`, `refund_status`, `lead_status`, `lead_kind`, `slot_status`, plus supporting enums. All are generated from `src/lib/domain/states.ts`.
- **Security migration** (`0001`): RLS enabled on all 21 tables with no policies (deny-all for non-owner roles); privileges revoked from `anon`/`authenticated` when present (Supabase).
- **Integrity constraints**:
  - non-negative capacity and amounts;
  - `final = price − discount`;
  - currency INR;
  - home bookings require an address, pincode and zone;
  - ONLINE slots have no zone;
  - a confirmed/active rule must have an amount;
  - an offer cannot leave `DRAFT` with incomplete terms;
  - at most one open Razorpay order per booking.
- **Driver strategy**: `pglite://` (embedded Postgres 17 in WASM) for local development and tests; `postgres://` (Supabase, Mumbai) for every deployed environment. The env schema rejects PGlite outside development.
- **Seeds**:
  - `db:seed` (reference data: services, conditions from the content registry, the pricing register) is safe everywhere and never overwrites pricing state changes.
  - `db:seed:dev` (fake PIN codes 999991/999992 in zone "DEV ONLY — test zone", invented test hours, a dev physiotherapist, a dev admin) refuses to run unless `APP_ENV=development`.
  - Every fixture row is flagged `is_dev_fixture` and filtered out in production.
- **Not in the schema** (by design): the separate future physiotherapist module (BUSINESS_RULES §4).

## 4. Routes implemented

Validated by `npm run check:routes` against [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §4. All 21 implemented routes are canonical.

| Kind | Routes |
|---|---|
| Pages | `/` (foundation), `/book`, `/booking/[ref]`, `/admin`, `/admin/login`, `/admin/mfa`, `/admin/bookings`, `/admin/leads`, `/admin/payments` |
| API | `GET /api/serviceability`, `GET /api/availability`, `POST /api/quote`, `POST /api/bookings`, `POST /api/bookings/[ref]/order`, `GET /api/bookings/[ref]/status`, `POST /api/payments/verify`, `POST /api/webhooks/razorpay`, `POST /api/leads`, `GET /api/cron/{expire-holds,reconcile-payments,generate-slots}` |
| Pending (22) | All public content pages, legal pages, `/join`, and the admin booking detail/availability/physiotherapists/offers/audit/patients pages |

## 5. Tests run (all passing)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | ✅ 0 errors |
| Lint (incl. token/price literal rules) | `npm run lint` | ✅ 0 problems |
| Literal guard (CSS colours, fonts, prices, physio values) | `npm run check:literals` | ✅ 109 files |
| Route validation | `npm run check:routes` | ✅ 21 implemented, all canonical |
| Database schema validation | `npm run db:check` + integration tests | ✅ |
| Environment validation | `npm run env:check` + `tests/unit/env.test.ts` | ✅ |
| Unit + integration tests | `npm test` | ✅ **78 / 78** in 8 files |
| Production build | `npm run build` | ✅ no warnings |
| Client-bundle secret scan | `npm run check:client-secrets` (after a build with probe secrets) | ✅ 7 secret values + names + server modules absent |

All of the above run together with `npm run verify` (except build and secret scan).

**Booking/payment test IDs covered** (BOOKING_PAYMENT_ARCHITECTURE §14):
- T-1, T-2, T-3 (20 parallel attempts on 3 capacity units → exactly 3 holds)
- T-4 … T-16
- T-23, T-24, T-25, T-26, T-27
- plus the production-safety cases.

**Not yet covered:**
- T-17/T-18 (refunds — admin refund flow not built);
- T-19/T-20 (real mobile and desktop checkout — need TEST keys and a browser run);
- T-21/T-22 (partly verified manually: admin visibility and token protection);
- browser E2E (Playwright, Step 11/19).

### Manual verification gate

| # | Check | Result | How verified |
|---|---|---|---|
| 1 | Application starts | ✅ | `next start`; `GET /` 200 |
| 2 | Admin route is protected | ✅ | `/admin*` → 307 to `/admin/login` without a session and with a forged cookie; 200 only with a valid signed session; `X-Robots-Tag: noindex` |
| 3 | Database connection works | ✅ | Serviceability and availability queries against the PGlite dev database |
| 4 | Development pricing works | ✅ | Home page shows ₹250 and "from ₹749" from the pricing source; `POST /api/quote` online → 25000 paise; home → not chargeable |
| 5 | Home call-back lead can be created | ✅ | `POST /api/leads` → `HOME_REQUEST` (dev PIN) and `UNSERVED_AREA` (other PIN); both visible in `/admin/leads`; home paid booking → 409 `HOME_CHECKOUT_DISABLED` |
| 6 | Online booking can create a TEST payment order | ⚠️ **Partially.** The booking is created `RESERVED` at the server price (a client-injected amount of 1 paise was ignored), and the idempotent replay returns the same booking. The order endpoint returns `503 PAYMENTS_NOT_CONFIGURED` because **no Razorpay TEST keys exist in this environment**. Order creation, reuse, verification, webhooks and reconciliation pass against the fake gateway in integration tests. | Needs `rzp_test_` keys (§7) |
| 7 | No secret reaches the browser | ✅ | Build with probe secrets → bundle scan clean (values, names, server modules) |
| 8 | No fake production service-area data | ✅ | Dev fixtures flagged and excluded when `APP_ENV=production` (integration tests); `db:seed:dev` refuses non-development; `/book` shows a "DEVELOPMENT environment" banner. A local production run is not possible (it requires Postgres). |
| 9 | No production payment possible | ✅ | Env schema rejects `rzp_live_` keys; the gateway constructor re-checks; paid checkout is disabled when `APP_ENV=production` while the build is TEST-only |
| 10 | No 3D code required | ✅ | No three.js / R3F in any client chunk; the app runs fully without it |

---

## 6. Implementation decisions and documented refinements

Contradictions or gaps found during implementation were resolved in the planning documents, per the agreed rule.

| Finding | Resolution | Docs updated |
|---|---|---|
| Admin needs sign-in and MFA pages not in the canonical route list | Added `/admin/login`, `/admin/mfa` | TECHNICAL_ARCHITECTURE §4.1 + its verbatim copy in WEBSITE_IMPLEMENTATION_PLAN §13.1 (tables re-verified identical, 31 rows) |
| Razorpay TEST checkout on the production site would let a real patient "pay" in test mode | Paid checkout disabled when `APP_ENV=production` in this TEST-only build; call-back path instead | BOOKING_PAYMENT §13.2 |
| Condition metadata had to be shared by booking, the DB seed and the future finder | Typed registry `src/content/conditions.ts`; MDX holds page bodies only | TECHNICAL_ARCHITECTURE §7 |
| Refresh/retry must return the same booking *and* access token without storing the token | Token = HMAC(pepper, idempotency key); only its hash is stored | TECHNICAL_ARCHITECTURE §10 |
| `tstzrange` slot column | Two `timestamptz` columns (portable across PGlite and Supabase) | BOOKING_PAYMENT §4.2 |
| Extra columns needed: `hold_extended`, lead `email`/`relation`/`notes_encrypted`/`consent_version` | Added | BOOKING_PAYMENT §4.2, §4.3 |
| New environment variables | `APP_ENV`, `ADMIN_DEV_PASSWORD`/`ADMIN_SESSION_SECRET` (dev only), `ONLINE_CONSULTATION_DELIVERY_METHOD`, `HOLD_MINUTES`, `CHECKOUT_TIMEOUT_SECONDS` | TECHNICAL_ARCHITECTURE §10.1 |

**Other engineering notes (no doc change needed):**
- The Tailwind theme uses `@theme inline reference`, so it emits no self-referencing CSS variables; default palettes are cleared, so `bg-red-500` cannot exist.
- A real defect was caught by the concurrency test: Drizzle renders column references unqualified inside raw SQL, so the capacity subquery compared `bookings.id`. It was fixed with qualified identifiers, and the test guards against regression.
- Review and Pay share one screen; the Razorpay overlay is the Pay step.
- `forbidden()` was not used because Next 16's `authInterrupts` is still canary-only; non-staff users are redirected instead.
- CSP currently allows `'unsafe-inline'` scripts (Next.js bootstrapping); nonce-based CSP is planned for production hardening.

## 7. Known blockers

| Blocker | Blocks | Owner |
|---|---|---|
| **Razorpay TEST keys** (`rzp_test_…` key id/secret + webhook secret) | Verification check 6 end-to-end; T-19/T-20 | Project team (create a Razorpay test account) |
| Supabase project (staging) for Postgres + staff Auth | Staging deploy; real MFA login test | Project team |
| Tunnel for local webhooks (cloudflared/ngrok) | Webhook test against Razorpay | Project team |
| Docker daemon not running locally | Optional only: PGlite covers local dev/tests; a real-Postgres concurrency run is recommended before launch | Developer machine |

**Dependency audit (2026-10-05):** `npm audit --omit=dev` → **0 vulnerabilities** in shipped dependencies. `npm audit` (incl. dev tooling) reports 9 (5 high, 4 moderate) in build-time tools only (`braces`, an older `esbuild` via tooling). They do not reach the deployed app. Re-check when upgrading drizzle-kit/ESLint; do not run `npm audit fix --force` (breaking downgrades).

## 8. Requires CORE input (unchanged from the planning docs)

Nothing below has been invented in code; each item is isolated as configuration or data.

| Input | Where it plugs in |
|---|---|
| Home price matrix (P-2a) | `pricing_rules` rows → home checkout switches on automatically when a chargeable rule is `ACTIVE` |
| Service-area PIN codes and zones (C-SA-1/2) | `service_areas` rows (non-fixture) |
| Working hours, slot length, capacity, who manages availability (C-OP-1…5) | `availability_templates` + `blackout_dates` (admin editor: roadmap Step 14) |
| Online consultation delivery method (P-1.1) | `ONLINE_CONSULTATION_DELIVERY_METHOD` enum + confirmation copy |
| Cancellation & refund policy (P-4) | Review-step text, legal page, refund rules |
| Clinical team, credentials, registration numbers | `src/content/team.ts` (not created; trust UI renders nothing without it) |
| Phone, WhatsApp, email, address, hours | `src/content/site.ts` (all `null`; dependent UI hidden) |
| Legal entity, GSTIN, Razorpay KYC | Razorpay live activation (later build) |
| Offer terms (O-1, O-2, O-3) | `offers` rows; the DB refuses activation until every term is set |
| Logo and brand colours/fonts | `src/styles/tokens/primitives.css` + `next/font` in `src/app/layout.tsx` only |
| Condition categorisation and recommended first step (C-CD-1…6) | `src/content/conditions.ts` `pending` markers |

## 9. Next implementation step

1. **Razorpay TEST verification run.**
   - Add `rzp_test_` keys and a webhook secret to `.env.local`.
   - Expose webhooks through a tunnel.
   - Run online booking → pay with Razorpay test methods → verify → webhook → confirmation.
   - Run the failure cases (failed payment, dismissed checkout, duplicate webhook) against the real TEST API.
   - Re-verify Razorpay's current docs (capture settings, event names, retry policy, CSP origins) as required by BUILD_ROADMAP Step 12.
2. **Complete the booking/payment workflow (Step 14 remainder).**
   - Admin booking detail with allowed transitions.
   - Physiotherapist assignment, cancel + refund (T-17/T-18), and the "re-check with Razorpay" action.
   - Availability editor, lead notes view (audit-logged), audit page.
   - "Need more time?" hold extension (WCAG 2.2.1).
3. **Playwright E2E + axe** for `/book` (mobile and desktop) and admin.
4. Only then: public website pages (Step 5/7), the 2D Condition Finder (Step 6), Motion (Step 8), and the 3D Atlas (Step 9).

## 10. How to run locally

```bash
npm install
cp .env.example .env.local        # set ADMIN_DEV_PASSWORD (+ ADMIN_SESSION_SECRET) for the dev admin login
npm run db:seed:dev               # migrations + reference data + DEV-ONLY fixtures (PGlite at .data/pglite)
npm run dev                       # http://localhost:3000  ·  /book  ·  /admin
npm run verify                    # typecheck, lint, literal + route + schema checks, tests
```

---

## 11. Milestone 2 — Real Razorpay TEST + staging verification

### 11.1 Results

| Item | Result |
|---|---|
| Credentials present | ❌ Razorpay TEST key id / secret / webhook secret, Supabase DB URL / URL / anon key — **all missing** (presence-only check; no values printed) |
| **Razorpay TEST result** | ❌ **NOT RUN** — no TEST keys. Logic verified against the fake gateway and by API/E2E (server-quoted ₹250, client override ignored, order per booking) |
| **Webhook result** | ❌ **NOT RUN** against Razorpay — no webhook secret or public URL. Signature/dedupe/out-of-order/unknown-event handling verified with signed fixtures |
| **Supabase staging result** | ❌ **NOT RUN** — no Supabase project. RLS deny-all verified on PGlite only |
| **Admin result** | ✅ Built + tested: booking detail, physiotherapist roster and assignment (with overlap warning and session record), complete / no-show / resolve review / cancel through the state machine, re-check with Razorpay, audited notes reveal. Staff auth: dev-login path ✅ (E2E); Supabase + TOTP MFA path built but NOT RUN |
| **Refund result** | ✅ Mechanism built + tested (fake gateway): full, partial, ceiling, one-in-flight idempotency, gateway failure → `FAILED` + retry, webhook race (matched via `notes.refund_id`). Gated by `REFUNDS_ENABLED` (default **off in production**: refund policy P-4 unresolved). NOT RUN against Razorpay |
| **E2E result** | ✅ Playwright, Chromium mobile (Pixel 7) + desktop: **20 passed, 2 skipped** (the real-Razorpay Checkout tests skip until keys exist) |
| Home physiotherapy | ✅ Unchanged: serviceability → call-back → admin lead; no payment path (E2E-verified) |

### 11.2 Final verification run (2026-10-05)

| Check | Result |
|---|---|
| Typecheck | ✅ 0 errors |
| Lint | ✅ 0 problems |
| Unit + database + security + integration tests | ✅ **91 / 91** (9 files) |
| Browser E2E | ✅ 20 passed · 2 skipped (need Razorpay TEST keys) |
| Production build | ✅ 0 warnings |
| Route validation | ✅ 23 implemented routes, all canonical |
| Schema validation | ✅ `drizzle-kit check` |
| Literal guard | ✅ 116 files |
| Client-bundle secret scan | ✅ 7 probe secret values absent; no server modules; no 3D code |

### 11.3 Added in this milestone
- `src/lib/payments/refunds.ts`, gateway `createRefund` (Razorpay adapter + fake), webhook refund matching by `notes.refund_id`, unknown-event logging.
- `src/lib/admin/operations.ts`, `src/lib/admin/roster.ts`.
- `src/app/admin/booking-actions.ts`, `src/app/admin/NotesReveal.tsx`.
- Pages `/admin/bookings/[id]` and `/admin/physiotherapists` (both canonical).
- Env `REFUNDS_ENABLED`.
- Tests: `tests/integration/admin-operations.test.ts`, plus `tests/e2e/*` (Playwright), `playwright.config.ts` and `scripts/e2e-server.mjs` (fresh dev-fixture DB per run).

### 11.4 Remaining blockers (all require the project team, not code)
1. **Razorpay TEST account:** key id, secret, webhook secret.
2. **Public HTTPS URL** for webhooks: a staging deploy or a tunnel.
3. **Supabase staging project:** pooled DB URL, project URL, anon key, plus one staff user in Supabase Auth.
4. A staging deploy target (Vercel project) with the staging env vars set.

When these exist, run the runbooks in [TRANSACTIONAL_VERIFICATION.md](TRANSACTIONAL_VERIFICATION.md) §3–§6 and record the evidence. Only when every §9 gate there passes may visual implementation start.

---

## 12. Milestone 3 — Frontend-first public website (2026-10-06)

Built on top of the unchanged transactional backend (no API, schema, pricing or state-machine changes).

### 12.1 Delivered
| Area | Result |
|---|---|
| Visual system | Tokens extended (domain tints, grid, silhouette — all derived from primitives); Badge/Pill/DomainDot, SectionHeader, Card/LinkCard, PageHero + breadcrumbs, Steps, FaqList, LegalPage; provisional Wordmark + SVG icon (`PROVISIONAL — PENDING CORE BRAND ASSETS`) |
| Navigation | Sticky header with active states; tablet nav row; accessible mobile menu (focus trap, Escape, focus restore, scroll lock); dark footer with all canonical links; mobile action bar (Book; Call/WhatsApp appear only when CORE supplies numbers) |
| Homepage | Hero "Motion Study" · fact strip · 2D Condition Finder · three rehabilitation domains · Recovery Line · ways to start (with live PIN check) · why CORE · clinical team (data-driven; honest "being verified" state) · patient journey · offers (ACTIVE only → hidden today) · FAQ · final CTA · organisation JSON-LD |
| 2D Condition Finder | Lens tabs (Body / Movement & Balance / Breathing) with arrow keys; native radio group of body areas (source of truth); front + back SVG map as an aria-hidden mirror; polite announcements; condition → "ways to start" with server prices → `/book?service&condition`; `AtlasRendererProps` boundary for a future lazily-loaded 3D renderer |
| Public pages | `/conditions`, `/conditions/[slug]` (noindex until clinician-reviewed), `/rehabilitation/[domain]` ×3, `/services/home-physiotherapy`, `/services/online-consultation`, `/pricing`, `/about`, `/contact`, `/faq` (+FAQPage JSON-LD), `/privacy`, `/terms`, `/cancellation-refund`, `/medical-disclaimer` (all legal pages noindex, "pending legal review", no invented policy) |
| Booking frontend | Progress line, desktop "Your booking" summary, service icons; typed `booking-adapter.ts` (one function per existing API contract) and `payment-client.ts` (Razorpay client + an "unavailable" development adapter that can never report success); `payment_success` analytics now fires only after **server** verification |
| SEO | Per-page metadata/canonical/OpenGraph, sitemap (indexable pages only), robots, BreadcrumbList / Physiotherapy / FAQPage JSON-LD, one H1 per page, crawlable content without JavaScript |

### 12.2 Fixes found during the build
- Hydration mismatch in the hero figure under reduced motion → removed (figure is now server-rendered CSS).
- Horizontal overflow on `/book` (fieldset `min-content` sizing; absolutely-positioned `sr-only` radios escaping the date scroller) → fixed; E2E asserts no overflow on every public page.
- Accent text contrast 4.23–4.36:1 on subtle/tinted surfaces (axe) → new primitive `apricot-800` for accent **text** (≥ 5.2:1 everywhere); token-only change.
- `/book` CLS 0.096 (skeleton → flow swap) → stable min-height → CLS 0.

### 12.3 Performance (production build, local)
| Measure | Before optimisation | After |
|---|---|---|
| Homepage JS (gz, transferred) | 213 KB | **161 KB** (Motion runtime removed from public pages) |
| Fonts | 181 KB | **99 KB** (Fraunces static 400/500; mono not preloaded) |
| Lighthouse (mobile, simulated slow 4G) | Home 85 | Home **86–90**, conditions 91, home-physio 94, pricing 90, book 95 |
| Accessibility / Best practices / SEO | 100 / 96 / 100 | **100 / 100 / 100** on all audited pages |
| CLS | — | **0** (home-physio 0.003) |
| LCP (simulated slow 4G) | 3.1 s | 2.9–3.3 s — **above the planned 2.0 s budget** |

**Honest budget note:** the planned "≤ ~120 KB gz initial JS" is below the Next.js 16 + React 19 framework floor measured here (~130 KB gz before any CORE code), so it cannot be met as written; CORE's own client code is now small. Remaining LCP work for a later perf pass: static/ISR rendering for public pages (safe once staging uses Postgres — local PGlite cannot be opened by parallel build workers), and font subsetting.

### 12.4 Tests (final run)
| Check | Result |
|---|---|
| Typecheck · lint · literal guard (170 files) · route validation (36 routes, all canonical) · schema check | ✅ |
| Unit + integration | ✅ 91 / 91 |
| Browser E2E (mobile Pixel 7 + desktop Chrome) incl. axe WCAG 2.2 AA | ✅ 40 passed · 4 skipped (2 real-Razorpay tests need TEST keys; 2 mobile-only tests on desktop) |
| Production build | ✅ 0 warnings |
| Client-bundle secret scan (7 probe secrets) | ✅ clean; no 3D and no Motion runtime in client bundles |

### 12.5 Remaining placeholders (all CORE input — nothing invented)
Logo/brand colours & fonts (tokens + Wordmark + icon are provisional) · clinical team profiles (`src/content/team.ts` empty) · phone / WhatsApp / email / address / hours (`src/content/site.ts` null → UI hidden) · clinician-reviewed condition copy (pages noindex) · care-process wording confirmation (C-PH-2) · recommended first step per condition (C-CD-6) · legal texts (privacy/terms/cancellation) · founder story · service-area PIN codes · home price matrix.

### 12.6 Remaining backend integrations (unchanged gates)
Real Razorpay TEST payment · real webhook · Supabase staging + Supabase-backed admin MFA · then live-payment enablement. See §11 and TRANSACTIONAL_VERIFICATION.md.

---

## 13. Milestone 4 — Roadmap completion pass (2026-10-20)

Built on the unchanged booking/payment core. Each item is its own commit.

### 13.1 Delivered
| Roadmap step | Delivered | Commit |
|---|---|---|
| 1 | GitHub Actions CI: verify job (typecheck, lint, literal/route/schema guards, unit + integration) → build, client-bundle secret scan with probe values, Playwright E2E | `ci: add github actions pipeline` |
| 3 / 8 | Footer **Reduce motion** switch: `<html data-motion="reduce">`, stored per browser, applied before first paint; every CSS motion primitive and the `motion-reduce:` variant honour it; the OS setting always wins | `feat: add site reduce-motion switch in the footer` |
| 9 | **3D Body Atlas** (progressive enhancement): capability tiers (`src/lib/device/capability.ts`), `Atlas3DGate` (2D first → near-viewport + idle → `next/dynamic` → cross-fade), `AtlasCanvas` (demand frameloop, DPR [1, 1.5], matcap from tokens, no lights/shadows, back regions turn the figure, vertical-axis drag only), FPS guard, 8 s timeout, context-loss and error-boundary fallbacks, session flag, mobile opt-in sheet with an accessible area list | `feat: add progressive 3d body atlas with fallbacks` |
| 11 | **"Need more time?"** (WCAG 2.2.1): `POST /api/bookings/[ref]/hold` extends an unexpired hold once in its last 5 minutes; token-checked, conditional update, audit-logged; shares the single `hold_extended` allowance with the payment-pending extension | `feat: add "need more time?" hold extension (wcag 2.2.1)` |
| 14 | `/admin/availability` (working hours + closed dates; changes publish/close/reopen slots immediately and report bookings that keep their time), `/admin/offers` (read-only), `/admin/audit` (searchable; a booking reference finds its history) | `feat: add admin availability, offers and audit pages` |
| 16 | `src/lib/seo/schema.ts`: Physiotherapy (+ MedicalClinic only with a clinic address), WebSite, Service (+ Offer only for `ACTIVE` prices), MedicalWebPage for published conditions only, Person + credentials, BreadcrumbList, FAQPage; default Open Graph image generated from primitive tokens | `feat: add structured data builders and open graph image` |
| 18 | Page CSS inlined (removes the render-blocking stylesheet request) | `perf: inline page css to remove the render-blocking stylesheet` |

### 13.2 Fixes found during this pass
- `sr-only` text inside table scroll wrappers escaped clipping and widened mobile admin pages to 677 px → wrappers are `relative`. The E2E overflow assertion compared `scrollWidth` with `innerWidth`, which also grows when a phone zooms out, so it could never fail; it now compares with the emulated viewport (public and admin pages).
- A page-level `openGraph` replaced the root share image on every inner page → `pageMetadata()` references it explicitly.
- `@react-three/fiber` registers three.js JSX elements globally, which collapsed `Reveal`'s open-ended `as: ElementType` to `never` → limited to HTML containers.

### 13.3 Verification (final run)
| Check | Result |
|---|---|
| Typecheck · lint · literal guard · route validation · schema check | ✅ |
| Unit + integration | ✅ **115 / 115** (12 files) |
| Browser E2E (mobile Pixel 7 + desktop Chrome) incl. axe on public **and admin** pages, 3D fallbacks, initial-JS check | ✅ **58 passed · 8 skipped** (2 real-Razorpay tests need TEST keys; the rest are project-specific: mobile-only or desktop-only) |
| Production build · client-bundle secret scan (5 probe secrets) | ✅ 0 warnings · clean |
| 3D chunk | 238 KB gz, loaded only on demand; **not** in the initial JS of `/` (E2E-asserted) |

### 13.4 Not done in this pass — needs people, accounts or devices (unchanged blockers)
| Item | Roadmap | Needs |
|---|---|---|
| Real Razorpay TEST run, webhook, Supabase staging + MFA | 12, 14 | Accounts and keys (§11.4) |
| Artist's 3D model + `gltf-transform` pipeline + asset size check | 9 | A-3D-1…7. The procedural mannequin in `src/components/three/mannequin.ts` is marked PROVISIONAL and is replaced by keeping the `AtlasModel` shape |
| Real low-end Android 3D check | 9, 18 | A device |
| Lawyer-approved legal texts, data-retention job, cancellation summary at Review | 15 | C-LG-5…9, P-4 (retention period unknown — nothing invented) |
| Search Console, real `areaServed` | 16 | Domain (C-BR-7), service areas (C-SA-3) |
| Manual NVDA / VoiceOver / TalkBack audit | 17 | Human testers |
| WebPageTest on a real mid-range phone; static/ISR rendering of public pages | 18 | Staging Postgres (PGlite cannot serve parallel build workers) |
| `/_dev/ui` primitives page | 2 | Not built: Next.js treats `_`-prefixed folders as private (non-routable); the live pages and axe runs cover the primitives |
| Prettier formatting of the existing codebase | 1 | A one-off `npm run format` commit (101 files differ); `format:check` is left out of CI until then |

