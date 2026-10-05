"use client";

import { m, useInView } from "motion/react";
import { useRef } from "react";

import { DrawLine } from "@/components/motion/DrawLine";
import { EASE_BREATH } from "@/components/motion/presets";

import { arcPath, settlingPath, wavePath } from "./paths";

/**
 * One line, three rhythms (DESIGN_DIRECTION §1.3). Decorative SVG only — the
 * domain is always named in text beside it. Metaphors, never anatomy.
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
      <m.line
        x1={120}
        y1={110}
        stroke="var(--color-domain-ortho)"
        strokeWidth={3}
        strokeLinecap="round"
        initial={{ x2: 120 + 78 * Math.cos((200 * Math.PI) / 180), y2: 110 + 78 * Math.sin((200 * Math.PI) / 180) }}
        whileInView={{ x2: 120 + 78 * Math.cos((330 * Math.PI) / 180), y2: 110 + 78 * Math.sin((330 * Math.PI) / 180) }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      />
      <DrawLine d={arcPath(120, 110, 52, 200, 330)} stroke="var(--color-line)" strokeWidth={3} duration={1.2} delay={0.2} />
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
      <DrawLine d={d} stroke="var(--color-domain-neuro)" strokeWidth={3} duration={1.4} />
      {[40, 90, 140, 190].map((x, i) => (
        <circle key={x} cx={x} cy={i % 2 === 0 ? 100 : 112} r={3.5} fill="var(--color-domain-neuro)" opacity={0.25 + i * 0.15} />
      ))}
      <circle cx={238} cy={74} r={6} fill="var(--color-line)" />
    </svg>
  );
}

/** Cardiopulmonary — breath wave: slow, paced; loops only while visible, never under reduced motion. */
export function BreathWave({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const d = wavePath({ width: 240, y: 70, amplitude: 26, cycles: 2 });
  return (
    <svg ref={ref} viewBox="0 0 240 140" className={`${svgBase} ${className ?? ""}`} aria-hidden focusable="false">
      <line x1={0} y1={70} x2={240} y2={70} stroke="var(--color-grid)" strokeDasharray="2 6" />
      <m.g
        style={{ originY: "70px" }}
        animate={inView ? { scaleY: [0.55, 1, 0.55] } : { scaleY: 0.8 }}
        transition={inView ? { duration: 10, times: [0, 0.4, 1], ease: EASE_BREATH, repeat: Infinity } : { duration: 0.3 }}
      >
        <path d={d} fill="none" stroke="var(--color-domain-cardio)" strokeWidth={3} strokeLinecap="round" />
      </m.g>
      <circle cx={0} cy={70} r={5} fill="var(--color-line)" />
    </svg>
  );
}
