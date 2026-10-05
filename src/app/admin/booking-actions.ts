"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import {
  assignPhysiotherapist,
  cancelBooking,
  closeSession,
  recheckWithGateway,
  resolveReview,
  revealNotes,
  unassignPhysiotherapist,
} from "@/lib/admin/operations";
import { createPhysiotherapist, setPhysiotherapistActive } from "@/lib/admin/roster";
import { requireStaff } from "@/lib/auth/staff";
import { REHAB_DOMAINS } from "@/lib/domain/states";
import { ApiError } from "@/lib/http";
import { requestRefund } from "@/lib/payments/refunds";
import { getDomainContext } from "@/lib/server/context";

/**
 * Staff booking operations. Every action re-checks the staff session; all state
 * changes go through the domain layer (state machine + audit log).
 */
const uuid = z.uuid();

function back(bookingId: string, params: Record<string, string>): never {
  redirect(`/admin/bookings/${bookingId}?${new URLSearchParams(params).toString()}`);
}

/** Runs a domain operation and redirects back with its success message or a staff-readable error. */
async function run(bookingId: string, fn: () => Promise<string>): Promise<never> {
  let message: string;
  try {
    message = await fn();
  } catch (error) {
    if (error instanceof ApiError) back(bookingId, { error: error.message });
    if (error instanceof Error && /Illegal booking transition/.test(error.message)) back(bookingId, { error: "That action isn't allowed in the booking's current state." });
    throw error;
  }
  back(bookingId, { msg: message });
}

export async function assignAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const physiotherapistId = uuid.parse(form.get("physiotherapistId"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => {
    const { clash } = await assignPhysiotherapist(ctx, { bookingId, physiotherapistId, staffId: staff.id });
    return clash ? "Assigned — note: this physiotherapist has another booking at an overlapping time." : "Physiotherapist assigned.";
  });
}

export async function unassignAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => (await unassignPhysiotherapist(ctx, { bookingId, staffId: staff.id }), "Assignment removed."));
}

export async function closeSessionAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const outcome = z.enum(["COMPLETED", "NO_SHOW"]).parse(form.get("outcome"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => {
    await closeSession(ctx, { bookingId, staffId: staff.id, outcome });
    return outcome === "COMPLETED" ? "Marked completed." : "Marked as no-show.";
  });
}

export async function resolveReviewAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => {
    await resolveReview(ctx, { bookingId, staffId: staff.id, reason: String(form.get("reason") ?? "") });
    return "Booking confirmed after review.";
  });
}

export async function cancelAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => {
    await cancelBooking(ctx, { bookingId, staffId: staff.id, reason: String(form.get("reason") ?? "") });
    return "Booking cancelled. Issue a refund below if one is due.";
  });
}

export async function refundAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const paymentRowId = uuid.parse(form.get("paymentRowId"));
  const rupees = Number(form.get("amountRupees"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => {
    const { status } = await requestRefund(ctx, {
      paymentRowId,
      amountPaise: Number.isFinite(rupees) ? Math.round(rupees * 100) : NaN,
      reason: String(form.get("reason") ?? ""),
      staffId: staff.id,
    });
    return status === "PROCESSED" ? "Refund processed." : "Refund requested. Its final status arrives from Razorpay.";
  });
}

export async function recheckAction(form: FormData) {
  const staff = await requireStaff();
  const bookingId = uuid.parse(form.get("bookingId"));
  const ctx = await getDomainContext();
  await run(bookingId, async () => `Checked with Razorpay: ${(await recheckWithGateway(ctx, { bookingId, staffId: staff.id })).applied} payment(s) applied.`);
}

export async function revealNotesAction(_: { notes?: string | null; error?: string }, form: FormData) {
  const staff = await requireStaff();
  const entity = z.enum(["booking", "lead"]).parse(form.get("entity"));
  const id = uuid.parse(form.get("id"));
  const ctx = await getDomainContext();
  const notes = await revealNotes(ctx, { entity, id, staffId: staff.id });
  return { notes: notes ?? "(no notes)" };
}

// ── Physiotherapist roster ───────────────────────────────────────────────────
export async function createPhysiotherapistAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  try {
    await createPhysiotherapist(
      ctx.db,
      {
        name: String(form.get("name") ?? ""),
        specialties: form.getAll("specialties").filter((s): s is (typeof REHAB_DOMAINS)[number] => REHAB_DOMAINS.includes(s as never)),
        zoneCodes: String(form.get("zoneCodes") ?? ""),
        doesOnline: form.get("doesOnline") === "on",
      },
      staff.id,
    );
  } catch (error) {
    if (error instanceof ApiError) redirect(`/admin/physiotherapists?error=${encodeURIComponent(error.message)}`);
    throw error;
  }
  redirect("/admin/physiotherapists?msg=Physiotherapist%20added.");
}

export async function setPhysiotherapistActiveAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  await setPhysiotherapistActive(ctx.db, uuid.parse(form.get("id")), form.get("active") === "true", staff.id);
  redirect("/admin/physiotherapists");
}
