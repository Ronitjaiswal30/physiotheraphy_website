import { DrawLine } from "@/components/motion/DrawLine";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";

import { settlingPath } from "./paths";

export interface RecoveryStep {
  title: string;
  body: string;
}

/**
 * "The Recovery Line" (DESIGN_DIRECTION §1.4): the brand's recurring primitive.
 * Steps are real HTML (an ordered list); the line is a decorative SVG that
 * steadies from tentative to calm. Desktop: horizontal. Mobile: vertical rail.
 * It illustrates a care process — it is not a progress tracker or an outcome claim.
 */
export function RecoveryLine({ steps, inverse = false, className }: { steps: RecoveryStep[]; inverse?: boolean; className?: string }) {
  const width = 1000;
  const n = steps.length;
  const d = settlingPath({ width, y: 40, amplitude: 13, settleAt: 0.5, wavelength: 92, step: 4 });
  const nodeX = (i: number) => (width / n) * (i + 0.5);
  const text = inverse ? "text-on-inverse-muted" : "text-secondary";

  return (
    <div className={cn("relative", className)}>
      {/* Desktop line */}
      <svg viewBox={`0 0 ${width} 80`} className="hidden h-auto w-full overflow-visible md:block" aria-hidden focusable="false">
        <DrawLine d={d} stroke="var(--color-line)" strokeWidth={3} duration={1.6} />
        {steps.map((s, i) => (
          <circle
            key={s.title}
            cx={nodeX(i)}
            cy={40}
            r={9}
            fill={inverse ? "var(--color-bg-inverse)" : "var(--color-bg-page)"}
            stroke="var(--color-line)"
            strokeWidth={3}
          />
        ))}
      </svg>

      <ol className="grid gap-8 md:mt-6 md:grid-cols-[repeat(var(--steps),minmax(0,1fr))] md:gap-6" style={{ "--steps": n } as React.CSSProperties}>
        {steps.map((s, i) => (
          <li key={s.title} className="relative pl-12 md:pl-0">
            {/* Mobile rail */}
            {i < n - 1 && <span aria-hidden className="absolute bottom-[-2rem] left-[10.5px] top-7 w-[3px] rounded-pill bg-line md:hidden" />}
            <span
              aria-hidden
              className={cn(
                "absolute left-0 top-1 flex size-6 items-center justify-center rounded-pill border-[3px] border-line md:hidden",
                inverse ? "bg-inverse" : "bg-page",
              )}
            />
            <Reveal>
              <p className={cn("font-mono text-sm", inverse ? "text-on-inverse-muted" : "text-accent")}>{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-1 text-xl">{s.title}</h3>
              <p className={cn("mt-2 text-base", text)}>{s.body}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}
