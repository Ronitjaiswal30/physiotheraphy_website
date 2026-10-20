# CORE — Technical Architecture

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Related:** [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) (booking, payments, data model detail) · [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) (tokens, motion) · [BUILD_ROADMAP.md](BUILD_ROADMAP.md) (build order)

This document is the **canonical owner of the route list** (§4). Every other document that lists routes copies §4.1 verbatim.

---

## 1. Architectural principles

1. **Static first.** Marketing pages are statically generated. Only booking, admin and APIs run on the server per request.
2. **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.**
3. **The server is authoritative** for price, availability, booking state and payment state. The browser displays; it never decides.
4. **Smallest viable stack.** Every dependency below must justify itself.
5. **Single sources of truth:** routes (§4), pricing (DB, seeded from [BUSINESS_RULES.md](BUSINESS_RULES.md)), content (MDX + typed TS), tokens (CSS primitives).
6. **Privacy by design.** Collect the minimum. Keep health data separate and encrypted. Keep it out of analytics.

---

## 2. Stack

### 2.1 Selected

| Technology | Why | Where | What it controls | Cost | Optional? |
|---|---|---|---|---|---|
| **Next.js (App Router)** | SSG/ISR for SEO and speed, server route handlers for booking/webhooks, `next/image`, `next/font`, metadata API | Whole app | Routing, rendering, APIs | Framework runtime (~85–95 KB gz baseline) | No |
| **TypeScript** (strict) | Safety across pricing, state machines and payments | Everywhere | Types | Build-time only | No |
| **Tailwind CSS v4** | Fast, consistent styling mapped to semantic tokens via `@theme` | Components | Styling | CSS only, purged | No |
| **Motion** (`motion/react`) | One library for UI transitions, `pathLength` line drawing, scroll-linked progress (`useScroll`) and reduced-motion handling | Hero, Recovery Line, finder panels, sheets | UI motion | ~15–30 KB gz depending on features used; use the `LazyMotion` + `domAnimation` subset | No |
| *Motion — implementation note (2026-10-06)* | Measured: Motion added ~48 KB gz to every public page (LazyMotion + domAnimation). All current public animations (reveal, drawLine/recoveryLine, rhythms, conditionFocus, the hero sit-to-stand morph) are implemented in **CSS** (scroll-driven animations, keyframes, `@supports (d: path())`) with zero JavaScript, no-JS/SEO-safe and reduced-motion-aware. Public-page JS fell from 213 KB to 161 KB gz. | Motion stays the approved library for future **state-driven** transitions that CSS cannot express; it is not shipped where CSS suffices | — | — | Yes |
| **three + @react-three/fiber** | Declarative WebGL scene for the Body Atlas | `src/components/three/**` only, **dynamically imported** | 3D rendering | ~150–200 KB gz, **off the critical path** | Yes: the site works without it |
| **@react-three/drei** (selective imports) | `useGLTF`, `useKTX2`, `Bounds`/camera helpers | Atlas only | Asset loading, camera | Tree-shaken; only imported helpers ship | Yes |
| **Lucide** (`lucide-react`) | Consistent, tree-shakeable icons | UI | Icons | ~1 KB per icon | No |
| **zod** | Runtime validation of API inputs, content frontmatter and env vars | Server + content | Validation | ~12 KB gz (server-heavy) | No |
| **Drizzle ORM** + `postgres` driver | Typed SQL, migrations, explicit transactions and row locks (`FOR UPDATE`) | `src/lib/db` (server-only) | DB access | Server only | No |
| **Supabase** (managed Postgres, Mumbai region) | Managed Postgres plus Auth (with TOTP MFA) for staff; India data locality | Data and admin auth | Persistence, staff identity | Managed service | Postgres: no · Auth: replaceable |
| **Razorpay** (Node SDK server-side; Checkout.js client-side) | India-first payments (UPI, cards, netbanking) | Booking Pay step, webhooks, refunds | Payments | Checkout.js loaded **only** on the Pay step | No |
| **Resend** | Transactional email (booking confirmation, staff alerts) | `src/lib/notifications` | Email | Server only | Replaceable |
| **Cloudflare Turnstile** | Privacy-friendly bot protection on booking creation and lead forms | `/book` Review step, lead form | Abuse prevention | Small script, loaded on those steps only | No (protects slot inventory) |
| **Vercel** | Hosting; functions pinned to `bom1` (Mumbai) near the DB; Cron; Firewall rate limits; preview deployments | Platform | Deploy, cron, edge protection | — | Replaceable |
| **Sentry** | Error monitoring, including 3D load failures and payment errors | Client + server | Observability | Lazy-loaded client SDK | Recommended |
| **Cookieless analytics** (Plausible, Umami or Vercel Web Analytics; choose one at Step 1) | Privacy-conscious funnel events | Typed `track()` | Analytics | ~1–3 KB | No |

