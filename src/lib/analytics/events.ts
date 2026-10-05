/**
 * Privacy-conscious analytics (PRE_IMPLEMENTATION_REVIEW §8.3). Exactly nine
 * events; properties limited to service, condition category slug and source.
 * No names, phones, emails, addresses, notes, booking refs or user ids.
 *
 * The analytics provider is not chosen yet (C-SO-3); until it is, events are a
 * no-op outside development.
 */
export const ANALYTICS_EVENTS = [
  "condition_selected",
  "service_selected",
  "booking_started",
  "slot_selected",
  "booking_details_completed",
  "payment_started",
  "payment_success",
  "payment_failed",
  "booking_confirmed",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export interface AnalyticsProps {
  service?: "home" | "online";
  condition?: string;
  source?: string;
}

export function track(event: AnalyticsEvent, props: AnalyticsProps = {}): void {
  const safe: AnalyticsProps = { service: props.service, condition: props.condition, source: props.source };
  if (process.env.NODE_ENV === "development") console.debug("[analytics]", event, safe);
}
