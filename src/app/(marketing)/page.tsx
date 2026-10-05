import { DomainSections } from "@/components/home/DomainSections";
import { FactStrip } from "@/components/home/FactStrip";
import { FinderSection } from "@/components/home/FinderSection";
import { Hero } from "@/components/home/Hero";

/**
 * Landing page — "The Recovery Line" narrative (WEBSITE_IMPLEMENTATION_PLAN §9).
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
    </>
  );
}