### 2.2 Evaluated and rejected

| Technology | Reason |
|---|---|
| GSAP | Motion covers every planned animation. Two animation libraries would add weight and inconsistency |
| Lenis | Smooth-scroll hijacking hurts accessibility and older users. Native scroll is used |
| Spline | Heavy runtime, limited control over region interaction and fallbacks |
| Lottie / Rive | The hero figure and rhythms are simple SVG and Motion; an extra runtime is not justified |
| xstate | A typed transition table covers the two state machines |
| Patient accounts (v1) | Friction for a first booking; tokenized booking links are enough |
| Headless CMS (v1) | Content volume is small and needs clinician review. MDX in git gives review history. Revisit if CORE staff need to edit copy themselves |
| Redis / Upstash | Rate limiting via Vercel Firewall rules plus DB-level per-phone hold limits; no extra service |

---

## 3. Rendering strategy

| Surface | Rendering | Caching |
|---|---|---|
| Marketing pages (`/`, conditions, rehabilitation, services, pricing, about, contact, faq, legal) | Static (SSG) | Prices are read via `getPublicPricing()` with ISR tag `pricing`. Admin or seed changes call `revalidateTag('pricing')` |
| `/conditions/[slug]` | SSG via `generateStaticParams` from **published** content only | Rebuilt on deploy |
| `/book` | Server page shell + client step components | No cache; every step calls the APIs |
| `/booking/[ref]` | Dynamic, token-checked | `no-store` |
| `/admin/**` | Dynamic, authenticated | `no-store` |
| `/api/**` | Route handlers (Node runtime, region `bom1`) | `no-store` |

---

## 4. Routes

### 4.1 Canonical route list (copied verbatim wherever routes are listed)

