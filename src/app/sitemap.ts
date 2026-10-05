import type { MetadataRoute } from "next";

import { CONDITIONS } from "@/content/conditions";
import { DOMAINS } from "@/content/domains";
import { SERVICES } from "@/content/services";

/**
 * Indexable pages only (WEBSITE_IMPLEMENTATION_PLAN §19). Excluded: admin, booking
 * status, API, draft legal pages, and condition pages not yet clinician-reviewed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const paths = [
    "/",
    "/conditions",
    ...DOMAINS.map((d) => `/rehabilitation/${d.slug}`),
    SERVICES.HOME.path,
    SERVICES.ONLINE.path,
    "/pricing",
    "/about",
    "/contact",
    "/faq",
    "/book",
    ...CONDITIONS.filter((c) => c.published).map((c) => `/conditions/${c.slug}`),
  ];
  return paths.map((p) => ({ url: `${base}${p}` }));
}
