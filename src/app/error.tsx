"use client";

import { useEffect } from "react";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Reported by Sentry when configured; no patient data is included in errors.
    console.error(error.digest ?? error.message);
  }, [error]);

  return (
    <main id="main">
      <Container className="flex flex-col items-start gap-4 py-24">
        <h1 className="text-3xl">Something went wrong</h1>
        <p className="text-secondary">Please try again. If it keeps happening, contact CORE.</p>
        <Button onClick={reset}>Try again</Button>
      </Container>
    </main>
  );
}
