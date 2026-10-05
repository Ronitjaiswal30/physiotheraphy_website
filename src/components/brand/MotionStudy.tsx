import type { CSSProperties } from "react";

/**
 * Hero "Motion Study" (WEBSITE_IMPLEMENTATION_PLAN §10, H1): a line figure rising
 * from sitting to standing — a universal rehabilitation milestone — with its
 * core line (hip → shoulder) in the brand accent and the head's path traced.
 * A faint "ghost" of the seated pose stays visible, so the movement reads even
 * when static.
 *
 * ZERO JavaScript: the markup is the final standing pose; CSS animates FROM the
 * seated pose (globals.css `.study-*`). Without CSS `d` support or with reduced
 * motion, the final pose simply shows. Server-rendered, so no hydration concerns.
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

/** Inline custom property holding the starting (seated) path for the CSS `d` animation. */
const from = (d: string) => ({ "--from": `path("${d}")` }) as CSSProperties;

export function MotionStudy({ className }: { className?: string }) {
  const headShift = {
    "--dx": `${SEATED.head[0] - STANDING.head[0]}px`,
    "--dy": `${SEATED.head[1] - STANDING.head[1]}px`,
  } as CSSProperties;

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
      <path
        d="M196 160 C 198 138, 206 116, 216 106"
        className="study-appear"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth={2.5}
        strokeDasharray="1 8"
        strokeLinecap="round"
      />

      {/* range-of-motion arc at the knee */}
      <path d="M186 342 a34 34 0 0 1 34 -34" pathLength={1} className="study-draw" fill="none" stroke="var(--color-line)" strokeWidth={2.5} strokeLinecap="round" />

      {/* figure — final pose in markup, animated from the seated pose */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={legAndTrunk(STANDING)} className="study-rise" style={from(legAndTrunk(SEATED))} stroke="var(--color-text-primary)" strokeWidth={9} />
        <path d={arm(STANDING)} className="study-rise" style={from(arm(SEATED))} stroke="var(--color-text-primary)" strokeWidth={7} />
        <path d={core(STANDING)} className="study-rise" style={from(core(SEATED))} stroke="var(--color-line)" strokeWidth={4} />
      </g>
      <circle
        cx={STANDING.head[0]}
        cy={STANDING.head[1]}
        r={24}
        className="study-rise-head"
        style={headShift}
        fill="var(--color-bg-page)"
        stroke="var(--color-text-primary)"
        strokeWidth={6}
      />
    </svg>
  );
}