| Route | Purpose | Indexed | Release |
|---|---|---|---|
| `/` | Home: story, Condition Finder, routing to the right next step | Yes | v1 |
| `/conditions` | Full Condition Finder (three lenses) plus A–Z condition index | Yes | v1 |
| `/conditions/[slug]` | One condition; published only with clinician-reviewed copy of ≥ ~500 words | Yes | v1 (~12 pages) |
| `/rehabilitation/orthopedic` | Orthopedic rehabilitation hub | Yes | v1 |
| `/rehabilitation/neurological` | Neurological rehabilitation hub | Yes | v1 |
| `/rehabilitation/cardiopulmonary` | Respiratory & cardiopulmonary rehabilitation hub | Yes | v1 |
| `/services/home-physiotherapy` | Home visits: how it works, service area, price, booking | Yes | v1 |
| `/services/online-consultation` | Online consultation: how it works, price, booking | Yes | v1 |
| `/pricing` | The single price comparison, including `ACTIVE` offers only | Yes | v1 |
| `/about` | CORE's story, approach and clinical team | Yes | v1 |
| `/contact` | Address, hours, service area, phone, WhatsApp, enquiries | Yes | v1 |
| `/faq` | General booking, payment and home-visit FAQs | Yes | v1 |
| `/book` | Booking flow; step state in query params; canonical `/book` | Yes (entry only) | v1 |
| `/booking/[ref]` | Tokenized booking status and confirmation | No | v1 |
| `/privacy` | Privacy policy | Yes | v1 |
| `/terms` | Terms of service | Yes | v1 |
| `/cancellation-refund` | Cancellation & refund policy | Yes | v1 |
| `/medical-disclaimer` | Medical disclaimer | Yes | v1 |
| `/join` | Physiotherapist enrollment (separate future module) | No (until launched) | Post-launch |
| `/admin` | Staff dashboard (overview) | No | v1 |
| `/admin/login` | Staff sign-in (Supabase Auth; development-only login locally) | No | v1 |
| `/admin/mfa` | Mandatory TOTP two-factor enrolment and verification | No | v1 |
| `/admin/bookings` | Booking list | No | v1 |
| `/admin/bookings/[id]` | Booking detail: transitions, assignment, refund | No | v1 |
| `/admin/payments` | Payments and refunds | No | v1 |
| `/admin/leads` | Call-back requests (unserved areas, home requests) | No | v1 |
| `/admin/availability` | Availability templates and blackout dates | No | v1 |
| `/admin/physiotherapists` | Physiotherapist roster (for assignment) | No | v1 |
| `/admin/offers` | Offers and pricing rules (read-only in v1) | No | v1 |
| `/admin/audit` | Audit log | No | v1 |
| `/admin/patients` | Patient records | No | Later |

**Not created:** city or area doorway pages, a separate team page (until there are ≥ 4 profiles), a blog (later, if CORE commits to clinician-reviewed articles).

### 4.2 API surface (canonical; detail in [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §6–§9)

| Method & path | Purpose | Caller | Protection |
|---|---|---|---|
| `GET /api/serviceability?pincode=` | Is the pincode served? Which zone? | Public | Firewall rate limit |
| `GET /api/availability?service=&zone=&date=` | Available slots with remaining capacity | Public | Firewall rate limit |
| `POST /api/quote` | Authoritative price breakdown | Public | Firewall rate limit; zod |
| `POST /api/bookings` | Create booking in `RESERVED` with a slot hold | Public | Turnstile, idempotency key, per-phone/IP hold limit, zod |
| `POST /api/bookings/[ref]/order` | Create or reuse the Razorpay order | Public | Booking access token |
| `POST /api/bookings/[ref]/hold` | "Need more time?": extend an unexpired hold once, in its last 5 minutes (WCAG 2.2.1) | Public | Booking access token; single `hold_extended` allowance |
| `POST /api/payments/verify` | Verify checkout signature and fetch the payment from Razorpay | Public | Booking access token |
| `POST /api/webhooks/razorpay` | Razorpay events | Razorpay | `X-Razorpay-Signature` HMAC; event-id dedupe |
| `GET /api/bookings/[ref]/status` | Status for the confirmation page | Public | Booking access token |
| `POST /api/leads` | Callback request for unserved pincodes | Public | Turnstile, rate limit |
| `GET /api/cron/expire-holds` | Mark lapsed holds `EXPIRED` (every 5 min) | Vercel Cron | `CRON_SECRET` |
| `GET /api/cron/reconcile-payments` | Reconcile stale `RESERVED`/`PENDING` (every 10 min) | Vercel Cron | `CRON_SECRET` |
| `GET /api/cron/generate-slots` | Materialise slots 21 days ahead (nightly) | Vercel Cron | `CRON_SECRET` |
| Admin server actions | Transitions, assignment, refunds, availability, roster | Staff | Supabase session + role check + MFA; audit-logged |

---

## 5. Folder and component architecture

