import { FaqList, faqPlainText } from "@/components/content/FaqList";
import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ } from "@/content/faq";
import { formatPaise } from "@/lib/pricing/format";
import { getPublicPricing } from "@/lib/pricing/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description: "Answers about CORE's online consultations, home physiotherapy, prices, service areas and booking.",
  path: "/faq",
});

/** General FAQs only (IA §13.2) — page-specific questions live on their own pages. */
export default async function FaqPage() {
  const { prices } = await getPublicPricing();
  const priceText = Object.fromEntries(
    Object.entries(prices).map(([service, p]) => [service, `${p.display === "from" ? "from " : ""}${formatPaise(p.amountPaise)}`]),
  );
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: "/faq", label: "FAQ" },
        ]}
        eyebrow="FAQ"
        title="Questions, answered plainly."
      />
      <section aria-label="Questions" className="py-(--space-section)">
        <Container className="max-w-4xl">
          <FaqList items={FAQ} />
        </Container>
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: faqPlainText(f.answer, priceText) },
          })),
        }}
      />
    </>
  );
}
