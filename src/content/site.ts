import { requiresDoctorConfirmation, type Pending } from "./confirmation";

/**
 * Site facts. Every unknown value is `null` — UI that depends on a null value
 * renders nothing (no placeholder phone numbers, addresses or hours ever ship).
 */
export interface SiteContent {
  /** Working public name. Final choice pending C-BR-6. */
  name: string;
  fullName: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  hours: string | null;
  emergencyNumber: string;
  pending: Pending[];
}

export const SITE: SiteContent = {
  name: "CORE",
  fullName: "Cognitive and Orthopedic Rehabilitation Excellence Center",
  phone: null,
  whatsapp: null,
  email: null,
  address: null,
  hours: null,
  /** India's national emergency number — a public fact, not CORE data. */
  emergencyNumber: "112",
  pending: [
    requiresDoctorConfirmation("C-BR-6", "Public brand name (CORE / CORE Rehabilitation / full name)."),
    requiresDoctorConfirmation("C-CO-4", "Primary phone number."),
    requiresDoctorConfirmation("C-CO-5", "WhatsApp Business number."),
    requiresDoctorConfirmation("C-CO-6", "Public email address."),
    requiresDoctorConfirmation("C-CO-1", "Whether a physical clinic exists; address and hours."),
  ],
};

/** wa.me link for the configured WhatsApp number, or null when not configured. */
export function whatsappHref(number: string | null): string | null {
  if (!number) return null;
  return `https://wa.me/${number.replace(/[^\d]/g, "")}`;
}

export function telHref(number: string | null): string | null {
  return number ? `tel:${number.replace(/[^\d+]/g, "")}` : null;
}
