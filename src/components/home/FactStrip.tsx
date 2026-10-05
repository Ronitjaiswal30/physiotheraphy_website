import { Container } from "@/components/layout/Container";
import { Price } from "@/components/pricing/Price";
import { DomainDot } from "@/components/ui/Badge";
import { DOMAINS } from "@/content/domains";
import { SERVICES } from "@/content/services";

/**
 * Verified facts only (PRE_IMPLEMENTATION_REVIEW §4.1): service modes with prices
 * from the pricing source, and the three rehabilitation domains. No statistics,
 * years, ratings or credentials — none have been supplied.
 */
export function FactStrip() {
  return (
    <section aria-label="At a glance" className="border-y border-hairline bg-card">
      <Container>
        <ul className="grid divide-y divide-(--color-border-subtle) sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
          <li className="flex flex-col gap-1 py-5 lg:px-5 lg:first:pl-0">
            <span className="eyebrow text-secondary">{SERVICES.ONLINE.name}</span>
            <span className="text-xl">
              <Price service="ONLINE" />
            </span>
          </li>
          <li className="flex flex-col gap-1 py-5 lg:px-5">
            <span className="eyebrow text-secondary">{SERVICES.HOME.name}</span>
            <span className="text-xl">
              <Price service="HOME" />
            </span>
          </li>
          {DOMAINS.map((d) => (
            <li key={d.slug} className="flex items-center gap-3 py-5 lg:px-5">
              <DomainDot domain={d.slug} />
              <span className="font-medium">{d.name}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
