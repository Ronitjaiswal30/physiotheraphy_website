"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Field";

import { devLogin, staffLogin, type ActionState } from "../../actions";

export function StaffLoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(staffLogin, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg bg-card p-6 shadow-1">
      <Field label="Email">{({ id }) => <Input id={id} name="email" type="email" autoComplete="username" required />}</Field>
      <Field label="Password">{({ id }) => <Input id={id} name="password" type="password" autoComplete="current-password" required />}</Field>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" disabled={pending}>
        Sign in
      </Button>
      <p className="text-sm text-secondary">Two-factor authentication is required after sign-in.</p>
    </form>
  );
}

export function DevLoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(devLogin, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg border-2 border-dashed border-warning bg-card p-6">
      <p className="font-semibold">Development-only login</p>
      <p className="text-sm text-secondary">Available only when APP_ENV=development. Rejected in staging and production.</p>
      <Field label="Development admin password">
        {({ id }) => <Input id={id} name="password" type="password" autoComplete="current-password" required />}
      </Field>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" variant="secondary" disabled={pending}>
        Sign in (development)
      </Button>
    </form>
  );
}
