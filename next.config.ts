import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy (TECHNICAL_ARCHITECTURE §10).
 * Third-party origins: Razorpay Checkout and Cloudflare Turnstile only.
 * 'unsafe-inline' for scripts is required by Next.js inline bootstrapping without
 * nonces; moving to nonce-based CSP is part of production hardening (roadmap Step 17/18).
 * Re-verify Razorpay's required origins against its current docs before go-live.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.razorpay.com",
  "font-src 'self'",
  "connect-src 'self' https://*.razorpay.com https://challenges.cloudflare.com https://*.ingest.sentry.io",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PGlite ships WASM + data files; keep it out of the server bundle (dev/test only).
  serverExternalPackages: ["@electric-sql/pglite"],
  // The page CSS is small (Tailwind, ~11 KB gz); inlining removes the render-blocking
  // stylesheet request that sits in front of the LCP text for first-time mobile visitors.
  experimental: { inlineCss: true },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
