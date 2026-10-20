"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { formatIstTime } from "@/lib/booking/time";

/** Mirrors HOLD_EXTENSION_WINDOW_MS on the server (src/lib/booking/holds.ts). */
const EXTENSION_WINDOW_MS = 5 * 60_000;

/**
 * Shows how long the slot is held. Announces only at milestones (not every
 * second) to avoid screen-reader noise (WEBSITE_IMPLEMENTATION_PLAN §20).
 * In the final minutes it offers "Need more time?" once (WCAG 2.2.1).
 */
export function HoldCountdown({
  expiresAt,
  onExpire,
  canExtend = false,
  onExtend,
}: {
  expiresAt: string;
  onExpire: () => void;
  canExtend?: boolean;
  onExtend?: () => Promise<void>;
}) {
  const end = new Date(expiresAt).getTime();
  const [remaining, setRemaining] = useState(() => Math.max(0, end - Date.now()));
  const [extending, setExtending] = useState(false);

  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, end - Date.now());
      setRemaining(left);
      return left;
    };
    if (tick() === 0) {
      onExpire();
      return;
    }
    const id = window.setInterval(() => {
      if (tick() === 0) {
        window.clearInterval(id);
        onExpire();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [end, onExpire]);

  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const offerExtension = canExtend && Boolean(onExtend) && remaining > 0 && remaining <= EXTENSION_WINDOW_MS;
  const milestone =
    remaining <= 120_000
      ? `Your slot is held for 2 more minutes.${offerExtension ? " You can ask for more time once." : ""}`
      : offerExtension
        ? "Your slot is held for 5 more minutes. You can ask for more time once."
        : "";

  async function extend() {
    if (!onExtend) return;
    setExtending(true);
    try {
      await onExtend();
    } finally {
      setExtending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-md bg-subtle p-4">
      <p>
        Your slot is held until <strong>{formatIstTime(new Date(end))}</strong>{" "}
        <span className="font-mono text-secondary" aria-hidden>
          ({minutes}:{String(seconds).padStart(2, "0")})
        </span>
      </p>
      {offerExtension && (
        <Button variant="secondary" className="self-start" onClick={extend} disabled={extending}>
          {extending ? "Adding time…" : "Need more time?"}
        </Button>
      )}
      <p aria-live="polite" className="sr-only">
        {milestone}
      </p>
    </div>
  );
}
