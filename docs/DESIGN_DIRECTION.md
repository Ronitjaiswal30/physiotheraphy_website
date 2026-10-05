# CORE — Design Direction: "The Recovery Line"

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Related:** [WEBSITE_IMPLEMENTATION_PLAN.md](WEBSITE_IMPLEMENTATION_PLAN.md) §5–§6 (concept exploration and selection) · [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §6 (token pipeline) · [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md)

> **All colour and font values in this document are `PROVISIONAL — PENDING CORE BRAND ASSETS`.**
> They are a working proposal. When CORE supplies a logo and brand colours (C-BR-1, C-BR-2), only the **primitive** token tier changes. No component changes.

---

## 1. Concept

### 1.1 The idea in one sentence
Physiotherapy turns disordered movement back into smooth, confident movement. CORE expresses that as **one continuous line** that steadies, flows and returns to rhythm.

### 1.2 Why a line
- **It is literally the core.** The line runs along the body's central axis (the spine, the body's core), which echoes the CORE name without resorting to a literal skeleton.
- **It is how clinicians see movement.** Range-of-motion arcs, gait paths and breathing traces are all lines.
- **It is light.** A line is an SVG path: kilobytes, not megabytes. It renders instantly on any phone.
- **It tells progress without promises.** A line that steadies is a metaphor for rehabilitation. It shows nothing that could be read as a clinical result.

### 1.3 One line, three rhythms
Each rehabilitation domain gets its own *behaviour* of the same line. The domain is always also named in text, never identified by colour or motion alone.

| Domain | Rhythm | Shape | Motion behaviour | Meaning |
|---|---|---|---|---|
| **Orthopedic** | **Joint arc** | An arc sweeping around a pivot point, like a goniometer reading | The arc extends smoothly from a smaller to a larger sweep and settles | Range of motion returning to a joint |
| **Neurological** | **Balance path** | A walking path that begins with small lateral wavers and becomes a steady line | Waver amplitude decays to near zero over the path's length | Balance and coordination being retrained |
| **Cardiopulmonary** | **Breath wave** | A slow sine-like wave (or ring) that expands and contracts | Inhale ~4 s, exhale ~6 s, paused under reduced motion | Breathing capacity and control |

**Scientific honesty rule:** the rhythms are metaphors. No neural pathways, no lung anatomy, no muscle fibres, and nothing that suggests a mechanism CORE has not described.

### 1.4 The line across the homepage
The hero figure's line detaches as you scroll and becomes the thread of the **Recovery Line** section:

**Assessment → Treatment Plan → Guided Rehabilitation → Progress → Maintenance**

At each step the line changes character: tentative, then purposeful, rhythmic, steady, and calm. The step labels and descriptions are plain HTML text; the line only illustrates them.

### 1.5 Emotional target
Calm · competent · warm · precise. Like a good physiotherapist's hands: confident, unhurried, never theatrical.

**Not:** hospital-sterile, gym-aggressive, gaming-flashy, spa-vague, or startup-SaaS.

---

## 2. Design principles

| # | Principle | In practice |
|---|---|---|
| 1 | **Trust before delight** | Facts, prices, people and next steps come before any visual flourish |
| 2 | **Every motion teaches** | An animation that teaches the user nothing is removed (see [WEBSITE_IMPLEMENTATION_PLAN.md](WEBSITE_IMPLEMENTATION_PLAN.md) §9) |
| 3 | **2D is the functional source of truth; 3D is progressive enhancement and never blocks discovery, condition finding, booking or payment.** | The Body Atlas works fully as 2D; 3D only replaces its visual layer |
| 4 | **Discovery can be immersive; booking is utilitarian** | `/book` has no 3D and only functional motion |
| 5 | **Designed for the caregiver on a phone** | 17–18 px body text, 48 px touch targets, call and WhatsApp one tap away |
| 6 | **Tokens, never literals** | Components reference semantic tokens only |

