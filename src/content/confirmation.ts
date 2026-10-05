/**
 * Markers for information that CORE has not yet confirmed
 * (docs/CONTENT_REQUIREMENTS.md §0). Any content object carrying `pending`
 * entries is not publishable; the content gate test enforces this.
 */
export type Pending = {
  /** Question id in CONTENT_REQUIREMENTS.md / BUSINESS_RULES.md, e.g. "C-CD-1". */
  ref: string;
  marker: "REQUIRES_DOCTOR_CONFIRMATION" | "BUSINESS_RULE_REQUIRES_CLARIFICATION";
  note: string;
};

export const requiresDoctorConfirmation = (ref: string, note: string): Pending => ({
  ref,
  marker: "REQUIRES_DOCTOR_CONFIRMATION",
  note,
});
