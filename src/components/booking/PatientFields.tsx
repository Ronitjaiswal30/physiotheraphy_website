"use client";

import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";

import type { PatientDetails } from "./types";

type Errors = Partial<Record<keyof PatientDetails, string>>;

/** Contact + booking fields shared by the paid flow and the call-back form. */
export function PatientFields({
  value,
  onChange,
  errors,
  withAddress,
  withPreferredTime,
}: {
  value: PatientDetails;
  onChange: (patch: Partial<PatientDetails>) => void;
  errors: Errors;
  withAddress: boolean;
  withPreferredTime: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="font-semibold">Who is the physiotherapy for?</legend>
        {(
          [
            ["SELF", "Me"],
            ["FAMILY", "A family member"],
          ] as const
        ).map(([v, label]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-3">
            <input type="radio" name="relation" value={v} checked={value.relation === v} onChange={() => onChange({ relation: v })} className="size-5 accent-(--color-action-primary-bg)" />
            {label}
          </label>
        ))}
      </fieldset>

      <Field label={value.relation === "FAMILY" ? "Your name (the person we should contact)" : "Your name"} error={errors.name}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} autoComplete="name" value={value.name} onChange={(e) => onChange({ name: e.target.value })} />
        )}
      </Field>
      <Field label="Mobile number" hint="10-digit Indian mobile number" error={errors.phone}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} type="tel" inputMode="tel" autoComplete="tel-national" value={value.phone} onChange={(e) => onChange({ phone: e.target.value })} />
        )}
      </Field>
      <Field label="Email" optional hint="For your booking confirmation" error={errors.email}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} type="email" autoComplete="email" value={value.email} onChange={(e) => onChange({ email: e.target.value })} />
        )}
      </Field>

      {withAddress && (
        <Field label="Visit address" hint="House/flat, street and area" error={errors.address}>
          {({ id, describedBy, invalid }) => (
            <Textarea id={id} aria-describedby={describedBy} aria-invalid={invalid} autoComplete="street-address" value={value.address} onChange={(e) => onChange({ address: e.target.value })} />
          )}
        </Field>
      )}

      {withPreferredTime && (
        <>
          <Field label="Preferred date" optional error={errors.preferredDate}>
            {({ id, describedBy }) => (
              <Input id={id} aria-describedby={describedBy} type="date" value={value.preferredDate} onChange={(e) => onChange({ preferredDate: e.target.value })} />
            )}
          </Field>
          <Field label="Preferred time of day" optional>
            {({ id }) => (
              <Select id={id} value={value.preferredWindow} onChange={(e) => onChange({ preferredWindow: e.target.value as PatientDetails["preferredWindow"] })}>
                <option value="">No preference</option>
                <option value="MORNING">Morning</option>
                <option value="AFTERNOON">Afternoon</option>
                <option value="EVENING">Evening</option>
              </Select>
            )}
          </Field>
        </>
      )}

      <Field
        label="Anything we should know?"
        optional
        hint="Briefly describe what you need help with. Please don't include sensitive medical history here — your physiotherapist will ask during the assessment."
        error={errors.notes}
      >
        {({ id, describedBy, invalid }) => (
          <Textarea id={id} aria-describedby={describedBy} aria-invalid={invalid} maxLength={500} value={value.notes} onChange={(e) => onChange({ notes: e.target.value })} />
        )}
      </Field>

      {/* Consent wording is a DRAFT pending legal approval (C-LG-6). */}
      <div className="flex flex-col gap-1">
        <Checkbox
          checked={value.consent}
          onChange={(e) => onChange({ consent: e.target.checked })}
          aria-invalid={Boolean(errors.consent)}
          label="I agree to CORE processing these details to arrange physiotherapy and contact me about it."
        />
        {errors.consent && <p className="text-sm font-semibold text-error">{errors.consent}</p>}
        {value.relation === "FAMILY" && (
          <>
            <Checkbox
              checked={value.familyConsent}
              onChange={(e) => onChange({ familyConsent: e.target.checked })}
              aria-invalid={Boolean(errors.familyConsent)}
              label="I have the patient's permission to share their details."
            />
            {errors.familyConsent && <p className="text-sm font-semibold text-error">{errors.familyConsent}</p>}
          </>
        )}
      </div>
    </div>
  );
}

export function validateDetails(v: PatientDetails, opts: { withAddress: boolean }): Errors {
  const errors: Errors = {};
  if (v.name.trim().length < 2) errors.name = "Enter a name.";
  const digits = v.phone.replace(/[^\d]/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(digits)) errors.phone = "Enter a valid 10-digit Indian mobile number.";
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.email = "Enter a valid email address.";
  if (opts.withAddress && v.address.trim().length < 5) errors.address = "Enter the visit address.";
  if (!v.consent) errors.consent = "Please agree so we can arrange your physiotherapy.";
  if (v.relation === "FAMILY" && !v.familyConsent) errors.familyConsent = "Please confirm you have the patient's permission.";
  return errors;
}
