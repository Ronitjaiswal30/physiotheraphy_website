import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { conditions, offers, pricingRules } from "@/lib/db/schema";
import { CONDITIONS } from "@/content/conditions";

import { createHarness, type Harness } from "../support/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(async () => h.close());

const rows = async <T,>(query: ReturnType<typeof sql>) => {
  const result = (await h.ctx.db.execute(query)) as unknown as { rows: T[] };
  return result.rows;
};

describe("database foundation", () => {
  it("creates exactly the 21 documented v1 tables", async () => {
    const tables = await rows<{ table_name: string }>(
      sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`,
    );
    expect(tables.map((t) => t.table_name)).toEqual(
      [
        "assignments", "audit_log", "availability_templates", "blackout_dates", "bookings", "conditions", "leads",
        "offers", "package_purchases", "patients", "payment_orders", "payments", "physiotherapists", "pricing_rules",
        "refunds", "service_areas", "services", "sessions", "slots", "staff_users", "webhook_events",
      ],
    );
  });

  it("enables row level security on every table (deny-all without policies)", async () => {
    const result = await rows<{ relname: string; relrowsecurity: boolean }>(
      sql`SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relkind = 'r'`,
    );
    expect(result).toHaveLength(21);
    expect(result.filter((r) => !r.relrowsecurity)).toEqual([]);
    const policies = await rows<{ count: number }>(sql`SELECT count(*)::int AS count FROM pg_policies WHERE schemaname = 'public'`);
    expect(policies[0].count).toBe(0);
  });

  it("denies access to a non-owner role (what Supabase anon/authenticated would be)", async () => {
    await h.ctx.db.execute(sql`CREATE ROLE anon_probe NOLOGIN`);
    await h.ctx.db.execute(sql`GRANT USAGE ON SCHEMA public TO anon_probe`);
    await h.ctx.db.execute(sql`GRANT SELECT ON bookings, leads, patients TO anon_probe`);
    await h.ctx.db.execute(sql`SET ROLE anon_probe`);
    try {
      const visible = await rows<{ count: number }>(sql`SELECT count(*)::int AS count FROM patients`);
      expect(visible[0].count).toBe(0); // RLS filters every row even with a table grant
      await expect(h.ctx.db.execute(sql`INSERT INTO patients (name, phone) VALUES ('x', '+910000000000')`)).rejects.toThrow();
    } finally {
      await h.ctx.db.execute(sql`RESET ROLE`);
    }
  });

  it("seeds conditions from the content registry (single source)", async () => {
    const seeded = await h.ctx.db.select().from(conditions);
    expect(seeded.map((c) => c.slug).sort()).toEqual(CONDITIONS.map((c) => c.slug).sort());
  });

  it("seeds pricing exactly as the business-rules register", async () => {
    const rules = await h.ctx.db.select().from(pricingRules).orderBy(pricingRules.id);
    expect(rules.map((r) => [r.id, r.status, r.amountPaise])).toEqual([
      ["P-1", "CONFIRMED", 25_000],
      ["P-2", "CONFIRMED", 74_900],
      ["P-2a", "DRAFT", null],
    ]);
    const offerRows = await h.ctx.db.select().from(offers);
    expect(offerRows.every((o) => o.status === "DRAFT")).toBe(true);
  });

  it("refuses to activate an offer with incomplete terms", async () => {
    await expect(h.ctx.db.execute(sql`UPDATE offers SET status = 'ACTIVE' WHERE id = 'O-3'`)).rejects.toThrow();
  });

  it("enforces money invariants on bookings", async () => {
    const constraint = await rows<{ conname: string }>(sql`SELECT conname FROM pg_constraint WHERE conname = 'bookings_amounts'`);
    expect(constraint).toHaveLength(1);
  });
});