---

## 3. Token architecture

Three tiers, exposed as CSS custom properties. The full pipeline is in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §6.

```
Primitive  (raw values; the ONLY tier that changes on rebrand)
   └─► Semantic  (purpose: text, surface, action, domain, feedback)
          └─► Component  (button, card, atlas, input…; optional, only when a component needs its own knob)
```

**Enforcement**
- Tailwind v4 `@theme` maps **semantic** tokens only. Primitives are not exposed as utilities.
- Lint rules ban hex/rgb/hsl literals, arbitrary colour values (`bg-[#…]`) and font-family literals in `src/components/**` and `src/app/**`.
- A token can only be renamed with a codemod plus a changelog entry.

### 3.1 Primitive colour tokens — `PROVISIONAL — PENDING CORE BRAND ASSETS`

| Token | Hex | Notes |
|---|---|---|
| `--p-bone-50` | `#FAF7F2` | Warm off-white page background |
| `--p-bone-100` | `#F3EEE6` | Alternate section background |
| `--p-bone-200` | `#E6DFD3` | Decorative dividers only (1.24:1, fails non-text contrast) |
| `--p-white` | `#FFFFFF` | Cards, inputs |
| `--p-spruce-900` | `#0E2A27` | Primary text |
| `--p-spruce-800` | `#15403B` | Primary brand / header / dark sections |
| `--p-spruce-700` | `#1D5650` | Hover on spruce |
| `--p-spruce-500` | `#3F7F76` | Large text, icons, input borders (4.36:1) |
| `--p-slate-600` | `#4F5B58` | Secondary text |
| `--p-apricot-500` | `#E9824A` | The Line; primary CTA fill (with dark text) |
| `--p-apricot-600` | `#D2692F` | CTA hover fill (with dark text) |
| `--p-apricot-700` | `#B4521F` | Active outlines, focus ring (non-text, ≥ 3:1) |
| `--p-apricot-800` | `#A04619` | Accent **text** — added 2026-10-06 after an axe audit: apricot-700 measured 4.23–4.36:1 on bone-100 and the domain tints; apricot-800 measures ≥ 5.2:1 on every surface |
| `--p-indigo-600` | `#3E4C8F` | Neurological domain accent |
| `--p-sky-700` | `#24698A` | Cardiopulmonary domain accent |
| `--p-green-700` | `#2E7D4F` | Success |
| `--p-amber-800` | `#8A5A12` | Warning |
| `--p-red-700` | `#B42318` | Error |

### 3.2 Measured contrast (WCAG 2.2), computed 2026-10-05

| Foreground → background | Ratio | Allowed use |
|---|---|---|
| spruce-900 → bone-50 | 14.25 | All text |
| spruce-900 → white | 15.23 | All text |
| slate-600 → bone-50 | 6.62 | Body / secondary text |
| slate-600 → bone-100 | 6.12 | Body / secondary text |
| bone-50 → spruce-800 | 10.75 | Text on dark sections |
| spruce-900 → apricot-500 | 5.62 | **Primary CTA label** |
| spruce-900 → apricot-600 | 4.21 | CTA hover: large/bold label only (≥ 18.66 px bold); otherwise keep the hover on apricot-500 with an underline/shadow change |
| apricot-700 → bone-50 | 4.72 | Accent text, active-region outline |
| white → apricot-700 | 5.04 | Small badges |
| apricot-500 → bone-50 | **2.53** | **Decorative only.** The Line and illustration strokes. Never text, never the only indicator of state |
| spruce-500 → bone-50 | 4.36 | Large text, icons, input borders (≥ 3:1 non-text) |
| indigo-600 → bone-50 | 7.46 | Neuro accent: text-safe |
| sky-700 → bone-50 | 5.68 | Cardiopulmonary accent: text-safe |
| green-700 / amber-800 / red-700 → bone-50 | 4.72 / 5.53 / 6.15 | Feedback text |

