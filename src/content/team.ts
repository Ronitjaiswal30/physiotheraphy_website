import { requiresDoctorConfirmation } from "./confirmation";

/**
 * Clinical team — CONFIRMED DATA ONLY (CONTENT_REQUIREMENTS §2).
 * Empty until CORE supplies verified names, qualifications and registrations.
 * Never add a person here without written confirmation and documents (A-CO-5).
 */
export interface TeamMember {
  name: string;
  /** Exactly as on the degree certificate, e.g. "BPT, MPT (Neurology)". */
  qualifications: string;
  /** Council name and registration number, as supplied. */
  registration: string;
  specialties: ("orthopedic" | "neurological" | "cardiopulmonary")[];
  /** Optional short statement in the clinician's own words. */
  approach?: string;
  /** Path under /public; consented professional portrait only. */
  photo?: string;
}

export const TEAM: TeamMember[] = [];

export const TEAM_PENDING = requiresDoctorConfirmation("C-CL-1", "Clinical team names, qualifications, registration and photos.");
