import type { ElementType, ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * reveal / fadeUp / sectionReveal / stagger — implemented with CSS scroll-driven
 * animations (globals.css `.reveal`), not JavaScript:
 *   - content is fully visible in server HTML (no-JS users and crawlers see it);
 *   - browsers without `animation-timeline: view()` simply show it, unanimated;
 *   - `prefers-reduced-motion: reduce` disables it.
 * Each child entering the viewport animates on its own, which yields a natural stagger.
 */
export function Reveal({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: ElementType }) {
  return <Tag className={cn("reveal", className)}>{children}</Tag>;
}