```
/
├─ docs/                              # planning documents (this set)
├─ public/
│  ├─ models/atlas/                   # mannequin.glb (compressed), LICENSES.md
│  ├─ textures/atlas/                 # ao.ktx2, matcap.png
│  └─ images/                         # source images (served via next/image)
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/                 # public site layout: header, footer, mobile action bar
│  │  │  ├─ page.tsx                  # /
│  │  │  ├─ conditions/page.tsx
│  │  │  ├─ conditions/[slug]/page.tsx
│  │  │  ├─ rehabilitation/[domain]/page.tsx     # orthopedic | neurological | cardiopulmonary
│  │  │  ├─ services/home-physiotherapy/page.tsx
│  │  │  ├─ services/online-consultation/page.tsx
│  │  │  ├─ pricing/ about/ contact/ faq/
│  │  │  └─ privacy/ terms/ cancellation-refund/ medical-disclaimer/
│  │  ├─ (booking)/                   # utilitarian layout: no action bar, minimal header, help link
│  │  │  ├─ book/page.tsx
│  │  │  └─ booking/[ref]/page.tsx
│  │  ├─ (join)/join/page.tsx         # post-launch
│  │  ├─ admin/                       # separate layout, auth guard, noindex
│  │  │  ├─ page.tsx  bookings/  bookings/[id]/  payments/  leads/  availability/
│  │  │  └─ physiotherapists/  offers/  audit/
│  │  ├─ api/                         # route handlers (see §4.2)
│  │  ├─ layout.tsx  globals.css  sitemap.ts  robots.ts  opengraph-image.tsx
│  │  └─ not-found.tsx  error.tsx
│  ├─ components/
│  │  ├─ ui/          # Button, LinkButton, Card, Badge, Chip, Accordion, Tabs, Sheet, Field, Input,
│  │  │               # Select, RadioGroup, Checkbox, Toast, Skeleton, VisuallyHidden, LiveRegion
│  │  ├─ layout/      # SiteHeader, MobileMenu, MobileActionBar, SiteFooter, Container, Section
│  │  ├─ brand/       # Logo, RecoveryLine, rhythms/JointArc, rhythms/BalancePath, rhythms/BreathWave
│  │  ├─ home/        # Hero, MotionStudy, FactStrip, WaysToStart, RecoveryJourney, CareTeam,
│  │  │               # OffersBand, PatientStories, FaqPreview, FinalCta
│  │  ├─ finder/      # ConditionFinder, LensTabs, RegionPicker (DOM source of truth), BodyMap2D,
│  │  │               # ConditionList, ConditionSummaryCard, ServiceRecommendation, AtlasStage,
│  │  │               # Atlas3DGate (capability + dynamic import), MovementLens, BreathingLens
│  │  ├─ three/       # ONLY imported via next/dynamic: AtlasCanvas, Mannequin, RegionHighlight,
│  │  │               # CameraRig, FpsGuard
│  │  ├─ pricing/     # Price, OfferBadge, PricingTable, PincodeCheck
│  │  ├─ booking/     # BookingShell, StepIndicator, HoldCountdown, RazorpayCheckout,
│  │  │               # steps/{Service,Location,Need,When,Details,Review,Pay}Step, ConfirmationView
│  │  ├─ trust/       # TeamMemberCard, CredentialList, Testimonial, ReviewSummary
│  │  ├─ content/     # MDX components: Callout, SafetyNote, StepList, ReviewedBy
│  │  ├─ seo/         # JsonLd
│  │  ├─ motion/      # Reveal, DrawLine, Stagger, presets.ts, ReducedMotionProvider
│  │  └─ admin/       # BookingTable, BookingDetail, TransitionMenu, AssignForm, RefundDialog,
│  │                  # PaymentList, AvailabilityEditor, AuditTimeline
│  ├─ content/
│  │  ├─ conditions/*.mdx   rehabilitation/*.mdx   services/*.mdx   legal/*.mdx
│  │  ├─ regions.ts         # the Body Atlas region → condition mapping (single source)
│  │  ├─ faq.ts  site.ts (name, contact, NAP)  team.ts  testimonials.ts
│  ├─ lib/
│  │  ├─ content/     # loaders + zod frontmatter schemas + publish gate
│  │  ├─ pricing/     # engine.ts (quote), rules.ts, getPublicPricing.ts, format.ts
│  │  ├─ booking/     # state-machine.ts, holds.ts, availability.ts, ref.ts, access-token.ts
│  │  ├─ payments/    # razorpay.ts (server-only), verify.ts, webhooks.ts, reconcile.ts, refunds.ts
│  │  ├─ db/          # schema.ts, client.ts (server-only), migrations/, seed/{pricing,service-areas,conditions}.seed.ts
│  │  ├─ auth/        # staff session, requireStaff(role)
│  │  ├─ security/    # turnstile.ts, crypto.ts (AES-256-GCM for notes), headers.ts (CSP)
│  │  ├─ notifications/  # email.ts + templates/
│  │  ├─ analytics/   # events.ts: typed track() with the 9 allowed events
│  │  ├─ seo/         # metadata.ts, schema.ts (JSON-LD builders)
│  │  ├─ device/      # capability.ts (atlas tier detection)
│  │  └─ env.ts       # zod-validated env; server vars never imported client-side
│  └─ styles/tokens/  # primitives.css, semantic.css, components.css
└─ tests/
   ├─ unit/  integration/  e2e/  fixtures/webhooks/
```

