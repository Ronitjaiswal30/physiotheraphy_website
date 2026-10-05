import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { RehabDomain } from "@/lib/domain/states";

/** Small status label (mono). Never the only carrier of meaning — always paired with text. */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-card px-3 py-1 font-mono text-xs text-secondary", className)}>
      {children}
    </span>
  );
}

const domainDot: Record<RehabDomain, string> = {
  orthopedic: "bg-ortho",
  neurological: "bg-neuro",
  cardiopulmonary: "bg-cardio",
};

/** Domain marker: a coloured dot plus the domain named in text (colour is never the only cue). */
export function DomainDot({ domain, className }: { domain: RehabDomain; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-pill", domainDot[domain], className)} />;
}

/** Pill/tag for lists of conditions or facts. */
export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex min-h-9 items-center gap-2 rounded-pill bg-card px-3.5 text-sm shadow-1", className)}>{children}</span>;
}
