import { and, asc, eq, gte } from "drizzle-orm";

import { Alert } from "@/components/ui/Feedback";
import { SERVICES } from "@/content/services";
import { upcomingOpenSlotCount } from "@/lib/admin/availability";
import { requireStaff } from "@/lib/auth/staff";
import { includeDevFixtures } from "@/lib/booking/context";
import { formatIstDate, toIstDate } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { availabilityTemplates, blackoutDates, serviceAreas } from "@/lib/db/schema";
import { env } from "@/lib/env";

import { addBlackoutAction, createTemplateAction, removeBlackoutAction, setTemplateActiveAction } from "../../availability-actions";

export const metadata = { title: "Availability" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const field = "min-h-12 rounded-md border-[1.5px] border-control bg-card px-3";
const label = "flex flex-col gap-1";

/**
 * Availability templates (CORE's working hours per service/zone) and blackout dates
 * (BOOKING_PAYMENT_ARCHITECTURE §11). Nothing is pre-filled: hours come from CORE (C-OP-1…5).
 */
export default async function AdminAvailability({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireStaff();
  const { msg, error } = await searchParams;
  const db = await getDb();
  const ctx = { db, appEnv: env().APP_ENV, now: () => new Date() };
  const today = toIstDate(ctx.now());

  const zoneFilters = [eq(serviceAreas.active, true)];
  if (!includeDevFixtures(ctx)) zoneFilters.push(eq(serviceAreas.isDevFixture, false));
  const templateFilters = includeDevFixtures(ctx) ? [] : [eq(availabilityTemplates.isDevFixture, false)];

  const [zoneRows, templates, blackouts, openSlots] = await Promise.all([
    db
      .selectDistinct({ zoneCode: serviceAreas.zoneCode, zoneName: serviceAreas.zoneName })
      .from(serviceAreas)
      .where(and(...zoneFilters))
      .orderBy(asc(serviceAreas.zoneCode)),
    db
      .select()
      .from(availabilityTemplates)
      .where(and(...templateFilters))
      .orderBy(asc(availabilityTemplates.serviceType), asc(availabilityTemplates.zoneCode), asc(availabilityTemplates.weekday), asc(availabilityTemplates.startTime)),
    db.select().from(blackoutDates).where(gte(blackoutDates.date, today)).orderBy(asc(blackoutDates.date)),
    upcomingOpenSlotCount(ctx),
  ]);
  const zoneName = (code: string | null) => (code ? (zoneRows.find((z) => z.zoneCode === code)?.zoneName ?? code) : "—");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Availability</h1>
        <p className="text-secondary">
          Working hours per service and zone, and dates when CORE is closed. Changes publish slots for the next three weeks immediately.{" "}
          <span className="font-mono">{openSlots}</span> open slots are bookable right now.
        </p>
      </div>
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <section aria-labelledby="hours-title" className="flex flex-col gap-3">
        <h2 id="hours-title" className="text-xl">
          Working hours
        </h2>
        {templates.length === 0 ? (
          <p className="text-secondary">No working hours yet, so no slots are offered to patients. Add CORE&apos;s hours below.</p>
        ) : (
          <div className="relative overflow-x-auto rounded-lg bg-card shadow-1" role="region" aria-labelledby="hours-title" tabIndex={0}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline">
                <tr>
                  {["Service", "Zone", "Day", "Hours", "Slot length", "Capacity", "Status", ""].map((h, i) => (
                    <th key={h || i} scope="col" className="px-3 py-3 font-semibold">
                      {h || <span className="sr-only">Action</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id} className="border-b border-hairline last:border-0">
                    <td className="px-3 py-3">{SERVICES[t.serviceType].name}</td>
                    <td className="px-3 py-3">{zoneName(t.zoneCode)}</td>
                    <td className="px-3 py-3">{WEEKDAYS[t.weekday]}</td>
                    <td className="px-3 py-3 font-mono">
                      {t.startTime.slice(0, 5)}–{t.endTime.slice(0, 5)}
                    </td>
                    <td className="px-3 py-3 font-mono">{t.slotMinutes} min</td>
                    <td className="px-3 py-3 font-mono">{t.capacity}</td>
                    <td className="px-3 py-3 font-mono">
                      {t.active ? "ACTIVE" : "PAUSED"}
                      {t.isDevFixture && " · DEV"}
                    </td>
                    <td className="px-3 py-3">
                      <form action={setTemplateActiveAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="active" value={String(!t.active)} />
                        <button type="submit" className="min-h-12 font-semibold underline">
                          {t.active ? "Pause" : "Activate"}
                          <span className="sr-only">
                            {" "}
                            {SERVICES[t.serviceType].name} {WEEKDAYS[t.weekday]} {t.startTime.slice(0, 5)}
                          </span>
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form action={createTemplateAction} className="flex flex-col gap-4 rounded-lg bg-card p-5 shadow-1">
          <h3 className="text-lg">Add working hours</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className={label}>
              <span className="font-semibold">Service</span>
              <select name="serviceType" required className={field} defaultValue="ONLINE">
                <option value="ONLINE">{SERVICES.ONLINE.name}</option>
                <option value="HOME">{SERVICES.HOME.name}</option>
              </select>
            </label>
            <label className={label}>
              <span className="font-semibold">Zone (home visits only)</span>
              <select name="zoneCode" className={field} defaultValue="">
                <option value="">— none (online) —</option>
                {zoneRows.map((z) => (
                  <option key={z.zoneCode} value={z.zoneCode}>
                    {z.zoneName} ({z.zoneCode})
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              <span className="font-semibold">Day</span>
              <select name="weekday" required className={field} defaultValue="1">
                {WEEKDAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              <span className="font-semibold">Capacity per slot</span>
              <input name="capacity" type="number" min={1} max={50} required inputMode="numeric" className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">Start (India time)</span>
              <input name="startTime" type="time" required className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">End (India time)</span>
              <input name="endTime" type="time" required className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">Slot length (minutes)</span>
              <input name="slotMinutes" type="number" min={15} max={240} step={5} required inputMode="numeric" className={field} />
            </label>
          </div>
          {zoneRows.length === 0 && <p className="text-sm text-secondary">No service-area zones exist yet, so only online hours can be added.</p>}
          <button type="submit" className="min-h-12 self-start rounded-pill bg-action px-6 font-semibold text-on-action">
            Add hours
          </button>
        </form>
      </section>

      <section aria-labelledby="blackout-title" className="flex flex-col gap-3">
        <h2 id="blackout-title" className="text-xl">
          Closed dates
        </h2>
        {blackouts.length === 0 ? (
          <p className="text-secondary">No upcoming closed dates.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {blackouts.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4 shadow-1">
                <p>
                  <span className="font-semibold">{formatIstDate(new Date(`${b.date}T12:00:00+05:30`))}</span>
                  <span className="text-secondary">
                    {" "}
                    · {b.serviceType ? SERVICES[b.serviceType].name : "All services"} · {b.zoneCode ? zoneName(b.zoneCode) : "all zones"}
                    {b.reason && ` · ${b.reason}`}
                  </span>
                </p>
                <form action={removeBlackoutAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <button type="submit" className="min-h-12 font-semibold underline">
                    Remove<span className="sr-only"> closed date {b.date}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}

        <form action={addBlackoutAction} className="flex flex-col gap-4 rounded-lg bg-card p-5 shadow-1">
          <h3 className="text-lg">Add a closed date</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className={label}>
              <span className="font-semibold">Date</span>
              <input name="date" type="date" min={today} required className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">Service</span>
              <select name="serviceType" className={field} defaultValue="">
                <option value="">All services</option>
                <option value="ONLINE">{SERVICES.ONLINE.name}</option>
                <option value="HOME">{SERVICES.HOME.name}</option>
              </select>
            </label>
            <label className={label}>
              <span className="font-semibold">Zone</span>
              <select name="zoneCode" className={field} defaultValue="">
                <option value="">All zones</option>
                {zoneRows.map((z) => (
                  <option key={z.zoneCode} value={z.zoneCode}>
                    {z.zoneName} ({z.zoneCode})
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              <span className="font-semibold">Reason (staff only)</span>
              <input name="reason" maxLength={200} className={field} />
            </label>
          </div>
          <button type="submit" className="min-h-12 self-start rounded-pill bg-action px-6 font-semibold text-on-action">
            Add closed date
          </button>
        </form>
      </section>
    </div>
  );
}
