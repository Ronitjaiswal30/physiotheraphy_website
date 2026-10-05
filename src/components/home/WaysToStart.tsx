import { Laptop, Home } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { Price } from "@/components/pricing/Price";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SERVICES } from "@/content/services";

import { PincodeCheck } from "./PincodeCheck";

/**
 * Two conversion paths with prices from the pricing source. Home shows a STARTING
 * price only (BUSINESS_RULES P-2) and routes into the existing serviceability flow.
 */
export function WaysToStart() {
  return (
    <section id="ways-to-start" aria-labelledby="ways-title" className="scroll-mt-24 py-(--space-section)">
      <Container className="flex flex-col gap-12">
        <SectionHeader
          id="ways-title"
          eyebrow="04 · Ways to start"
          title="Begin at home, or begin with a conversation."
          lead="Arranging care for a parent or relative? You can book on their behalf."
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <article aria-labelledby="way-online" className="flex flex-col gap-6 rounded-lg border border-hairline bg-card p-6 md:p-8">
            <Laptop aria-hidden className="size-8 text-accent" />
            <div className="flex flex-col gap-2">
              <h3 id="way-online" className="text-2xl">
                {SERVICES.ONLINE.name}
              </h3>
              <p className="font-mono text-3xl">
                <Price service="ONLINE" />
              </p>
              <p className="text-secondary">{SERVICES.ONLINE.summary}</p>
            </div>
            <LinkButton href="/book?service=online" variant="secondary" className="mt-auto self-start">
              Book Online Consultation
            </LinkButton>
          </article>

          <article aria-labelledby="way-home" className="flex flex-col gap-6 rounded-lg border-2 border-line bg-card p-6 md:p-8">
            <Home aria-hidden className="size-8 text-accent" />
            <div className="flex flex-col gap-2">
              <h3 id="way-home" className="text-2xl">
                {SERVICES.HOME.name}
              </h3>
              <p className="font-mono text-3xl">
                <Price service="HOME" />
              </p>
              <p className="text-secondary">
                {SERVICES.HOME.summary} Prices start from the amount shown; the exact price depends on your needs and is confirmed with you before
                your first visit.
              </p>
            </div>
            <PincodeCheck />
            <LinkButton href="/book?service=home" className="mt-auto self-start">
              Book Home Physiotherapy
            </LinkButton>
          </article>
        </div>
      </Container>
    </section>
  );
}
