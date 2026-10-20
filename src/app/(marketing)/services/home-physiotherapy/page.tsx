import Link from "next/link";

import { MotionStudy } from "@/components/brand/MotionStudy";
import { FaqList } from "@/components/content/FaqList";
import { Steps } from "@/components/content/Steps";
import { PincodeCheck } from "@/components/home/PincodeCheck";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { Price } from "@/components/pricing/Price";
import { JsonLd } from "@/components/seo/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DOMAINS } from "@/content/domains";
import { FAQ } from "@/content/faq";
import { SERVICES } from "@/content/services";
import { getPublicPricing } from "@/lib/pricing/public";
import { pageMetadata } from "@/lib/seo/metadata";
import { serviceSchema } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Home physiotherapy",
  description: "Physiotherapy and rehabilitation in your home with CORE — orthopedic, neurological and respiratory. Check whether we visit your area.",
  path: SERVICES.HOME.path,
});

export default async function HomePhysiotherapyPage() {
  const { checkoutEnabled, activePrices } = await getPublicPricing();
  // Describes the flow that actually exists today (BOOKING_PAYMENT_ARCHITECTURE §13.2):
  // while home prices are unconfirmed, home bookings are confirmed by call-back — no online payment.
  const steps = checkoutEnabled.HOME
    ? [
        { title: "Check your area", body: "Enter your PIN code to see whether a CORE physiotherapist visits you." },
        { title: "Tell us what you need", body: "Choose the area of rehabilitation and a time that suits you." },
        { title: "Review and pay", body: "See the price for your visit before you pay." },
        { title: "First visit", body: "Your physiotherapist begins with an assessment at home." },
      ]
    : [
        { title: "Check your area", body: "Enter your PIN code to see whether a CORE physiotherapist visits you." },
        { title: "Tell us what you need", body: "Choose the area of rehabilitation and leave your details." },
        { title: "We call you back", body: "The CORE team confirms your visit time and its price with you." },
        { title: "First visit", body: "Your physiotherapist begins with an assessment at home." },
      ];

  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: SERVICES.HOME.path, label: SERVICES.HOME.name },
        ]}
        eyebrow="At home"
        title="Physiotherapy in your home."
        lead={
          <p>
            A CORE physiotherapist visits you at home — helpful when travel is difficult, after surgery, or when you&apos;re arranging care for a
            parent. Home visits start <Price service="HOME" /> per session; the exact price depends on your needs and is confirmed with you before
            your first visit.
          </p>
        }
        actions={<LinkButton href="/book?service=home">Book Home Physiotherapy</LinkButton>}
        visual={<MotionStudy className="mx-auto h-auto w-full max-h-72" />}
      />

      <section aria-labelledby="how-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="how-title" eyebrow="How it works" title="Four simple steps." />
          <Steps steps={steps} />
        </Container>
      </section>

      <section aria-labelledby="area-title" className="bg-subtle py-(--space-section)">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <SectionHeader
            id="area-title"
            eyebrow="Service area"
            title="Do we visit you?"
            lead="Service areas are confirmed by CORE. Check your PIN code — if we don't visit yet, you can still request a call-back."
          />
          <div className="rounded-lg border border-hairline bg-card p-6">
            <PincodeCheck />
          </div>
        </Container>
      </section>

      <section aria-labelledby="what-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="what-title" eyebrow="Rehabilitation at home" title="What home physiotherapy covers." />
          <ul className="grid gap-4 md:grid-cols-3">
            {DOMAINS.map((d) => (
              <li key={d.slug}>
                <Link href={`/rehabilitation/${d.slug}`} className="card-hover flex h-full flex-col gap-2 rounded-lg border border-hairline bg-card p-6">
                  <span className="font-display text-xl">{d.name}</span>
                  <span className="text-secondary">{d.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="faq-title" className="bg-subtle py-(--space-section)">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <SectionHeader id="faq-title" eyebrow="Questions" title="About home visits." />
          <FaqList items={FAQ.filter((f) => ["home-cost", "area", "family", "emergency"].includes(f.id))} />
        </Container>
      </section>
      <JsonLd data={serviceSchema(SERVICES.HOME, activePrices.HOME ?? null)} />
    </>
  );
}
