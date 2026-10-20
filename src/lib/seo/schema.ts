/**
 * schema.org JSON-LD builders (WEBSITE_IMPLEMENTATION_PLAN §19, BUILD_ROADMAP Step 16).
 * Pure functions: only verified facts are emitted — no address, phone, area served,
 * ratings or prices unless CORE has supplied/activated them.
 *
 * Never used: `Physician` (physiotherapists are not physicians) and review/rating
 * markup (enforced by tests/unit/seo.test.ts).
 */
import type { ConditionContent } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import type { ServiceContent } from "@/content/services";
import type { SiteContent } from "@/content/site";
import type { TeamMember } from "@/content/team";

export type JsonLdObject = Record<string, unknown>;

const CONTEXT = "https://schema.org";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

const orgId = (base: string) => `${base}/#organization`;

/**
 * CORE as `Physiotherapy` (a MedicalBusiness subtype). `MedicalClinic` is added only
 * when a physical clinic address exists (C-CO-1); contact details only when supplied.
 */
export function organizationSchema(site: SiteContent, base = siteUrl()): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": site.address ? ["Physiotherapy", "MedicalClinic"] : "Physiotherapy",
    "@id": orgId(base),
    name: site.name,
    alternateName: site.fullName,
    url: base,
    knowsAbout: DOMAINS.map((d) => d.name),
    ...(site.phone && { telephone: site.phone }),
    ...(site.email && { email: site.email }),
    ...(site.address && { address: site.address }),
    ...(site.hours && { openingHours: site.hours }),
  };
}

export function websiteSchema(site: SiteContent, base = siteUrl()): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: site.name,
    alternateName: site.fullName,
    url: base,
    inLanguage: "en-IN",
    publisher: { "@id": orgId(base) },
  };
}

export function breadcrumbSchema(items: { href: string; label: string }[], base = siteUrl()): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: `${base}${c.href}` })),
  };
}

export function faqSchema(items: { question: string; answer: string }[]): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
}

/**
 * A patient service. `activePrice` is passed only when the service's price rule is
 * ACTIVE (live and bookable); CONFIRMED / DRAFT prices never become an `Offer`.
 */
export function serviceSchema(service: ServiceContent, activePrice: { amountPaise: number } | null, base = siteUrl()): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Service",
    name: service.name,
    serviceType: "PhysicalTherapy",
    description: service.summary,
    url: `${base}${service.path}`,
    provider: { "@id": orgId(base) },
    ...(activePrice && {
      offers: {
        "@type": "Offer",
        price: (activePrice.amountPaise / 100).toFixed(2),
        priceCurrency: "INR",
        url: `${base}/book?service=${service.param}`,
        availability: "https://schema.org/InStock",
      },
    }),
  };
}

/**
 * Condition page — only for PUBLISHED (clinician-reviewed) conditions. Unpublished
 * pages are noindex and get no medical markup. `review` comes with the reviewed copy.
 */
export function conditionPageSchema(
  condition: Pick<ConditionContent, "slug" | "name" | "published">,
  review: { reviewer: string; lastReviewed: string } | null,
  base = siteUrl(),
): JsonLdObject | null {
  if (!condition.published) return null;
  return {
    "@context": CONTEXT,
    "@type": "MedicalWebPage",
    url: `${base}/conditions/${condition.slug}`,
    name: condition.name,
    about: { "@type": "MedicalCondition", name: condition.name },
    publisher: { "@id": orgId(base) },
    ...(review && { lastReviewed: review.lastReviewed, reviewedBy: { "@type": "Person", name: review.reviewer } }),
  };
}

/** A verified clinical team member (CONTENT_REQUIREMENTS §2) with their credentials. */
export function personSchema(member: TeamMember, base = siteUrl()): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Person",
    name: member.name,
    jobTitle: "Physiotherapist",
    worksFor: { "@id": orgId(base) },
    knowsAbout: member.specialties.map((s) => DOMAINS.find((d) => d.slug === s)?.name ?? s),
    hasCredential: [
      { "@type": "EducationalOccupationalCredential", credentialCategory: "degree", name: member.qualifications },
      { "@type": "EducationalOccupationalCredential", credentialCategory: "license", name: member.registration },
    ],
  };
}
