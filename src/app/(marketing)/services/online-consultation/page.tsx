import { FaqList } from "@/components/content/FaqList";
import { Steps } from "@/components/content/Steps";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { Price } from "@/components/pricing/Price";
import { BreathWave } from "@/components/brand/Rhythms";
import { JsonLd } from "@/components/seo/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FAQ } from "@/content/faq";
import { SERVICES } from "@/content/services";
import { getPublicPricing } from "@/lib/pricing/public";
import { pageMetadata } from "@/lib/seo/metadata";
import { serviceSchema } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Online consultation",
  description: "Talk to a CORE physiotherapist online — a simple first step if you're not sure what you need.",
  path: SERVICES.ONLINE.path,
});

export default async function OnlineConsultationPage() {
  const { checkoutEnabled, activePrices } = await getPublicPricing();
  // The steps describe the flow that is actually available in this environment.
  const steps = checkoutEnabled.ONLINE
    ? [
        { title: "Choose a time", body: "Pick a date and an available time." },
        { title: "Your details", body: "Tell us who the consultation is for and how to reach you." },
        { title: "Review and pay", body: "Check the details and pay securely to confirm." },
        { title: "Consultation", body: "CORE confirms with you how the consultation will take place." },
      ]
    : [
        { title: "Tell us what you need", body: "Choose what you'd like help with — or that you're not sure yet." },
        { title: "Leave your details", body: "Tell us who the consultation is for and how to reach you." },
        { title: "We call you back", body: "The CORE team arranges a time with you." },
        { title: "Consultation", body: "CORE confirms with you how the consultation will take place." },
      ];

  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: SERVICES.ONLINE.path, label: SERVICES.ONLINE.name },
        ]}
        eyebrow="Online"
        title="Talk to a physiotherapist online."
        lead={
          <p>
            Not sure what you need? An online consultation (<Price service="ONLINE" />) lets you talk your situation through with a CORE
            physiotherapist before deciding on next steps.
          </p>
        }
        actions={<LinkButton href="/book?service=online">Book Online Consultation</LinkButton>}
        visual={<BreathWave />}
      />

      <section aria-labelledby="how-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="how-title" eyebrow="How it works" title="Four simple steps." />
          <Steps steps={steps} />
        </Container>
      </section>

      <section aria-labelledby="faq-title" className="bg-subtle py-(--space-section)">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <SectionHeader id="faq-title" eyebrow="Questions" title="About online consultations." />
          <FaqList items={FAQ.filter((f) => ["online-cost", "unsure", "family", "emergency"].includes(f.id))} />
        </Container>
      </section>
      <JsonLd data={serviceSchema(SERVICES.ONLINE, activePrices.ONLINE ?? null)} />
    </>
  );
}
