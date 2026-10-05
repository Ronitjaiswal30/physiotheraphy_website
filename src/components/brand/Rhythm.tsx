"use client";

import type { DomainContent } from "@/content/domains";

import { BalancePath, BreathWave, JointArc } from "./Rhythms";

/** Picks the rhythm visual for a domain (DESIGN_DIRECTION §1.3). */
export function Rhythm({ rhythm, className }: { rhythm: DomainContent["rhythm"]; className?: string }) {
  if (rhythm === "joint-arc") return <JointArc className={className} />;
  if (rhythm === "balance-path") return <BalancePath className={className} />;
  return <BreathWave className={className} />;
}
