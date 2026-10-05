import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main id="main">
      <Container className="flex flex-col items-start gap-4 py-24">
        <h1 className="text-3xl">We couldn&apos;t find that page</h1>
        <p className="text-secondary">The link may be wrong or the page may have moved.</p>
        <LinkButton href="/">Go to the home page</LinkButton>
      </Container>
    </main>
  );
}
