"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Amount } from "@/components/pricing/Amount";
import { Button } from "@/components/ui/Button";
import { Home, Laptop } from "lucide-react";

import { Alert, Skeleton, Spinner } from "@/components/ui/Feedback";
import { Field, Input, Select } from "@/components/ui/Field";
import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";
import { track } from "@/lib/analytics/events";
import { addDays, formatIstDate, formatIstTime } from "@/lib/booking/time";
import type { ServiceType } from "@/lib/domain/states";

import { checkServiceability, createLead, createOrder, createReservation, extendHold, listSlots, verifyPayment } from "./booking-adapter";
import { ClientApiError, type ReservationDto, type SlotDto } from "./client-api";
import { HoldCountdown } from "./HoldCountdown";
import { PatientFields, validateDetails } from "./PatientFields";
import { getPaymentClient } from "./payment-client";
import { Turnstile } from "./Turnstile";
import { EMPTY_DETAILS, STEP_TITLES, stepsFor, type BookingFlowProps, type PatientDetails, type StepId } from "./types";

const DRAFT_KEY = "core-booking-draft";

interface Draft {
  service: ServiceType | null;
  pincode: string;
  zoneName: string | null;
  serviceable: boolean | null;
  condition: string;
  date: string;
  slot: SlotDto | null;
  details: Omit<PatientDetails, "notes">;
  idempotencyKey: string | null;
  reservation: ReservationDto | null;
}

function readDraft(): Partial<Draft> {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") as Partial<Draft>;
  } catch {
    return {};
  }
}

const noopSubscribe = () => () => {};

/**
 * The draft lives in sessionStorage, which only exists in the browser, so the flow
 * renders after hydration and initialises its state from the draft synchronously.
 */
