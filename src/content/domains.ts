import type { RehabDomain } from "@/lib/domain/states";

import { requiresDoctorConfirmation, type Pending } from "./confirmation";

export interface DomainContent {
  slug: RehabDomain;
  name: string;
  /** Finder lens label (docs/PRE_IMPLEMENTATION_REVIEW.md §5). */
  lens: "Body" | "Movement & Balance" | "Breathing";
  pending: Pending[];
}

export const DOMAINS: readonly DomainContent[] = [
  { slug: "orthopedic", name: "Orthopedic Rehabilitation", lens: "Body", pending: [] },
  { slug: "neurological", name: "Neurological Rehabilitation", lens: "Movement & Balance", pending: [] },
  {
    slug: "cardiopulmonary",
    name: "Respiratory & Cardiopulmonary Rehabilitation",
    lens: "Breathing",
    pending: [requiresDoctorConfirmation("C-CD-4", "Scope of cardiovascular rehabilitation beyond post-ventilator and COPD.")],
  },
] as const;

export function getDomain(slug: RehabDomain): DomainContent {
  const domain = DOMAINS.find((d) => d.slug === slug);
  if (!domain) throw new Error(`Unknown domain: ${slug}`);
  return domain;
}
