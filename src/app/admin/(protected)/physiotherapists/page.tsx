import { asc } from "drizzle-orm";

import { Alert } from "@/components/ui/Feedback";
import { DOMAINS } from "@/content/domains";
import { requireStaff } from "@/lib/auth/staff";
import { getDb } from "@/lib/db/client";
import { physiotherapists } from "@/lib/db/schema";

import { createPhysiotherapistAction, setPhysiotherapistActiveAction } from "../../booking-actions";

export const metadata = { title: "Physiotherapists" };

const field = "min-h-12 rounded-md border-[1.5px] border-control bg-card px-3";

/** Roster used for assignment. No commercial or payout data (BUSINESS_RULES §4). */
export default async function AdminPhysiotherapists({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireStaff();
  const { msg, error } = await searchParams;
  const rows = await (await getDb()).select().from(physiotherapists).orderBy(asc(physiotherapists.name));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">Physiotherapists</h1>
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <form action={createPhysiotherapistAction} className="flex flex-col gap-4 rounded-lg bg-card p-5 shadow-1">
        <h2 className="text-xl">Add a physiotherapist</h2>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Name</span>
          <input name="name" required minLength={2} className={field} />
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="font-semibold">Specialties</legend>
          {DOMAINS.map((d) => (
            <label key={d.slug} className="flex min-h-12 items-center gap-3">
              <input type="checkbox" name="specialties" value={d.slug} className="size-5" /> {d.name}
            </label>
          ))}
        </fieldset>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Home-visit zones</span>
          <span className="text-sm text-secondary">Comma-separated zone codes from the service-area list</span>
          <input name="zoneCodes" className={field} />
        </label>
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" name="doesOnline" className="size-5" /> Takes online consultations
        </label>
        <button type="submit" className="min-h-12 self-start rounded-pill bg-action px-6 font-semibold text-on-action">
          Add
        </button>
      </form>

      <ul className="flex flex-col gap-2">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4 shadow-1">
            <div>
              <p className="font-semibold">
                {p.name} {!p.active && <span className="font-mono text-sm text-secondary">· INACTIVE</span>}
              </p>
              <p className="text-sm text-secondary">
                {p.specialties.join(", ") || "no specialties"} · zones: {p.zoneCodes.join(", ") || "none"} · online: {p.doesOnline ? "yes" : "no"}
              </p>
            </div>
            <form action={setPhysiotherapistActiveAction}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="active" value={String(!p.active)} />
              <button type="submit" className="min-h-12 font-semibold underline">
                {p.active ? "Deactivate" : "Activate"}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