export function BookingFlow(props: BookingFlowProps) {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!hydrated) {
    return (
      <div aria-busy className="flex min-h-[36rem] flex-col gap-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  return <BookingFlowInner {...props} draft={readDraft()} />;
}

function BookingFlowInner({ draft: d, ...props }: BookingFlowProps & { draft: Partial<Draft> }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Restored from the draft after a refresh (notes are never persisted — health information).
  const [service, setService] = useState<ServiceType | null>(props.initialService ?? d.service ?? null);
  const [pincode, setPincode] = useState(d.pincode ?? "");
  const [serviceable, setServiceable] = useState<boolean | null>(d.serviceable ?? null);
  const [zoneName, setZoneName] = useState<string | null>(d.zoneName ?? null);
  const [condition, setCondition] = useState(props.initialCondition ?? d.condition ?? "");
  const [date, setDate] = useState(d.date && d.date >= props.today ? d.date : props.today);
  const [slot, setSlot] = useState<SlotDto | null>(d.slot ?? null);
  const [details, setDetails] = useState<PatientDetails>({ ...EMPTY_DETAILS, ...d.details });
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(d.idempotencyKey ?? null);
  const [reservation, setReservation] = useState<ReservationDto | null>(
    d.reservation && new Date(d.reservation.holdExpiresAt) > new Date() ? d.reservation : null,
  );
  const [leadDone, setLeadDone] = useState(false);

  useEffect(() => {
    const { notes: _notes, ...safeDetails } = details;
    void _notes;
    const draft: Draft = { service, pincode, zoneName, serviceable, condition, date, slot, details: safeDetails, idempotencyKey, reservation };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* storage unavailable (private mode) — the flow still works in memory */
    }
  }, [service, pincode, zoneName, serviceable, condition, date, slot, details, idempotencyKey, reservation]);

  const steps = useMemo(() => stepsFor(service, props.checkoutEnabled), [service, props.checkoutEnabled]);
  // "What do you need?" is skipped when the entry link already chose the service.
  const requested = (searchParams.get("step") as StepId | null) ?? (props.initialService ? steps[1] ?? "service" : "service");

  // Never show a step whose prerequisites are missing (e.g. a shared URL or a lost draft).
  const firstIncomplete = useMemo<StepId>(() => {
    for (const s of steps) {
      if (s === "service" && !service) return s;
      if (s === "location" && serviceable !== true) return s;
      if (s === "need" && service === "HOME" && !condition) return s;
      if (s === "when" && !slot) return s;
      if (s === "details" && !reservation) return s;
    }
    return steps[steps.length - 1];
  }, [steps, service, serviceable, condition, slot, reservation]);
  const step: StepId = steps.indexOf(requested) !== -1 && steps.indexOf(requested) <= steps.indexOf(firstIncomplete) ? requested : firstIncomplete;
  const stepIndex = steps.indexOf(step);

  const goTo = useCallback(
    (next: StepId) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("step", next);
      if (service) params.set("service", SERVICES[service].param);
      if (condition) params.set("condition", condition);
      else params.delete("condition");
      router.push(`${pathname}?${params.toString()}`, { scroll: true });
    },
    [router, pathname, searchParams, service, condition],
  );
  const next = () => goTo(steps[stepIndex + 1]);

  // Move focus to the step heading on every step change (screen readers, keyboard users).
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  if (leadDone) {
    return (
      <section aria-labelledby="done-title" className="flex flex-col gap-4">
        <h1 id="done-title" ref={headingRef} tabIndex={-1} className="text-3xl outline-none">
          Request received
        </h1>
        <p className="text-lg">
          Thank you. A member of the {props.businessName} team will call you back on the number you gave us.
        </p>
        <Alert tone="info">
          This is not an emergency service. In a medical emergency call <strong>{SITE.emergencyNumber}</strong>.
        </Alert>
      </section>
    );
  }

  const conditionName = props.conditions.find((c) => c.slug === condition)?.name;
  return (
    <div className="grid min-h-[36rem] grid-cols-1 content-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
      {/* Same min-height as the pre-hydration skeleton, so swapping them causes no layout shift. */}
    <div className="flex min-w-0 flex-col gap-6">
      {steps.length > 1 && (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-sm text-secondary">
            Step {stepIndex + 1} of {steps.length}
          </p>
          <div aria-hidden className="h-[3px] w-full overflow-hidden rounded-pill bg-subtle">
            <div className="h-full rounded-pill bg-line transition-[width] duration-(--dur-moderate) ease-out" style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
          </div>
        </div>
      )}
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl outline-none">
        {STEP_TITLES[step]}
      </h1>

      {step === "service" && (
        <ServiceStep
          props={props}
          value={service}
          onChoose={(s) => {
            setService(s);
            setSlot(null);
            setReservation(null);
            track("service_selected", { service: SERVICES[s].param });
            track("booking_started", { service: SERVICES[s].param });
          }}
          onContinue={() => goTo(stepsFor(service, props.checkoutEnabled)[1])}
        />
      )}

      {step === "location" && (
        <LocationStep
          pincode={pincode}
          serviceable={serviceable}
          zoneName={zoneName}
          onPincode={(p) => {
            setPincode(p);
            setServiceable(null);
            setSlot(null);
          }}
          onChecked={(ok, zone) => {
            setServiceable(ok);
            setZoneName(zone);
          }}
          onContinue={next}
          unservedForm={
            <CallbackForm
              props={props}
              service="HOME"
              pincode={pincode}
              condition={condition}
              details={details}
              setDetails={setDetails}
              onDone={() => setLeadDone(true)}
              intro="We don't visit this PIN code yet. Leave your details and the CORE team will call you back."
            />
          }
        />
      )}

      {step === "need" && (
        <NeedStep
          props={props}
          required={service === "HOME"}
          value={condition}
          onChange={(c) => {
            setCondition(c);
            if (c) track("condition_selected", { condition: c, service: service ? SERVICES[service].param : undefined });
          }}
          onContinue={next}
        />
      )}

      {step === "when" && service && (
        <WhenStep
          today={props.today}
          service={service}
          pincode={pincode}
          date={date}
          slot={slot}
          onDate={(d) => {
            setDate(d);
            setSlot(null);
          }}
          onSlot={(s) => {
            setSlot(s);
            setReservation(null);
            setIdempotencyKey(null);
            track("slot_selected", { service: SERVICES[service].param });
          }}
          onContinue={next}
        />
      )}

      {step === "details" && service && slot && (
        <DetailsStep
          props={props}
          service={service}
          slot={slot}
          condition={condition}
          pincode={pincode}
          details={details}
          setDetails={setDetails}
          idempotencyKey={idempotencyKey}
          setIdempotencyKey={setIdempotencyKey}
          onReserved={(r) => {
            setReservation(r);
            track("booking_details_completed", { service: SERVICES[service].param });
            goTo("review");
          }}
          onSlotTaken={() => {
            setSlot(null);
            goTo("when");
          }}
        />
      )}

      {step === "review" && service && slot && reservation && (
        <ReviewStep
          props={props}
          service={service}
          slot={slot}
          condition={condition}
          details={details}
          reservation={reservation}
          onHoldExtended={(holdExpiresAt) => setReservation({ ...reservation, holdExpiresAt, holdExtended: true })}
          onExpired={() => {
            setReservation(null);
            setIdempotencyKey(null);
            setSlot(null);
          }}
          onFindNewTime={() => goTo("when")}
          onConfirmedNavigate={(url) => {
            try {
              sessionStorage.removeItem(DRAFT_KEY);
            } catch {
              /* ignore */
            }
            router.push(url);
          }}
        />
      )}

      {step === "callback" && service && (
        <CallbackForm
          props={props}
          service={service}
          pincode={pincode}
          condition={condition}
          details={details}
          setDetails={setDetails}
          onDone={() => setLeadDone(true)}
          intro={
            service === "HOME"
              ? "Home visit prices depend on your needs, so CORE confirms your visit and its price with you by phone. Leave your details and we'll call you back."
              : "Leave your details and the CORE team will call you back to arrange your consultation."
          }
        />
      )}

      {stepIndex > 0 && (
        <button type="button" onClick={() => router.back()} className="self-start py-3 font-semibold text-action-secondary underline-offset-4 hover:underline">
          ← Back
        </button>
      )}
    </div>
      <BookingSummary
        service={service}
        prices={props.prices}
        zoneName={serviceable ? zoneName : null}
        conditionName={conditionName}
        slot={slot}
        reservation={reservation}
      />
    </div>
  );
}

