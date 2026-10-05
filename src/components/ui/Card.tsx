import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const surface = "rounded-lg border border-hairline bg-card";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(surface, "p-6 md:p-7", className)}>{children}</div>;
}

/**
 * Whole-card link with a single accessible name (the title). Hover lifts the
 * shadow only — no movement that could make targets harder to hit.
 */
export function LinkCard({ href, title, children, className }: { href: string; title: string; children?: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        surface,
        "group flex flex-col gap-3 p-6 transition-shadow duration-(--dur-base) ease-standard hover:shadow-2 md:p-7",
        className,
      )}
    >
      <span className="flex items-start justify-between gap-4">
        <span className="font-display text-xl">{title}</span>
        <ArrowUpRight aria-hidden className="size-5 shrink-0 text-secondary transition-transform duration-(--dur-base) group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
      {children}
    </Link>
  );
}
