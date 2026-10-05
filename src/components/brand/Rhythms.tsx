import { DrawLine } from "@/components/motion/DrawLine";

import { arcPath, settlingPath, wavePath } from "./paths";

/**
 * One line, three rhythms (DESIGN_DIRECTION §1.3). Decorative SVG only — the domain
 * is always named in text beside it. Metaphors, never anatomy.
 * Animated with CSS only (globals.css): no JavaScript, reduced motion respected.
 */
const svgBase = "h-auto w-full overflow-visible";

/** Orthopedic — joint arc: range of motion returning to a joint. */
export function JointArc({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 140" className={`${svgBase} ${className ?? ""}`} aria-hidden focusable="false">
      <path d={arcPath(120, 110, 78, 180, 360)} fill="none" stroke="var(--color-grid)" strokeWidth={1} strokeDasharray="2 6" />
      {[200, 230, 260, 290, 320].map((deg) => (
        <path key={deg} d={arcPath(120, 110, 86, deg, deg + 0.6)} stroke="var(--color-border-control)" strokeWidth={6} strokeLinecap="butt" fill="none" opacity={0.35} />
      ))}
      <line x1={120} y1={110} x2={42} y2={110} stroke="var(--color-domain-ortho)" strokeWidth={3} strokeLinecap="round" />
      {/* Moving limb: drawn pointing along +x, rotated about the joint (end state 330°). */}
      <line x1={120} y1={110} x2={198} y2={110} stroke="var(--color-domain-ortho)" strokeWidth={3} strokeLinecap="round" className="joint-sweep" style={{ transform: "rotate(330deg)" }} />
      <DrawLine d={arcPath(120, 110, 52, 200, 330)} stroke="var(--color-line)" strokeWidth={3} />
      <circle cx={120} cy={110} r={6} fill="var(--color-surface-card)" stroke="var(--color-domain-ortho)" strokeWidth={3} />
    </svg>
  );
}

/** Neurological — balance path: small wavers settling into a steady line. */
export function BalancePath({ className }: { className?: string }) {
  const d = settlingPath({ width: 240, y: 74, amplitude: 22, settleAt: 0.7, wavelength: 30 });
  return (
    <svg viewBox="0 0 240 140" className={`${svgBase} ${className ?? ""}`} aria-hidden focusable="false">
      <line x1={0} y1={74} x2={240} y2={74} stroke="var(--color-grid)" strokeDasharray="2 6" />
      <DrawLine d={d} stroke="var(--color-domain-neuro)" strokeWidth={3} />
      {[40, 90, 140, 190].map((x, i) => (
        <circle key={x} cx={x} cy={i % 2 === 0 ? 100 : 112} r={3.5} fill="var(--color-domain-neuro)" opacity={0.25 + i * 0.15} />
      ))}
      <circle cx={238} cy={74} r={6} fill="var(--color-line)" />
    </svg>
  );
}

/** Cardiopulmonary — breath wave: slow, paced loop (paused under reduced motion). */
export function BreathWave({ className }: { className?: string }) {
  const d = wavePath({ width: 240, y: 70, amplitude: 26, cycles: 2 });
  return (
    <svg viewBox="0 0 240 140" className={`${svgBase} ${className ?? ""}`} aria-hidden focusable="false">
      <line x1={0} y1={70} x2={240} y2={70} stroke="var(--color-grid)" strokeDasharray="2 6" />
      <g className="breathe">
        <path d={d} fill="none" stroke="var(--color-domain-cardio)" strokeWidth={3} strokeLinecap="round" />
      </g>
      <circle cx={0} cy={70} r={5} fill="var(--color-line)" />
    </svg>
  );
}
