import type { ServiceType } from "@/lib/domain/states";

/**
 * Patient services. Names and CTA wording only — prices are NEVER stored here;
 * they come from the pricing source (DB) via `getPublicPricing()` and `<Price>`.
 */
export interface ServiceContent {
  code: ServiceType;
  /** URL value used in /book?service=… */
  param: "home" | "online";
  name: string;
  ctaLabel: string;
  summary: string;
  path: string;
}

export const SERVICES: Record<ServiceType, ServiceContent> = {
  HOME: {
    code: "HOME",
    param: "home",
    name: "Home Physiotherapy",
    ctaLabel: "Book Home Physiotherapy",
    summary: "A CORE physiotherapist visits you at home.",
    path: "/services/home-physiotherapy",
  },
  ONLINE: {
    code: "ONLINE",
    param: "online",
    name: "Online Consultation",
    ctaLabel: "Talk to a Physiotherapist Online",
    summary: "Speak with a CORE physiotherapist online. A good first step if you're not sure what you need.",
    path: "/services/online-consultation",
  },
};

export function serviceFromParam(param: string | null | undefined): ServiceType | null {
  if (param === "home") return "HOME";
  if (param === "online") return "ONLINE";
  return null;
}
