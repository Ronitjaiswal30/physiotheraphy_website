import type { Metadata } from "next";

import { SITE } from "@/content/site";

/**
 * Page metadata in one place (WEBSITE_IMPLEMENTATION_PLAN §19): title, description,
 * canonical and OpenGraph. `noindex` is used for pages whose content is not yet
 * clinician-reviewed or legally approved, so no thin or draft page is indexed.
 */
export function pageMetadata(opts: { title: string; description: string; path: string; noindex?: boolean }): Metadata {
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      title: `${opts.title} | ${SITE.name}`,
      description: opts.description,
      url: opts.path,
      siteName: SITE.name,
      type: "website",
      locale: "en_IN",
    },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
  };
}
