import { FaqSection, FinalCta, OffersBand } from "@/components/home/ClosingSections";
import { DomainSections } from "@/components/home/DomainSections";
import { FactStrip } from "@/components/home/FactStrip";
import { FinderSection } from "@/components/home/FinderSection";
import { Hero } from "@/components/home/Hero";
import { RecoverySection } from "@/components/home/RecoverySection";
import { CareTeam, PatientJourney, WhyCore } from "@/components/home/TrustSections";
import { WaysToStart } from "@/components/home/WaysToStart";
import { JsonLd } from "@/components/seo/JsonLd";
import { DOMAINS } from "@/content/domains";
import { SITE } from "@/content/site";

/**
 * Landing page — "The Recovery Line" narrative (WEBSITE_IMPLEMENTATION_PLAN §9):
 * who/what → facts → find your concern → rehabilitation → care process → ways to
 * start → why → people → journey → offers (ACTIVE only) → questions → book.
 * Server-rendered; prices come from the cached pricing source.
 */
export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FactStrip />
      <FinderSection />
      <DomainSections />
      <RecoverySection />
      <WaysToStart />
      <WhyCore />
      <CareTeam />
      <PatientJourney />
      <OffersBand />
      <FaqSection />
      <FinalCta />
      {/* Organisation data limited to verified facts — no address, phone or ratings until supplied. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Physiotherapy",
          name: SITE.name,
          alternateName: SITE.fullName,
          url: process.env.NEXT_PUBLIC_SITE_URL,
          knowsAbout: DOMAINS.map((d) => d.name),
        }}
      />
    </>
  );
}