Re-run these checks in Step 2 of the roadmap, and again whenever primitives change.

### 3.3 Semantic colour tokens

| Semantic token | Maps to (provisional) |
|---|---|
| `--color-bg-page` | bone-50 |
| `--color-bg-subtle` | bone-100 |
| `--color-bg-inverse` | spruce-800 |
| `--color-surface-card` | white |
| `--color-text-primary` | spruce-900 |
| `--color-text-secondary` | slate-600 |
| `--color-text-inverse` | bone-50 |
| `--color-text-accent` | apricot-800 |
| `--color-border-subtle` | bone-200 *(decorative)* |
| `--color-border-control` | spruce-500 |
| `--color-focus-ring` | apricot-700 *(2 px ring with 2 px offset; ≥ 3:1 on all backgrounds)* |
| `--color-action-primary-bg` / `-fg` | apricot-500 / spruce-900 |
| `--color-action-primary-bg-hover` | apricot-600 |
| `--color-action-secondary-bg` / `-fg` / `-border` | transparent / spruce-800 / spruce-800 |
| `--color-line` | apricot-500 |
| `--color-domain-ortho` | spruce-800 |
| `--color-domain-neuro` | indigo-600 |
| `--color-domain-cardio` | sky-700 |
| `--color-feedback-success` / `-warning` / `-error` | green-700 / amber-800 / red-700 |

### 3.4 Component tokens (examples)

`--atlas-region-idle` (spruce-500 @ 18% alpha) · `--atlas-region-hover` (spruce-500 @ 35%) · `--atlas-region-active-fill` (apricot-500 @ 45%) · `--atlas-region-active-outline` (apricot-700, 2 px) · `--button-radius` · `--card-radius` · `--input-height` (48 px).

### 3.5 Dark mode
Not in v1 scope. The semantic tier allows a dark theme later without touching components.

---

## 4. Typography — `PROVISIONAL — PENDING CORE BRAND ASSETS`

| Role | Font (provisional) | Why | Weights |
|---|---|---|---|
| **Display** | **Fraunces** (variable; `opsz`, `SOFT` ≈ 50) | A warm, humane serif. It gives headlines a considered, editorial voice that sets CORE apart from generic clinic sites | 400, 500 |
| **UI / body** | **Instrument Sans** (variable) | Clean, precise, highly legible at small sizes; a neutral partner to Fraunces | 400, 500, 600 |
| **Measure** | **IBM Plex Mono** | The "precision" voice: step numbers, session counts, degree labels on joint arcs, prices in tables | 400, 500 |
| Devanagari (later) | Noto Sans Devanagari | Reserved for Hindi (C-LN-1) | 400, 600 |

All fonts load through `next/font` and are exposed as `--font-display`, `--font-body` and `--font-mono`. Components use only these variables.

### 4.1 Type scale (fluid, mobile → desktop)

| Token | Size (px) | Line height | Use |
|---|---|---|---|
| `--text-xs` | 13 → 13 | 1.4 | Legal fine print only |
| `--text-sm` | 15 → 15 | 1.5 | Captions, meta |
| `--text-base` | **17 → 18** | 1.6 | Body (sized up for older readers) |
| `--text-lg` | 19 → 20 | 1.55 | Lead paragraphs |
| `--text-xl` | 22 → 24 | 1.35 | H4 / card titles |
| `--text-2xl` | 26 → 30 | 1.25 | H3 |
| `--text-3xl` | 30 → 40 | 1.15 | H2 |
| `--text-4xl` | 36 → 56 | 1.05 | H1 (inner pages) |
| `--text-5xl` | 40 → 72 | 1.0 | Hero H1 only |

Line length: 60–72 characters for body text. Headlines use `text-wrap: balance`; paragraphs use `text-wrap: pretty`.

---

## 5. Layout, spacing, shape

