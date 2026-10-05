"use client";

import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { BalancePath, BreathWave } from "@/components/brand/Rhythms";
import { DUR, EASE_OUT } from "@/components/motion/presets";
import { Amount } from "@/components/pricing/Amount";
import { LinkButton } from "@/components/ui/Button";
import { DomainDot } from "@/components/ui/Badge";
import type { RegionId } from "@/content/regions";
import { track } from "@/lib/analytics/events";
import { cn } from "@/lib/cn";
import type { ServiceType } from "@/lib/domain/states";

import { BodyMap2D } from "./BodyMap2D";
import type { FinderCondition, FinderData } from "./types";

type Lens = "body" | "neurological" | "cardiopulmonary";

const LENSES: { id: Lens; label: string; hint: string }[] = [
  { id: "body", label: "Body", hint: "Bones, joints and muscles" },
  { id: "neurological", label: "Movement & Balance", hint: "Neurological rehabilitation" },
  { id: "cardiopulmonary", label: "Breathing", hint: "Respiratory & cardiopulmonary" },
];

const SERVICE_CTA: Record<ServiceType, { label: string; param: "home" | "online" }> = {
  HOME: { label: "Book home physiotherapy", param: "home" },
  ONLINE: { label: "Talk to a physiotherapist online", param: "online" },
};

/**
 * 2D Condition Finder (PRE_IMPLEMENTATION_REVIEW §5.2):
 * concern (body area / lens) → condition → rehabilitation → ways to start.
 * Accessible DOM first: lenses are tabs; body areas are a native radio group;
 * the body map only mirrors that state. Language explores options — it never diagnoses.
 */
