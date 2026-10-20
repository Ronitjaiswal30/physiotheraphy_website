import { FaqSection, FinalCta, OffersBand } from "@/components/home/ClosingSections";
import { DomainSections } from "@/components/home/DomainSections";
import { FactStrip } from "@/components/home/FactStrip";
import { FinderSection } from "@/components/home/FinderSection";
import { Hero } from "@/components/home/Hero";
import { RecoverySection } from "@/components/home/RecoverySection";
import { CareTeam, PatientJourney, WhyCore } from "@/components/home/TrustSections";
import { WaysToStart } from "@/components/home/WaysToStart";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/content/site";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";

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
      <JsonLd data={organizationSchema(SITE)} />
      <JsonLd data={websiteSchema(SITE)} />
    </>
  );
}
