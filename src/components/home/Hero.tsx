import { MotionStudy } from "@/components/brand/MotionStudy";
import { Container } from "@/components/layout/Container";
import { Price } from "@/components/pricing/Price";
import { LinkButton } from "@/components/ui/Button";
import { BOOK_CTA } from "@/content/navigation";
import { SITE } from "@/content/site";

/**
 * Hero (WEBSITE_IMPLEMENTATION_PLAN §10, H1 "Motion Study"). Text-first so the LCP
 * element is the headline; the figure is decorative and plays once.
 * WHO · WHAT · WHO IT HELPS · WHAT NEXT — from verified CORE information only.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <Container className="grid items-center gap-10 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="flex flex-col gap-6">
          <p className="eyebrow text-accent">{SITE.name} · Physiotherapy &amp; rehabilitation</p>
          <h1 id="hero-title" className="text-5xl">
            Rehabilitation that comes to you, <em className="font-display not-italic text-accent">at home</em> or online.
          </h1>
          <p className="measure text-lg text-secondary">
            {SITE.name} provides physiotherapy and rehabilitation for orthopedic, neurological and respiratory conditions — personalised
            care in your home, or an online consultation when you&apos;re not sure where to start.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <LinkButton href={BOOK_CTA.href}>{BOOK_CTA.label}</LinkButton>
            <LinkButton href="#rehabilitation" variant="secondary">
              Explore Rehabilitation
            </LinkButton>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-secondary">
            <div className="flex gap-2">
              <dt>Online consultation</dt>
              <dd className="text-primary">
                <Price service="ONLINE" />
              </dd>
            </div>
            <div className="flex gap-2">
              <dt>Home physiotherapy</dt>
              <dd className="text-primary">
                <Price service="HOME" />
              </dd>
            </div>
          </dl>
        </div>

        <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="bg-study-grid relative overflow-hidden rounded-lg border border-hairline bg-subtle">
            <MotionStudy className="mx-auto h-auto w-full max-h-[22rem] md:max-h-[30rem]" />
          </div>
          <figcaption className="mt-3 flex items-center justify-between gap-4 font-mono text-xs text-secondary">
            <span>Motion study · sit to stand</span>
            <span className="flex items-center gap-2">
              <span aria-hidden className="inline-block h-[3px] w-5 rounded-pill bg-line" />
              the core line
            </span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