/** Desktop "Your booking" summary — mirrors choices already made; amounts only from the server. */
function BookingSummary({
  service,
  prices,
  zoneName,
  conditionName,
  slot,
  reservation,
}: {
  service: ServiceType | null;
  prices: BookingFlowProps["prices"];
  zoneName: string | null;
  conditionName?: string;
  slot: SlotDto | null;
  reservation: ReservationDto | null;
}) {
  const price = service ? prices[service] : undefined;
  return (
    <aside aria-label="Your booking" className="hidden lg:block">
      <div className="sticky top-28 flex flex-col gap-4 rounded-lg border border-hairline bg-card p-6">
        <p className="eyebrow text-secondary">Your booking</p>
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-secondary">Service</dt>
            <dd className="font-semibold">{service ? SERVICES[service].name : "—"}</dd>
          </div>
          {zoneName && (
            <div>
              <dt className="text-secondary">Area</dt>
              <dd>{zoneName}</dd>
            </div>
          )}
          {conditionName && (
            <div>
              <dt className="text-secondary">For</dt>
              <dd>{conditionName}</dd>
            </div>
          )}
          {slot && (
            <div>
              <dt className="text-secondary">When</dt>
              <dd>
                {formatIstDate(new Date(slot.startsAt))}, {formatIstTime(new Date(slot.startsAt))}
              </dd>
            </div>
          )}
          <div className="border-t border-hairline pt-3">
            <dt className="text-secondary">{reservation ? "Amount" : "Price"}</dt>
            <dd className="text-lg">
              {reservation ? (
                <Amount paise={reservation.finalAmountPaise} />
              ) : price ? (
                <>
                  {price.display === "from" ? "from " : ""}
                  <Amount paise={price.amountPaise} />
                </>
              ) : (
                "—"
              )}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-secondary">Not for emergencies — call {SITE.emergencyNumber}.</p>
      </div>
    </aside>
  );
}

// ── Steps ─────────────────────────────────────────────────────────────────────

function PriceLabel({ props, service }: { props: BookingFlowProps; service: ServiceType }) {
  const price = props.prices[service];
  if (!price) return null;
  return (
    <span>
      {price.display === "from" ? "from " : ""}
      <Amount paise={price.amountPaise} />
    </span>
  );
}

