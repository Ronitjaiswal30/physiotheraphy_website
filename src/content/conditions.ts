import type { RehabDomain, ServiceType } from "@/lib/domain/states";

import { requiresDoctorConfirmation, type Pending } from "./confirmation";
import type { RegionId } from "./regions";

/**
 * Condition registry — the single typed source for condition metadata
 * (slug, display name, domain, atlas regions, recommended first step).
 * Long-form page bodies will live in MDX keyed by `slug` (roadmap Step 7).
 *
 * Names are exactly the conditions supplied by CORE (CONTENT_REQUIREMENTS §5).
 * `recommendedServices` are PROPOSED defaults from PRE_IMPLEMENTATION_REVIEW §5.2
 * and all carry the C-CD-6 confirmation marker. `published` stays false until a
 * clinician-reviewed page exists (publish gate, TECHNICAL_ARCHITECTURE §7).
 */
export interface ConditionContent {
  slug: string;
  name: string;
  domain: RehabDomain;
  /** Body Atlas regions. Neurological and cardiopulmonary conditions are never mapped to anatomy. */
  regions: RegionId[];
  /** Ordered: first entry is the primary recommendation. */
  recommendedServices: ServiceType[];
  published: boolean;
  pending: Pending[];
}

const recommendationPending = requiresDoctorConfirmation(
  "C-CD-6",
  "Recommended first step (home / online) is a proposed default.",
);

const homeFirst: ServiceType[] = ["HOME", "ONLINE"];
const onlineFirst: ServiceType[] = ["ONLINE", "HOME"];

function condition(
  slug: string,
  name: string,
  domain: RehabDomain,
  regions: RegionId[],
  recommendedServices: ServiceType[],
  extraPending: Pending[] = [],
): ConditionContent {
  return { slug, name, domain, regions, recommendedServices, published: false, pending: [recommendationPending, ...extraPending] };
}

export const CONDITIONS: readonly ConditionContent[] = [
  // ── Orthopedic ─────────────────────────────────────────────────────────────
  condition("post-fracture-recovery", "Post-fracture recovery", "orthopedic", [], onlineFirst),
  condition("postnatal-rehabilitation", "Postnatal rehabilitation", "orthopedic", ["pelvis-core"], homeFirst, [
    requiresDoctorConfirmation("C-CD-2", "Categorisation under orthopedic / Pelvis & core region."),
  ]),
  condition("upper-back-pain", "Upper back pain", "orthopedic", ["upper-back"], homeFirst),
  condition("lower-back-pain", "Lower back pain", "orthopedic", ["lower-back"], homeFirst),
  condition("cervical-radiculopathy", "Cervical radiculopathy", "orthopedic", ["neck"], homeFirst),
  condition("migraine", "Migraine", "orthopedic", ["neck"], homeFirst, [
    requiresDoctorConfirmation("C-CD-1", "Presentation as neck-related headache under the Neck region."),
  ]),
  condition("osteoarthritis", "Osteoarthritis", "orthopedic", ["hip", "knee"], homeFirst),
  condition("knee-pain", "Knee pain", "orthopedic", ["knee"], homeFirst),
  condition("joint-pain", "Joint pain", "orthopedic", ["shoulder", "hip"], onlineFirst, [
    requiresDoctorConfirmation("C-CD-3", "Shoulder-specific conditions have not been supplied."),
  ]),
  condition("acl-rehabilitation", "Pre- and post-ACL rehabilitation", "orthopedic", ["knee"], homeFirst),
  condition(
    "total-hip-replacement-rehabilitation",
    "Pre- and post-total hip replacement rehabilitation",
    "orthopedic",
    ["hip"],
    homeFirst,
  ),
  condition(
    "total-knee-replacement-rehabilitation",
    "Pre- and post-total knee replacement rehabilitation",
    "orthopedic",
    ["knee"],
    homeFirst,
  ),
  condition("tennis-elbow", "Tennis elbow", "orthopedic", ["elbow"], homeFirst),
  condition("wrist-pain", "Wrist pain", "orthopedic", ["wrist"], homeFirst),
  condition(
    "other-musculoskeletal-conditions",
    "Other orthopedic and musculoskeletal conditions",
    "orthopedic",
    [],
    onlineFirst,
  ),

  // ── Neurological (Movement & Balance lens; no body mapping) ────────────────
  condition("stroke-rehabilitation", "Stroke rehabilitation", "neurological", [], homeFirst),
  condition("parkinsons-disease", "Parkinson's disease", "neurological", [], homeFirst),
  condition("ataxia", "Ataxia", "neurological", [], homeFirst),
  condition("multiple-sclerosis", "Multiple sclerosis", "neurological", [], homeFirst),
  condition("spinal-cord-injury", "Spinal cord injury", "neurological", [], homeFirst),
  condition("traumatic-brain-injury", "Traumatic brain injury", "neurological", [], homeFirst),
  condition("cerebral-palsy", "Cerebral palsy", "neurological", [], homeFirst, [
    requiresDoctorConfirmation("C-CD-5", "Age groups served."),
  ]),
  condition("guillain-barre-syndrome", "Guillain-Barré syndrome (GBS)", "neurological", [], homeFirst),
  condition("peripheral-nerve-injury", "Peripheral nerve injury", "neurological", [], homeFirst),
  condition("balance-and-mobility-rehabilitation", "Balance and mobility rehabilitation", "neurological", [], homeFirst),

  // ── Respiratory & cardiopulmonary (Breathing lens) ─────────────────────────
  condition("post-ventilator-rehabilitation", "Post-ventilator rehabilitation", "cardiopulmonary", [], homeFirst),
  condition("copd-rehabilitation", "COPD rehabilitation", "cardiopulmonary", [], homeFirst),
] as const;

const bySlug = new Map(CONDITIONS.map((c) => [c.slug, c]));

export function getCondition(slug: string): ConditionContent | undefined {
  return bySlug.get(slug);
}

export function isKnownCondition(slug: string): boolean {
  return bySlug.has(slug);
}

export function conditionsByDomain(domain: RehabDomain): ConditionContent[] {
  return CONDITIONS.filter((c) => c.domain === domain);
}
