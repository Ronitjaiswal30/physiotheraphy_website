import Link from "next/link";

import { WaysToStartInline } from "@/components/content/WaysToStartInline";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getPublicPricing } from "@/lib/pricing/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Pricing",
  description: "CORE prices, shown upfront: online consultation and home physiotherapy.",
  path: "/pricing",
});

/** The single price comparison (IA §13.2). Offers appear only when ACTIVE in the pricing source. */
export default async function PricingPage() {
  const { activeOffers } = await getPublicPricing();
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
        ]}
        eyebrow="Pricing"
        title="Prices, shown upfront."
        lead="An online consultation has a fixed price. Home physiotherapy starts from the price shown — because needs differ, the exact price for your visits is confirmed with you before your first visit."
      />
      <section aria-labelledby="prices-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-10">
          <SectionHeader id="prices-title" eyebrow="Services" title="Two ways to start." />
          <WaysToStartInline order={["ONLINE", "HOME"]} />
        </Container>
      </section>
      <section aria-labelledby="offers-title" className="bg-subtle py-(--space-section)">
        <Container className="flex flex-col gap-6">
          <SectionHeader id="offers-title" eyebrow="Packages & offers" title="Packages and offers." />
          {activeOffers.length > 0 ? (
            <ul className="grid gap-4 md:grid-cols-3">
              {activeOffers.map((o) => (
                <li key={o.id} className="rounded-lg border border-hairline bg-card p-6 font-display text-xl">
                  {o.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="measure text-secondary">There are no packages or offers available to book at the moment.</p>
          )}
          <p className="text-sm text-secondary">
            Questions about cancelling or changing a booking? See{" "}
            <Link href="/cancellation-refund" className="underline">
              cancellation &amp; refunds
            </Link>
            .
          </p>
        </Container>
      </section>
    </>
  );
}
