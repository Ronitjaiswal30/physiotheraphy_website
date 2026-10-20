import { RecoveryLine } from "@/components/brand/RecoveryLine";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { CareTeam, WhyCore } from "@/components/home/TrustSections";
import { JsonLd } from "@/components/seo/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { RECOVERY_STEPS } from "@/content/care-process";
import { DOMAINS } from "@/content/domains";
import { BOOK_CTA } from "@/content/navigation";
import { SITE } from "@/content/site";
import { TEAM } from "@/content/team";
import { pageMetadata } from "@/lib/seo/metadata";
import { personSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "About CORE",
  description: `${SITE.fullName}: physiotherapy and rehabilitation across orthopedic, neurological and respiratory care.`,
  path: "/about",
});

/**
 * About — only verified facts. CORE's founding story and philosophy in its own words
 * are pending (C-BR-5, C-PH-1); the team renders from confirmed data only.
 */
export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/about", label: "About" },
        ]}
        eyebrow={SITE.fullName}
        title={`About ${SITE.name}.`}
        lead={`${SITE.name} — the ${SITE.fullName} — provides physiotherapy and rehabilitation across three areas: ${DOMAINS.map((d) => d.name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}, at home or online.`}
        actions={<LinkButton href={BOOK_CTA.href}>{BOOK_CTA.label}</LinkButton>}
      />
      <WhyCore />
      <section aria-labelledby="approach-title" className="bg-inverse py-(--space-section) text-on-inverse">
        <Container className="flex flex-col gap-12">
          <SectionHeader id="approach-title" inverse eyebrow="Our approach" title="One clear line, from assessment onwards." />
          <RecoveryLine steps={[...RECOVERY_STEPS]} inverse />
        </Container>
      </section>
      <CareTeam />
      {TEAM.map((m) => (
        <JsonLd key={m.name} data={personSchema(m)} />
      ))}
    </>
  );
}
