import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";

import { SkipLink } from "@/components/layout/SkipLink";
import { MOTION_BOOTSTRAP } from "@/components/motion/motion-preference";
import { SITE } from "@/content/site";

import "./globals.css";

/*
 * Fonts: PROVISIONAL — PENDING CORE BRAND ASSETS (DESIGN_DIRECTION §4).
 * Exposed only as CSS variables consumed by the semantic tokens (--font-display/body/mono).
 */
// Static weights only (400/500 are all the design uses) — far smaller than the full variable font with opsz/SOFT axes.
const display = Fraunces({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-fraunces", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans", display: "swap" });
// Mono is used for small labels and prices below the fold: not preloaded, so it never competes with the LCP text.
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap", preload: false });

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
    // suppressHydrationWarning: MOTION_BOOTSTRAP may set data-motion on <html> before hydration.
    <html lang="en-IN" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOTSTRAP }} />
      </head>
      <body className="min-h-dvh antialiased">
        <SkipLink />
        {children}
      </body>
    </html>
  );
}
