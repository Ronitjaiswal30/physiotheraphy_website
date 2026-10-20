import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import { RecoveryLine } from "@/components/brand/RecoveryLine";
import { Rhythm } from "@/components/brand/Rhythm";
import { WaysToStartInline } from "@/components/content/WaysToStartInline";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CONDITIONS, conditionsByDomain, getCondition } from "@/content/conditions";
import { getDomain } from "@/content/domains";
import { RECOVERY_STEPS } from "@/content/care-process";
import { REGIONS } from "@/content/regions";
import { SITE } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";
import { conditionPageSchema } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return CONDITIONS.map((c) => ({ slug: c.slug }));
}

/**
 * Condition pages are NOINDEX until `published` is true, i.e. until a CORE clinician has
 * reviewed full page copy (publish gate, TECHNICAL_ARCHITECTURE §7). Until then they give
 * patients navigation and ways to start — no clinical claims, no thin indexed pages.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const condition = getCondition((await params).slug);
  if (!condition) return {};
  const domain = getDomain(condition.domain);
  return pageMetadata({
    title: `${condition.name} — ${domain.name}`,
    description: `Rehabilitation related to ${condition.name} with CORE — physiotherapy at home or an online consultation.`,
    path: `/conditions/${condition.slug}`,
    noindex: !condition.published,
  });
}

export default async function ConditionPage({ params }: { params: Promise<{ slug: string }> }) {
  const condition = getCondition((await params).slug);
  if (!condition) notFound();
  const domain = getDomain(condition.domain);
  const regions = REGIONS.filter((r) => condition.regions.includes(r.id)).map((r) => r.label);
  const related = conditionsByDomain(condition.domain).filter((c) => c.slug !== condition.slug);
  // Medical markup only once the page is clinician-reviewed (published); reviewer details arrive with that copy.
  const schema = conditionPageSchema(condition, null);

  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/conditions", label: "Conditions" },
          { href: `/conditions/${condition.slug}`, label: condition.name },
        ]}
        eyebrow={domain.name}
        title={condition.name}
        lead={
          <>
            <p>
              {SITE.name} provides rehabilitation related to this condition as part of its {domain.name.toLowerCase()}.
              {regions.length > 0 && <> Area of the body: {regions.join(", ").toLowerCase()}.</>}
            </p>
            <p className="mt-3">Every plan begins with an assessment by a physiotherapist — this page is a guide, not a diagnosis.</p>
          </>
        }
        visual={<Rhythm rhythm={domain.rhythm} />}
      />

      <section aria-labelledby="start-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="start-title" eyebrow="Ways to start" title="How to begin." />
          <WaysToStartInline order={condition.recommendedServices} condition={condition.slug} />
        </Container>
      </section>

      <section aria-labelledby="process-title" className="bg-inverse py-(--space-section) text-on-inverse">
        <Container className="flex flex-col gap-12">
          <SectionHeader id="process-title" inverse eyebrow="The Recovery Line" title="What rehabilitation with CORE looks like." />
          <RecoveryLine steps={[...RECOVERY_STEPS]} inverse />
        </Container>
      </section>

      <section aria-labelledby="related-title" className="py-(--space-section)">
        <Container className="grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div className="flex flex-col gap-6">
            <SectionHeader id="related-title" eyebrow={domain.name} title="Related conditions." />
            <ul className="flex flex-wrap gap-2">
              {related.map((c) => (
                <li key={c.slug}>
                  <Link href={`/conditions/${c.slug}`} className="inline-flex min-h-11 items-center rounded-pill border border-hairline bg-card px-4 hover:underline">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/rehabilitation/${domain.slug}`} className="font-semibold underline underline-offset-4">
              About {domain.name.toLowerCase()}
            </Link>
          </div>
          <aside aria-label="Safety" className="flex gap-3 self-start rounded-lg border border-warning bg-card p-5">
            <AlertTriangle aria-hidden className="size-5 shrink-0 text-warning" />
            <p className="text-sm">
              <strong>When to seek urgent care.</strong> If symptoms are severe, sudden or worsening, contact a doctor. In an emergency call{" "}
              <a href={`tel:${SITE.emergencyNumber}`} className="font-semibold underline">
                {SITE.emergencyNumber}
              </a>
              .
            </p>
          </aside>
        </Container>
      </section>
      {schema && <JsonLd data={schema} />}
    </>
  );
}
