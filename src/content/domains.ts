import type { RehabDomain } from "@/lib/domain/states";

import { requiresDoctorConfirmation, type Pending } from "./confirmation";

export interface DomainContent {
  slug: RehabDomain;
  name: string;
  /** Finder lens label (docs/PRE_IMPLEMENTATION_REVIEW.md §5). */
  lens: "Body" | "Movement & Balance" | "Breathing";
  /** One conservative sentence describing the domain, derived from the conditions CORE supplied. */
  summary: string;
  /** The visual metaphor (DESIGN_DIRECTION §1.3). */
  rhythm: "joint-arc" | "balance-path" | "breath-wave";
  pending: Pending[];
}

export const DOMAINS: readonly DomainContent[] = [
  {
    slug: "orthopedic",
    name: "Orthopedic Rehabilitation",
    lens: "Body",
    rhythm: "joint-arc",
    summary:
      "Rehabilitation for bones, joints and muscles — including recovery before and after joint surgery or a fracture, and long-standing back, neck and joint pain.",
    pending: [],
  },
  {
    slug: "neurological",
    name: "Neurological Rehabilitation",
    lens: "Movement & Balance",
    rhythm: "balance-path",
    summary: "Rehabilitation focused on movement, balance and coordination for people living with, or recovering from, a neurological condition.",
    pending: [],
  },
  {
    slug: "cardiopulmonary",
    name: "Respiratory & Cardiopulmonary Rehabilitation",
    lens: "Breathing",
    rhythm: "breath-wave",
    summary: "Rehabilitation that supports breathing capacity and control — including after time on a ventilator, and for people living with COPD.",
    pending: [requiresDoctorConfirmation("C-CD-4", "Scope of cardiovascular rehabilitation beyond post-ventilator and COPD.")],
  },
] as const;

export function getDomain(slug: RehabDomain): DomainContent {
  const domain = DOMAINS.find((d) => d.slug === slug);
  if (!domain) throw new Error(`Unknown domain: ${slug}`);
  return domain;
}
