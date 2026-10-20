/**
 * Body Atlas capability tiers (TECHNICAL_ARCHITECTURE §8.2). 2D is always the
 * source of truth; this only decides whether the optional 3D layer is offered.
 *
 *   none  — no WebGL, < 4 GB memory, < 4 cores, or a 3D failure earlier this session
 *   optin — mobile (coarse pointer and < 768 px), Save-Data, 2g/slow-2g, or reduced motion
 *   full  — everything else: 2D first, then 3D loads and cross-fades in
 */
export type AtlasTier = "full" | "optin" | "none";

export interface CapabilitySignals {
  webgl: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  failedThisSession: boolean;
  coarsePointer: boolean;
  viewportWidth: number;
  saveData: boolean;
  effectiveType?: string;
  reducedMotion: boolean;
}

export function decideTier(s: CapabilitySignals): AtlasTier {
  if (!s.webgl || s.failedThisSession) return "none";
  if (s.deviceMemory !== undefined && s.deviceMemory < 4) return "none";
  if (s.hardwareConcurrency !== undefined && s.hardwareConcurrency < 4) return "none";
  if ((s.coarsePointer && s.viewportWidth < 768) || s.saveData || s.effectiveType === "2g" || s.effectiveType === "slow-2g" || s.reducedMotion) {
    return "optin";
  }
  return "full";
}

const FAILURE_KEY = "core-atlas-3d-failed";

/** Marks this browser session as `none` after any 3D failure (§8.4). */
export function flagAtlasFailure(): void {
  try {
    sessionStorage.setItem(FAILURE_KEY, "1");
  } catch {
    /* storage unavailable — the in-memory fallback still applies for this view */
  }
}

function hasWebGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

/** Browser-only probe. */
export function detectAtlasTier(): AtlasTier {
  const nav = navigator as NavigatorWithHints;
  let failedThisSession = false;
  try {
    failedThisSession = sessionStorage.getItem(FAILURE_KEY) === "1";
  } catch {
    /* ignore */
  }
  return decideTier({
    webgl: hasWebGl(),
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    failedThisSession,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    viewportWidth: window.innerWidth,
    saveData: Boolean(nav.connection?.saveData),
    effectiveType: nav.connection?.effectiveType,
    // The site toggle counts as reduced motion too (<html data-motion="reduce">).
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce",
  });
}
