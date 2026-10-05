import { describe, expect, it } from "vitest";

import { CONDITIONS } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { REGIONS, REGION_IDS } from "@/content/regions";
import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";
import { signDevSession, verifyDevSession } from "@/lib/auth/dev-session";

describe("content model (single source, nothing invented)", () => {
  it("lists exactly the conditions supplied by CORE (15 orthopedic incl. 'other', 10 neurological, 2 cardiopulmonary)", () => {
    const count = (d: string) => CONDITIONS.filter((c) => c.domain === d).length;
    expect([count("orthopedic"), count("neurological"), count("cardiopulmonary")]).toEqual([15, 10, 2]);
    expect(new Set(CONDITIONS.map((c) => c.slug)).size).toBe(CONDITIONS.length);
  });

  it("never maps neurological or cardiopulmonary conditions to body regions", () => {
    for (const c of CONDITIONS.filter((c) => c.domain !== "orthopedic")) expect(c.regions, c.slug).toEqual([]);
  });

  it("only uses known atlas regions, and every region has at least one condition", () => {
    const used = new Set(CONDITIONS.flatMap((c) => c.regions));
    for (const r of used) expect(REGION_IDS).toContain(r);
    for (const r of REGIONS) expect(used.has(r.id), r.id).toBe(true);
  });

  it("keeps every condition unpublished and flagged until a clinician confirms it", () => {
    for (const c of CONDITIONS) {
      expect(c.published).toBe(false);
      expect(c.pending.some((p) => p.ref === "C-CD-6")).toBe(true);
    }
  });

  it("stores no prices in content", () => {
    expect(JSON.stringify({ SERVICES, DOMAINS, CONDITIONS })).not.toMatch(/₹|\b749\b|\b250\b|amount/i);
  });

  it("ships no invented contact details", () => {
    expect([SITE.phone, SITE.whatsapp, SITE.email, SITE.address, SITE.hours]).toEqual([null, null, null, null, null]);
  });
});

describe("development-only admin session", () => {
  const secret = "s".repeat(40);
  it("verifies a signed, unexpired session and rejects tampering or expiry", () => {
    const now = Date.now();
    const cookie = signDevSession("staff-1", secret, now);
    expect(verifyDevSession(cookie, secret, now)).toBe("staff-1");
    expect(verifyDevSession(`${cookie}x`, secret, now)).toBeNull();
    expect(verifyDevSession(cookie, "other".repeat(10), now)).toBeNull();
    expect(verifyDevSession(cookie, secret, now + 9 * 60 * 60 * 1000)).toBeNull();
    expect(verifyDevSession(undefined, secret)).toBeNull();
  });
});
