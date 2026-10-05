# CORE — Website Implementation Plan (Master)

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Project:** CORE — Cognitive and Orthopedic Rehabilitation Excellence Center
> **Document set** (all in `docs/`):
>
> | Document | Owns |
> |---|---|
> | **WEBSITE_IMPLEMENTATION_PLAN.md** (this) | Vision, analysis, concepts, experience design, strategy summaries |
> | [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) | Audit, final decisions, blockers, Definition of Done, requirements matrix, consistency evidence |
> | [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) | Visual concept, tokens, typography, components, motion language, 3D art direction |
> | [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Stack, **canonical route list**, folders, 3D architecture, data layer, security, deployment |
> | [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) | Booking flow, state machines, data model, Razorpay, failure recovery, admin |
> | [BUSINESS_RULES.md](BUSINESS_RULES.md) | Prices, offers, policies and their confirmation states; the future physiotherapist module |
> | [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) | Doctor questionnaire and copy rules |
> | [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) | Photos, illustrations, 3D model, icons |
> | [BUILD_ROADMAP.md](BUILD_ROADMAP.md) | Exact build order, test gates, commits |
>
> This document summarises and links; it does not duplicate the detail owned elsewhere.

**Priority order for every decision:** 1 Trust · 2 Usability · 3 Performance · 4 Accessibility · 5 SEO · 6 Visual quality · 7 3D/interaction.

---

## 1. Project vision

CORE should have the most **trustworthy, clear and quietly memorable** rehabilitation website a patient or family caregiver in India is likely to encounter. It should feel premium because it is precise, calm and honest, not because it is loud.

A visitor should be able to:
1. **Name their problem**,
2. **find the right kind of rehabilitation**,
3. **understand how CORE works and what it costs**,
4. **trust the people** who will treat them, and
5. **book and pay** in a few calm steps, on a phone, in minutes.

The site's signature, **"The Recovery Line"** ([DESIGN_DIRECTION.md](DESIGN_DIRECTION.md)), uses one continuous line, and a single optional 3D Body Atlas, to make physiotherapy feel human and understandable. Motion and 3D serve that understanding; they are never the point.

---

## 2. Business understanding

| Question | Answer from the available information | Gaps |
|---|---|---|
| **Who is the provider?** | CORE: a rehabilitation provider offering physiotherapy across orthopedic, neurological and respiratory/cardiopulmonary conditions, at home and online. Likely a **team of physiotherapists**, not a single practitioner | Names, credentials, registration, founder story, clinic existence ([CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) §2–3) |
| **What services?** | Online Consultation (₹250); Home Physiotherapy (from ₹749); session packages and a senior offer (all `DRAFT`, see [BUSINESS_RULES.md](BUSINESS_RULES.md)) | Delivery channel, durations, service area, price matrix, policies |
| **What conditions?** | 14 named orthopedic conditions (+ "other musculoskeletal"), 10 neurological, 2 respiratory ([CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) §5) | Categorisation of migraine and postnatal; shoulder; cardiovascular scope |
| **Target patients** | (1) Post-surgical orthopedic patients (TKR, THR, ACL, fractures); (2) people with back, neck or joint pain; (3) **families arranging care for elderly parents** or stroke/neurological survivors who cannot travel easily; (4) post-ICU/ventilator and COPD patients | Age groups (pediatric CP?) |
| **Who actually books?** | Often **not the patient**: an adult son or daughter booking for a parent, on a phone, during a stressful period | — |
| **What a new patient needs to know** | Do you treat my condition? Do you come to my area? Who will come? Are they qualified? What does it cost? What happens in the first session? Can I cancel? How do I pay? | Most answers depend on T1/T2 content |
| **What builds trust** | Named, registered physiotherapists with photos; transparent prices; a clear process; real consented stories; clinician-reviewed information; clear policies; a reachable human (call/WhatsApp) | Credentials and stories do not exist yet |
| **What differentiates CORE** | Breadth across three rehabilitation domains; home + online; published packages and a senior offer (once confirmed); transparent pricing. *To be confirmed:* founder/clinical-lead expertise | Brand story (C-BR-5), philosophy (C-PH-1) |
| **Ultimate action** | **Book Home Physiotherapy** (primary revenue), or **Online Consultation** as a low-commitment first step; **Call/WhatsApp** for those who prefer to talk | — |

### 2.1 CTA hierarchy (final)

| Level | CTA | Where |
|---|---|---|
| **Primary** | **Book Home Physiotherapy — from ₹749** | Hero, Condition Finder (when recommended), service and condition pages, pricing, final CTA, header "Book" |
| **Secondary** | **Talk to a Physiotherapist Online — ₹250** | Same places; framed as "Not sure what you need?" |
| **Utility** | **Call** · **WhatsApp** | Mobile bottom action bar (always visible outside `/book`); header phone on desktop; contact page |

Prices inside CTAs are rendered by `<Price>` from the pricing source, never typed into components ([TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §7).

### 2.2 Conversion journey (final)

```
Problem ─► Condition Finder (or a condition page from search)
        ─► Condition summary ─► Recommended service (Home / Online)
        ─► Price (from the pricing source) ─► /book?service=…&condition=… (prefilled)
        ─► Pincode check (home) ─► Time ─► Details ─► Review (hold) ─► Pay ─► Confirmed
```

---

## 3. Reference analysis (content source only)

**Reference:** Portea Medical, home-physiotherapy landing page (NCR). It was used **only** to understand topics, patient needs and information structure. No layout, visual design or text is reused.

| What the reference does | What CORE takes from it | What CORE does differently |
|---|---|---|
| Leads with home physiotherapy convenience | Home care for people who can't travel is the core value | Says it in plain language, with transparent pricing and a pincode check up front |
| "Starting at ₹X per session" | Patients expect a visible starting price | A "from" price plus a clear explanation of why prices vary; offers shown only when confirmed |
| Three-step "how it works" (assessment → plan → sessions) | Patients want to know what happens after booking | The five-step **Recovery Line** (Assessment → Treatment Plan → Guided Rehabilitation → Progress → Maintenance) as the signature section |
| Specialty-grouped condition lists (neuro / ortho / geriatric) | Group conditions by domain | An interactive **Condition Finder** with three lenses; individual SEO-grade condition pages |
| Named physiotherapists with years of experience | Real people build trust | Named physiotherapists **with registration details and clinician-reviewed content**, only with verified data |
| Testimonials with names and cities | Social proof matters | Only consented testimonials; no invented ones |
| Aggregate stats (ratings, therapist counts) | — | **No** statistics unless CORE supplies verifiable ones |
| Elderly / caregiver angle | Family members are key decision-makers | A caregiver note in "Ways to start" and a "who is the patient" option in booking |
| Repeated "Book now" with a lead form | Booking must be everywhere | A **real** booking + payment flow, not just a lead form |
| Thin FAQ, no package pricing, generic "certified" claims | — | Real FAQs, confirmed packages and verifiable credentials are CORE's opportunity to look more trustworthy |

---

## 4. Content architecture

### 4.1 Content inventory

| Topic | Purpose | Importance | Website section | Interactive potential |
|---|---|---|---|---|
| CORE identity and positioning | Who CORE is | **MUST** | Hero, About, footer | Low |
| Orthopedic rehabilitation and conditions | Problem matching, SEO | **MUST** | Finder (Body lens), `/rehabilitation/orthopedic`, condition pages | **High**: Body Atlas |
| Neurological rehabilitation and conditions | Problem matching, SEO | **MUST** | Finder (Movement & Balance lens), hub, condition pages | Medium: balance-path visual |
| Respiratory/cardiopulmonary rehabilitation | Problem matching, SEO | **MUST** | Finder (Breathing lens), hub, condition pages | Medium: breath-wave visual |
| Home Physiotherapy (from ₹749) | Primary service | **MUST** | Ways to start, service page, pricing | Medium: pincode check |
| Online Consultation (₹250) | Secondary service, triage | **MUST** | Ways to start, service page, pricing | Low |
| Booking and payment | Conversion | **MUST** | `/book` | Functional only |
| Care process (Assessment → … → Maintenance) | Reduce anxiety, set expectations | **MUST** | Recovery Line section, service pages | **High**: the Line |
| Clinical team and credentials | Trust | **MUST** (launch blocker) | Care team, About | Low (static is better) |
| Service area | Eligibility | **MUST** | Pincode check, contact, home service page | Medium |
| Contact: phone, WhatsApp, address | Reachability | **MUST** | Action bar, contact, footer | Low |
| Cancellation & refund, privacy, terms, disclaimer | Legal, trust, Razorpay | **MUST** | Legal pages, Review step summary | None |
| Emergency disclaimer | Safety | **MUST** | Footer, condition pages, FAQ | None |
| General FAQs | Objection handling, SEO | **SHOULD** | `/faq`, homepage preview | Low (accordion) |
| Condition-specific FAQs | SEO, reassurance | **SHOULD** | Condition pages | Low |
| Packages (10+2, 20+4) | Value, retention | **SHOULD** (once `ACTIVE`) | Pricing, offers band | Low |
| Senior Citizen Offer | Value for the key audience | **SHOULD** (once `ACTIVE`) | Pricing, offers band | Low |
| Caregiver guidance | Speaks to the real booker | **SHOULD** | Ways to start, FAQ | Low |
| Treatment philosophy | Differentiation | **SHOULD** | About, Recovery Line intro | Low |
| Testimonials | Social proof | **SHOULD** (when consented) | Patient stories | Low |
| Google rating | Social proof | OPTIONAL | Stories | None |
| Male/female physiotherapist choice | Comfort (home visits) | OPTIONAL (if offered) | FAQ, booking | Low |
| Hindi version | Reach | OPTIONAL (later) | Site-wide | — |
| Physiotherapist enrollment | Separate audience | OPTIONAL, separate module | `/join` (post-launch) | — |
| Physiotherapist commercial rules | Internal | **Never patient-facing** | [BUSINESS_RULES.md](BUSINESS_RULES.md) §4 only | — |

### 4.2 Content classification

| Type | Content |
|---|---|
| **Educational** | Condition pages, rehabilitation hubs, what to expect at a visit, when to seek urgent care |
| **Trust-building** | Team, credentials, process (Recovery Line), policies, reviewed-by labels, consented stories |
| **Conversion-focused** | Hero, Ways to start, prices, pincode check, booking, final CTA, action bar |
| **SEO-focused** | Condition pages, hubs, service pages, FAQ, local information |
| **Interactive** | Condition Finder (Body Atlas, lenses), pincode check, Recovery Line |

### 4.3 From the sources
- **Usable as inspiration (rewritten):** condition lists and domain grouping; the home-convenience proposition; the "how it works" idea; the starting-price convention.
- **Must be rewritten:** all reference wording; CORE's raw phrasing (e.g. "and so many other orthopedic conditions" becomes "and other orthopedic and musculoskeletal conditions"; "older-aged" becomes "Senior Citizen Rehabilitation Offer").
- **Missing:** see [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md). Team, credentials, service area, price matrix, policies, availability, delivery channel, address, contact, brand assets.
- **Needs confirmation:** everything marked `[REQUIRES DOCTOR CONFIRMATION]` / `[BUSINESS RULE REQUIRES CLARIFICATION]` across the document set.

---

## 5. Design concepts (five explored)

### Concept 1 — **The Recovery Line** ★ selected

| Aspect | Description |
|---|---|
| Core idea | One continuous line, along the body's core axis, steadies and flows. It has three rhythms (joint arc, balance path, breath wave) for the three domains, and threads the care process |
| Emotional feeling | Calm, competent, hopeful, precise |
| Hero | Text-first "Motion Study": a line figure performing a sit-to-stand with a range-of-motion arc |
| Homepage structure | Hero → Facts → Condition Finder → Ways to start → Recovery Line → Team → Offers → Stories → FAQ → Final CTA |
| 3D opportunity | One place: the optional Body Atlas in the Condition Finder |
| Interaction model | Choose a problem → see the relevant care → book. Scroll reveals the care process |
| Animation language | Line drawing, settling, breathing; slow and purposeful |
| Typography | Warm serif display + precise sans + mono for "measurements" |
| Colour | Warm bone, deep spruce, kinetic apricot line |
| Photography | Real team portraits; later, real home sessions (H3 upgrade) |
| Mobile | SVG lines are ideal on phones; the atlas is 2D by default |
| Performance | Excellent: SVG and CSS; 3D is lazy and optional |
| Accessibility | Every line is decorative over real text; reduced motion shows static end states |
| Why it works | Communicates movement and recovery without anatomy or promises; owns a simple, memorable signature; ties to the name CORE |
| Risks | Could feel abstract without real photography → mitigated by the team section and the H3 photo upgrade |

### Concept 2 — **Motion Lab** (Range of Motion)

| Aspect | Description |
|---|---|
| Core idea | CORE as a movement laboratory: measurement overlays, angles, gait traces |
| Feeling | Scientific, exacting, expert |
| Hero | Video of a movement with live angle annotations |
| 3D | Motion-capture-style point figure |
| Interaction | Scrub through movements; compare ranges |
| Typography / colour | Grotesk + mono; cool greys, signal colours |
| Photography | Studio motion footage (expensive) |
| Mobile / performance | Video-heavy; costly on mobile |
| Accessibility | Annotation-dense; needs careful alternatives |
| Why it might work | Strong differentiation; signals expertise |
| Risks | **Implies measurement technology CORE may not use** (a credibility risk); cold for elderly and caregiver audiences; production cost |

### Concept 3 — **Care at Home**

| Aspect | Description |
|---|---|
| Core idea | Editorial, photography-led stories of physiotherapy in real Indian homes |
| Feeling | Warm, familiar, reassuring |
| Hero | Full-bleed photo of a physiotherapist helping an older adult stand at home |
| 3D | None |
| Interaction | Minimal; story scroll |
| Typography / colour | Humanist serif; warm neutrals |
| Photography | **Entirely dependent** on a professional shoot that does not exist yet |
| Mobile / performance | Good if images are optimised |
| Accessibility | Strong |
| Why it might work | Highest emotional trust; matches the home-visit model |
| Risks | Not deliverable until the shoot; low differentiation (looks like many clinic sites); no interactive problem-finding |

### Concept 4 — **Body Atlas** (anatomy as architecture)

| Aspect | Description |
|---|---|
| Core idea | The whole site is navigated through a 3D human body |
| Feeling | Impressive, exploratory |
| Hero | Large rotating 3D body with hotspots |
| 3D | Everywhere: navigation, services, conditions |
| Interaction | Rotate, zoom, click body parts to navigate |
| Typography / colour | Technical sans; dark clinical palette |
| Photography | Little |
| Mobile / performance | **Poor**: heavy initial load, gestures conflict with scroll, LCP risk |
| Accessibility | Hard; navigation hidden inside a canvas |
| Why it might work | Memorable; maps orthopedic conditions to places |
| Risks | **Neurological and respiratory conditions don't map to body parts** (misleading); anatomy can frighten; 3D in the critical path; SEO and accessibility risks |

### Concept 5 — **Living Interface**

| Aspect | Description |
|---|---|
| Core idea | The UI "breathes" and reacts to cursor and scroll like a living body |
| Feeling | Novel, organic |
| Hero | Morphing blob forms responding to the pointer |
| 3D | Shader backgrounds |
| Interaction | Cursor-reactive everything |
| Mobile / performance | Weak (no cursor on phones; GPU cost) |
| Accessibility | Motion-sickness risk; distracting |
| Why it might work | Distinctive |
| Risks | **Gimmicky; teaches nothing**; undermines medical credibility; fails the "every motion teaches" rule |

### 5.1 Ranking

Scores run 1–5. The criteria are weighted in the user-specified order: Trust ×10, Medical credibility ×9, UX ×8, Conversion ×7, Differentiation ×6, 3D usefulness ×5, Performance ×4, Mobile ×3, Accessibility ×2, SEO ×1.

| Rank | Concept | Trust | Cred. | UX | Conv. | Diff. | 3D use | Perf. | Mobile | A11y | SEO | **Weighted** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **1** | The Recovery Line | 4 | 5 | 5 | 5 | 4 | 4 | 5 | 5 | 5 | 5 | **254** |
| 2 | Motion Lab | 3 | 3 | 3 | 3 | 5 | 3 | 2 | 2 | 3 | 4 | **171** |
| 3 | Care at Home | 5 | 4 | 4 | 4 | 2 | 1 | 4 | 4 | 5 | 4 | **205** |
| 4 | Body Atlas (whole-site) | 3 | 2 | 2 | 3 | 5 | 4 | 1 | 1 | 1 | 2 | **146** |
| 5 | Living Interface | 1 | 1 | 2 | 2 | 4 | 1 | 2 | 1 | 1 | 3 | **94** |

> **Note on ranks 2 and 3.** Care at Home scores higher than Motion Lab on weighted points, but it **cannot be delivered** until a photo shoot happens and adds nothing interactive. It therefore ranks third as a *standalone concept*, and its strengths are **absorbed into the winner** (team portraits now, the H3 photographic hero later). Motion Lab ranks second as a standalone *direction*; its strength (the mono "precision voice") is also absorbed.

---

## 6. Selected direction: The Recovery Line

**Why it wins**
1. **Trust and credibility:** it shows movement and care without anatomical claims, outcome promises or invented data.
2. **UX and conversion:** it puts a problem-first Condition Finder and a transparent process in the centre of the page.
3. **Differentiation:** a single ownable signature (the line) that no generic clinic template has, tied to the name CORE.
4. **3D usefulness:** 3D is used exactly where spatial orientation helps (finding a body region, including the back) and nowhere else.
5. **Performance, mobile, accessibility, SEO:** SVG-first, text-first and fully functional without 3D or animation.

Full visual specification: [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md).

---

## 7. 3D strategy

**Principle:** **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.**

### 7.1 Section-by-section classification

| Section | Classification | Decision |
|---|---|---|
| Hero | **2D IS BETTER** | Text-first LCP; SVG line figure (~10 KB). 3D would delay first paint and add nothing to the message |
| Condition Finder: Body lens | **3D USEFUL** | Optional mannequin; rotating to the back for back/neck regions gives real spatial orientation. 2D front/back SVG map is the baseline |
| Condition Finder: Movement & Balance lens | **2D IS BETTER** | Balance-path SVG; neurological conditions are not pinned to anatomy |
| Condition Finder: Breathing lens | **2D IS BETTER** | Breath-wave SVG; no lung model |
| Services (Home / Online) | **2D IS BETTER** | Clear cards, prices and the pincode check |
| Treatment process (Recovery Line) | **2D IS BETTER** | SVG line drawn per step, with text |
| Recovery / progress | **DO NOT ANIMATE** progress claims | No charts or graphics implying outcomes |
| Doctor/team | **DO NOT ANIMATE** | Static portraits and credentials; motion here would undercut seriousness |
| Pricing | **DO NOT ANIMATE** | Static, precise |
| Booking and payment | **DO NOT ANIMATE** (beyond functional transitions) | Calm and utilitarian; no 3D |
| FAQ | 2D IS BETTER | Native accordion |
| Final CTA | 2D IS BETTER | A subtle line draw only |

**3D REQUIRED:** none. No section requires 3D to function, by design.

### 7.2 Technology choice (summary)
R3F + three + selective Drei, dynamically imported for the atlas only. Spline, Lottie, Rive and GSAP are rejected. Details and fallback matrix: [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §2, §8 and [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §5.

---

## 8. Interaction strategy

Each interaction is kept only if it **teaches the user something**.

| Interaction | What the user learns | Verdict | Mobile equivalent |
|---|---|---|---|
| Region selection (atlas) | Which conditions CORE treats in that body area | **Essential** | Tap on the 2D map or region list |
| 3D rotation (atlas) | Orientation front/back, e.g. where "upper back" is | Enhancement | Front/back toggle; optional 3D sheet |
| 3D camera focus | Which region is selected | Enhancement | Region highlight (2D) |
| Lens tabs (Body / Movement & Balance / Breathing) | CORE's three domains; where my problem fits | **Essential** | Same tabs, full-width |
| Pincode check | Whether CORE serves my area | **Essential** | Same |
| Recovery Line scroll story | What happens after booking | **Essential** (content) / Enhancement (motion) | Vertical step list; line draws per step |
| Hero line figure | Physiotherapy restores everyday movement (brand) | Enhancement | Plays once, smaller |
| Section reveals | Reading order and hierarchy | Enhancement (subtle) | Same, lighter |
| Hover states | What is interactive | **Essential** (affordance) | Pressed states |
| Text reveal effects | Nothing | **Avoid** | — |
| Image reveal masks | Nothing | **Avoid** | — |
| Parallax | Nothing | **Avoid** | — |
| Magnetic buttons | Nothing | **Avoid** | — |
| Custom cursor | Nothing | **Avoid** | — |
| Sticky storytelling | Progress through the care steps | Enhancement (desktop, CSS sticky only) | Not pinned |
| Page transitions | Continuity between pages | Enhancement (View Transitions cross-fade only) | Same, if supported |
| Booking step progress | Where I am, what's left | **Essential** | Same |
| Hold countdown | How long my slot is held | **Essential** | Same |
| Progress indicators for "recovery" | Would imply outcomes | **Avoid** | — |

---

## 9. Homepage story (section specifications)

The audit of each section (why it exists, what the user learns, actions, whether animation or 3D is needed, whether it works without animation) is in [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §4.1.

| # | Section | Purpose | Content | Visual / 3D / Animation | CTA | Mobile | SEO | Performance |
|---|---|---|---|---|---|---|---|---|
| 1 | **Header + mobile action bar** | Orientation, constant access | Logo; Conditions, Services, Pricing, About, Contact; phone; Book | Static | Book; Call; WhatsApp | Menu sheet + bottom bar | Nav links | Inline SVG logo |
| 2 | **Hero: Motion Study** | WHO / WHAT / WHY TRUST / NEXT in seconds | H1, supporting line, two CTAs, trust line | SVG line figure, sit-to-stand, plays once; no 3D | Primary + secondary | Figure below CTAs | **H1** with core keywords | Text LCP; ~10 KB SVG inline |
| 3 | **Fact strip** | Instant scannable facts | Three domains · At home or online · Prices shown upfront · [credentials line `[REQUIRES DOCTOR CONFIRMATION]`] | Static | — | 2×2 grid | Supporting keywords | Static |
| 4 | **Condition Finder** | Problem → right care | Lenses: Body (atlas), Movement & Balance, Breathing; condition list; summary; recommendation | 2D map + optional 3D; rhythm visuals | "Book home physiotherapy" / "Talk online" / "Read about…" | 2D map default; opt-in 3D sheet | Links to condition pages (crawlable) | 3D lazy, capability-gated |
| 5 | **Ways to start** | Choose home or online; see price; check area | Two service cards with prices; pincode check; caregiver note | Static cards | Book home / Talk online | Stacked cards | Service keywords | `<Price>` via ISR |
| 6 | **The Recovery Line** | What happens after booking | 5 steps with short descriptions (`[REQUIRES DOCTOR CONFIRMATION]`, C-PH-2) | Line draws per step; CSS sticky on desktop | "Start with an assessment" → Book | Vertical list | Process content | SVG only |
| 7 | **Care team** | Trust in people | Portraits, names, qualifications, registration | Static | "About CORE" | Horizontal snap list | `Person` schema | Lazy images |
| 8 | **Packages & offers** | Value (when real) | `ACTIVE` offers only | Static | "See pricing" | Stacked | Offer schema (only when `ACTIVE`) | Hidden when none |
| 9 | **Patient stories** | Social proof (when real) | Consented stories only | Static | — | Snap list | — | Hidden when none |
| 10 | **FAQ preview** | Objection handling | 5–6 general questions | Native accordion | "All FAQs" | Same | FAQ content | No JS needed |
| 11 | **Service area + final CTA** | Last push; reachability | Area summary, pincode check, both CTAs, call/WhatsApp | Subtle line draw | Primary + secondary | Same | Local keywords | Static |
| 12 | **Footer** | Completeness, legal | NAP, links, legal pages, emergency disclaimer, "Join CORE as a physiotherapist" | Static | — | Accordion groups | NAP consistency | Static |

---

## 10. Hero exploration

The hero must communicate **WHO** (CORE, physiotherapists), **WHAT** (orthopedic, neurological and cardiopulmonary rehabilitation, at home or online), **WHY TRUST** (transparent prices, named clinicians, clear process) and **WHAT NEXT** (book or talk) within seconds.

| | **H1 — Motion Study** ★ launch | **H2 — Atlas Hero** ✗ rejected | **H3 — At Home** ◎ upgrade |
|---|---|---|---|
| Headline direction | "Rehabilitation that comes home." / "Move with confidence again, at home or online." | "Find where it hurts." | "Physiotherapy that comes to you." |
| Supporting message | "Physiotherapy for bones and joints, nerves and balance, and breathing, delivered by CORE's physiotherapists at home or online." | Same | Same |
| CTA | Book Home Physiotherapy — from ₹749 | Same | Same |
| Secondary CTA | Talk to a Physiotherapist Online — ₹250 | Same | Same |
| Trust line | "[Care by registered physiotherapists] `[REQUIRES DOCTOR CONFIRMATION]` · Prices shown upfront" | Same | Same |
| Visual | Inline SVG line figure (sit-to-stand) with a range-of-motion arc | Large 3D mannequin with hotspots | Real photo: CORE physiotherapist helping an older adult stand at home; line overlay traces the movement |
| 3D | None | Full-screen WebGL | None |
| Animation | Figure rises once (~1.6 s), arc sweeps; then still | Auto-rotate + hotspot pulses | Overlay line draws once |
| Scroll interaction | Desktop: the figure's spine line "peels" and leads into the Recovery Line (scroll-linked, transform only) | Camera moves with scroll | None |
| Mobile fallback | Figure below CTAs at 60% size; plays once | Static image (defeats the purpose) | Cropped 4:5 photo |
| Reduced motion | Final standing pose, static | Static render | Static photo |
| Performance | Text LCP; ~10 KB SVG | Poor LCP; ~1 MB+ before interaction | Image LCP; needs AVIF + priority |
| Why / why not | Fast, honest, ownable, works everywhere | Puts 3D in the critical path; anatomy-first is the wrong first impression; neuro/respiratory don't fit | Highest warmth, but **needs the photo shoot** (A-PH-3) |

**Avoided:** "Welcome to our physiotherapy clinic", "Best physiotherapists in…", any outcome promise.

---

## 11. Service experience

The **Condition Finder** is the service experience. It combines an **interactive body map** with a **problem → assessment → treatment → recovery** pathway:

1. **Lenses** reflect CORE's three domains honestly:
   - **Body**: orthopedic conditions by region (2D map; optional 3D);
   - **Movement & Balance**: neurological conditions (list + balance-path visual);
   - **Breathing**: respiratory/cardiopulmonary conditions (list + breath-wave visual).
2. **Selecting a condition** shows a short, clinician-reviewed summary and a **recommended first step** (home or online) with its price, then deep-links to `/book` prefilled.
3. **Every condition** also has a crawlable link to its page (when published) or its domain hub.

The per-region interaction flow, region mapping and fallback matrix are specified in [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §5.

**Service pages** (`/services/home-physiotherapy`, `/services/online-consultation`) explain logistics, what to expect, the price (from the pricing source), the service area or delivery channel, FAQs, and the booking CTA.

---

## 12. Trust experience

| Element | Presentation (elegant, not a CV) | Data rule |
|---|---|---|
| Clinical team | Portrait cards: name, degree, specialisation chips, registration number in mono "measure" type, a one-line approach quote in the clinician's words | Renders only with verified data (C-CL-1, C-CL-2) |
| Clinical lead / founder (if any) | A short story block on About: why CORE exists, in their voice | C-CL-11, C-BR-5 |
| Qualifications and certifications | Expandable "Credentials" list per person; institution and year | Only with copies verified (A-CO-5) |
| Treatment philosophy | Recovery Line introduction plus About | C-PH-1 |
| Reviewed-by labels | Each condition page: "Reviewed by [name], [qualification] · [date]" | C-CL-4 |
| Testimonials | Quote, first name or initials, area, condition category; no photos unless consented | C-TR-1 |
| Patient outcomes | **Not shown.** No statistics or before/after | C-TR-3, C-TR-4 |
| Clinic information | Contact page with map (static image linking to Google Maps, not an embedded map script) | C-CO-1, C-CO-2 |
| Process transparency | Recovery Line + "What happens after you book" on service pages | C-PH-2 |
| Policy transparency | Cancellation summary at the Review step; dedicated legal pages | P-4 |
| Safety | "Not for emergencies: call 112" in the footer and on condition pages | C-FQ-12 |

---

## 13. Information architecture and page architecture

**Model:** hybrid multi-page. A narrative homepage plus dedicated, crawlable pages for each condition, domain, service and policy. Every page has a distinct purpose; there are no thin or duplicate pages.

### 13.1 Routes (verbatim copy of [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §4.1)

<!-- ROUTES:BEGIN (verbatim copy; do not edit here) -->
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
<!-- ROUTES:END -->

### 13.2 Distinct-purpose check

| Potential overlap | Resolution |
|---|---|
| `/conditions/[slug]` vs `/rehabilitation/*` | Hubs target domain search intent ("neurological physiotherapy at home") and list all conditions in that domain; condition pages target a specific condition. Conditions without a published page appear only on hubs (no thin pages) |
| `/services/*` vs `/pricing` | Service pages explain *how* a service works with its own price; `/pricing` is the single comparison including offers. Both read from the same pricing source |
| `/faq` vs page FAQs | `/faq` holds general booking/payment/visit questions only; condition-specific FAQs live once, on their condition page |
| `/about` vs a team page | The team lives on `/about` until there are ≥ 4 profiles |
| `/contact` vs `/book` | Contact is for reaching CORE (address, hours, enquiries); `/book` is transactional |
| `/join` | Separate audience; `noindex`; footer link only; no patient navigation entry |

### 13.3 Navigation
- **Primary:** Conditions · Services (Home Physiotherapy, Online Consultation) · Pricing · About · Contact · **[Book]**
- **Footer:** all hubs, services, FAQ, legal pages, "Join CORE as a physiotherapist" (post-launch)

---

## 14. Component architecture

See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §5 (folder tree and responsibilities). Key points:
- `RegionPicker` (the DOM) is the atlas source of truth.
- `three/` is only imported dynamically.
- `<Price>`/`<OfferBadge>` are the only price renderers.
- The `(booking)` layout has no action bar and no 3D.

## 15. Design system

See [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) §3–§6. Three-tier tokens; components use semantic tokens only; all colour and font values are `PROVISIONAL — PENDING CORE BRAND ASSETS`.

## 16. Animation system

See [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) §7.
- Primitives: `reveal`, `drawLine`, `stagger`, `jointArc`, `balanceSettle`, `breathe`, `cameraFocus`.
- Each primitive has a reduced-motion substitute.
- No scroll-jacking.

---

## 17. Mobile strategy

Mobile is the **source of truth**: design and build at 390 px first, then enhance upward.

| Feature | Mobile | Tablet | Desktop | Low-end device | Reduced motion |
|---|---|---|---|---|---|
| Navigation | Logo + menu sheet; bottom bar Call · WhatsApp · Book | Same + inline "Book" | Full nav + phone + Book | Same as mobile | Instant sheet |
| Body Atlas | 2D map; "View in 3D" opt-in sheet | 2D first → 3D cross-fade (if capable); horizontal drag + front/back buttons | 2D first → 3D cross-fade | 2D only | 2D default; 3D opt-in with instant cuts |
| Condition Finder | Lens tabs full width; list below map; summary as bottom sheet | Side-by-side map + panel | Side-by-side | Same as mobile | No transitions |
| Recovery Line | Vertical steps; line draws per step on entry | Same | CSS sticky line + steps | Static line | Static, fully drawn |
| Hero figure | Below CTAs, 60% size, plays once | Beside text | Beside text, scroll-linked peel | Static final pose | Static final pose |
| Booking | One question per screen; 48 px controls; sticky "Continue" | Same, centred column | Same, centred column | Same | No transitions |
| Pricing | Stacked cards | 2 columns | Table + cards | Same | — |
| FAQ | Native accordion | Same | Same | Same | Instant |
| CTA | Bottom bar always visible (outside `/book`) | Header + in-section | Header + in-section | Same | — |

---

## 18. Performance strategy

**Targets:** LCP < 2.0 s on mid-range 4G Android · CLS < 0.05 · INP < 200 ms · initial home JS ≤ ~120 KB gz · Lighthouse Performance ≥ 90 (mobile) on marketing routes.

| Loads immediately | Loads lazily | Loads only after interaction | Replaced by static |
|---|---|---|---|
| HTML (SSG), critical CSS, `next/font` fonts with fallback metric overrides (no CLS), inline hero SVG and logo, 2D body map SVG | Below-fold images (AVIF/WebP, sized); Motion features (`LazyMotion`); 3D chunk on `full` tier (near viewport + idle); analytics (deferred) | 3D on mobile (opt-in); Razorpay Checkout.js (Pay step); Turnstile (Review step and lead form) | 2D map for 3D; static end states for all animations; static map image on Contact (no embedded map script) |

**3D:** DPR clamp `[1, 1.5]`, `frameloop="demand"`, matcap + baked AO, no realtime shadows, pause offscreen, ≤ 600 KB assets, explicit loading/failure states ([TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §8).

**Every async surface has a defined state:**

| Surface | Loading | Empty | Error |
|---|---|---|---|
| Atlas 3D | 2D map + "Preparing 3D view" | — | Stay 2D silently |
| Pincode check | Inline spinner in the button | — | "We couldn't check right now — call or WhatsApp us" |
| Availability | Skeleton slots | "No times left on this date" + next available date | Retry + call/WhatsApp |
| Quote | Skeleton price | — | Retry; booking blocked until a quote exists |
| Payment | Checkout overlay | — | "Payment not completed" + retry within the hold |
| Confirmation | "Confirming your payment…" (polling) | — | "We've received your payment and are confirming it; you'll get an email" + help link |

---

## 19. SEO strategy

| Area | Plan |
|---|---|
| Semantic HTML | One `<h1>` per page; `header/nav/main/section/article/footer`; lists for lists; real `<button>`/`<a>` |
| Heading hierarchy | H1 page topic → H2 sections → H3 items; no skipped levels |
| Titles | Home: "Physiotherapy at Home & Online in {City} \| CORE Rehabilitation" · Condition: "{Condition} Physiotherapy at Home & Online \| CORE" · Hub: "{Domain} Rehabilitation & Physiotherapy at Home \| CORE" · Service: "Home Physiotherapy in {City} — from ₹{price} \| CORE". `{City}` = C-SA-3; `{price}` from the pricing source |
| Meta descriptions | 140–160 chars; condition + service mode + area + soft CTA; no claims |
| OpenGraph / Twitter | Per page via `next/og` (A-DS-7) |
| Sitemap / robots | `sitemap.ts` from published content only; `robots.ts` disallows `/admin`, `/booking/`, `/api/`, and `/join` until launched |
| Canonicals | Self-canonical; `/book?…` → `/book` |
| Structured data | `Physiotherapy` (schema.org MedicalBusiness subtype) for CORE, with `MedicalClinic` as well if a physical clinic exists (C-CO-1); `areaServed` from service areas · `MedicalWebPage` + `about: MedicalCondition` + `lastReviewed` + `reviewedBy` on condition pages · `Service` (`serviceType: PhysicalTherapy`) + `Offer` (INR; `ACTIVE` only) on service pages · `Person` + `hasCredential` for team members · `BreadcrumbList` · `FAQPage` on `/faq` · `WebSite` |
| **Not used** | `Physician` schema (physiotherapists are not physicians); review/rating markup unless genuine and policy-compliant |
| Local SEO | Consistent NAP across site, Google Business Profile and directories; Contact page with address and hours (if a clinic exists); service-area description; **no city doorway pages** |
| Internal linking | Finder → condition pages; condition pages → hub + service + booking; hubs ↔ conditions; breadcrumbs everywhere |
| Content quality (health topic) | Clinician-reviewed pages with visible reviewer and date; ≥ ~500 words; plain language; safety section |
| Alt text | Describes the action in photos ("Physiotherapist guiding a knee bend exercise at home"); decorative lines `aria-hidden` with empty alt |
| Crawlability of interactive content | Every condition reachable via plain links in server-rendered HTML; the 3D canvas holds no unique information |

---

## 20. Accessibility strategy

Target: **WCAG 2.2 AA**.

| Area | Plan |
|---|---|
| Contrast | Measured palette ([DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) §3.2); apricot-500 decorative only |
| Keyboard | All functionality operable by keyboard; visible 2 px focus ring; logical order; skip link; atlas regions as a radio group with arrow-key navigation |
| Screen readers | Atlas state announced via a live region; 3D and 2D visuals `aria-hidden`; booking errors announced; hold countdown announced at milestones only (not every second) |
| Reduced motion | `prefers-reduced-motion` honoured globally plus a footer toggle; static end states |
| Forms | Visible labels, `autocomplete` attributes (name, tel, email, postal-code, street-address), inline errors linked via `aria-describedby`, no placeholder-only labels, generous targets |
| Touch | ≥ 48 px targets; no hover-only information; no gesture-only actions (3D has buttons) |
| No sole reliance on | Hover, animation, 3D or colour (domains always labelled in text) |
| Text alternatives | Hero figure has a text description; the atlas has a full list alternative; images have alt text |
| Language | `lang="en-IN"`; Hindi pages later with `lang="hi"` |
| Timing | Hold countdown can be extended once by user action ("Need more time?") within limits, satisfying WCAG 2.2.1 |
| Testing | axe in CI; NVDA + Firefox, VoiceOver + Safari (iOS/macOS), TalkBack + Chrome; keyboard-only runs |

---

## 21. Tech stack

See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §2.
- **Selected:** Next.js, TypeScript, Tailwind v4, Motion, R3F + three + selective Drei (atlas only), Lucide, zod, Drizzle, Supabase (Postgres + staff auth), Razorpay, Resend, Turnstile, Vercel, Sentry, cookieless analytics.
- **Rejected:** GSAP, Lenis, Spline, Lottie/Rive, xstate, headless CMS (v1), Redis.

## 22. Asset requirements
See [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md).

## 23. Doctor information requirements
See [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) and [BUSINESS_RULES.md](BUSINESS_RULES.md).

## 24. Development phases

[BUILD_ROADMAP.md](BUILD_ROADMAP.md) defines 22 sequential steps (0–21), each with a test gate. Mapping to the phase names in the original brief:

| Brief phase | Roadmap steps |
|---|---|
| Phase 0 — Research & content | 0 |
| Phase 1 — Project setup | 1 |
| Phase 2 — Design system | 2 |
| Phase 3 — Navigation & global layout | 3 |
| Phase 4 — Hero | 5 (static), 8 (motion) |
| Phase 5 — 3D foundation | 9 |
| Phase 6 — Homepage sections | 5, 6, 8 |
| Phase 7 — Services | 4, 7 |
| Phase 8 — Doctor/trust | 5, 7 (renders when data arrives) |
| Phase 9 — Booking/contact (incl. payments) | 10, 11, 12, 13, 14 |
| Phase 10 — Responsive/mobile | Built mobile-first in every step; verified in 19 |
| Phase 11 — SEO | 7 (base), 16 (complete) |
| Phase 12 — Accessibility | Every gate; audit in 17 |
| Phase 13 — Performance | Budgets in every gate; pass in 18 |
| Phase 14 — Testing | Every gate; full matrix in 19 |
| Phase 15 — Deployment | 20 (and 21 post-launch) |

## 25. Testing strategy

| Dimension | Coverage |
|---|---|
| Devices | iPhone (Safari), mid-range Android (Chrome), low-end Android (≤ 4 GB RAM), iPad, Windows and macOS desktops |
| Browsers | Chrome, Safari, Firefox, Edge (latest two versions); Samsung Internet spot-check |
| Viewports | 360, 390, 768, 1024, 1280, 1440 px |
| Low-end | CPU 4× throttle + Slow 4G profile; real low-end device for the atlas `none` tier |
| Reduced motion | OS setting + footer toggle; every animated component |
| Keyboard | Full journey: home → finder → condition → book → pay (test mode) → confirmation |
| Accessibility | axe (CI) + manual screen-reader passes |
| Lighthouse / CWV | Lighthouse CI budgets per route; field data after launch |
| Booking/payment | T-1 … T-27 ([BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §14) |
| Content | Build-time gates: no `PLACEHOLDER`, no confirmation markers in published content, publish gate for conditions |

## 26. Deployment strategy
See [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §13 and [BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §15.
- Environments: Local → Preview → Staging (Razorpay test) → Production (Razorpay live, after activation).
- Vercel `bom1`; Supabase Mumbai.

## 27. Risks and mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Clinical team and credential data arrive late | High | High (trust) | Trust components render nothing until data exists; launch gate in DoD |
| Home price matrix not confirmed | High | High (revenue) | Interim call-back lead path ([BOOKING_PAYMENT_ARCHITECTURE.md](BOOKING_PAYMENT_ARCHITECTURE.md) §13.2); online payments can still launch |
| Razorpay activation delayed (KYC, policies) | Medium | High | Start KYC at Step 0; publish policy pages early; test mode until activated |
| Medical or regulatory wording issues ("Dr." prefix, claims) | Medium | High | C-CL-8; copy rules; clinician review; legal review of policies |
| 3D underperforms on real devices | Medium | Low (it's optional) | Capability tiers, FpsGuard, 2D baseline |
| 3D model delayed or over budget | Medium | Low | Ship v1 with 2D atlas; 3D added when ready (Step 9 is independent) |
| Slot-inventory abuse | Low | Medium | Turnstile, hold limits, short holds |
| Double booking under load | Low | High | Row locks; concurrency test T-3 |
| Payment confirmed but booking not updated | Low | High | Webhooks + reconciliation + monitoring (§9) |
| Scope creep (patient accounts, physiotherapist portal) | Medium | Medium | Explicit "later" scope in the roadmap |
| Brand assets change the palette | High | Low | Token architecture: change primitives only |
| Health data exposure | Low | High | Minimisation, encryption, no PII in logs/analytics, RLS deny-all, admin MFA |

## 28. Definition of Done
See [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §10.

## 29. Requirements cross-reference
See [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §11.
