"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Field";

import { enrollTotp, verifyTotp, type ActionState } from "../../actions";

export function VerifyTotpForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(verifyTotp, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg bg-card p-6 shadow-1">
      <input type="hidden" name="factorId" value={factorId} />
      <Field label="6-digit code" hint="From your authenticator app">
        {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />}
      </Field>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" disabled={pending}>
        Verify
      </Button>
    </form>
  );
}

export function EnrollTotp() {
  const [enrollment, setEnrollment] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!enrollment) {
    return (
      <div className="flex flex-col gap-4 rounded-lg bg-card p-6 shadow-1">
        <p>Set up an authenticator app (for example Google Authenticator or 1Password) to protect this staff account.</p>
        {error && <Alert tone="error">{error}</Alert>}
        <Button
          onClick={async () => {
            const result = await enrollTotp();
            if ("error" in result) setError(result.error);
            else setEnrollment(result);
          }}
        >
          Start setup
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg bg-card p-6 shadow-1">
        <p className="mb-3">Scan this QR code with your authenticator app, then enter the 6-digit code.</p>
        {/* Supabase returns the QR code as an SVG data URI. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrollment.qrCode} alt="QR code for your authenticator app" className="size-48" />
        <p className="mt-3 text-sm text-secondary">
          Can&apos;t scan? Enter this key: <code className="font-mono break-all">{enrollment.secret}</code>
        </p>
      </div>
      <VerifyTotpForm factorId={enrollment.factorId} />
    </div>
  );
}
