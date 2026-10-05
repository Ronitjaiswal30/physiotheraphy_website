import { redirect } from "next/navigation";

import { Container } from "@/components/layout/Container";
import { createStaffAuthClient } from "@/lib/auth/supabase";

import { EnrollTotp, VerifyTotpForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Two-factor authentication" };

/** TOTP MFA is mandatory for staff (TECHNICAL_ARCHITECTURE §10). */
export default async function MfaPage() {
  const supabase = await createStaffAuthClient();
  if (!supabase) redirect("/admin/login");
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/admin/login");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp.find((f) => f.status === "verified");

  return (
    <Container className="flex max-w-md flex-col gap-6 py-16">
      <h1 className="text-3xl">Two-factor authentication</h1>
      {verified ? <VerifyTotpForm factorId={verified.id} /> : <EnrollTotp />}
    </Container>
  );
}
