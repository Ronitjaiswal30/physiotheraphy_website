# CORE — Asset Requirements

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Related:** [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) (information and text) · [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) (style) · [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §8 (3D pipeline)

Every image, illustration, model, icon and file the website needs, grouped by **who provides it**. Tiers follow [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md): **T1** before development · **T2** before launch · **T3** later.

**Golden rule:** people, places and documents shown as CORE's must be **real** CORE people, places and documents. Nothing that represents a real person, patient, credential or clinic is AI-generated or taken from stock libraries.

---

## 1. CORE (doctor / management) must provide

| ID | Asset | Format & spec | Tier | Used for |
|---|---|---|---|---|
| A-CO-1 | Logo master file | SVG or AI/PDF vector; plus a mono version if it exists | **T1** | Header, footer, favicon, OG, email, invoices |
| A-CO-2 | Brand guidelines / colours / fonts (if any) | PDF or a list of hex values and font names | **T1** | Primitive tokens (replacing the `PROVISIONAL` values) |
| A-CO-3 | Existing team photos (if any) | Original files ≥ 2000 px on the short edge; no screenshots | T2 | Care team (interim until the shoot) |
| A-CO-4 | Existing clinic photos (if a clinic exists) | Originals | T2 | Contact / About |
| A-CO-5 | Registration certificates and degree copies | PDF/JPG, **for internal verification only**; not published unless CORE chooses | T2 | Verifying credential text |
| A-CO-6 | Signed testimonial consent forms | PDF | T3 | Patient stories |
| A-CO-7 | Model releases for every identifiable person photographed | PDF | T2 (with the shoot) | Legal clearance |
| A-CO-8 | Google Business Profile access (manager role) | — | T2 | Local SEO, reviews |
| A-CO-9 | Legal documents (lawyer-approved Privacy, Terms, Cancellation & Refund, Disclaimer) | DOCX/PDF | **T2** | Legal pages |

## 2. Photographer must provide (recommended commissioned shoot)

### 2.1 Shot list

| ID | Shot | Notes | Tier |
|---|---|---|---|
| A-PH-1 | Individual portraits of each featured physiotherapist | Same backdrop (warm neutral), natural light, waist-up and head-and-shoulders, approachable expression; uniform or smart-casual as CORE prefers | **T2** |
| A-PH-2 | Group / team photo | Optional; only if the team is ≥ 3 | T3 |
| A-PH-3 | Home session: knee / lower-limb exercise | Real physiotherapist and a **consenting model** (staff, a family member or a hired model), never an identifiable real patient without explicit consent | **T2** (hero upgrade "At Home") |
| A-PH-4 | Home session: assisted walking / balance | Supports the neurological domain | T2 |
| A-PH-5 | Home session: breathing exercise | Supports the cardiopulmonary domain | T2 |
| A-PH-6 | Hands-on detail shots (hands guiding a joint, a goniometer reading, a resistance band) | Close-ups; no faces needed | T2 |
| A-PH-7 | Online consultation set-up (physiotherapist on a call, laptop/phone) | Shows the online service is real | T2 |
| A-PH-8 | Equipment kit the physiotherapist brings | Flat-lay on a neutral background | T3 |
| A-PH-9 | Clinic exterior and interior (only if a clinic exists, C-CO-1) | Wide and detail shots | T2 |

### 2.2 Technical spec
- RAW plus high-quality JPEG; ≥ 4000 px on the long edge; sRGB.
- Each key shot composed for **4:5, 3:2, 16:9 and 1:1** crops (leave space around the subject).
- Indian home contexts, warm natural light, uncluttered backgrounds, no visible brand logos of third parties.
- Avoid clinical-fear imagery: no grimacing, no visible wounds, no hospital gowns unless contextually necessary.
- Delivery: a named folder per shot ID, with a model-release reference in the filename or a manifest.

## 3. Designer must create

| ID | Asset | Spec | Tier |
|---|---|---|---|
| A-DS-1 | Logo refinement / small-size variants (only if CORE's logo needs it, with CORE's approval) | SVG; favicon-safe mark at 32 px | T1 |
| A-DS-2 | **2D body map**: front and back views | Single SVG per view; **each region a separate `<path>` with a stable id** (`region-neck`, `region-upper-back`, `region-lower-back`, `region-shoulder`, `region-elbow`, `region-wrist`, `region-hip`, `region-knee`, `region-pelvis-core`); left/right sides grouped per region; clay-tone flat style matching the 3D mannequin; ≤ 15 KB per view after SVGO | **T1** |
| A-DS-3 | **Hero "Motion Study" line figure**: sit-to-stand | SVG made of jointed segments (torso, thigh, shin, upper arm, forearm) with pivot points documented, plus 4–6 key poses as a spec; the range-of-motion arc as a separate path; ≤ 10 KB | **T1** |
| A-DS-4 | Rhythm illustrations: joint arc, balance path, breath wave | SVG paths with start/end states specified | T1 |
| A-DS-5 | Recovery Line step glyphs (Assessment, Treatment Plan, Guided Rehabilitation, Progress, Maintenance) | SVG icons on the Lucide 24 px grid, 1.5 px stroke | T2 |
| A-DS-6 | Domain glyphs (orthopedic, neurological, cardiopulmonary) | Same icon grid | T2 |
| A-DS-7 | Open Graph template | 1200 × 630 design used by `next/og` (dynamic title text) | T2 |
| A-DS-8 | Email template (booking confirmation) | Simple HTML-safe design, logo plus tokens | T2 |
| A-DS-9 | High-fidelity mockups: Home, Condition Finder, condition page, service page, `/book` (all steps), confirmation, admin bookings list | Figma; mobile-first (390 px) and desktop (1440 px) frames | **T1** (Home and Finder before Step 5) |

## 4. 3D artist must create

> **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.** The 2D body map (A-DS-2) is therefore required **before** the 3D model. The site launches with the 2D map alone if the 3D model is late.

| ID | Asset | Spec | Tier |
|---|---|---|---|
| A-3D-1 | **Body Atlas mannequin** | Stylised, gender-neutral, relaxed standing pose. **No skeleton/muscles/organs.** Y-up, metres, origin at the feet, facing +Z | **T1** (before Step 9) |
| A-3D-2 | Region separation | Named meshes **or** vertex groups/material slots: `region_neck`, `region_upper_back`, `region_lower_back`, `region_shoulder`, `region_elbow`, `region_wrist`, `region_hip`, `region_knee`, `region_pelvis_core`, plus `body_base`; L/R parts in the same region group | T1 |
| A-3D-3 | Geometry budget | LOD0 ≤ 25 000 triangles; LOD1 ≤ 8 000 triangles (tablets / opt-in mobile) | T1 |
| A-3D-4 | Baked ambient occlusion | 1024 × 1024, single UV set; delivered as PNG; developer converts to KTX2 | T1 |
| A-3D-5 | Matcap | 256 × 256 PNG, clay tone matching `--p-bone-*` | T1 |
| A-3D-6 | Camera presets | JSON: per region, `position`, `target` and `view: front|back` | T1 |
| A-3D-7 | Source files | `.blend` with the modifier stack applied in a copy | T1 |
| A-3D-8 | Static renders: front and back | 2048 px PNG with alpha (OG images, design reference, possible poster) | T2 |

**Delivery budget (after the developer pipeline in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §8):** GLB with meshopt/Draco ≤ 450 KB, plus KTX2 AO ≤ 120 KB, plus matcap ≤ 30 KB, **≤ 600 KB total**.

**Source options:** (a) commissioned from a 3D artist (recommended, for full control of regions); (b) a licensed or CC0 base mannequin modified by the artist. In either case the licence must allow commercial web use and modification. Record the licence in `public/models/LICENSES.md`.

## 5. Developer can generate

| ID | Asset | How |
|---|---|---|
| A-DV-1 | Favicons, apple-touch-icon, manifest icons | From A-CO-1 / A-DS-1 |
| A-DV-2 | Responsive image variants (AVIF/WebP, multiple widths) | `next/image` plus a build-time pipeline |
| A-DV-3 | Low-quality image placeholders (blur) | At build time |
| A-DV-4 | OG images per page | `next/og` using A-DS-7 |
| A-DV-5 | Compressed GLB, KTX2 textures | `gltf-transform` pipeline (§8 of the technical architecture) |
| A-DV-6 | Optimised SVGs | SVGO with ids preserved |
| A-DV-7 | `sitemap.xml`, `robots.txt`, JSON-LD | Generated from content data |
| A-DV-8 | Email templates (code) | From A-DS-8 |
| A-DV-9 | Placeholder content in development only | Clearly labelled `PLACEHOLDER`; a CI check fails the production build if any remain |

## 6. AI-generated assets: where appropriate and where not

| Appropriate (with human review) | **Not** appropriate, ever |
|---|---|
| Abstract background textures and paper grain | Photos of doctors, physiotherapists, staff or the clinic |
| Exploration sketches and moodboards during design | Patient photos, "patient-like" people, before/after images |
| Early copy drafts that a CORE clinician then rewrites and approves | Testimonials, reviews, quotes |
| Placeholder imagery in development (labelled, never shipped) | Certificates, credentials, logos of institutions |
| Alt-text first drafts (reviewed) | Anatomical or clinical diagrams presented as medically accurate |
| | Statistics, outcomes or any factual claim |

---

## 7. Asset delivery checklist (by roadmap step)

| Before roadmap step | Required assets |
|---|---|
| Step 2 — Design system | A-CO-1, A-CO-2 (or proceed with the `PROVISIONAL` tokens) |
| Step 5 — Static homepage | A-DS-9 (Home), A-DS-4 |
| Step 6 — Condition Finder | A-DS-2, A-DS-9 (Finder) |
| Step 8 — Motion | A-DS-3, A-DS-4 |
| Step 9 — 3D atlas | A-3D-1 … A-3D-7 |
| Step 13 — Confirmation email | A-DS-8 |
| Step 16 — SEO | A-DS-7 |
| Step 20 — Launch | A-PH-1, A-CO-7, A-CO-9; A-PH-3 … A-PH-7 recommended |
