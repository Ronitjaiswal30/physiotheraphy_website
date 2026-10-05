import "server-only";

import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getDb } from "@/lib/db/client";
import { staffUsers } from "@/lib/db/schema";
import { env } from "@/lib/env";

import { DEV_SESSION_COOKIE, verifyDevSession } from "./dev-session";
import { createStaffAuthClient } from "./supabase";

export interface StaffSession {
  id: string;
  name: string;
  role: "owner" | "staff";
  method: "supabase-mfa" | "dev-login";
}

/**
 * Authoritative staff check (TECHNICAL_ARCHITECTURE §10). Called by the admin
 * layout, every admin page and every admin server action — the proxy check is
 * only an optimistic redirect.
 *
 *   development + ADMIN_DEV_PASSWORD → signed dev cookie
 *   otherwise                        → Supabase user + AAL2 (TOTP MFA) + active staff_users row
 *   neither configured               → locked (fail closed)
 */
export async function requireStaff(): Promise<StaffSession> {
  const e = env();
  const db = await getDb();

  if (e.devAdminLoginEnabled && e.ADMIN_SESSION_SECRET) {
    const staffId = verifyDevSession((await cookies()).get(DEV_SESSION_COOKIE)?.value, e.ADMIN_SESSION_SECRET);
    if (staffId) {
      const [row] = await db.select().from(staffUsers).where(and(eq(staffUsers.id, staffId), eq(staffUsers.active, true))).limit(1);
      if (!row) redirect("/admin/login?error=dev-staff-missing");
      return { id: row.id, name: row.name, role: row.role, method: "dev-login" };
    }
  }

  const supabase = await createStaffAuthClient();
  if (!supabase) redirect("/admin/login");

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/admin/login");

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect("/admin/mfa");

  const [row] = await db
    .select()
    .from(staffUsers)
    .where(and(eq(staffUsers.id, userData.user.id), eq(staffUsers.active, true)))
    .limit(1);
  if (!row) redirect("/admin/login?error=not-staff");
  return { id: row.id, name: row.name, role: row.role, method: "supabase-mfa" };
}
