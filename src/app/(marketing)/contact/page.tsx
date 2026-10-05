import { Laptop, Home, PhoneCall } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { LinkButton } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SITE, telHref, whatsappHref } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Contact",
  description: `How to reach ${SITE.name} — book a consultation, arrange home physiotherapy or request a call-back.`,
  path: "/contact",
});

/**
 * Contact — renders phone / WhatsApp / email / address / hours ONLY when CORE has
 * supplied them (src/content/site.ts). No placeholder numbers or addresses ever ship.
 */
export default function ContactPage() {
  const phone = telHref(SITE.phone);
  const whatsapp = whatsappHref(SITE.whatsapp);
  const hasDirect = Boolean(phone || whatsapp || SITE.email || SITE.address);
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/contact", label: "Contact" },
        ]}
        eyebrow="Contact"
        title={`Get in touch with ${SITE.name}.`}
        lead="The quickest way to reach us is to start a booking or request a call-back — the CORE team will get back to you."
      />
      <section aria-labelledby="ways-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="ways-title" eyebrow="Ways to reach us" title="Choose what suits you." />
          <ul className="grid gap-6 md:grid-cols-3">
            <li className="flex flex-col gap-4 rounded-lg border border-hairline bg-card p-6">
              <Home aria-hidden className="size-7 text-accent" />
              <h3 className="text-xl">Home physiotherapy</h3>
              <p className="text-secondary">Check your area and leave your details; the team confirms your visit with you.</p>
              <LinkButton href="/book?service=home" className="mt-auto self-start">
                Book Home Physiotherapy
              </LinkButton>
            </li>
            <li className="flex flex-col gap-4 rounded-lg border border-hairline bg-card p-6">
              <Laptop aria-hidden className="size-7 text-accent" />
              <h3 className="text-xl">Online consultation</h3>
              <p className="text-secondary">Talk your situation through with a physiotherapist.</p>
              <LinkButton href="/book?service=online" variant="secondary" className="mt-auto self-start">
                Book Online Consultation
              </LinkButton>
            </li>
            <li className="flex flex-col gap-4 rounded-lg border border-hairline bg-card p-6">
              <PhoneCall aria-hidden className="size-7 text-accent" />
              <h3 className="text-xl">Direct contact</h3>
              {hasDirect ? (
                <ul className="flex flex-col gap-2">
                  {phone && (
                    <li>
                      <a href={phone} className="font-semibold underline">
                        {SITE.phone}
                      </a>
                    </li>
                  )}
                  {whatsapp && (
                    <li>
                      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                        WhatsApp
                      </a>
                    </li>
                  )}
                  {SITE.email && (
                    <li>
                      <a href={`mailto:${SITE.email}`} className="font-semibold underline">
                        {SITE.email}
                      </a>
                    </li>
                  )}
                  {SITE.address && <li className="text-secondary">{SITE.address}</li>}
                  {SITE.hours && <li className="text-secondary">{SITE.hours}</li>}
                </ul>
              ) : (
                <p className="text-secondary">Phone, WhatsApp and address details will be published here shortly. Until then, please use a booking option.</p>
              )}
            </li>
          </ul>
          <p role="note" className="measure text-sm text-secondary">
            <strong className="text-primary">Not for emergencies.</strong> In a medical emergency call{" "}
            <a href={`tel:${SITE.emergencyNumber}`} className="font-semibold underline">
              {SITE.emergencyNumber}
            </a>{" "}
            or go to the nearest emergency department.
          </p>
        </Container>
      </section>
    </>
  );
}