**Responsibilities (key components)**

| Component | Responsibility |
|---|---|
| `RegionPicker` | **The source of truth for the atlas.** An accessible radio group of regions; owns the selected-region state; announces changes via `LiveRegion` |
| `BodyMap2D` | `aria-hidden` SVG mirror of the selected region; clicking a path calls the same `select()` as the radio group |
| `Atlas3DGate` | Runs capability detection; decides between `full`, `optin` and `none`; dynamically imports `three/AtlasCanvas`; handles the timeout, errors and `webglcontextlost`; falls back silently to 2D |
| `AtlasCanvas` | `aria-hidden` 3D mirror; `frameloop="demand"`; DPR clamp; pauses offscreen |
| `ServiceRecommendation` | Reads `recommendedServices` from content; renders the CTAs with prefilled `/book` URLs |
| `Price` / `OfferBadge` | The **only** components that render prices and offers; data from `getPublicPricing()` |
| `MobileActionBar` | Call · WhatsApp · Book; hidden inside the `(booking)` layout |
| `BookingShell` | Step routing via query params; server validation per step; hold countdown |
| `RazorpayCheckout` | Loads Checkout.js on mount (Pay step only); opens checkout with the server-created order |

**Shared atlas state:** one tiny store built on `useSyncExternalStore`, shared by `RegionPicker`, `BodyMap2D` and `AtlasCanvas`. No state-management library is needed.

---

## 6. Design-token pipeline

1. `src/styles/tokens/primitives.css` holds the raw values (`--p-*`), all labelled `PROVISIONAL — PENDING CORE BRAND ASSETS` until CORE supplies the brand.
2. `semantic.css` holds the purpose tokens (`--color-*`, `--text-*`, `--space-*`, `--radius-*`, `--dur-*`, `--ease-*`) that reference primitives.
3. `components.css` holds the optional component tokens (`--atlas-region-*`, `--button-*`).
4. `globals.css` uses Tailwind v4 `@theme` to expose **semantic tokens only** as utilities (`bg-page`, `text-primary`, `bg-action-primary`…).
5. Fonts are loaded via `next/font` and assigned to `--font-display`, `--font-body` and `--font-mono` in the root layout.
6. **Enforcement in CI:**
   - ESLint (`no-restricted-syntax` / a Tailwind plugin rule) bans arbitrary colour values and hex/rgb literals in TSX.
   - Stylelint bans colour literals outside `primitives.css`.
   - A grep check bans `font-family:` outside the token files.
7. Three.js materials read colours from the same CSS variables at runtime (`getComputedStyle`), so the 3D scene follows a rebrand automatically.

---

## 7. Content model