| Token / rule | Value |
|---|---|
| Base unit | 4 px |
| Spacing scale | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 |
| Section padding (block) | `clamp(64px, 10vw, 144px)` |
| Container | max 1200 px content; side gutter 16 px mobile, 24 px tablet, 32 px desktop |
| Grid | 4 columns mobile · 8 tablet · 12 desktop |
| Card padding | 20 px mobile · 28 px desktop |
| Radius | `--radius-sm` 6 · `--radius-md` 12 · `--radius-lg` 20 · `--radius-pill` 999 |
| Elevation | `--shadow-1`: `0 1px 2px` spruce-900 @ 6% + `0 2px 8px` @ 4% · `--shadow-2`: `0 8px 24px` @ 8%. Used sparingly; clinical calm comes from borders and whitespace, not heavy shadows |
| Touch target | ≥ 48 × 48 px for every interactive element |
| Breakpoints | `sm` 480 · `md` 768 · `lg` 1024 · `xl` 1280 |

---

## 6. Components (visual specification)

| Component | Specification |
|---|---|
| **Primary button** | Pill radius, 48 px tall (52 px on mobile in the action bar), apricot-500 fill, spruce-900 label 17 px/600. Hover: apricot-600 fill plus 1 px translate-y. Focus: 2 px apricot-700 ring with 2 px offset |
| **Secondary button** | Pill, 1.5 px spruce-800 border, spruce-800 label, transparent fill. Hover: bone-100 fill |
| **Text link** | spruce-800, underline offset 3 px; hover thickens the underline |
| **Price** | `<Price>` component only. "from" prefix in body font; the amount in mono 500. Never a literal in markup |
| **Offer badge** | `<OfferBadge>` renders **only** for `ACTIVE` offers ([BUSINESS_RULES.md](BUSINESS_RULES.md)) |
| **Card** | White surface, `--radius-lg`, 1 px bone-200 border, `--shadow-1` on hover only |
| **Condition chip** | Pill, 44–48 px tall, domain dot plus text label (domain never shown by colour alone) |
| **Inputs** | 48 px tall, white fill, 1.5 px spruce-500 border, label always visible above (no placeholder-only labels), helper text below, error text in red-700 with an icon |
| **Step indicator (booking)** | Numbered mono labels "Step 3 of 7" plus a thin progress line (the Line, functional here) |
| **Navigation (desktop)** | Logo · Conditions · Services · Pricing · About · Contact · **[Book]**, with a phone number visible |
| **Navigation (mobile)** | Logo + menu button; full-screen sheet menu; **persistent bottom action bar: Call · WhatsApp · Book** |
| **Accordion (FAQ)** | Native `<details>/<summary>`, enhanced styling only |
| **Iconography** | Lucide (1.5 px stroke, rounded joins) plus a small custom set (3 domain glyphs, Recovery-Line step glyphs) drawn to the same grid and stroke |
| **Imagery** | Real CORE people and real settings only (see [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md)). Warm natural light, Indian home contexts, hands-on detail. **No stock "patients"** |

---

## 7. Motion language

