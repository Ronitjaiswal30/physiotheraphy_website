import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Rhythm } from "@/components/brand/Rhythm";
import { Container } from "@/components/layout/Container";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { conditionsByDomain } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { cn } from "@/lib/cn";
import type { RehabDomain } from "@/lib/domain/states";

const TINT: Record<RehabDomain, string> = {
  orthopedic: "bg-tint-ortho",
  neurological: "bg-tint-neuro",
  cardiopulmonary: "bg-tint-cardio",
};

const MAX_CHIPS = 6;

/** The three rehabilitation domains — visually distinct via tint + rhythm; content from the registry. */
export function DomainSections() {
  return (
    <section id="rehabilitation" aria-labelledby="domains-title" className="scroll-mt-24 bg-subtle py-(--space-section)">
      <Container className="flex flex-col gap-12">
        <SectionHeader
          id="domains-title"
          eyebrow="02 · Rehabilitation"
          title="Three kinds of rehabilitation, one careful approach."
          lead="Every domain begins the same way — with an assessment — and is shaped around the person, their goals and their daily life."
        />
        <ul className="grid gap-6 lg:grid-cols-3">
          {DOMAINS.map((d) => {
            const conditions = conditionsByDomain(d.slug);
            const shown = conditions.slice(0, MAX_CHIPS);
            return (
              <Reveal key={d.slug} as="li" className={cn("flex flex-col gap-6 rounded-lg border border-hairline p-6 md:p-8", TINT[d.slug])}>
                <div className="rounded-md bg-card/70 p-4">
                  <Rhythm rhythm={d.rhythm} />
                </div>
                <div className="flex flex-col gap-3">
                  <p className="eyebrow text-secondary">{d.lens}</p>
                  <h3 className="text-2xl">{d.name}</h3>
                  <p className="text-secondary">{d.summary}</p>
                </div>
                <ul className="flex flex-wrap gap-2" aria-label={`Conditions in ${d.name}`}>
                  {shown.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/conditions/${c.slug}`} className="inline-flex min-h-10 items-center rounded-pill bg-card px-3.5 text-sm shadow-1 hover:underline">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                  {conditions.length > shown.length && (
                    <li className="inline-flex min-h-10 items-center px-2 font-mono text-sm text-secondary">+{conditions.length - shown.length} more</li>
                  )}
                </ul>
                <Link href={`/rehabilitation/${d.slug}`} className="mt-auto inline-flex min-h-12 items-center gap-2 font-semibold underline-offset-4 hover:underline">
                  Explore {d.name.toLowerCase()}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