| Content | Location | Validation |
|---|---|---|
| Conditions | Metadata: `src/content/conditions.ts` (typed registry — the single source). Page bodies: `src/content/conditions/<slug>.mdx` (Step 7) | Registry fields: `slug`, `name`, `domain` (`orthopedic`/`neurological`/`cardiopulmonary`), `regions[]`, `recommendedServices[]` (`HOME`/`ONLINE`), `published` (boolean), `pending[]` (confirmation markers). MDX frontmatter (Step 7): `synonyms[]`, `reviewedBy`, `reviewedAt`, `faqs[]` *(updated 2026-10-05 during implementation: metadata moved to a typed registry so booking, finder and DB seed share one source)* |
| Publish gate | Build step | `published: true` requires `reviewedBy`, `reviewedAt` and ≥ ~500 words; otherwise the page is not generated and the condition appears only in lists on the hubs |
| Atlas mapping | `src/content/regions.ts` | Region → condition slugs; validated against the condition files at build |
| Prices and offers | **Database** (`services`, `pricing_rules`, `offers`), seeded from `src/lib/db/seed/pricing.seed.ts`, which mirrors [BUSINESS_RULES.md](BUSINESS_RULES.md) | Seed validation: offers in `DRAFT` cannot carry `ACTIVE`; every rule has its full field set |
| DB `conditions` table | Seeded **from** the MDX frontmatter (slug + domain only) by `conditions.seed.ts` | Content is the source; the DB copy exists for booking and analytics joins |
| Site facts (name, phone, WhatsApp, address, hours) | `src/content/site.ts` | zod; empty values hide the UI that depends on them |
| Team, testimonials | `team.ts`, `testimonials.ts` | Components render nothing when the arrays are empty (no placeholder people ship) |

A CI check fails the production build if any `PLACEHOLDER` string or `[REQUIRES DOCTOR CONFIRMATION]` marker is present in published content.

---

## 8. 3D architecture (Body Atlas)

### 8.1 Principle
**2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.**

### 8.2 Capability tiers (`src/lib/device/capability.ts`)

| Tier | Conditions | Behaviour |
|---|---|---|
| `none` | No WebGL, **or** `navigator.deviceMemory < 4`, **or** `hardwareConcurrency < 4`, **or** a previous 3D failure this session | 2D only; no 3D button |
| `optin` | Coarse pointer and viewport < 768 px (mobile), **or** `Save-Data`, **or** effective connection `2g`/`slow-2g`, **or** `prefers-reduced-motion` | 2D by default; a "View in 3D · ~0.8 MB" button opens a full-screen sheet |
| `full` | Everything else (desktop, capable tablets) | 2D renders first, then 3D loads and cross-fades in |

### 8.3 Load sequence (`full` tier)
1. The SSR'd 2D map is visible immediately (it is the loading state).
2. An `IntersectionObserver` with a 600 px root margin fires; then `requestIdleCallback` runs.
3. `next/dynamic` imports `AtlasCanvas` (three + R3F + drei subset). A small "Preparing 3D view" label appears.
4. The GLB, KTX2 AO and matcap load in parallel (≈ ≤ 600 KB).
5. After the first rendered frame, the canvas cross-fades over the 2D map (`--dur-moderate`). The 2D map stays in the DOM, hidden from view and still `aria-hidden`.
6. `FpsGuard` samples for 2 s. If sustained < 30 fps, the tier is downgraded to 2D and the session is flagged.

### 8.4 Failure handling

| Failure | Response |
|---|---|
| Chunk or model fetch error | Stay on 2D; log to Sentry; flag the session `none` |
| Load exceeds 8 s | Abort; stay on 2D; log |
| `webglcontextlost` | Swap back to 2D; log |
| Runtime exception in the scene | Error boundary → 2D; log |
| Any failure | **No modal and no error message on the page.** In the mobile 3D sheet: "3D view isn't available on this device" plus a Close button |

### 8.5 Rendering budget

