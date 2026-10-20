"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { addBlackout, createTemplate, removeBlackout, setTemplateActive, type ClosureResult } from "@/lib/admin/availability";
import { requireStaff } from "@/lib/auth/staff";
import { ApiError } from "@/lib/http";
import { getDomainContext } from "@/lib/server/context";

/**
 * Staff availability operations (`/admin/availability`). Every action re-checks the
 * staff session; the domain layer validates, applies the change to slots and audit-logs it.
 */
const uuid = z.uuid();

function back(params: Record<string, string>): never {
  redirect(`/admin/availability?${new URLSearchParams(params).toString()}`);
}

async function run(fn: () => Promise<string>): Promise<never> {
  let message: string;
  try {
    message = await fn();
  } catch (error) {
    if (error instanceof ApiError) back({ error: error.message });
    throw error;
  }
  back({ msg: message });
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function closureMessage(prefix: string, r: ClosureResult) {
  const attention = r.affectedBookings > 0 ? ` ${plural(r.affectedBookings, "existing booking")} keep their time — contact those patients if needed.` : "";
  return `${prefix} ${plural(r.closedSlots, "slot")} closed.${attention}`;
}

export async function createTemplateAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  await run(async () => {
    const serviceType = String(form.get("serviceType") ?? "");
    const { createdSlots } = await createTemplate(
      ctx,
      {
        serviceType: serviceType as "HOME" | "ONLINE",
        zoneCode: serviceType === "HOME" ? String(form.get("zoneCode") ?? "") : null,
        weekday: Number(form.get("weekday")),
        startTime: String(form.get("startTime") ?? ""),
        endTime: String(form.get("endTime") ?? ""),
        slotMinutes: Number(form.get("slotMinutes")),
        capacity: Number(form.get("capacity")),
      },
      staff.id,
    );
    return `Hours added. ${plural(createdSlots, "new slot")} published for the next three weeks.`;
  });
}

export async function setTemplateActiveAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  const id = uuid.parse(form.get("id"));
  const active = form.get("active") === "true";
  await run(async () => {
    const result = await setTemplateActive(ctx, id, active, staff.id);
    return active ? `Hours re-activated. ${plural(result.createdSlots, "slot")} open.` : closureMessage("Hours paused.", result);
  });
}

export async function addBlackoutAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  await run(async () => {
    const serviceType = String(form.get("serviceType") ?? "");
    const result = await addBlackout(
      ctx,
      {
        date: String(form.get("date") ?? ""),
        serviceType: serviceType === "HOME" || serviceType === "ONLINE" ? serviceType : null,
        zoneCode: String(form.get("zoneCode") ?? ""),
        reason: String(form.get("reason") ?? ""),
      },
      staff.id,
    );
    return closureMessage("Blackout date added.", result);
  });
}

export async function removeBlackoutAction(form: FormData) {
  const staff = await requireStaff();
  const ctx = await getDomainContext();
  const id = uuid.parse(form.get("id"));
  await run(async () => `Blackout date removed. ${plural((await removeBlackout(ctx, id, staff.id)).reopenedSlots, "slot")} open again.`);
}