function ServiceStep({
  props,
  value,
  onChoose,
  onContinue,
}: {
  props: BookingFlowProps;
  value: ServiceType | null;
  onChoose: (s: ServiceType) => void;
  onContinue: () => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="sr-only">Choose a service</legend>
      {(["HOME", "ONLINE"] as const).map((s) => (
        <label
          key={s}
          className="flex cursor-pointer items-start gap-4 rounded-lg border-[1.5px] border-hairline bg-card p-5 has-checked:border-control has-checked:shadow-1"
        >
          <input type="radio" name="service" className="mt-1.5 size-5 shrink-0 accent-(--color-action-primary-bg)" checked={value === s} onChange={() => onChoose(s)} />
          <span className="flex flex-1 flex-col gap-1">
            <span className="text-lg font-semibold">{SERVICES[s].name}</span>
            <span className="text-secondary">{SERVICES[s].summary}</span>
            <PriceLabel props={props} service={s} />
          </span>
          {s === "HOME" ? <Home aria-hidden className="size-7 shrink-0 text-accent" /> : <Laptop aria-hidden className="size-7 shrink-0 text-accent" />}
        </label>
      ))}
      <Button className="mt-2 self-start" disabled={!value} onClick={onContinue}>
        Continue
      </Button>
    </fieldset>
  );
}

function LocationStep({
  pincode,
  serviceable,
  zoneName,
  onPincode,
  onChecked,
  onContinue,
  unservedForm,
}: {
  pincode: string;
  serviceable: boolean | null;
  zoneName: string | null;
  onPincode: (p: string) => void;
  onChecked: (ok: boolean, zone: string | null) => void;
  onContinue: () => void;
  unservedForm: React.ReactNode;
}) {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    setError(null);
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }
    setChecking(true);
    try {
      const r = await checkServiceability(pincode);
      onChecked(r.serviceable, r.zoneName ?? null);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "We couldn't check right now. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-secondary">We’ll check that a CORE physiotherapist can visit you before asking anything else.</p>
      <Field label="PIN code" error={error ?? undefined}>
        {({ id, describedBy, invalid }) => (
          <div className="flex gap-3">
            <Input
              id={id}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              className="max-w-48"
              value={pincode}
              onChange={(e) => onPincode(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && check()}
            />
            <Button variant="secondary" onClick={check} disabled={checking}>
              {checking ? <Spinner label="Checking" /> : "Check"}
            </Button>
          </div>
        )}
      </Field>
      {serviceable === true && (
        <>
          <Alert tone="success" title="Good news — we visit this area.">
            {zoneName}
          </Alert>
          <Button className="self-start" onClick={onContinue}>
            Continue
          </Button>
        </>
      )}
      {serviceable === false && unservedForm}
    </div>
  );
}

