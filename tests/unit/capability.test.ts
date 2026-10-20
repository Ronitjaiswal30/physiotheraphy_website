import { describe, expect, it } from "vitest";

import { decideTier, type CapabilitySignals } from "@/lib/device/capability";

const desktop: CapabilitySignals = {
  webgl: true,
  deviceMemory: 8,
  hardwareConcurrency: 8,
  failedThisSession: false,
  coarsePointer: false,
  viewportWidth: 1280,
  saveData: false,
  effectiveType: "4g",
  reducedMotion: false,
};

describe("3D atlas capability tiers (TECHNICAL_ARCHITECTURE §8.2)", () => {
  it("gives capable desktops the full tier", () => {
    expect(decideTier(desktop)).toBe("full");
    expect(decideTier({ ...desktop, deviceMemory: undefined, hardwareConcurrency: undefined })).toBe("full");
  });

  it("falls back to 2D only without WebGL, on low-end hardware, or after a failure", () => {
    expect(decideTier({ ...desktop, webgl: false })).toBe("none");
    expect(decideTier({ ...desktop, deviceMemory: 2 })).toBe("none");
    expect(decideTier({ ...desktop, hardwareConcurrency: 2 })).toBe("none");
    expect(decideTier({ ...desktop, failedThisSession: true })).toBe("none");
    // `none` wins over `optin`.
    expect(decideTier({ ...desktop, webgl: false, saveData: true })).toBe("none");
  });

  it("makes 3D opt-in on phones, Save-Data, slow networks and reduced motion", () => {
    expect(decideTier({ ...desktop, coarsePointer: true, viewportWidth: 390 })).toBe("optin");
    expect(decideTier({ ...desktop, saveData: true })).toBe("optin");
    expect(decideTier({ ...desktop, effectiveType: "2g" })).toBe("optin");
    expect(decideTier({ ...desktop, effectiveType: "slow-2g" })).toBe("optin");
    expect(decideTier({ ...desktop, reducedMotion: true })).toBe("optin");
  });

  it("keeps capable touch tablets on the full tier", () => {
    expect(decideTier({ ...desktop, coarsePointer: true, viewportWidth: 1024 })).toBe("full");
  });
});
