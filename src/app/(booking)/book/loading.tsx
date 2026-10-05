import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <Container className="max-w-xl py-12">
      <Skeleton className="mb-6 h-6 w-40" />
      <Skeleton className="mb-3 h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </Container>
  );
}