function NeedStep({
  props,
  required,
  value,
  onChange,
  onContinue,
}: {
  props: BookingFlowProps;
  required: boolean;
  value: string;
  onChange: (slug: string) => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Field label="Condition or reason" optional={!required} hint={required ? undefined : "Not sure? Choose “Not sure yet” — your physiotherapist will help."}>
        {({ id, describedBy }) => (
          <Select id={id} aria-describedby={describedBy} value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="">{required ? "Choose one…" : "Not sure yet"}</option>
            {props.domains.map((d) => (
              <optgroup key={d.slug} label={d.name}>
                {props.conditions
                  .filter((c) => c.domain === d.slug)
                  .map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Select>
        )}
      </Field>
      <Button className="self-start" disabled={required && !value} onClick={onContinue}>
        Continue
      </Button>
    </div>
  );
}

function WhenStep({
  today,
  service,
  pincode,
  date,
  slot,
  onDate,
  onSlot,
  onContinue,
}: {
  today: string;
  service: ServiceType;
  pincode: string;
  date: string;
  slot: SlotDto | null;
  onDate: (d: string) => void;
  onSlot: (s: SlotDto) => void;
  onContinue: () => void;
}) {
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; slots?: SlotDto[]; error?: string } | null>(null);
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i)), [today]);
  const requestKey = `${service}|${pincode}|${date}|${reload}`;
  // Loading is derived: the stored result belongs to a different request until it resolves.
  const current = result?.key === requestKey ? result : null;
  const slots = current?.slots ?? null;
  const error = current?.error ?? null;

  useEffect(() => {
    let cancelled = false;
    listSlots({ service: SERVICES[service].param, date, pincode: service === "HOME" ? pincode : undefined })
      .then((r) => !cancelled && setResult({ key: requestKey, slots: r.slots }))
      .catch((e) => !cancelled && setResult({ key: requestKey, error: e instanceof ClientApiError ? e.message : "We couldn't load times." }));
    return () => {
      cancelled = true;
    };
  }, [service, pincode, date, requestKey]);

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="min-w-0">
        <legend className="mb-2 font-semibold">Date</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {days.map((d) => {
            const dt = new Date(`${d}T12:00:00+05:30`);
            return (
              <label key={d} className="relative flex min-h-16 min-w-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border-[1.5px] border-hairline bg-card px-3 has-checked:border-control has-checked:bg-subtle">
                <input type="radio" name="date" className="sr-only" checked={date === d} onChange={() => onDate(d)} />
                <span className="text-sm text-secondary">{dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}</span>
                <span className="font-semibold">{dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="min-w-0" aria-busy={slots === null && !error}>
        <legend className="mb-2 font-semibold">Time on {formatIstDate(new Date(`${date}T12:00:00+05:30`))}</legend>
        {error && (
          <Alert tone="error" title="Times couldn't be loaded">
            {error}{" "}
            <button type="button" className="font-semibold underline" onClick={() => setReload((n) => n + 1)}>
              Try again
            </button>
          </Alert>
        )}
        {!error && slots === null && <Spinner label="Loading available times" />}
        {slots?.length === 0 && <Alert tone="info">No times are available on this date. Please choose another date.</Alert>}
        {slots && slots.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {slots.map((s) => (
              <label key={s.id} className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-md border-[1.5px] border-hairline bg-card px-3 font-semibold has-checked:border-control has-checked:bg-subtle">
                <input type="radio" name="slot" className="sr-only" checked={slot?.id === s.id} onChange={() => onSlot(s)} />
                {formatIstTime(new Date(s.startsAt))}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <Button className="self-start" disabled={!slot} onClick={onContinue}>
        Continue
      </Button>
    </div>
  );
}

function DetailsStep({
  props,
  service,
  slot,
  condition,
  pincode,
  details,
  setDetails,
  idempotencyKey,
  setIdempotencyKey,
  onReserved,
  onSlotTaken,
}: {
  props: BookingFlowProps;
  service: ServiceType;
  slot: SlotDto;
  condition: string;
  pincode: string;
  details: PatientDetails;
  setDetails: React.Dispatch<React.SetStateAction<PatientDetails>>;
  idempotencyKey: string | null;
  setIdempotencyKey: (k: string) => void;
  onReserved: (r: ReservationDto) => void;
  onSlotTaken: () => void;
}) {
  const [errors, setErrors] = useState<ReturnType<typeof validateDetails>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>();
  const onToken = useCallback((t: string | undefined) => setTurnstileToken(t), []);

  async function submit() {
    const found = validateDetails(details, { withAddress: service === "HOME" });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (props.turnstileSiteKey && !turnstileToken) {
      setApiError("Please complete the security check.");
      return;
    }
    setSubmitting(true);
    setApiError(null);
    // One idempotency key per attempt: a retry or refresh returns the same booking.
    const key = idempotencyKey ?? crypto.randomUUID();
    setIdempotencyKey(key);
    try {
      const reservation = await createReservation({
          idempotencyKey: key,
          service: SERVICES[service].param,
          slotId: slot.id,
          conditionSlug: condition || undefined,
          name: details.name,
          phone: details.phone,
          email: details.email,
          relation: details.relation,
          address: service === "HOME" ? details.address : undefined,
          pincode: service === "HOME" ? pincode : undefined,
          notes: details.notes || undefined,
          consent: details.consent,
          familyConsent: details.relation === "FAMILY" ? details.familyConsent : undefined,
          turnstileToken,
          source: "book",
      });
      onReserved(reservation);
    } catch (e) {
      if (e instanceof ClientApiError && e.code === "SLOT_UNAVAILABLE") onSlotTaken();
      setApiError(e instanceof ClientApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-secondary">
        {SERVICES[service].name} · {formatIstDate(new Date(slot.startsAt))}, {formatIstTime(new Date(slot.startsAt))}
      </p>
      <PatientFields
        value={details}
        onChange={(patch) => setDetails((d) => ({ ...d, ...patch }))}
        errors={errors}
        withAddress={service === "HOME"}
        withPreferredTime={false}
      />
      <Turnstile siteKey={props.turnstileSiteKey} onToken={onToken} />
      {apiError && <Alert tone="error">{apiError}</Alert>}
      <Button className="self-start" onClick={submit} disabled={submitting}>
        {submitting ? <Spinner label="Holding your slot" /> : "Continue to review"}
      </Button>
      <p className="text-sm text-secondary">Continuing holds your chosen time for a few minutes while you pay.</p>
    </div>
  );
}

function ReviewStep({
  props,
  service,
  slot,
  condition,
  details,
  reservation,
  onHoldExtended,
  onExpired,
  onFindNewTime,
  onConfirmedNavigate,
}: {
  props: BookingFlowProps;
  service: ServiceType;
  slot: SlotDto;
  condition: string;
  details: PatientDetails;
  reservation: ReservationDto;
  onHoldExtended: (holdExpiresAt: string) => void;
  onExpired: () => void;
  onFindNewTime: () => void;
  onConfirmedNavigate: (url: string) => void;
}) {
  const [expired, setExpired] = useState(new Date(reservation.holdExpiresAt) <= new Date());
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const handleExpire = useCallback(() => setExpired(true), []);
  const conditionName = props.conditions.find((c) => c.slug === condition)?.name;

  const payments = getPaymentClient(props.paymentsConfigured);
  useEffect(() => {
    payments.prepare().catch(() => setError("The payment window couldn't load. Check your connection and try again."));
  }, [payments]);

  async function requestMoreTime() {
    setError(null);
    try {
      const { holdExpiresAt } = await extendHold(reservation.bookingRef, reservation.accessToken);
      onHoldExtended(holdExpiresAt);
    } catch (e) {
      if (e instanceof ClientApiError && e.code === "HOLD_ALREADY_EXTENDED") onHoldExtended(reservation.holdExpiresAt);
      if (e instanceof ClientApiError && e.code === "HOLD_EXPIRED") setExpired(true);
      setError(e instanceof ClientApiError ? e.message : "We couldn't add more time. Please try again.");
    }
  }

  const confirmationUrl = `/booking/${reservation.bookingRef}?t=${encodeURIComponent(reservation.accessToken)}`;

  async function pay() {
    setError(null);
    setPaying(true);
    try {
      const order = await createOrder(reservation.bookingRef, reservation.accessToken);
      track("payment_started", { service: SERVICES[service].param });
      await payments.start(
        order,
        { businessName: props.businessName, description: SERVICES[service].name, timeoutSeconds: props.checkoutTimeoutSeconds },
        {
          // The gateway response is UNVERIFIED. Only the server's verification (or webhook) confirms the booking.
          onGatewayResponse: async (response) => {
            try {
              const verified = await verifyPayment({ ref: reservation.bookingRef, token: reservation.accessToken, ...response });
              if (verified.paymentStatus === "SUCCESS") track("payment_success", { service: SERVICES[service].param });
            } catch {
              // The confirmation page polls the server; webhook/reconciliation settle the booking.
            }
            onConfirmedNavigate(confirmationUrl);
          },
          onDismiss: () => {
            setPaying(false);
            setError(`Payment not completed. Your slot is held until ${formatIstTime(new Date(reservation.holdExpiresAt))}.`);
          },
          onFailure: (message) => {
            setPaying(false);
            track("payment_failed", { service: SERVICES[service].param });
            setError(`${message} You can try again while your slot is held.`);
          },
        },
      );
    } catch (e) {
      setPaying(false);
      if (e instanceof ClientApiError && e.code === "HOLD_EXPIRED") setExpired(true);
      setError(e instanceof ClientApiError ? e.message : "We couldn't start the payment. Please try again.");
    }
  }

  if (expired) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="warning" title="Your hold expired">
          The time you chose is no longer held. Your details are saved — pick a new time to continue.
        </Alert>
        <Button
          className="self-start"
          onClick={() => {
            onExpired();
            onFindNewTime();
          }}
        >
          Find a new time
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid gap-x-6 gap-y-3 rounded-lg border border-hairline bg-card p-5 sm:grid-cols-[auto_1fr]">
        <dt className="text-secondary">Booking ID</dt>
        <dd className="font-mono">{reservation.bookingRef}</dd>
        <dt className="text-secondary">Service</dt>
        <dd>{SERVICES[service].name}</dd>
        {conditionName && (
          <>
            <dt className="text-secondary">For</dt>
            <dd>{conditionName}</dd>
          </>
        )}
        <dt className="text-secondary">When</dt>
        <dd>
          {formatIstDate(new Date(slot.startsAt))}, {formatIstTime(new Date(slot.startsAt))} (India time)
        </dd>
        {service === "HOME" && (
          <>
            <dt className="text-secondary">Address</dt>
            <dd>{details.address}</dd>
          </>
        )}
        <dt className="text-secondary">Amount</dt>
        <dd className="text-lg">
          <Amount paise={reservation.finalAmountPaise} />
        </dd>
      </dl>

      <HoldCountdown
        expiresAt={reservation.holdExpiresAt}
        onExpire={handleExpire}
        canExtend={!reservation.holdExtended && !paying}
        onExtend={requestMoreTime}
      />

      {/* Cancellation & refund policy is not yet defined by CORE (BUSINESS_RULES P-4). */}
      <p className="text-sm text-secondary">Cancellation and refund terms will be published before online booking opens to patients.</p>

      {!props.paymentsConfigured && (
        <Alert tone="warning" title="Payments are not configured in this environment">
          Razorpay TEST keys have not been set, so payment cannot start.
        </Alert>
      )}
      {error && <Alert tone="error">{error}</Alert>}

      <Button className="self-start" onClick={pay} disabled={paying || !props.paymentsConfigured}>
        {paying ? <Spinner label="Opening payment" /> : <>Pay <Amount paise={reservation.finalAmountPaise} /></>}
      </Button>
    </div>
  );
}

function CallbackForm({
  props,
  service,
  pincode,
  condition,
  details,
  setDetails,
  onDone,
  intro,
}: {
  props: BookingFlowProps;
  service: ServiceType;
  pincode: string;
  condition: string;
  details: PatientDetails;
  setDetails: React.Dispatch<React.SetStateAction<PatientDetails>>;
  onDone: () => void;
  intro: string;
}) {
  const [errors, setErrors] = useState<ReturnType<typeof validateDetails>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>();
  const onToken = useCallback((t: string | undefined) => setTurnstileToken(t), []);

  async function submit() {
    const found = validateDetails(details, { withAddress: false });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (props.turnstileSiteKey && !turnstileToken) {
      setApiError("Please complete the security check.");
      return;
    }
    setSubmitting(true);
    setApiError(null);
    try {
      await createLead({
          service: SERVICES[service].param,
          name: details.name,
          phone: details.phone,
          email: details.email,
          pincode: pincode || undefined,
          conditionSlug: condition || undefined,
          relation: details.relation,
          preferredDate: details.preferredDate || undefined,
          preferredWindow: details.preferredWindow || undefined,
          notes: details.notes || undefined,
          consent: details.consent,
          turnstileToken,
          source: "book",
      });
      onDone();
    } catch (e) {
      setApiError(e instanceof ClientApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-lg">{intro}</p>
      <PatientFields value={details} onChange={(patch) => setDetails((d) => ({ ...d, ...patch }))} errors={errors} withAddress={false} withPreferredTime />
      <Turnstile siteKey={props.turnstileSiteKey} onToken={onToken} />
      {apiError && <Alert tone="error">{apiError}</Alert>}
      <Button className="self-start" onClick={submit} disabled={submitting}>
        {submitting ? <Spinner label="Sending" /> : "Request a call-back"}
      </Button>
    </div>
  );
}
