import { asc } from "drizzle-orm";

import { SERVICES } from "@/content/services";
import { requireStaff } from "@/lib/auth/staff";
import { formatIstDate } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { offers, pricingRules } from "@/lib/db/schema";
import { formatPaise } from "@/lib/pricing/format";

export const metadata = { title: "Offers & pricing" };

const STATUS_NOTE: Record<string, string> = {
  DRAFT: "not shown, not charged",
  CONFIRMED: "confirmed by CORE",
  ACTIVE: "live",
  EXPIRED: "ended",
};

function Table({ id, headers, children }: { id: string; headers: string[]; children: React.ReactNode }) {
  return (
    <div className="relative overflow-x-auto rounded-lg bg-card shadow-1" role="region" aria-labelledby={id} tabIndex={0}>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-hairline">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="px-3 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const cell = "px-3 py-3 align-top";

/**
 * Read-only in v1 (BOOKING_PAYMENT_ARCHITECTURE §11). Prices and offers change only
 * through the pricing register (BUSINESS_RULES.md → src/lib/pricing/seed-data.ts)
 * after CORE's written confirmation — never from this screen.
 */
export default async function AdminOffers() {
  await requireStaff();
  const db = await getDb();
  const [rules, offerRows] = await Promise.all([
    db.select().from(pricingRules).orderBy(asc(pricingRules.id)),
    db.select().from(offers).orderBy(asc(offers.id)),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Offers &amp; pricing</h1>
        <p className="text-secondary">
          Read-only. Prices and offers change only after CORE confirms them in writing and the pricing register is updated. Only{" "}
          <span className="font-mono">ACTIVE</span> offers are ever shown to patients or applied to a price.
        </p>
      </div>

      <section aria-labelledby="rules-title" className="flex flex-col gap-3">
        <h2 id="rules-title" className="text-xl">
          Pricing rules
        </h2>
        <Table id="rules-title" headers={["Rule", "Service", "Kind", "Amount", "Status", "Description", "Confirmed"]}>
          {rules.map((r) => (
            <tr key={r.id} className="border-b border-hairline last:border-0">
              <td className={`${cell} font-mono`}>{r.id}</td>
              <td className={cell}>{SERVICES[r.serviceType].name}</td>
              <td className={`${cell} font-mono`}>{r.kind}</td>
              <td className={`${cell} font-mono`}>{r.amountPaise === null ? "not set" : formatPaise(r.amountPaise)}</td>
              <td className={cell}>
                <span className="font-mono">{r.status}</span>
                <span className="block text-secondary">
                  {STATUS_NOTE[r.status]}
                  {r.testModeChargeable && " · chargeable in TEST mode"}
                </span>
              </td>
              <td className={cell}>{r.description}</td>
              <td className={cell}>{r.confirmedAt ? `${r.confirmedBy ?? "CORE"}, ${formatIstDate(r.confirmedAt)}` : "—"}</td>
            </tr>
          ))}
        </Table>
      </section>

      <section aria-labelledby="offers-title" className="flex flex-col gap-3">
        <h2 id="offers-title" className="text-xl">
          Offers
        </h2>
        {offerRows.length === 0 ? (
          <p className="text-secondary">No offers in the register.</p>
        ) : (
          <Table id="offers-title" headers={["Offer", "Name", "Kind", "Terms", "Validity", "Status"]}>
            {offerRows.map((o) => {
              const terms = [
                o.percent !== null && `${o.percent}% off`,
                o.amountPaise !== null && `${formatPaise(o.amountPaise)} off`,
                o.paidSessions !== null && o.bonusSessions !== null && `${o.paidSessions} paid + ${o.bonusSessions} free sessions`,
                o.appliesToServices?.length && `applies to ${o.appliesToServices.map((s) => SERVICES[s].name).join(", ")}`,
              ].filter(Boolean);
              return (
                <tr key={o.id} className="border-b border-hairline last:border-0">
                  <td className={`${cell} font-mono`}>{o.id}</td>
                  <td className={cell}>{o.name}</td>
                  <td className={`${cell} font-mono`}>{o.kind}</td>
                  <td className={cell}>{terms.length ? terms.join(" · ") : <span className="text-secondary">terms not yet confirmed</span>}</td>
                  <td className={cell}>
                    {o.validFrom || o.validUntil
                      ? `${o.validFrom ? formatIstDate(o.validFrom) : "—"} → ${o.validUntil ? formatIstDate(o.validUntil) : "open"}`
                      : "—"}
                  </td>
                  <td className={cell}>
                    <span className="font-mono">{o.status}</span>
                    <span className="block text-secondary">{STATUS_NOTE[o.status]}</span>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </section>
    </div>
  );
}
