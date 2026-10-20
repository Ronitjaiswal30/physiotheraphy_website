import Link from "next/link";

import { Wordmark } from "@/components/brand/Wordmark";
import { MotionToggle } from "@/components/motion/MotionToggle";
import { FOOTER_NAV } from "@/content/navigation";
import { SITE, telHref, whatsappHref } from "@/content/site";

import { Container } from "./Container";

/** Footer: navigation, contact (only when CORE has supplied it), legal links, the emergency notice and the reduce-motion switch. */
export function SiteFooter() {
  const phone = telHref(SITE.phone);
  const whatsapp = whatsappHref(SITE.whatsapp);
  return (
    <footer className="bg-inverse pb-28 pt-16 text-on-inverse md:pb-12">
      <Container className="flex flex-col gap-12">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div className="flex flex-col gap-4">
            <Wordmark />
            <p className="max-w-sm text-on-inverse-muted">{SITE.fullName}</p>
            {(phone || whatsapp || SITE.email) && (
              <ul className="flex flex-col gap-1 text-sm">
                {phone && (
                  <li>
                    <a className="underline" href={phone}>
                      {SITE.phone}
                    </a>
                  </li>
                )}
                {whatsapp && (
                  <li>
                    <a className="underline" href={whatsapp} rel="noopener noreferrer" target="_blank">
                      WhatsApp
                    </a>
                  </li>
                )}
                {SITE.email && (
                  <li>
                    <a className="underline" href={`mailto:${SITE.email}`}>
                      {SITE.email}
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER_NAV.map((group) => (
              <div key={group.title}>
                <p className="eyebrow text-on-inverse-muted">{group.title}</p>
                <ul className="mt-3 flex flex-col">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-4 border-t border-on-inverse-muted/20 pt-8 text-sm text-on-inverse-muted md:flex-row md:items-start md:justify-between">
          <p role="note" className="max-w-prose">
            <strong className="text-on-inverse">Not for emergencies.</strong> In a medical emergency call{" "}
            <a className="font-semibold text-on-inverse underline" href={`tel:${SITE.emergencyNumber}`}>
              {SITE.emergencyNumber}
            </a>{" "}
            or go to the nearest emergency department. Information on this website is general and is not a diagnosis.
          </p>
          <div className="flex shrink-0 flex-col gap-2 md:items-end">
            <MotionToggle />
            <p>© {new Date().getFullYear()} {SITE.name}</p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
