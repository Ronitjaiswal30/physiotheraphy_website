import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";

import { SkipLink } from "@/components/layout/SkipLink";
import { SITE } from "@/content/site";

import "./globals.css";

/*
 * Fonts: PROVISIONAL — PENDING CORE BRAND ASSETS (DESIGN_DIRECTION §4).
 * Exposed only as CSS variables consumed by the semantic tokens (--font-display/body/mono).
 */
const display = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], variable: "--font-fraunces", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${SITE.name} — Physiotherapy at home and online`, template: `%s | ${SITE.name}` },
  description: `${SITE.fullName}: orthopedic, neurological and cardiopulmonary physiotherapy, at home or online.`,
  openGraph: { siteName: SITE.name, type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="min-h-dvh antialiased">
        <SkipLink />
        {children}
      </body>
    </html>
  );
}
