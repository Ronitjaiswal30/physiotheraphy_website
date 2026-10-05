import Link from "next/link";

import { getFinderData } from "@/components/finder/data";
import { ConditionFinder } from "@/components/finder/ConditionFinder";
import { Container } from "@/components/layout/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";

/** Homepage section wrapping the 2D Condition Finder (server: data; client: interaction). */
export async function FinderSection() {
  const data = await getFinderData();
  return (
    <section id="condition-finder" aria-labelledby="finder-title" className="scroll-mt-24 py-(--space-section)">
      <Container className="flex flex-col gap-10">
        <SectionHeader
          id="finder-title"
          eyebrow="01 · Condition finder"
          title="Start with what you're feeling."
          lead={
            <>
              Choose an area of the body, or explore movement and breathing, to see related rehabilitation and how to begin.
              This is a guide, not a diagnosis — or{" "}
              <Link href="/conditions" className="font-semibold text-primary underline underline-offset-4">
                browse every condition
              </Link>
              .
            </>
          }
        />
        <ConditionFinder data={data} />
      </Container>
    </section>
  );
}
