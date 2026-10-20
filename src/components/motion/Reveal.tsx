import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * reveal / fadeUp / sectionReveal / stagger — implemented with CSS scroll-driven
 * animations (globals.css `.reveal`), not JavaScript:
 *   - content is fully visible in server HTML (no-JS users and crawlers see it);
 *   - browsers without `animation-timeline: view()` simply show it, unanimated;
 *   - `prefers-reduced-motion: reduce` disables it.
 * Each child entering the viewport animates on its own, which yields a natural stagger.
 *
 * `as` is limited to HTML containers: an open-ended ElementType also spans the
 * three.js JSX elements that @react-three/fiber registers globally.
 */
export function Reveal({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" | "ul" | "ol" | "li" }) {
  return <Tag className={cn("reveal", className)}>{children}</Tag>;
}