### 7.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 0 ms | Reduced-motion substitution |
| `--dur-fast` | 120 ms | Hover, press |
| `--dur-base` | 200 ms | Small state changes |
| `--dur-moderate` | 320 ms | Panels, accordions, sheets |
| `--dur-slow` | 600 ms | Section reveals |
| `--dur-line` | 900 ms | Line drawing |
| `--dur-camera` | 700 ms | 3D camera focus |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` (quint-out) | Entrances |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | State changes |
| `--ease-breath` | `cubic-bezier(0.37, 0, 0.63, 1)` (sine-in-out) | Breath-wave loop |

### 7.2 Primitives (implemented once — in CSS, `src/app/globals.css` + `src/components/motion/`; zero JavaScript as of 2026-10-06)

| Primitive | Behaviour | Reduced motion |
|---|---|---|
| `reveal` | Opacity 0→1, translateY 12→0 px, `--dur-slow`, once per element when it enters view | Opacity only, `--dur-base` |
| `drawLine` | SVG `pathLength` 0→1, `--dur-line` | Shows the final path immediately |
| `stagger` | Children delayed by 60 ms (max 6 children animated; the rest appear together) | No stagger |
| `jointArc` | Arc sweep from start angle to end angle, then settle with an 8% overshoot | Final arc, static |
| `balanceSettle` | Waver amplitude decays to 0 along the path | Final steady path, static |
| `breathe` | Scale/amplitude loop: 4 s in, 6 s out; pauses when offscreen | Static mid-state |
| `cameraFocus` | 3D camera tween to a region preset, `--dur-camera`, `--ease-out` | Instant cut |

### 7.3 Rules
1. Never animate layout-affecting properties on scroll. Use only `transform` and `opacity`.
2. No scroll-jacking and no smooth-scroll libraries. Native scroll always.
3. Nothing loops forever on screen except the breath wave, which pauses offscreen and under reduced motion.
4. No essential information appears only through animation. Every animated element has a static, readable end state in the DOM.
5. The site honours `prefers-reduced-motion: reduce` globally, and offers a "Reduce motion" toggle in the footer that persists per device.

### 7.4 Removed, with reasons

| Removed | Reason |
|---|---|
| Magnetic buttons | Teaches nothing; makes targets harder to hit for older users and tremor-affected users |
| Custom cursor | Teaches nothing; accessibility risk |
| Parallax | Teaches nothing; motion-sickness risk; costs performance |
| Lenis / smooth scroll | Breaks native scroll expectations, assistive tech and older users' habits |
| Count-up statistics | No verified statistics exist; animated numbers add no meaning |
| Decorative page transitions | Delays navigation. A View Transitions API cross-fade is kept as an optional enhancement only |

---

## 8. 3D art direction (Body Atlas only)

| Aspect | Direction |
|---|---|
| Subject | A stylised, gender-neutral human mannequin in a relaxed standing pose |
| Material | **Matcap "clinical clay"**: soft bone/stone tone with baked ambient occlusion. No realtime lights or shadows |
| What it is **not** | No skeleton, no muscles, no organs, no skin realism, no blood or pain colours. Nothing that could frighten or mislead |
| Regions | Neck · Upper back · Lower back · Shoulder · Elbow · Wrist · Hip · Knee · Pelvis & core, as named, separately addressable meshes or vertex groups |
| Region states | Idle: invisible. Hover: soft spruce tint. Active: apricot fill at 45% plus an apricot-700 rim. Others dim to 60% when one is active |
| Camera | Fixed presets per region (front or back). Front/back orbit on the vertical axis only; no zoom past the preset bounds |
| Background | Transparent canvas over `--color-bg-subtle`. No environment map |
| Budget | See [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) §4 and [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) §8 |

The **2D body map** (SVG, front and back views) is drawn in the same style: flat clay-tone silhouettes with the same region shapes and the same state tokens. Moving between 2D and 3D therefore feels like one system.

---

## 9. Voice and tone

| Do | Don't |
|---|---|
| "Physiotherapy at home for knee pain, back pain, stroke recovery and more." | "Welcome to our physiotherapy clinic." |
| "Your physiotherapist starts with an assessment." | "Guaranteed results in 7 days." |
| "From ₹749 per home session." *(price from the pricing source)* | "Cheapest physiotherapy in the city." |
| "Not sure what you need? Talk to a physiotherapist online." | "Best physiotherapists." |
| Calm, specific, second person, short sentences | Jargon without explanation, exclamation marks, fear-based copy |

Headline directions are explored in [WEBSITE_IMPLEMENTATION_PLAN.md](WEBSITE_IMPLEMENTATION_PLAN.md) §11. Final copy is written only after the T1/T2 answers in [CONTENT_REQUIREMENTS.md](CONTENT_REQUIREMENTS.md) arrive.
