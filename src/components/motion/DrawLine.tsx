import { cn } from "@/lib/cn";

/**
 * drawLine / recoveryLine primitive — zero JavaScript. The path is normalised with
 * pathLength="1" and drawn by a scroll-driven CSS animation (globals.css `.draw-line`).
 * Unsupported browsers and reduced-motion users see the complete line.
 * Dashed lines are not "drawn" (their dash pattern would conflict); they simply appear.
 * Decorative — the information it accompanies is always in text.
 */
export function DrawLine({
  d,
  stroke,
  strokeWidth = 2,
  strokeDasharray,
  className,
}: {
  d: string;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  className?: string;
}) {
  return (
    <path
      d={d}
      pathLength={strokeDasharray ? undefined : 1}
      className={cn(!strokeDasharray && "draw-line", className)}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={strokeDasharray}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
