"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { api, ClientApiError } from "@/components/booking/client-api";
import { Spinner } from "@/components/ui/Feedback";

type Result = { serviceable: true; zoneName: string; devFixture?: boolean } | { serviceable: false };

/**
 * Inline serviceability check — uses the existing GET /api/serviceability contract.
 * Never claims coverage on its own: the answer comes from CORE's service-area data.
 */
export function PincodeCheck() {
  const id = useId();
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }
    setChecking(true);
    try {
      setResult(await api<Result>(`/api/serviceability?pincode=${pincode}`));
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "We couldn't check right now.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <form onSubmit={check} className="flex flex-col gap-2" noValidate>
      <label htmlFor={id} className="text-sm font-semibold">
        Check whether we visit your area
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="PIN code"
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
          aria-describedby={`${id}-status`}
          aria-invalid={Boolean(error)}
          className="min-h-12 w-36 rounded-md border-[1.5px] border-control bg-card px-4 font-mono"
        />
        <button type="submit" disabled={checking} className="min-h-12 rounded-pill border-[1.5px] border-action-secondary px-5 font-semibold">
          {checking ? <Spinner label="Checking" /> : "Check"}
        </button>
      </div>
      <p id={`${id}-status`} aria-live="polite" className="min-h-6 text-sm">
        {error && <span className="font-semibold text-error">{error}</span>}
        {result?.serviceable === true && (
          <span>
            Good news — we visit this area.{" "}
            <Link href="/book?service=home" className="font-semibold underline">
              Continue
            </Link>
          </span>
        )}
        {result?.serviceable === false && (
          <span>
            We don&apos;t visit this PIN code yet.{" "}
            <Link href="/book?service=home" className="font-semibold underline">
              Request a call-back
            </Link>
          </span>
        )}
      </p>
    </form>
  );
}
