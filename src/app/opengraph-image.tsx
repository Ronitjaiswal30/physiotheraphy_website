import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { SITE } from "@/content/site";

/**
 * Default share image for every route (BUILD_ROADMAP Step 16). Generated once at build
 * time. PROVISIONAL — PENDING CORE BRAND ASSETS (A-DS-7): colours are read from
 * primitives.css (the single colour source) because the image renderer cannot
 * resolve CSS variables; the default renderer font is used until brand fonts exist.
 */
export const alt = `${SITE.name} — ${SITE.fullName}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function primitives(): Promise<Record<string, string>> {
  const css = await readFile(join(process.cwd(), "src/styles/tokens/primitives.css"), "utf8");
  return Object.fromEntries([...css.matchAll(/--(p-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

export default async function OpenGraphImage() {
  const p = await primitives();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: p["p-bone-50"],
          color: p["p-spruce-900"],
        }}
      >
        <div style={{ display: "flex", fontSize: 40, letterSpacing: 8, color: p["p-apricot-800"] }}>{SITE.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.1, maxWidth: 900 }}>Physiotherapy at home and online.</div>
          <div style={{ display: "flex", fontSize: 32, color: p["p-slate-600"] }}>{SITE.fullName}</div>
        </div>
        {/* The Recovery Line motif: a measured line rising to a settled point. */}
        <svg width="1040" height="80" viewBox="0 0 1040 80">
          <path d="M0 70 C 260 70, 360 20, 560 24 S 880 10, 1040 10" fill="none" stroke={p["p-apricot-500"]} strokeWidth="6" strokeLinecap="round" />
          <circle cx="1030" cy="10" r="9" fill={p["p-spruce-700"]} />
        </svg>
      </div>
    ),
    size,
  );
}
