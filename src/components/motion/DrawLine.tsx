"use client";

import { m } from "motion/react";

import { DUR, EASE_OUT, VIEWPORT } from "./presets";

/**
 * drawLine: an SVG path that draws itself once when it enters the viewport.
 * Decorative — the information it accompanies is always in text.
 */
export function DrawLine({
  d,
  stroke,
  strokeWidth = 2,
  strokeDasharray,
  className,
  delay = 0,
  duration = DUR.line,
}: {
  d: string;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  className?: string;
  delay?: number;
  duration?: number;
}) {
  return (
    <m.path
      d={d}
      className={className}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={strokeDasharray}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0, opacity: 0 }}
      whileInView={{ pathLength: 1, opacity: 1 }}
      viewport={VIEWPORT}
      transition={{ pathLength: { duration, delay, ease: EASE_OUT }, opacity: { duration: 0.01, delay } }}
    />
  );
}
