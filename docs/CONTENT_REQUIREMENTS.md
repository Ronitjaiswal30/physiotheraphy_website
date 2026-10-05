# CORE — Content Requirements & Doctor Questionnaire

> **Status:** Pre-implementation · **Version:** 1.0 · **Date:** 2026-10-05
> **Audience:** CORE management and the clinical lead. Fill in the answers column and return it.
> **Related:** [BUSINESS_RULES.md](BUSINESS_RULES.md) (prices, offers, policies) · [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) (photos, logo, files) · [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §9 (blockers)

This document lists **every piece of information** the website needs from CORE. Nothing on this list will be invented. Until CORE answers, the website shows nothing for that item or marks it `[REQUIRES DOCTOR CONFIRMATION]` in drafts.

---

## 0. How to read this document

### Priority tiers

| Tier | Meaning | Effect if missing |
|---|---|---|
| **T1 — Before development** | Changes the architecture, data model or design system | The affected build step in [BUILD_ROADMAP.md](BUILD_ROADMAP.md) cannot start. Development of unaffected steps continues. |
| **T2 — Before launch** | Content the live site cannot responsibly launch without | Blocks the production launch (Step 20) |
| **T3 — Later** | Improves the site; can be added without architectural change | Nothing blocked |

### Markers used across all documents

| Marker | Meaning |
|---|---|
| `[REQUIRES DOCTOR CONFIRMATION]` | Clinical, content or service fact that CORE must supply or approve |
| `[BUSINESS RULE REQUIRES CLARIFICATION]` | Commercial rule whose current wording is ambiguous |

### Copy rules (apply to everything written from these answers)

1. **No invented facts.** No qualifications, credentials, testimonials, success rates, patient outcomes, certifications, statistics or medical claims that CORE has not supplied.
2. **No superlatives or promises.** Avoid "best", "No. 1", "guaranteed recovery", "100% cure" and timed outcome claims ("pain-free in 7 days"). See [BUSINESS_RULES.md](BUSINESS_RULES.md) §5.
3. **Clinical review.** Every condition and rehabilitation page is reviewed by a named CORE clinician before publication. The reviewer's name and the review date are displayed on the page (see C-CL-4).
4. **Plain language.** Write for patients and family caregivers at roughly a school-leaving reading level, and explain medical terms on first use.
5. **"and other conditions".** Lists are never presented as exhaustive. Use "and other orthopedic and musculoskeletal conditions".
6. **Rewriting the reference.** The Portea page is used only to understand topics. No sentence is copied from it.

---

## 1. Brand

| ID | Item | Tier | Why it is needed | Answer |
|---|---|---|---|---|
| C-BR-1 | Logo: vector file (SVG/AI/PDF), plus any lockups | **T1** | Header, favicon, OG images, invoices | |
| C-BR-2 | Brand colours, if they already exist | **T1** | All colours in the design system are `PROVISIONAL — PENDING CORE BRAND ASSETS` until this is answered | |
| C-BR-3 | Brand fonts, if they already exist | T2 | Fonts are provisional too | |
| C-BR-4 | Tagline (if any) | T3 | Hero and footer | |
| C-BR-5 | Brand story: why CORE was founded, by whom, and its approach | T2 | About page | |
| C-BR-6 | Is the public brand "CORE", "CORE Rehabilitation", or the full name "Cognitive and Orthopedic Rehabilitation Excellence Center"? | **T1** | Page titles, schema `name`, logo | |
| C-BR-7 | Domain name (purchased?) | **T1** | Deployment, email sender, Razorpay website verification | |

## 2. Clinical team (the largest trust gap)

| ID | Item | Tier | Why it is needed | Answer |
|---|---|---|---|---|
| C-CL-1 | For each physiotherapist to be shown: full name, degrees (BPT / MPT and specialisation), institution, year | **T2** | Care team section, About page, `Person` schema | |
| C-CL-2 | Professional registration (council name and number) for each physiotherapist | **T2** | Trust; the registration number shown on the profile `[REQUIRES DOCTOR CONFIRMATION]` | |
| C-CL-3 | Years of clinical experience (as a number CORE can stand behind) | T2 | Team cards | |
| C-CL-4 | Who is the **clinical reviewer** for website medical content? | **T2** | Every condition page shows "Reviewed by … on …" | |
| C-CL-5 | Areas of specialisation for each physiotherapist (ortho / neuro / cardiopulmonary / women's health / geriatrics) | T2 | Matching team to conditions | |
| C-CL-6 | Certifications or training (only with certificate copies for internal verification) | T3 | Credential lists | |
| C-CL-7 | Awards, publications, memberships (e.g. professional associations) | T3 | About page | |
| C-CL-8 | **Use of the "Dr." prefix.** Do CORE's physiotherapists use "Dr."? Use of this prefix by physiotherapists has been subject to regulatory debate in India. Confirm current guidance applicable to CORE. | **T1** | Naming convention across the entire site | |
| C-CL-9 | Can patients request a male or female physiotherapist? | T2 | Booking flow option and FAQ | |
| C-CL-10 | Are physiotherapists background-verified? By what process? (Only state this if true and documented.) | T2 | Home-visit safety reassurance | |
| C-CL-11 | Is there a lead / founding physiotherapist to feature personally (for example, the doctor this project was started for)? | **T1** | Decides whether the About page is founder-led or team-led | |

## 3. Clinic, contact and service area

| ID | Item | Tier | Why it is needed | Answer |
|---|---|---|---|---|
| C-CO-1 | **Is there a physical clinic patients can visit?** | **T1** | Schema type (`MedicalClinic` vs service-area business), Contact page, local SEO, whether "clinic sessions" exist as a service | |
| C-CO-2 | Clinic address (if C-CO-1 is yes), with Google Maps link | **T2** | Contact, footer, `PostalAddress` schema | |
| C-CO-3 | Opening hours (clinic and booking support) | T2 | Contact, schema `openingHours` | |
| C-CO-4 | Primary phone number (click-to-call) | **T2** | Mobile action bar, header, footer | |
| C-CO-5 | WhatsApp Business number (can be the same as C-CO-4) | **T2** | Mobile action bar, unserved-pincode fallback | |
| C-CO-6 | Public email address | T2 | Contact, footer | |
| C-CO-7 | Google Business Profile: exists? Access for staff? | T2 | Local SEO, reviews | |
| C-SA-1 | **Service area: list of pincodes (or areas) served for home physiotherapy** | **T1** | `service_areas` table, pincode check, booking step 2 | |
| C-SA-2 | Do zones differ in availability or price? | **T1** | Zone model (see [BUSINESS_RULES.md](BUSINESS_RULES.md) P-2a) | |
| C-SA-3 | What city / region should SEO target? | **T1** | Titles, metadata, `areaServed` | |

## 4. Services

### 4.1 Online Consultation

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-SV-1 | Delivery channel (video app / phone) — see [BUSINESS_RULES.md](BUSINESS_RULES.md) P-1.1 | **T1** | |
| C-SV-2 | Duration, and what happens in the consultation (assessment, advice, exercise plan?) | T2 | |
| C-SV-3 | What the patient should prepare (reports, space to move, a family member present?) | T2 | |
| C-SV-4 | When the online route is *not* appropriate (should be stated for patient safety) | T2 | |

### 4.2 Home Physiotherapy

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-SV-5 | What a typical first home visit includes | T2 | |
| C-SV-6 | Session duration and frequency typically recommended `[REQUIRES DOCTOR CONFIRMATION]` | T2 | |
| C-SV-7 | Equipment the physiotherapist brings, and what the home should have | T2 | |
| C-SV-8 | Earliest booking notice (same-day? next-day?) | **T1** | |
| C-SV-9 | Does the same physiotherapist continue across sessions (continuity of care)? | T2 | |

### 4.3 Availability and operations (needed by the booking system)

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-OP-1 | **Who manages availability** (one coordinator, each physiotherapist, or management)? | **T1** | |
| C-OP-2 | **Working hours and days** for home visits and for online consultations | **T1** | |
| C-OP-3 | **Slot length** (e.g. 60-minute windows for home visits including travel) | **T1** | |
| C-OP-4 | **Capacity:** how many physiotherapists are available per zone per slot? | **T1** | |
| C-OP-5 | Should patients choose a time *window* (e.g. 9–11 am) or an exact time? | **T1** | |
| C-OP-6 | Holidays and blackout dates policy | T2 | |
| C-OP-7 | Who receives new-booking alerts, and through which channel (email now; WhatsApp/SMS later)? | **T1** | |
| C-OP-8 | Who assigns a physiotherapist to a confirmed booking, and how quickly? | T2 | |

## 5. Rehabilitation domains and conditions

The brief lists the conditions below. They are reproduced **exactly as supplied**. Final display names, categorisation and copy require confirmation.

### 5.1 Orthopedic rehabilitation (as supplied)

Post-fracture recovery · Postnatal rehabilitation · Upper back pain · Lower back pain · Cervical radiculopathy · Migraine · Osteoarthritis · Knee pain · Joint pain · Pre- and post-ACL rehabilitation · Pre- and post-total hip replacement rehabilitation · Pre- and post-total knee replacement rehabilitation · Tennis elbow · Wrist pain · and other orthopedic and musculoskeletal conditions.

### 5.2 Neurological rehabilitation (as supplied)

Stroke rehabilitation · Parkinson's disease · Ataxia · Multiple sclerosis · Spinal cord injury · Traumatic brain injury · Cerebral palsy · Guillain-Barré syndrome (GBS) · Peripheral nerve injury · Balance and mobility rehabilitation.

### 5.3 Respiratory & cardiopulmonary rehabilitation (as supplied)

Post-ventilator rehabilitation · COPD rehabilitation.

### 5.4 Categorisation questions

| ID | Question | Tier | Answer |
|---|---|---|---|
| C-CD-1 | **Migraine** is listed under orthopedic. Should the site present it as "neck-related headache / migraine" under the neck region, or elsewhere? | **T1** | |
| C-CD-2 | **Postnatal rehabilitation** is listed under orthopedic. Should it appear under a "Pelvis & core" body region, as women's health, or both? | **T1** | |
| C-CD-3 | **Shoulder conditions** (e.g. frozen shoulder, rotator cuff) are not in the brief. Does CORE treat them? Which ones may be named? | **T1** | |
| C-CD-4 | **Cardiovascular rehabilitation:** what exactly is offered beyond post-ventilator and COPD rehab (e.g. post-cardiac-surgery rehab)? Nothing more will be listed until answered. | **T1** | |
| C-CD-5 | **Pediatric / geriatric:** cerebral palsy implies children are treated. Confirm age groups served. Is there a geriatric programme to name? | T2 | |
| C-CD-6 | **Recommended service per condition.** For each condition: is home physiotherapy, online consultation, or either appropriate as a first step? (The Condition Finder shows this.) Proposed defaults are in [PRE_IMPLEMENTATION_REVIEW.md](PRE_IMPLEMENTATION_REVIEW.md) §5.2. | **T1** | |
| C-CD-7 | Which ~12 conditions should get full pages at launch (highest patient demand)? Proposed list: lower back pain, cervical radiculopathy, knee osteoarthritis, total knee replacement rehab, ACL rehab, total hip replacement rehab, post-fracture recovery, stroke rehabilitation, Parkinson's disease, balance & mobility, COPD rehabilitation, post-ventilator rehabilitation. | T2 | |

### 5.5 Per-condition content (for each condition page)

For each launch condition, CORE's clinical reviewer supplies or approves:

| Field | Notes |
|---|---|
| Patient-friendly name and common synonyms | e.g. "Total knee replacement (TKR)" |
| Who typically needs this rehabilitation | No diagnosis claims |
| What a CORE assessment looks at | Process, not promises |
| What treatment may involve | General approach; no guaranteed outcomes |
| When to seek urgent medical care instead | Safety section, required |
| Typical questions patients ask (2–4 FAQs) | Answers reviewed |
| Recommended first step (home / online) | C-CD-6 |
| Reviewer name and review date | C-CL-4 |

## 6. Treatment philosophy and process

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-PH-1 | CORE's treatment approach in the clinician's own words (assessment-led? goal-based? family involvement?) | T2 | |
| C-PH-2 | Confirm the care process used on the site: **Assessment → Treatment Plan → Guided Rehabilitation → Progress review → Maintenance**. Is this accurate? What happens at each step? | **T2** | |
| C-PH-3 | How progress is reviewed and communicated to patients and families | T2 | |
| C-PH-4 | Does CORE coordinate with the patient's surgeon or doctor? (Only state this if true.) | T3 | |

## 7. Trust content

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-TR-1 | Patient testimonials **with written consent** (name or initials, area, condition category). Consent form provided by CORE. | T3 | |
| C-TR-2 | Google rating and review count, **only if** a live Google Business Profile exists (not hard-coded; updated periodically) | T3 | |
| C-TR-3 | Any verifiable numbers CORE wants to publish (years operating, sessions delivered), with how each was counted | T3 | |
| C-TR-4 | Before/after material: **not planned.** Only reconsider if CORE supplies ethically obtained, consented, non-identifying material **and** legal review approves it | T3 | |
| C-TR-5 | Partner hospitals or referring doctors, **only with** written permission to name them | T3 | |

## 8. FAQs

CORE confirms or corrects the answer to each question. Answers are never assumed.

| ID | Question | Tier | Answer |
|---|---|---|---|
| C-FQ-1 | How does a home physiotherapy visit work? | T2 | |
| C-FQ-2 | How does an online consultation work? (C-SV-1) | T2 | |
| C-FQ-3 | Which areas do you cover? (C-SA-1) | T2 | |
| C-FQ-4 | How much does a session cost and why does it vary? ([BUSINESS_RULES.md](BUSINESS_RULES.md) P-2a) | T2 | |
| C-FQ-5 | How many sessions will I need? (General answer only; no promises) | T2 | |
| C-FQ-6 | Can I cancel or reschedule? ([BUSINESS_RULES.md](BUSINESS_RULES.md) P-4) | T2 | |
| C-FQ-7 | Which payment methods are accepted? (P-3.3) | T2 | |
| C-FQ-8 | Do I need a doctor's referral? | T2 | |
| C-FQ-9 | Can I choose a male or female physiotherapist? (C-CL-9) | T2 | |
| C-FQ-10 | Is my information kept private? | T2 | |
| C-FQ-11 | Do you provide receipts or invoices for reimbursement or insurance? | T3 | |
| C-FQ-12 | What should I do in a medical emergency? (Answer: call 112 or go to the nearest emergency department. CORE is not an emergency service.) | **T2** | |

## 9. Legal, compliance and payments

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-LG-1 | **Registered legal entity name** and type (proprietorship / LLP / Pvt Ltd) | **T1** | |
| C-LG-2 | **GSTIN** (if registered) and the accountant's guidance on the GST treatment of services | **T1** | |
| C-LG-3 | **Razorpay account:** exists? KYC complete? Who owns it? | **T1** | |
| C-LG-4 | Business bank account for settlements (for Razorpay KYC; never published) | T2 | |
| C-LG-5 | **Cancellation & Refund policy** ([BUSINESS_RULES.md](BUSINESS_RULES.md) P-4) | **T2** (blocks live payments) | |
| C-LG-6 | Privacy Policy and Terms: will CORE's lawyer draft them, or approve drafts? | **T2** | |
| C-LG-7 | Medical disclaimer wording approval | **T2** | |
| C-LG-8 | Data retention period for booking and health information | T2 | |
| C-LG-9 | Grievance / data-protection contact person (name, email) for the privacy notice | T2 | |
| C-LG-10 | Testimonial consent form | T3 | |

## 10. Online presence

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-SO-1 | Social media links (Instagram, Facebook, YouTube, LinkedIn) | T3 | |
| C-SO-2 | Existing website or domain to redirect | T2 | |
| C-SO-3 | Analytics preference and ownership (who holds the account) | T2 | |
| C-SO-4 | Google Ads or other campaigns planned? (Affects conversion tracking consent) | T3 | |

## 11. Language

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-LN-1 | Is Hindi (or another language) required? At launch or later? | T3 (architecture is ready for it) | |

## 12. Future physiotherapist module

All enrollment, revenue-share and payout questions are in [BUSINESS_RULES.md](BUSINESS_RULES.md) §4. They are **not** part of the patient website and are **T3** for this project.

| ID | Item | Tier | Answer |
|---|---|---|---|
| C-JN-1 | Does CORE want a "Join CORE as a Physiotherapist" page at all? | T3 | |
| C-JN-2 | Answers to [BUSINESS_RULES.md](BUSINESS_RULES.md) §4 PR-1 … PR-4 | T3 | |

---

## 13. Summary: T1 items (needed before the affected development steps)

| ID | Short name | Blocks roadmap step |
|---|---|---|
| C-BR-1, C-BR-2, C-BR-6 | Logo, colours, public name | 2 (tokens can start provisionally; final swap before 20) |
| C-BR-7 | Domain | 20 |
| C-CL-8, C-CL-11 | "Dr." prefix guidance; founder-led vs team-led | 5, 7 |
| C-CO-1, C-SA-1, C-SA-2, C-SA-3 | Clinic existence, service area, zones, SEO city | 4, 10 |
| C-SV-1, C-SV-8 | Online delivery channel, booking notice | 10, 13 |
| C-OP-1 … C-OP-5, C-OP-7 | Availability model | 10 |
| C-CD-1 … C-CD-4, C-CD-6 | Condition categorisation and recommendations | 6 |
| C-LG-1, C-LG-2, C-LG-3 | Legal entity, GST, Razorpay KYC | 12 (live), 20 |
| P-2a, P-4 in BUSINESS_RULES | Home price matrix, cancellation policy | 12 (live), 20 |
