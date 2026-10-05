"use client";

import { useEffect, useState } from "react";

import { formatIstTime } from "@/lib/booking/time";

/**
 * Shows how long the slot is held. Announces only at milestones (not every
 * second) to avoid screen-reader noise (WEBSITE_IMPLEMENTATION_PLAN §20).
 */
export function HoldCountdown({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const end = new Date(expiresAt).getTime();
  const [remaining, setRemaining] = useState(() => Math.max(0, end - Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, end - Date.now());
      setRemaining(left);
      if (left === 0) {
        window.clearInterval(id);
        onExpire();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [end, onExpire]);

  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const milestone = remaining <= 120_000 ? "Your slot is held for 2 more minutes." : "";

  return (
    <div className="rounded-md bg-subtle p-4">
      <p>
        Your slot is held until <strong>{formatIstTime(new Date(end))}</strong>{" "}
        <span className="font-mono text-secondary" aria-hidden>
          ({minutes}:{String(seconds).padStart(2, "0")})
        </span>
      </p>
      <p aria-live="polite" className="sr-only">
        {milestone}
      </p>
    </div>
  );
}