| Item | Budget |
|---|---|
| JS chunk (three + R3F + drei subset + scene) | ~200–250 KB gz, never in the initial bundle |
| Model + textures | ≤ 600 KB total (see [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) §4) |
| Triangles | LOD0 ≤ 25k; LOD1 ≤ 8k for tablets and opt-in mobile |
| DPR | `[1, 1.5]` |
| Frame loop | `demand`: renders only on interaction or camera tween |
| Lighting | None at runtime; matcap plus baked AO |
| Shadows | None |
| Offscreen | The canvas stops rendering when not intersecting; the WebGL context is kept for a quick return |
| Draw calls | ≤ 12 |

### 8.5a Implementation note (2026-10-20)
Built as specified in `src/lib/device/capability.ts`, `src/components/finder/Atlas3DGate.tsx` and `src/components/three/*`. Until the artist's model exists (A-3D-*), the scene uses a **procedural, PROVISIONAL mannequin** (`src/components/three/mannequin.ts`: one merged body mesh + nine region meshes; ≤ 11 draw calls) and a matcap painted at runtime from the `--atlas3d-*` component tokens, so no model or texture is downloaded (3D chunk: 238 KB gz). Swapping in the GLB keeps the `AtlasModel` shape. Drei is not used.

### 8.6 Asset pipeline
`gltf-transform`: dedup → weld → simplify (LOD1) → meshopt (or Draco) → KTX2 (UASTC for AO) → resize textures. Run as an npm script; the outputs are committed to `public/models/atlas/` with a size-check CI step.

---

## 9. Data layer (summary)

