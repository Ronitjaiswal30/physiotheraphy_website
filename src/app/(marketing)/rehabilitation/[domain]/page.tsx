import Link from "next/link";
import { notFound } from "next/navigation";

import { RecoveryLine } from "@/components/brand/RecoveryLine";
import { Rhythm } from "@/components/brand/Rhythm";
import { FaqList } from "@/components/content/FaqList";
import { WaysToStartInline } from "@/components/content/WaysToStartInline";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { RECOVERY_STEPS } from "@/content/care-process";
import { conditionsByDomain } from "@/content/conditions";
import { DOMAINS, getDomain } from "@/content/domains";
import { FAQ } from "@/content/faq";
import { BOOK_CTA } from "@/content/navigation";
import { REHAB_DOMAINS, type RehabDomain } from "@/lib/domain/states";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams() {
  return DOMAINS.map((d) => ({ domain: d.slug }));
}

const isDomain = (v: string): v is RehabDomain => (REHAB_DOMAINS as readonly string[]).includes(v);

export async function generateMetadata({ params }: { params: Promise<{ domain: string }> }) {
  const slug = (await params).domain;
  if (!isDomain(slug)) return {};
  const d = getDomain(slug);
  return pageMetadata({ title: `${d.name} at home & online`, description: d.summary, path: `/rehabilitation/${d.slug}` });
}

/** Domain hub (IA: domain search intent). Lists every condition in the domain; condition pages hold specifics. */
export default async function RehabilitationPage({ params }: { params: Promise<{ domain: string }> }) {
  const slug = (await params).domain;
  if (!isDomain(slug)) notFound();
  const d = getDomain(slug);
  const conditions = conditionsByDomain(d.slug);

  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: `/rehabilitation/${d.slug}`, label: d.name },
        ]}
        eyebrow={d.lens}
        title={d.name}
        lead={d.summary}
        actions={
          <>
            <LinkButton href={BOOK_CTA.href}>{BOOK_CTA.label}</LinkButton>
            <LinkButton href="#conditions" variant="secondary">
              See conditions
            </LinkButton>
          </>
        }
        visual={<Rhythm rhythm={d.rhythm} />}
      />

      <section id="conditions" aria-labelledby="conditions-title" className="scroll-mt-24 py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader
            id="conditions-title"
            eyebrow="Conditions"
            title="Conditions in this area of rehabilitation."
            lead={d.slug === "orthopedic" ? "And other orthopedic and musculoskeletal conditions — if yours isn't listed, an online consultation is a good place to ask." : undefined}
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {conditions.map((c) => (
              <li key={c.slug}>
                <Link href={`/conditions/${c.slug}`} className="card-hover flex min-h-16 items-center justify-between gap-3 rounded-md border border-hairline bg-card px-5 py-3">
                  {c.name}
                  <span aria-hidden className="font-mono text-accent">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="process-title" className="bg-inverse py-(--space-section) text-on-inverse">
        <Container className="flex flex-col gap-12">
          <SectionHeader id="process-title" inverse eyebrow="The Recovery Line" title="How rehabilitation is organised." />
          <RecoveryLine steps={[...RECOVERY_STEPS]} inverse />
        </Container>
      </section>

      <section aria-labelledby="start-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="start-title" eyebrow="Ways to start" title="At home, or online first." />
          <WaysToStartInline />
        </Container>
      </section>

      <section aria-labelledby="faq-title" className="bg-subtle py-(--space-section)">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <SectionHeader id="faq-title" eyebrow="Questions" title="Common questions." />
          <FaqList items={FAQ.filter((f) => ["home-cost", "online-cost", "family", "unsure"].includes(f.id))} />
        </Container>
      </section>
    </>
  );
}
