import Link from "next/link";

import { FaqList } from "@/components/content/FaqList";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FAQ } from "@/content/faq";
import { BOOK_CTA } from "@/content/navigation";
import { SITE, telHref, whatsappHref } from "@/content/site";
import { getPublicPricing } from "@/lib/pricing/public";

/**
 * Offers — reusable, renders ONLY offers whose status is ACTIVE in the pricing
 * source. Today every offer is DRAFT (BUSINESS_RULES §3), so this renders nothing.
 */
export async function OffersBand() {
  const { activeOffers } = await getPublicPricing();
  if (activeOffers.length === 0) return null;
  return (
    <section aria-labelledby="offers-title" className="py-(--space-section)">
      <Container className="flex flex-col gap-8">
        <SectionHeader id="offers-title" eyebrow="Offers" title="Current offers" />
        <ul className="grid gap-4 md:grid-cols-3">
          {activeOffers.map((o) => (
            <li key={o.id} className="rounded-lg border border-hairline bg-card p-6">
              <p className="font-display text-xl">{o.name}</p>
            </li>
          ))}
        </ul>
        <Link href="/pricing" className="font-semibold underline">
          See pricing and terms
        </Link>
      </Container>
    </section>
  );
}

export function FaqSection({ limit = 6 }: { limit?: number }) {
  return (
    <section aria-labelledby="faq-title" className="py-(--space-section)">
      <Container className="grid gap-10 lg:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-4">
          <SectionHeader id="faq-title" eyebrow="08 · Questions" title="Good questions to ask." />
          <Link href="/faq" className="inline-flex min-h-12 items-center font-semibold underline underline-offset-4">
            All questions
          </Link>
        </div>
        <FaqList items={FAQ.slice(0, limit)} />
      </Container>
    </section>
  );
}

/** Final CTA — calm. Contact options appear only once CORE supplies real numbers. */
export function FinalCta() {
  const phone = telHref(SITE.phone);
  const whatsapp = whatsappHref(SITE.whatsapp);
  return (
    <section aria-labelledby="cta-title" className="pb-(--space-section)">
      <Container>
        <div className="bg-study-grid relative overflow-hidden rounded-lg border border-hairline bg-subtle px-6 py-14 md:px-14 md:py-20">
          <div className="flex max-w-2xl flex-col gap-6">
            <h2 id="cta-title" className="text-4xl">
              Ready when you are.
            </h2>
            <p className="text-lg text-secondary">Book a consultation, or arrange physiotherapy at home — for yourself or someone you care for.</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <LinkButton href={BOOK_CTA.href}>{BOOK_CTA.label}</LinkButton>
              <LinkButton href="/book?service=home" variant="secondary">
                Book Home Physiotherapy
              </LinkButton>
            </div>
            {(phone || whatsapp) && (
              <p className="flex flex-wrap gap-6 text-sm">
                {phone && (
                  <a className="font-semibold underline" href={phone}>
                    Call {SITE.phone}
                  </a>
                )}
                {whatsapp && (
                  <a className="font-semibold underline" href={whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp {SITE.name}
                  </a>
                )}
              </p>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
