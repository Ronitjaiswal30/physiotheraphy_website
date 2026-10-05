import Link from "next/link";

import { ConditionFinder } from "@/components/finder/ConditionFinder";
import { getFinderData } from "@/components/finder/data";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { DomainDot } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { conditionsByDomain } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Conditions we help with",
  description:
    "Explore the orthopedic, neurological and respiratory conditions CORE provides rehabilitation for, and see how to start — at home or online.",
  path: "/conditions",
});

export default async function ConditionsPage() {
  const data = await getFinderData();
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/conditions", label: "Conditions" },
        ]}
        eyebrow="Conditions"
        title="Conditions we help with."
        lead="Find the rehabilitation related to what you're experiencing. This is a guide to CORE's services, not a diagnosis — a physiotherapist always begins with an assessment."
      />

      <section aria-labelledby="finder-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="finder-title" eyebrow="Condition finder" title="Explore by area, movement or breathing." />
          <ConditionFinder data={data} />
        </Container>
      </section>

      {/* Full server-rendered list: crawlable and usable without JavaScript. */}
      <section aria-labelledby="all-title" className="bg-subtle py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="all-title" eyebrow="A–Z by rehabilitation area" title="Every condition." />
          <div className="grid gap-10 lg:grid-cols-3">
            {DOMAINS.map((d) => (
              <div key={d.slug} className="flex flex-col gap-4">
                <h3 className="flex items-center gap-3 text-xl">
                  <DomainDot domain={d.slug} />
                  <Link href={`/rehabilitation/${d.slug}`} className="underline-offset-4 hover:underline">
                    {d.name}
                  </Link>
                </h3>
                <ul className="flex flex-col divide-y divide-(--color-border-subtle) border-y border-hairline">
                  {[...conditionsByDomain(d.slug)]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((c) => (
                      <li key={c.slug}>
                        <Link href={`/conditions/${c.slug}`} className="flex min-h-12 items-center py-2 underline-offset-4 hover:underline">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
