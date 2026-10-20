"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Box, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { detectAtlasTier, flagAtlasFailure, type AtlasTier } from "@/lib/device/capability";

import type { AtlasRendererProps } from "./types";

/**
 * Progressive 3D layer over the 2D body map (TECHNICAL_ARCHITECTURE §8.2–§8.4).
 * The 2D map (children) is server-rendered and always works; it is the loading state
 * and the fallback. Nothing here can block finding a condition or booking.
 *
 *   full  → near the viewport + idle: load the scene, cross-fade it over the 2D map
 *   optin → a "View in 3D" button opens a full-screen sheet
 *   none  → 2D only, no button
 * Every failure (chunk/model error, > 8 s, context loss, scene exception, < 30 fps)
 * silently returns to 2D and flags the session; only the mobile sheet says so.
 */
const AtlasCanvas = dynamic(() => import("@/components/three/AtlasCanvas"), { ssr: false });

const LOAD_TIMEOUT_MS = 8000;
/** Measured gzip size of the 3D chunk (three + R3F + scene: 238 KB, 2026-10-20); update when the real model ships. */
export const ATLAS_DOWNLOAD_LABEL = "~0.25 MB";

type Phase = "idle" | "loading" | "ready" | "failed";

let cachedTier: AtlasTier | null = null;
const tierSnapshot = () => (cachedTier ??= detectAtlasTier());
const noSubscribe = () => () => {};

/** Flags the session (the next page view is 2D-only) without tearing down the current UI. */
function reportFailure(reason: string) {
  flagAtlasFailure();
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    void import("@sentry/nextjs").then((Sentry) => Sentry.captureMessage(`atlas3d.fallback: ${reason}`, "warning"));
  }
}

/** Scene exceptions → 2D (§8.4). */
class SceneBoundary extends Component<{ onError: (reason: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(`exception:${error.message}`);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      media.addEventListener("change", cb);
      window.addEventListener("core-motion-change", cb);
      return () => {
        media.removeEventListener("change", cb);
        window.removeEventListener("core-motion-change", cb);
      };
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce",
    () => true,
  );
}

/** Loads the scene with the §8.4 timeout and failure handling. A failure is final for this page view. */
function useScene() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const timer = useRef<number | null>(null);
  const update = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const fail = useCallback(
    (reason: string) => {
      if (timer.current) window.clearTimeout(timer.current);
      if (phaseRef.current === "failed") return;
      reportFailure(reason);
      update("failed");
    },
    [update],
  );
  const start = useCallback(() => {
    if (phaseRef.current !== "idle") return;
    update("loading");
    timer.current = window.setTimeout(() => fail("timeout"), LOAD_TIMEOUT_MS);
  }, [fail, update]);
  const ready = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (phaseRef.current === "loading") update("ready");
  }, [update]);
  const reset = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (phaseRef.current !== "failed") update("idle");
  }, [update]);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);
  return { phase, start, ready, fail, reset };
}

export function Atlas3DGate({ children, ...atlas }: AtlasRendererProps & { children: ReactNode }) {
  const tier = useSyncExternalStore(noSubscribe, tierSnapshot, () => null);
  if (tier === "optin") return <OptInAtlas atlas={atlas}>{children}</OptInAtlas>;
  if (tier === "full") return <InlineAtlas atlas={atlas}>{children}</InlineAtlas>;
  return <div data-atlas-tier={tier ?? "pending"}>{children}</div>;
}

/** `full` tier: 2D first, then the scene loads near the viewport and cross-fades in. */
function InlineAtlas({ atlas, children }: { atlas: AtlasRendererProps; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const reducedMotion = useReducedMotion();
  const { phase, start, ready, fail } = useScene();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let idle: number | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (entry.isIntersecting && idle === null) {
          const run = () => start();
          idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(run, { timeout: 2000 }) : window.setTimeout(run, 200);
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [start]);

  const showScene = phase === "loading" || phase === "ready";
  return (
    <div ref={ref} className="relative" data-atlas-tier="full" data-atlas-phase={phase}>
      <div className={cn("transition-opacity duration-(--dur-moderate)", phase === "ready" && "opacity-0")}>{children}</div>
      {showScene && (
        <div className={cn("absolute inset-0 transition-opacity duration-(--dur-moderate)", phase === "ready" ? "opacity-100" : "opacity-0")} aria-hidden>
          <SceneBoundary onError={fail}>
            <AtlasCanvas {...atlas} active={near} reducedMotion={reducedMotion} onReady={ready} onFail={fail} />
          </SceneBoundary>
        </div>
      )}
      {phase === "loading" && (
        <p className="eyebrow pointer-events-none absolute inset-x-0 bottom-0 text-center text-secondary" aria-hidden>
          Preparing 3D view
        </p>
      )}
    </div>
  );
}

/** `optin` tier (mobile, Save-Data, slow networks, reduced motion): a full-screen sheet on request. */
function OptInAtlas({ atlas, children }: { atlas: AtlasRendererProps; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { phase, start, ready, fail, reset } = useScene();

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  function close() {
    setOpen(false);
    reset();
  }

  const selectedLabel = atlas.regions.find((r) => r.id === atlas.selected)?.label;
  return (
    <div data-atlas-tier="optin">
      {children}
      {/* Kept after a failure so focus can return to it; reopening explains that 3D isn't available. */}
      <Button
          ref={triggerRef}
          variant="ghost"
          className="mt-2 self-center px-2"
          onClick={() => {
            setOpen(true);
            start();
          }}
        >
          <Box aria-hidden className="size-5" /> View in 3D · {ATLAS_DOWNLOAD_LABEL}
        </Button>

      {open && (
        <div ref={panelRef} role="dialog" aria-modal="true" aria-label="3D body view" className="fixed inset-0 z-50 flex flex-col bg-subtle">
          <div className="flex items-center justify-between px-(--gutter) pt-3">
            <p className="font-display text-xl" aria-live="polite">
              {selectedLabel ? `Selected: ${selectedLabel}` : "Tap an area on the figure"}
            </p>
            <button type="button" onClick={close} className="inline-flex size-12 items-center justify-center rounded-pill">
              <X aria-hidden className="size-6" />
              <span className="sr-only">Close 3D view</span>
            </button>
          </div>
          <div className="relative min-h-0 flex-1">
            {phase === "failed" ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 px-(--gutter) text-center">
                <p>3D view isn&apos;t available on this device.</p>
                <Button variant="secondary" onClick={close}>
                  Close
                </Button>
              </div>
            ) : (
              <>
                <SceneBoundary onError={fail}>
                  <AtlasCanvas {...atlas} active reducedMotion={reducedMotion} onReady={ready} onFail={fail} />
                </SceneBoundary>
                {phase === "loading" && <p className="eyebrow pointer-events-none absolute inset-x-0 top-1/2 text-center text-secondary">Preparing 3D view</p>}
              </>
            )}
          </div>
          {/* Keyboard and screen-reader users choose areas here; the figure is a pointer convenience. */}
          <div className="flex gap-2 overflow-x-auto px-(--gutter) pt-2 pb-6" role="group" aria-label="Body areas">
            {atlas.regions
              .filter((r) => atlas.available.has(r.id))
              .map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={atlas.selected === r.id}
                  onClick={() => atlas.onSelect(r.id)}
                  className="min-h-12 shrink-0 rounded-pill border-[1.5px] border-hairline bg-card px-4 font-medium aria-pressed:border-(--atlas-region-active-outline) aria-pressed:bg-tint-line"
                >
                  {r.label}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
