"use client";

import { useEffect, useRef, useState } from "react";

import { Alert, Spinner } from "@/components/ui/Feedback";
import { track } from "@/lib/analytics/events";
import type { BookingStatus, PaymentStatus } from "@/lib/domain/states";

import { api } from "./client-api";

const SETTLED: BookingStatus[] = ["CONFIRMED", "ASSIGNED", "COMPLETED", "EXPIRED", "CANCELLED", "NO_SHOW", "NEEDS_REVIEW"];

/** Polls the server until the booking settles (webhook / reconciliation may confirm it after the browser callback). */
export function ConfirmationStatus({
  bookingRef,
  token,
  initialStatus,
  initialPaymentStatus,
}: {
  bookingRef: string;
  token: string;
  initialStatus: BookingStatus;
  initialPaymentStatus: PaymentStatus | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState(initialPaymentStatus);
  const [attempts, setAttempts] = useState(0);
  const tracked = useRef(false);

  useEffect(() => {
    if (SETTLED.includes(status) || attempts >= 20) return;
    const id = window.setTimeout(async () => {
      try {
        const r = await api<{ bookingStatus: BookingStatus; paymentStatus: PaymentStatus | null }>(`/api/bookings/${bookingRef}/status`, { token });
        setStatus(r.bookingStatus);
        setPaymentStatus(r.paymentStatus);
      } finally {
        setAttempts((n) => n + 1);
      }
    }, 3000);
    return () => window.clearTimeout(id);
  }, [status, attempts, bookingRef, token]);

  const confirmed = status === "CONFIRMED" || status === "ASSIGNED" || status === "COMPLETED";
  useEffect(() => {
    if (confirmed && !tracked.current) {
      tracked.current = true;
      track("booking_confirmed");
    }
  }, [confirmed]);

  if (confirmed) {
    return (
      <div role="status">
        <p className="font-mono text-sm text-success">Payment verified</p>
        <h1 className="text-4xl">Booking confirmed</h1>
      </div>
    );
  }
  if (status === "NEEDS_REVIEW") {
    return (
      <>
        <h1 className="text-3xl">We&apos;re checking your payment</h1>
        <Alert tone="warning" className="mt-4">
          Something about this payment needs a quick manual check. The CORE team will contact you — you don&apos;t need to pay again.
        </Alert>
      </>
    );
  }
  if (status === "EXPIRED" || status === "CANCELLED") {
    return (
      <>
        <h1 className="text-3xl">This booking is not active</h1>
        <Alert tone="warning" className="mt-4">
          {status === "EXPIRED" ? "The slot hold expired before payment was completed." : "This booking was cancelled."}
        </Alert>
      </>
    );
  }
  return (
    <>
      <h1 className="text-3xl">Confirming your payment…</h1>
      <div className="mt-4 flex items-center gap-3" aria-live="polite">
        {attempts < 20 ? (
          <>
            <Spinner label="Checking payment status" />
            <span>{paymentStatus === "FAILED" ? "The last payment attempt did not go through." : "This usually takes a few seconds."}</span>
          </>
        ) : (
          <Alert tone="info">
            We haven&apos;t received confirmation yet. If you paid, CORE will confirm it automatically — you don&apos;t need to pay again.
          </Alert>
        )}
      </div>
    </>
  );
}
