import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Section heading block: mono eyebrow (often a step number), display title, lead.
 * `id` is the heading id so the parent <section aria-labelledby> can reference it.
 */
export function SectionHeader({
  id,
  eyebrow,
  title,
  lead,
  align = "start",
  as: Heading = "h2",
  inverse = false,
  className,
}: {
  id: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: "start" | "center";
  as?: "h1" | "h2" | "h3";
  inverse?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", align === "center" && "items-center text-center", className)}>
      {eyebrow && <p className={cn("eyebrow", inverse ? "text-on-inverse-muted" : "text-accent")}>{eyebrow}</p>}
      <Heading id={id} className={cn("max-w-3xl", Heading === "h1" ? "text-5xl" : "text-3xl md:text-4xl")}>
        {title}
      </Heading>
      {lead && <p className={cn("measure text-lg", inverse ? "text-on-inverse-muted" : "text-secondary")}>{lead}</p>}
    </div>
  );
}
