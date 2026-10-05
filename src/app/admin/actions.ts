"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { DEV_SESSION_COOKIE, signDevSession } from "@/lib/auth/dev-session";
import { requireStaff } from "@/lib/auth/staff";
import { createStaffAuthClient } from "@/lib/auth/supabase";
import { getDb } from "@/lib/db/client";
import { DEV_STAFF_USER_ID } from "@/lib/db/seed-dev";
import { auditLog, leads } from "@/lib/db/schema";
import { LEAD_STATUSES } from "@/lib/domain/states";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { safeEqual } from "@/lib/security/crypto";

export interface ActionState {
  error?: string;
}

// ── Development-only login ───────────────────────────────────────────────────
export async function devLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const e = env();
  if (!e.devAdminLoginEnabled || !e.ADMIN_DEV_PASSWORD || !e.ADMIN_SESSION_SECRET) return { error: "Development login is disabled." };
  const password = String(form.get("password") ?? "");
  if (!safeEqual(password, e.ADMIN_DEV_PASSWORD)) {
    logger.warn("admin.dev_login_failed", {});
    return { error: "Incorrect password." };
  }
  (await cookies()).set(DEV_SESSION_COOKIE, signDevSession(DEV_STAFF_USER_ID, e.ADMIN_SESSION_SECRET), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 8 * 60 * 60,
  });
  redirect("/admin");
}

// ── Supabase staff login + TOTP MFA ──────────────────────────────────────────
const credentials = z.object({ email: z.email(), password: z.string().min(1) });

export async function staffLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await createStaffAuthClient();
  if (!supabase) return { error: "Staff sign-in is not configured." };
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Sign-in failed. Check your email and password." };
  redirect("/admin/mfa");
}

export async function enrollTotp(): Promise<{ factorId: string; qrCode: string; secret: string } | { error: string }> {
  const supabase = await createStaffAuthClient();
  if (!supabase) return { error: "Staff sign-in is not configured." };
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `CORE admin ${Date.now()}` });
  if (error || !data) return { error: "Could not start two-factor setup." };
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyTotp(_: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await createStaffAuthClient();
  if (!supabase) return { error: "Staff sign-in is not configured." };
  const factorId = String(form.get("factorId") ?? "");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
  if (challengeError || !challenge) return { error: "Could not start verification. Try again." };
  const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
  if (error) return { error: "That code didn't work. Try the current code." };
  redirect("/admin");
}

export async function logout(): Promise<void> {
  (await cookies()).delete({ name: DEV_SESSION_COOKIE, path: "/admin" });
  const supabase = await createStaffAuthClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}

// ── Leads ────────────────────────────────────────────────────────────────────
const leadStatusInput = z.object({ id: z.uuid(), status: z.enum(LEAD_STATUSES) });

export async function setLeadStatus(form: FormData): Promise<void> {
  const staff = await requireStaff();
  const parsed = leadStatusInput.safeParse({ id: form.get("id"), status: form.get("status") });
  if (!parsed.success) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [before] = await tx.select({ status: leads.status }).from(leads).where(eq(leads.id, parsed.data.id)).for("update");
    if (!before || before.status === parsed.data.status) return;
    await tx.update(leads).set({ status: parsed.data.status, updatedAt: new Date() }).where(eq(leads.id, parsed.data.id));
    await tx.insert(auditLog).values({
      actor: staff.id,
      entity: "lead",
      entityId: parsed.data.id,
      action: "status",
      fromState: before.status,
      toState: parsed.data.status,
    });
  });
  redirect("/admin/leads");
}
