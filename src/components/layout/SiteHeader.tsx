import Link from "next/link";

import { Wordmark } from "@/components/brand/Wordmark";
import { BOOK_CTA, PRIMARY_NAV } from "@/content/navigation";
import { SITE, telHref } from "@/content/site";

import { LinkButton } from "../ui/Button";
import { Container } from "./Container";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";

/**
 * Site header. Desktop: wordmark · primary nav · Book Consultation.
 * Mobile: wordmark · menu (the bottom action bar carries booking).
 * `minimal` is the calm booking-flow variant with only a help link.
 */
export function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const phone = telHref(SITE.phone);
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-page/95 backdrop-blur-sm">
      <Container className="flex min-h-16 items-center justify-between gap-6">
        <Link href="/" aria-label={`${SITE.name} home`} className="shrink-0">
          <Wordmark />
        </Link>
        {minimal ? (
          <p className="text-sm text-secondary">
            Need help?{" "}
            {phone ? (
              <a className="font-semibold text-action-secondary underline" href={phone}>
                Call {SITE.name}
              </a>
            ) : (
              <Link className="font-semibold text-action-secondary underline" href="/contact">
                Contact {SITE.name}
              </Link>
            )}
          </p>
        ) : (
          <>
            <nav aria-label="Primary" className="hidden flex-1 justify-center lg:flex">
              <NavLinks items={PRIMARY_NAV} className="flex items-center gap-6 text-sm font-medium xl:gap-8" />
            </nav>
            <div className="hidden items-center gap-4 md:flex">
              {phone && (
                <a href={phone} className="font-mono text-sm underline-offset-4 hover:underline">
                  {SITE.phone}
                </a>
              )}
              <LinkButton href={BOOK_CTA.href}>{BOOK_CTA.label}</LinkButton>
            </div>
            <MobileMenu />
          </>
        )}
      </Container>
      {/* Tablet (md–lg): nav as a scrollable second row so every link stays reachable without the menu. */}
      {!minimal && (
        <nav aria-label="Primary (tablet)" className="hidden border-t border-hairline md:block lg:hidden">
          <Container>
            <NavLinks items={PRIMARY_NAV} className="flex gap-6 overflow-x-auto text-sm font-medium" />
          </Container>
        </nav>
      )}
    </header>
  );
}
