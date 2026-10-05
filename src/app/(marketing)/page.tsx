import { Container } from "@/components/layout/Container";
import { Price } from "@/components/pricing/Price";
import { LinkButton } from "@/components/ui/Button";
import { DOMAINS } from "@/content/domains";
import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";

/**
 * FOUNDATION homepage (not the final design). It exists so the transactional
 * flow has a real entry point. The full "Recovery Line" homepage is roadmap
 * Steps 5–8: no motion, no 3D and no unverified trust content here.
 */
// Foundation: rendered per request (prices still come from the cached pricing source).
export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <section aria-labelledby="hero-title" className="py-(--space-section)">
        <Container className="flex flex-col gap-6">
          <p className="font-mono text-sm text-accent">{SITE.fullName}</p>
          <h1 id="hero-title" className="max-w-3xl text-5xl">
            Physiotherapy at home or online.
          </h1>
          <p className="max-w-2xl text-lg text-secondary">
            {SITE.name} physiotherapists provide {DOMAINS.map((d) => d.name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/book?service=home">
              {SERVICES.HOME.ctaLabel} — <Price service="HOME" />
            </LinkButton>
            <LinkButton href="/book?service=online" variant="secondary">
              {SERVICES.ONLINE.ctaLabel} — <Price service="ONLINE" />
            </LinkButton>
          </div>
        </Container>
      </section>

      <section aria-labelledby="ways-title" className="bg-subtle py-(--space-section)">
        <Container className="flex flex-col gap-6">
          <h2 id="ways-title" className="text-3xl">
            Two ways to start
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {[SERVICES.HOME, SERVICES.ONLINE].map((s) => (
              <li key={s.code} className="flex flex-col gap-3 rounded-lg border border-hairline bg-card p-6">
                <h3 className="text-2xl">{s.name}</h3>
                <p className="text-secondary">{s.summary}</p>
                <p className="text-lg">
                  <Price service={s.code} />
                </p>
                <LinkButton href={`/book?service=${s.param}`} variant={s.code === "HOME" ? "primary" : "secondary"} className="self-start">
                  {s.ctaLabel}
                </LinkButton>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
