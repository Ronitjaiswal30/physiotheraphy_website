"use client";

import { m, useReducedMotion } from "motion/react";

import { EASE_OUT } from "@/components/motion/presets";

/**
 * Hero "Motion Study" (WEBSITE_IMPLEMENTATION_PLAN §10, H1): a line figure rising
 * from sitting to standing — a universal rehabilitation milestone — with its
 * core line (hip → shoulder) in the brand accent and the head's path traced.
 * A faint "ghost" of the seated pose stays visible, so the movement reads even
 * when static. Plays once; reduced motion → the end state appears instantly.
 *
 * Server and client render identical initial markup (no reduced-motion branch in
 * render output) — only the transition timing differs, so hydration never mismatches.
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
  ankle: [226, 430],
  knee: [258, 318],
  hip: [170, 304],
  shoulder: [188, 194],
  elbow: [222, 248],
  wrist: [258, 292],
  head: [196, 160],
};

const STANDING: Pose = {
  ankle: [214, 430],
  knee: [220, 342],
  hip: [212, 258],
  shoulder: [214, 140],
  elbow: [236, 198],
  wrist: [244, 252],
  head: [216, 106],
};

const pt = ([x, y]: P) => `${x} ${y}`;
const legAndTrunk = (p: Pose) => `M${pt(p.ankle)} L${pt(p.knee)} L${pt(p.hip)} L${pt(p.shoulder)}`;
const arm = (p: Pose) => `M${pt(p.shoulder)} L${pt(p.elbow)} L${pt(p.wrist)}`;
const core = (p: Pose) => `M${pt(p.hip)} L${pt(p.shoulder)}`;

export function MotionStudy({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const rise = reduce ? { duration: 0 } : { duration: 1.8, delay: 0.5, ease: EASE_OUT };
  const after = (delay: number, duration: number) => (reduce ? { duration: 0 } : { duration, delay, ease: EASE_OUT });

  return (
    <svg viewBox="0 0 400 470" className={className} aria-hidden focusable="false">
      {/* ground + stool */}
      <line x1={40} y1={432} x2={360} y2={432} stroke="var(--color-border-control)" strokeWidth={1.5} opacity={0.5} />
      <path d="M128 308 L188 308 M136 308 L136 432 M180 308 L180 432" stroke="var(--color-border-control)" strokeWidth={2} fill="none" opacity={0.4} strokeLinecap="round" />

      {/* ghost of the starting (seated) pose */}
      <g opacity={0.18} stroke="var(--color-text-primary)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={legAndTrunk(SEATED)} strokeWidth={6} />
        <path d={arm(SEATED)} strokeWidth={5} />
        <circle cx={SEATED.head[0]} cy={SEATED.head[1]} r={22} strokeWidth={4} />
      </g>

      {/* head trajectory */}
      <m.path
        d="M196 160 C 198 138, 206 116, 216 106"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={2.5}
        strokeDasharray="1 8"
        strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={after(1.2, 0.6)}
      />

      {/* range-of-motion arc at the knee */}
      <m.path
        d="M220 342 m-34 0 a34 34 0 0 1 34 -34"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={2.5}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={after(1.9, 0.9)}
      />

      {/* figure */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <m.path initial={{ d: legAndTrunk(SEATED) }} animate={{ d: legAndTrunk(STANDING) }} transition={rise} stroke="var(--color-text-primary)" strokeWidth={9} />
        <m.path initial={{ d: arm(SEATED) }} animate={{ d: arm(STANDING) }} transition={rise} stroke="var(--color-text-primary)" strokeWidth={7} />
        <m.path initial={{ d: core(SEATED) }} animate={{ d: core(STANDING) }} transition={rise} stroke="var(--color-line)" strokeWidth={4} />
      </g>
      <m.circle
        r={24}
        fill="var(--color-bg-page)"
        stroke="var(--color-text-primary)"
        strokeWidth={6}
        initial={{ cx: SEATED.head[0], cy: SEATED.head[1] }}
        animate={{ cx: STANDING.head[0], cy: STANDING.head[1] }}
        transition={rise}
      />
    </svg>
  );
}
