import { UserRound } from "lucide-react";

import { DrawLine } from "@/components/motion/DrawLine";
import { Container } from "@/components/layout/Container";
import { Reveal } from "@/components/motion/Reveal";
import { DomainDot } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PATIENT_JOURNEY, WHY_CORE } from "@/content/care-process";
import { DOMAINS } from "@/content/domains";
import { TEAM, type TeamMember } from "@/content/team";

/** Why CORE — approved positioning, no superiority claims. */
export function WhyCore() {
  return (
    <section aria-labelledby="why-title" className="bg-subtle py-(--space-section)">
      <Container className="grid gap-12 lg:grid-cols-[1fr_2fr]">
        <SectionHeader id="why-title" eyebrow="05 · Why CORE" title="Care that fits around the person." className="lg:sticky lg:top-28 lg:self-start" />
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {WHY_CORE.map((item, i) => (
            <Reveal key={item.title} as="li" className="flex flex-col gap-2 border-t border-hairline pt-5">
              <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-xl">{item.title}</h3>
              <p className="text-secondary">{item.body}</p>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function TeamCard({ member }: { member: TeamMember }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-hairline bg-card p-6">
      <p className="font-display text-xl">{member.name}</p>
      <p className="text-secondary">{member.qualifications}</p>
      <p className="font-mono text-sm">{member.registration}</p>
      <ul className="flex flex-wrap gap-3 text-sm">
        {member.specialties.map((s) => (
          <li key={s} className="flex items-center gap-2">
            <DomainDot domain={s} /> {DOMAINS.find((d) => d.slug === s)?.name}
          </li>
        ))}
      </ul>
      {member.approach && <p className="text-secondary">“{member.approach}”</p>}
    </li>
  );
}

/**
 * Clinical team — data-driven from src/content/team.ts (confirmed data only).
 * Until CORE supplies verified profiles, an honest "being verified" state is shown:
 * no names, degrees, registrations or photos are invented.
 */
export function CareTeam() {
  return (
    <section aria-labelledby="team-title" className="py-(--space-section)">
      <Container className="flex flex-col gap-10">
        <SectionHeader
          id="team-title"
          eyebrow="06 · Clinical team"
          title="The people behind your care."
          lead="Each physiotherapist's name, qualifications and professional registration are shown here once verified."
        />
        {TEAM.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((m) => (
              <TeamCard key={m.name} member={m} />
            ))}
          </ul>
        ) : (
          <div className="grid gap-6 md:grid-cols-3" data-placeholder="team">
            {DOMAINS.map((d) => (
              <div key={d.slug} className="flex flex-col gap-4 rounded-lg border-[1.5px] border-dashed border-control/40 p-6">
                <span className="flex size-14 items-center justify-center rounded-pill bg-subtle">
                  <UserRound aria-hidden className="size-7 text-secondary" />
                </span>
                <p className="flex items-center gap-2 font-medium">
                  <DomainDot domain={d.slug} /> {d.name}
                </p>
                <p className="text-sm text-secondary">Physiotherapist profile being verified.</p>
              </div>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

/** Patient journey — storytelling about the experience, not a promise of outcomes. */
export function PatientJourney() {
  return (
    <section aria-labelledby="journey-title" className="overflow-hidden bg-tint-line py-(--space-section)">
      <Container className="flex flex-col gap-12">
        <SectionHeader id="journey-title" eyebrow="07 · Your journey" title="From first click to steady progress." />
        <div className="relative">
          <svg viewBox="0 0 1200 20" preserveAspectRatio="none" className="absolute left-0 top-5 hidden h-5 w-full lg:block" aria-hidden focusable="false">
            <DrawLine d="M0 10 L1200 10" stroke="var(--color-line)" strokeWidth={2} strokeDasharray="2 8" duration={1.4} />
          </svg>
          <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
            {PATIENT_JOURNEY.map((step, i) => (
              <Reveal key={step.title} as="li" className="flex flex-col gap-3">
                <span className="flex size-10 items-center justify-center rounded-pill bg-card font-mono text-sm shadow-1">{i + 1}</span>
                <h3 className="text-xl">{step.title}</h3>
                <p className="text-secondary">{step.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
