import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingFlow } from "@/components/booking/BookingFlow";
import { Container } from "@/components/layout/Container";
import { CONDITIONS, isKnownCondition } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { serviceFromParam } from "@/content/services";
import { SITE } from "@/content/site";
import { toIstDate } from "@/lib/booking/time";
import { env } from "@/lib/env";
import { getPublicPricing } from "@/lib/pricing/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book physiotherapy",
  description: "Book home physiotherapy or an online consultation with CORE.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const condition = one(sp.condition);
  const pricing = await getPublicPricing();
  const e = env();

  return (
    <Container className="py-10 md:py-16">
      {e.APP_ENV !== "production" && (
        <p className="mb-8 max-w-3xl rounded-md border border-warning bg-card p-3 text-sm">
          <strong>{e.APP_ENV.toUpperCase()} environment.</strong> Payments run in Razorpay TEST mode; slots and service areas shown here are
          development fixtures, not CORE&apos;s real schedule.
        </p>
      )}
      <Suspense>
        <BookingFlow
          initialService={serviceFromParam(one(sp.service))}
          initialCondition={condition && isKnownCondition(condition) ? condition : null}
          conditions={CONDITIONS.map(({ slug, name, domain }) => ({ slug, name, domain }))}
          domains={DOMAINS.map(({ slug, name }) => ({ slug, name }))}
          prices={pricing.prices}
          checkoutEnabled={pricing.checkoutEnabled}
          paymentsConfigured={e.paymentsConfigured}
          turnstileSiteKey={e.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
          checkoutTimeoutSeconds={e.CHECKOUT_TIMEOUT_SECONDS}
          businessName={SITE.name}
          today={toIstDate(new Date())}
        />
      </Suspense>
    </Container>
  );
}