Full schema, constraints and state machines: [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §4.

- **Database:** Supabase managed Postgres in the Mumbai region (`ap-south-1`). Accessed **only from the server** via Drizzle using a pooled connection string. The browser never talks to the database.
- **RLS:** enabled on every table with **deny-all** for the `anon` and `authenticated` roles. Server access uses a dedicated DB role. Admin UI queries also run server-side after a staff-session check.
- **Tables:** `patients`, `services`, `conditions`, `service_areas`, `physiotherapists`, `availability_templates`, `blackout_dates`, `slots`, `bookings`, `payment_orders`, `payments`, `refunds`, `webhook_events`, `offers`, `pricing_rules`, `assignments`, `sessions`, `package_purchases`, `leads`, `audit_log`, `staff_users`.
- **Not in the database:** marketing copy and condition pages (in MDX). The separate future physiotherapist module (see [BUSINESS_RULES.md](BUSINESS_RULES.md) §4) is not part of the v1 schema.
- **Time:** all timestamps are `timestamptz` (UTC); displayed in `Asia/Kolkata`.
- **Migrations:** Drizzle Kit, reviewed in PRs, applied in CI to staging and then production.

---

## 10. Security

| Area | Measure |
|---|---|
| Secrets | Server-only env vars, validated by `env.ts`. Only `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `NEXT_PUBLIC_SITE_URL` are public. `import 'server-only'` in every secret-using module |
| Payments | Server-created orders; HMAC signature verification; server fetch of the payment from the Razorpay API; webhook signature on the raw body; idempotency (detail in [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §7) |
| Public booking access | Booking reference plus a 256-bit token derived as HMAC-SHA256(pepper, client idempotency key) — so a retried request receives the same token without the plaintext ever being stored; only its peppered SHA-256 hash is stored; constant-time compare; sent in the `x-booking-token` header to APIs *(updated 2026-10-05 during implementation)* |
| Admin | Supabase Auth (email + password) with **mandatory TOTP MFA**; roles `owner`, `staff`; every mutation is written to `audit_log`; `/admin` is `noindex` and excluded from the sitemap; session cookies `HttpOnly`, `Secure`, `SameSite=Lax` |
| Abuse | Turnstile on hold creation and leads; Vercel Firewall rate limits on `/api/*`; at most 2 active holds per phone and 5 per IP per hour (tunable) |
| Health data | Optional notes encrypted with AES-256-GCM at application level (key in env, rotation documented); never logged; never sent to analytics or Sentry (Sentry `beforeSend` scrubbing) |
| Headers | CSP: `script-src 'self'` plus Razorpay Checkout and Turnstile origins; `frame-src` for Razorpay and Turnstile; verify the origins against Razorpay's current documentation at implementation. Also HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone and geolocation disabled) |
| Dependencies | Renovate/Dependabot; `npm audit` in CI; lockfile committed |

### 10.1 Environment variables

| Variable | Scope |
|---|---|
| `DATABASE_URL` | Server |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Server (admin auth helpers) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server |
| `RAZORPAY_WEBHOOK_SECRET` | Server |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public (key id only) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `STAFF_ALERT_EMAIL` | Server |
| `TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Server / Public |
| `CRON_SECRET` | Server |
| `BOOKING_TOKEN_PEPPER` | Server |
| `APP_ENV` (`development`/`staging`/`production`) | Server — separates environments independently of NODE_ENV |
| `ADMIN_DEV_PASSWORD`, `ADMIN_SESSION_SECRET` | Server — **development only**; rejected by the env schema elsewhere |
| `ONLINE_CONSULTATION_DELIVERY_METHOD` | Server — only `UNCONFIGURED` until CORE confirms P-1.1 |
| `HOLD_MINUTES`, `CHECKOUT_TIMEOUT_SECONDS` | Server — defaults 15 / 600 |
| `REFUNDS_ENABLED` | Server — refund action gate; default off in production until BUSINESS_RULES P-4 is confirmed |
| `NOTES_ENCRYPTION_KEY` | Server |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | Server / Public |
| `NEXT_PUBLIC_SITE_URL` | Public |

Razorpay **test** keys are used in development, preview and staging; **live** keys only in production.

---

## 11. Observability

- **Sentry:** client and server errors; tags such as `atlas.tier`, `atlas.failure_reason`, `booking.step`, `payment.stage`; PII scrubbing.
- **Structured server logs:** booking ref, state transition, Razorpay ids. Never names, phone numbers, notes or addresses.
- **Alerts (email to staff):** a booking moved to `NEEDS_REVIEW`, a webhook signature failure spike, a reconciliation mismatch, a cron job failure.
- **Web vitals:** reported to the analytics tool (LCP, CLS, INP) by route.

---

## 12. Testing and CI (summary; full plan in [BUILD_ROADMAP.md](BUILD_ROADMAP.md) §4 and [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §14)

| Layer | Tool |
|---|---|
| Types and lint | `tsc --noEmit`, ESLint, Stylelint, token-literal checks |
| Unit | Vitest (pricing engine, state machines, signature verification, capability detection, content gates) |
| Integration | Vitest against a disposable Postgres (Docker / Supabase local): holds, concurrency, webhooks with signed fixtures |
| E2E | Playwright (Chromium, WebKit, Firefox; mobile emulation), with Razorpay test mode |
| Accessibility | `@axe-core/playwright` on every route and booking step; manual screen-reader passes |
| Performance | Lighthouse CI budgets per route; bundle-size check; model-size check |

GitHub Actions runs on every PR: typecheck → lint → unit → build → integration → E2E (preview URL) → Lighthouse CI.

---

## 13. Deployment

| Environment | Branch | Razorpay | Database |
|---|---|---|---|
| Local | — | Test keys; webhooks via a tunnel (cloudflared/ngrok) | Local Postgres (Docker or Supabase CLI) |
| Preview | PR branches | Test keys | Staging DB (read-mostly) or per-PR schema |
| Staging | `staging` | Test keys | Supabase staging project |
| Production | `main` | **Live keys** (after Razorpay activation) | Supabase production project |

- Vercel functions region: `bom1`. Crons are defined in `vercel.json`.
- Domain and DNS: CORE's domain (C-BR-7); HTTPS; `www` → apex redirect (or the reverse; decide once).
- The production launch checklist is in [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §15 and [BUILD_ROADMAP.md](BUILD_ROADMAP.md) Step 20.
- Rollback: Vercel instant rollback. DB migrations are backward-compatible (expand → migrate → contract).
- Backups: Supabase daily backups plus point-in-time recovery (production plan); a restore drill before launch.
