-- Security model (docs/TECHNICAL_ARCHITECTURE.md §9–§10)
--
-- 1. Row Level Security is ENABLED on every table with NO policies → deny-all for
--    every role that is not the table owner. The application connects server-side
--    as the owner role; Supabase's PostgREST roles (anon, authenticated) can read
--    or write nothing.
-- 2. Table privileges are additionally revoked from anon/authenticated when those
--    roles exist (they exist on Supabase; not in local PGlite).
-- 3. CHECK constraints protect money, capacity and time invariants.

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'services','conditions','service_areas','patients','physiotherapists','staff_users',
    'availability_templates','blackout_dates','slots','pricing_rules','offers','bookings',
    'payment_orders','payments','refunds','webhook_events','assignments','sessions',
    'package_purchases','leads','audit_log'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon';
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated';
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE slots ADD CONSTRAINT slots_capacity_nonneg CHECK (capacity >= 0);
--> statement-breakpoint
ALTER TABLE slots ADD CONSTRAINT slots_time_order CHECK (ends_at > starts_at);
--> statement-breakpoint
ALTER TABLE slots ADD CONSTRAINT slots_zone_matches_service CHECK (
  (service_type = 'ONLINE' AND zone_code IS NULL) OR (service_type = 'HOME' AND zone_code IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE availability_templates ADD CONSTRAINT templates_values CHECK (
  weekday BETWEEN 0 AND 6 AND slot_minutes > 0 AND capacity >= 0 AND end_time > start_time
);
--> statement-breakpoint
ALTER TABLE bookings ADD CONSTRAINT bookings_amounts CHECK (
  price_paise >= 0 AND discount_paise >= 0 AND final_amount_paise >= 0
  AND final_amount_paise = price_paise - discount_paise
);
--> statement-breakpoint
ALTER TABLE bookings ADD CONSTRAINT bookings_currency_inr CHECK (currency = 'INR');
--> statement-breakpoint
ALTER TABLE bookings ADD CONSTRAINT bookings_home_requires_address CHECK (
  service_type <> 'HOME' OR (address IS NOT NULL AND pincode IS NOT NULL AND zone_code IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE payment_orders ADD CONSTRAINT payment_orders_amount CHECK (amount_paise > 0 AND currency = 'INR');
--> statement-breakpoint
ALTER TABLE payments ADD CONSTRAINT payments_amount CHECK (amount_paise >= 0);
--> statement-breakpoint
ALTER TABLE refunds ADD CONSTRAINT refunds_amount CHECK (amount_paise > 0);
--> statement-breakpoint
ALTER TABLE pricing_rules ADD CONSTRAINT pricing_rules_amount CHECK (amount_paise IS NULL OR amount_paise >= 0);
--> statement-breakpoint
ALTER TABLE pricing_rules ADD CONSTRAINT pricing_rules_chargeable_has_amount CHECK (
  status NOT IN ('CONFIRMED','ACTIVE') OR amount_paise IS NOT NULL
);
--> statement-breakpoint
ALTER TABLE offers ADD CONSTRAINT offers_percent_range CHECK (percent IS NULL OR (percent > 0 AND percent <= 100));
--> statement-breakpoint
-- An offer may only leave DRAFT once every term in BUSINESS_RULES §3.1 is defined.
ALTER TABLE offers ADD CONSTRAINT offers_complete_unless_draft CHECK (
  status = 'DRAFT' OR (
    eligibility IS NOT NULL AND valid_from IS NOT NULL AND applies_to_services IS NOT NULL
    AND stacking_group IS NOT NULL AND transferable IS NOT NULL AND refund_policy_ref IS NOT NULL
    AND confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL
    AND (percent IS NOT NULL OR amount_paise IS NOT NULL OR bonus_sessions IS NOT NULL)
  )
);
--> statement-breakpoint
-- At most one unpaid open order per booking (refresh never creates a second order).
CREATE UNIQUE INDEX payment_orders_one_open_per_booking ON payment_orders (booking_id) WHERE status = 'CREATED';
