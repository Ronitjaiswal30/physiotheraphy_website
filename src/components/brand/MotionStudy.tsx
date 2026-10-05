"use client";

import { m, useReducedMotion } from "motion/react";

import { EASE_OUT } from "@/components/motion/presets";

/**
 * Hero "Motion Study" (WEBSITE_IMPLEMENTATION_PLAN §10, H1): a line figure rising
 * from sitting to standing — a universal rehabilitation milestone — with its
 * core line (hip → shoulder) in the brand accent and the head's path traced.
 * Plays once. Reduced motion: the final standing pose, static. Decorative only.
 */
type P = [number, number];
interface Pose {
  ankle: P;
  knee: P;
  hip: P;
  shoulder: P;
  elbow: P;
  wrist: P;
  head: P;
}

const SEATED: Pose = {
  ankle: [222, 430],
  knee: [254, 318],
  hip: [168, 306],
  shoulder: [186, 196],
  elbow: [220, 252],
  wrist: [254, 298],
  head: [194, 162],
};

const STANDING: Pose = {
  ankle: [214, 430],
  knee: [218, 342],
  hip: [210, 258],
  shoulder: [212, 140],
  elbow: [222, 200],
  wrist: [228, 256],
  head: [214, 106],
};

const pt = ([x, y]: P) => `${x} ${y}`;
const legAndTrunk = (p: Pose) => `M${pt(p.ankle)} L${pt(p.knee)} L${pt(p.hip)} L${pt(p.shoulder)}`;
const arm = (p: Pose) => `M${pt(p.shoulder)} L${pt(p.elbow)} L${pt(p.wrist)}`;
const core = (p: Pose) => `M${pt(p.hip)} L${pt(p.shoulder)}`;

const RISE = { duration: 1.8, delay: 0.5, ease: EASE_OUT };

export function MotionStudy({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const from = reduce ? STANDING : SEATED;

  return (
    <svg viewBox="0 0 400 470" className={className} aria-hidden focusable="false">
      {/* ground + stool */}
      <line x1={40} y1={432} x2={360} y2={432} stroke="var(--color-border-control)" strokeWidth={1.5} opacity={0.5} />
      <path d="M126 310 L186 310 M134 310 L134 432 M178 310 L178 432" stroke="var(--color-border-control)" strokeWidth={2} fill="none" opacity={0.4} strokeLinecap="round" />

      {/* head trajectory (dotted), drawn as the figure rises */}
      <m.path
        d="M194 162 C 196 140, 204 118, 214 106"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={2}
        strokeDasharray="1 7"
        strokeLinecap="round"
        initial={{ opacity: reduce ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.2 }}
      />

      {/* range-of-motion arc at the knee: open → extended */}
      <m.path
        d="M218 342 m-34 0 a34 34 0 0 1 34 -34"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={2}
        initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.9, delay: 1.9, ease: EASE_OUT }}
      />

      {/* figure */}
      <m.path
        initial={{ d: legAndTrunk(from) }}
        animate={{ d: legAndTrunk(STANDING) }}
        transition={RISE}
        fill="none"
        stroke="var(--color-text-primary)"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <m.path
        initial={{ d: arm(from) }}
        animate={{ d: arm(STANDING) }}
        transition={RISE}
        fill="none"
        stroke="var(--color-text-primary)"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <m.path
        initial={{ d: core(from) }}
        animate={{ d: core(STANDING) }}
        transition={RISE}
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <m.circle
        r={24}
        fill="var(--color-bg-page)"
        stroke="var(--color-text-primary)"
        strokeWidth={6}
        initial={{ cx: from.head[0], cy: from.head[1] }}
        animate={{ cx: STANDING.head[0], cy: STANDING.head[1] }}
        transition={RISE}
      />
    </svg>
  );
}
