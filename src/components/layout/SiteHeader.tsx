import Link from "next/link";

import { SITE, telHref } from "@/content/site";

import { LinkButton } from "../ui/Button";
import { Container } from "./Container";

/**
 * Header shell. Primary nav links are added as their pages are built
 * (roadmap Step 7); only implemented routes are linked.
 */
export function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const phone = telHref(SITE.phone);
  return (
    <header className="border-b border-hairline bg-page">
      <Container className="flex min-h-16 items-center justify-between gap-4">
        <Link href="/" className="font-display text-2xl font-medium tracking-tight" aria-label={`${SITE.name} home`}>
          {SITE.name}
        </Link>
        {minimal ? (
          <p className="text-sm text-secondary">
            Need help?{" "}
            {phone ? (
              <a className="font-semibold text-action-secondary underline" href={phone}>
                Call {SITE.name}
              </a>
            ) : (
              <span>Contact details coming soon</span>
            )}
          </p>
        ) : (
          <nav aria-label="Primary" className="flex items-center gap-3">
            {phone && (
              <a href={phone} className="hidden font-semibold text-action-secondary underline-offset-4 hover:underline md:inline">
                {SITE.phone}
              </a>
            )}
            <LinkButton href="/book" className="hidden md:inline-flex">
              Book
            </LinkButton>
          </nav>
        )}
      </Container>
    </header>
  );
}
