import { Container } from "@/components/layout/Container";
import { Alert } from "@/components/ui/Feedback";
import { env } from "@/lib/env";

import { DevLoginForm, StaffLoginForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  "not-staff": "This account is not an active CORE staff account.",
  "dev-staff-missing": "Run `npm run db:seed:dev` to create the development admin record.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const e = env();
  const nothingConfigured = !e.supabaseAuthConfigured && !e.devAdminLoginEnabled;

  return (
    <Container className="flex max-w-md flex-col gap-6 py-16">
      <h1 className="text-3xl">CORE staff sign-in</h1>
      {error && ERRORS[error] && <Alert tone="error">{ERRORS[error]}</Alert>}
      {nothingConfigured && (
        <Alert tone="warning" title="Admin sign-in is not configured">
          Set SUPABASE_URL and SUPABASE_ANON_KEY (staging/production), or ADMIN_DEV_PASSWORD in local development. Until then the admin
          area stays locked.
        </Alert>
      )}
      {e.supabaseAuthConfigured && <StaffLoginForm />}
      {e.devAdminLoginEnabled && <DevLoginForm />}
    </Container>
  );
}
