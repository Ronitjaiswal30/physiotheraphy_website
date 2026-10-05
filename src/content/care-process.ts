import { requiresDoctorConfirmation } from "./confirmation";

/**
 * The care process shown as "The Recovery Line" (DESIGN_DIRECTION §1.4).
 * Describes a process — never an outcome. Step wording awaits CORE's confirmation (C-PH-2).
 */
export const RECOVERY_STEPS = [
  { title: "Assessment", body: "A physiotherapist understands your history, your movement and what you want to get back to." },
  { title: "Treatment plan", body: "Goals and a plan shaped around you — your condition, your home and your daily routine." },
  { title: "Guided rehabilitation", body: "Hands-on sessions and exercises, guided and adjusted as you go." },
  { title: "Progress", body: "Your plan is reviewed along the way, so it keeps fitting where you are." },
  { title: "Maintenance", body: "Ways to keep moving well once regular sessions end." },
] as const;

export const RECOVERY_STEPS_PENDING = requiresDoctorConfirmation("C-PH-2", "Confirm the care process steps and what happens at each.");

/** How a person gets from finding CORE to rehabilitation (storytelling, not a promise of outcomes). */
export const PATIENT_JOURNEY = [
  { title: "Discover", body: "Find the area of the body or kind of rehabilitation you need." },
  { title: "Understand", body: "See how CORE works and what it costs, upfront." },
  { title: "Book", body: "Choose home physiotherapy or an online consultation." },
  { title: "Assessment", body: "Your first session begins with an assessment." },
  { title: "Rehabilitation", body: "Sessions follow a plan made for you." },
  { title: "Progress", body: "Your plan is reviewed as you go." },
] as const;

/** Approved positioning (CORE brief) — phrased without superiority claims. */
export const WHY_CORE = [
  { title: "Rehabilitation across three areas", body: "Orthopedic, neurological, and respiratory & cardiopulmonary rehabilitation in one place." },
  { title: "Personalised care", body: "Plans are shaped around the person: their condition, goals and everyday life." },
  { title: "At home or online", body: "Physiotherapy at home for people who find travel difficult, or an online consultation to get started." },
  { title: "Prices shown upfront", body: "You can see what a consultation costs, and where home visit prices start, before you book." },
  { title: "Booking for someone else", body: "Families can arrange care for a parent or relative, with their permission." },
  { title: "Structured, modern physiotherapy", body: "Each programme follows a clear process — from assessment to maintenance." },
] as const;
