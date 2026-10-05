import { SITE } from "@/content/site";

import { Container } from "./Container";

/**
 * Footer shell. Legal pages (roadmap Step 15) are linked once they exist;
 * the emergency notice is always present.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-subtle pb-24 pt-12 md:pb-12">
      <Container className="flex flex-col gap-4 text-sm text-secondary">
        <p className="font-display text-lg text-primary">
          {SITE.name} <span className="font-body text-sm text-secondary">· {SITE.fullName}</span>
        </p>
        <p role="note" className="max-w-prose">
          <strong className="text-primary">Not for emergencies.</strong> In a medical emergency call{" "}
          <a className="font-semibold text-primary underline" href={`tel:${SITE.emergencyNumber}`}>
            {SITE.emergencyNumber}
          </a>{" "}
          or go to the nearest emergency department.
        </p>
        <p>© {new Date().getFullYear()} {SITE.name}</p>
      </Container>
    </footer>
  );
}