export function ConditionFinder({ data }: { data: FinderData }) {
  const [lens, setLens] = useState<Lens>("body");
  const [region, setRegion] = useState<RegionId | null>(null);
  const [conditionSlug, setConditionSlug] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const available = useMemo(() => new Set(data.conditions.flatMap((c) => c.regions)), [data.conditions]);
  const regionLabel = data.regions.find((r) => r.id === region)?.label;

  const listed: FinderCondition[] = useMemo(() => {
    if (lens !== "body") return data.conditions.filter((c) => c.domain === lens);
    if (!region) return [];
    return data.conditions.filter((c) => c.regions.includes(region));
  }, [lens, region, data.conditions]);
  const general = useMemo(() => data.conditions.filter((c) => c.domain === "orthopedic" && c.regions.length === 0), [data.conditions]);
  const selected = data.conditions.find((c) => c.slug === conditionSlug) ?? null;

  function chooseRegion(id: RegionId) {
    setRegion(id);
    setConditionSlug(null);
  }
  function chooseCondition(slug: string) {
    setConditionSlug(slug);
    track("condition_selected", { condition: slug, source: "finder" });
  }
  function chooseLens(next: Lens) {
    setLens(next);
    setConditionSlug(null);
  }
  function onTabKey(e: KeyboardEvent, index: number) {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? LENSES.length - 1 : (index + delta + LENSES.length) % LENSES.length;
    chooseLens(LENSES[next].id);
    tabRefs.current[next]?.focus();
  }

  const announcement =
    lens === "body"
      ? region
        ? `${regionLabel}: ${listed.length} related ${listed.length === 1 ? "condition" : "conditions"}`
        : ""
      : `${LENSES.find((l) => l.id === lens)?.hint}: ${listed.length} conditions`;

  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label="Explore by" className="flex flex-wrap gap-2">
        {LENSES.map((l, i) => (
          <button
            key={l.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${baseId}-tab-${l.id}`}
            aria-selected={lens === l.id}
            aria-controls={`${baseId}-panel`}
            tabIndex={lens === l.id ? 0 : -1}
            onClick={() => chooseLens(l.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={cn(
              "min-h-12 rounded-pill border-[1.5px] px-5 font-semibold transition-colors duration-(--dur-base)",
              lens === l.id ? "border-action-secondary bg-inverse text-on-inverse" : "border-hairline bg-card hover:border-control",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${lens}`}
        className="grid gap-8 rounded-lg border border-hairline bg-card p-5 md:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12"
      >
        {/* Visual column */}
        <div className="flex flex-col lg:sticky lg:top-28 lg:self-start">
          {lens === "body" && <BodyMap2D regions={data.regions} selected={region} onSelect={chooseRegion} available={available} />}
          {lens === "neurological" && (
            <div className="bg-study-grid rounded-md p-6">
              <BalancePath />
              <p className="mt-4 text-secondary">Movement, balance and coordination — retrained step by step.</p>
            </div>
          )}
          {lens === "cardiopulmonary" && (
            <div className="bg-study-grid rounded-md p-6">
              <BreathWave />
              <p className="mt-4 text-secondary">Breathing capacity and control, at a pace that suits you.</p>
            </div>
          )}
        </div>

        {/* Choice column */}
        <div className="flex flex-col gap-6">
          {lens === "body" && (
            <fieldset>
              <legend className="font-display text-xl">Where do you need help?</legend>
              <p className="mt-1 text-sm text-secondary">Choose an area on the figure or from the list.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.regions
                  .filter((r) => available.has(r.id))
                  .map((r) => (
                    <label
                      key={r.id}
                      className="relative inline-flex min-h-12 cursor-pointer items-center rounded-pill border-[1.5px] border-hairline bg-page px-4 font-medium transition-colors has-checked:border-(--atlas-region-active-outline) has-checked:bg-tint-line has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus-ring)"
                    >
                      <input type="radio" name={`${baseId}-region`} value={r.id} checked={region === r.id} onChange={() => chooseRegion(r.id)} className="sr-only" />
                      {r.label}
                    </label>
                  ))}
              </div>
            </fieldset>
          )}

          {(lens !== "body" || region) && (
            <div>
              <h3 className="font-display text-xl">
                {lens === "body" ? `Rehabilitation related to the ${regionLabel?.toLowerCase()}` : LENSES.find((l) => l.id === lens)?.hint}
              </h3>
              <ul className="mt-4 flex flex-col divide-y divide-(--color-border-subtle) border-y border-hairline">
                {listed.map((c) => (
                  <li key={c.slug}>
                    <button
                      type="button"
                      aria-pressed={conditionSlug === c.slug}
                      onClick={() => chooseCondition(c.slug)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-accent aria-pressed:font-semibold"
                    >
                      <span className="flex items-center gap-3">
                        <DomainDot domain={c.domain} />
                        {c.name}
                      </span>
                      <span aria-hidden className="font-mono text-sm text-secondary">
                        {conditionSlug === c.slug ? "—" : "+"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lens === "body" && !region && (
            <p className="text-secondary">
              Not specific to one area?{" "}
              {general.map((c, i) => (
                <span key={c.slug}>
                  <button type="button" onClick={() => chooseCondition(c.slug)} className="font-semibold text-action-secondary underline underline-offset-4">
                    {c.name}
                  </button>
                  {i < general.length - 1 ? " · " : ""}
                </span>
              ))}
            </p>
          )}

          <AnimatePresence mode="wait">
            {selected && (
              <m.div
                key={selected.slug}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: DUR.moderate, ease: EASE_OUT }}
                className="rounded-md border-l-4 border-line bg-tint-line p-5"
              >
                <p className="eyebrow text-secondary">{data.domains.find((d) => d.slug === selected.domain)?.name}</p>
                <p className="mt-2 font-display text-2xl">{selected.name}</p>
                <p className="mt-2 text-secondary">
                  Explore the rehabilitation options related to this condition. A physiotherapist begins with an assessment of your
                  situation before suggesting a plan.
                </p>
                <p className="mt-4 text-sm font-semibold">Ways to start</p>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  {selected.recommendedServices.map((service, i) => {
                    const price = data.prices[service];
                    return (
                      <LinkButton
                        key={service}
                        href={`/book?service=${SERVICE_CTA[service].param}&condition=${selected.slug}`}
                        variant={i === 0 ? "primary" : "secondary"}
                        className="min-h-14 flex-col gap-0 py-2 leading-tight"
                      >
                        <span>{SERVICE_CTA[service].label}</span>
                        {price && (
                          <span className="text-sm font-normal">
                            {price.display === "from" ? "from " : ""}
                            <Amount paise={price.amountPaise} />
                          </span>
                        )}
                      </LinkButton>
                    );
                  })}
                </div>
                <Link href={`/conditions/${selected.slug}`} className="mt-4 inline-flex min-h-12 items-center font-semibold underline underline-offset-4">
                  About this condition
                </Link>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
