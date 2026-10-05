import type { PatientRelation, RehabDomain, ServiceType } from "@/lib/domain/states";

export interface BookingFlowProps {
  initialService: ServiceType | null;
  initialCondition: string | null;
  conditions: { slug: string; name: string; domain: RehabDomain }[];
  domains: { slug: RehabDomain; name: string }[];
  prices: Partial<Record<ServiceType, { display: "exact" | "from"; amountPaise: number }>>;
  /** Paid checkout available per service (server-decided: pricing rules + environment). */
  checkoutEnabled: Record<ServiceType, boolean>;
  paymentsConfigured: boolean;
  turnstileSiteKey: string | null;
  checkoutTimeoutSeconds: number;
  businessName: string;
  /** Today's date in India (YYYY-MM-DD), from the server. */
  today: string;
}

export type StepId = "service" | "location" | "need" | "when" | "details" | "review" | "callback";

export interface PatientDetails {
  name: string;
  phone: string;
  email: string;
  relation: PatientRelation;
  address: string;
  notes: string;
  consent: boolean;
  familyConsent: boolean;
  preferredDate: string;
  preferredWindow: "" | "MORNING" | "AFTERNOON" | "EVENING";
}

export const EMPTY_DETAILS: PatientDetails = {
  name: "",
  phone: "",
  email: "",
  relation: "SELF",
  address: "",
  notes: "",
  consent: false,
  familyConsent: false,
  preferredDate: "",
  preferredWindow: "",
};

export function stepsFor(service: ServiceType | null, checkoutEnabled: Record<ServiceType, boolean>): StepId[] {
  if (service === "HOME") {
    return checkoutEnabled.HOME
      ? ["service", "location", "need", "when", "details", "review"]
      : ["service", "location", "need", "callback"];
  }
  if (service === "ONLINE") {
    return checkoutEnabled.ONLINE ? ["service", "need", "when", "details", "review"] : ["service", "need", "callback"];
  }
  return ["service"];
}

export const STEP_TITLES: Record<StepId, string> = {
  service: "What do you need?",
  location: "Where should we visit?",
  need: "What are you looking for help with?",
  when: "When suits you?",
  details: "Your details",
  review: "Review and pay",
  callback: "Request a call-back",
};
