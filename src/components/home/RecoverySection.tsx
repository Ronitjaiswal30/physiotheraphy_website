import { RecoveryLine } from "@/components/brand/RecoveryLine";
import { Container } from "@/components/layout/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { RECOVERY_STEPS } from "@/content/care-process";

/** "The Recovery Line" — the care process after booking (a process, not an outcome claim). */
export function RecoverySection() {
  return (
    <section aria-labelledby="recovery-title" className="bg-inverse py-(--space-section) text-on-inverse">
      <Container className="flex flex-col gap-14">
        <SectionHeader
          id="recovery-title"
          inverse
          eyebrow="03 · The Recovery Line"
          title="What happens after you book."
          lead="Rehabilitation follows a clear line — from a careful first assessment to keeping you moving well afterwards."
        />
        <RecoveryLine steps={[...RECOVERY_STEPS]} inverse />
      </Container>
    </section>
  );
}
