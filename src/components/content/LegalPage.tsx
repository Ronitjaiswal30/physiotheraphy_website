import type { ReactNode } from "react";

import { Container } from "@/components/layout/Container";
import { PageHero } from "@/components/layout/PageHero";
import { Alert } from "@/components/ui/Feedback";

/**
 * Legal page shell. Every legal page is NOINDEX and flagged as pending legal review
 * until CORE's adviser approves the final text (CONTENT_REQUIREMENTS C-LG-5…7).
 */
export function LegalPage({ path, title, children }: { path: string; title: string; children: ReactNode }) {
  return (
    <>
      <PageHero
        crumbs={[
          { href: "/", label: "Home" },
          { href: path, label: title },
        ]}
        eyebrow="Legal"
        title={title}
      />
      <section aria-label={title} className="py-(--space-section)">
        <Container className="flex max-w-3xl flex-col gap-6">
          <Alert tone="warning" title="Pending legal review">
            This page is being finalised with CORE&apos;s legal adviser and may change.
          </Alert>
          <div className="flex flex-col gap-4 [&_h2]:mt-6 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_p]:text-secondary [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:text-secondary">
            {children}
          </div>
        </Container>
      </section>
    </>
  );
}
