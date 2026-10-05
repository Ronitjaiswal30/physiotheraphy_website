import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/seo/JsonLd";
import { cn } from "@/lib/cn";

import { Container } from "./Container";

export interface Crumb {
  href: string;
  label: string;
}

/** Breadcrumb trail + BreadcrumbList structured data. The last crumb is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 font-mono text-xs text-secondary">
          {items.map((c, i) => (
            <li key={c.href} className="flex items-center gap-2">
              {i < items.length - 1 ? (
                <Link href={c.href} className="underline-offset-4 hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page">{c.label}</span>
              )}
              {i < items.length - 1 && <span aria-hidden>/</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: `${base}${c.href}` })),
        }}
      />
    </>
  );
}

/** Inner-page hero: breadcrumbs, eyebrow, the page's single H1, lead, optional actions and visual. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lead,
  actions,
  visual,
  className,
}: {
  crumbs: Crumb[];
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  visual?: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby="page-title" className={cn("border-b border-hairline", className)}>
      <Container className={cn("grid gap-10 pb-14 pt-8 md:pb-20 md:pt-12", Boolean(visual) && "lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16")}>
        <div className="flex flex-col gap-6">
          <Breadcrumbs items={crumbs} />
          {eyebrow && <p className="eyebrow text-accent">{eyebrow}</p>}
          <h1 id="page-title" className="max-w-3xl text-4xl">
            {title}
          </h1>
          {lead && <div className="measure text-lg text-secondary">{lead}</div>}
          {actions && <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div>}
        </div>
        {visual && <div className="bg-study-grid rounded-lg border border-hairline bg-subtle p-6">{visual}</div>}
      </Container>
    </section>
  );
}
