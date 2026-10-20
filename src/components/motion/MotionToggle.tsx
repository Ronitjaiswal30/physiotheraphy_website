"use client";

import { useSyncExternalStore } from "react";

import { MOTION_STORAGE_KEY } from "./motion-preference";

/**
 * Site-level "Reduce motion" switch (BUILD_ROADMAP Steps 3/8, DESIGN_DIRECTION §7.3).
 * It can only ever REDUCE motion: the OS setting always wins. The choice is stored
 * per browser and applied as `<html data-motion="reduce">`, which every CSS motion
 * primitive and the `motion-reduce:` variant respect. MOTION_BOOTSTRAP (root layout)
 * applies it before first paint so animations never start and then stop.
 */
const EVENT = "core-motion-change";
const OS_QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(OS_QUERY);
  media.addEventListener("change", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener(EVENT, callback);
  };
}

// Encoded as one string so the snapshot is a stable primitive.
const snapshot = () => `${window.matchMedia(OS_QUERY).matches ? "os" : ""}|${document.documentElement.dataset.motion === "reduce" ? "site" : ""}`;
const serverSnapshot = () => "|";

export function MotionToggle() {
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const osReduces = state.startsWith("os");
  const siteReduces = state.endsWith("site");

  function toggle() {
    const next = !siteReduces;
    if (next) document.documentElement.dataset.motion = "reduce";
    else delete document.documentElement.dataset.motion;
    try {
      if (next) localStorage.setItem(MOTION_STORAGE_KEY, "reduce");
      else localStorage.removeItem(MOTION_STORAGE_KEY);
    } catch {
      /* storage unavailable — the choice still applies for this page view */
    }
    window.dispatchEvent(new Event(EVENT));
  }

  if (osReduces) {
    return <p className="text-sm text-on-inverse-muted">Motion is reduced by your device setting.</p>;
  }
  return (
    <button
      type="button"
      aria-pressed={siteReduces}
      onClick={toggle}
      className="inline-flex min-h-11 items-center gap-3 self-start text-sm text-on-inverse"
    >
      <span
        aria-hidden
        className={`relative h-6 w-10 shrink-0 rounded-pill border-[1.5px] border-on-inverse-muted transition-colors duration-(--dur-fast) ${siteReduces ? "bg-on-inverse" : ""}`}
      >
        <span
          className={`absolute top-1/2 size-4 -translate-y-1/2 rounded-pill transition-[left] duration-(--dur-fast) ${siteReduces ? "left-[18px] bg-inverse" : "left-[2px] bg-on-inverse-muted"}`}
        />
      </span>
      Reduce motion
    </button>
  );
}
