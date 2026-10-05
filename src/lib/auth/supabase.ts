import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/lib/env";

/**
 * Supabase Auth client for STAFF only (used from server components and server
 * actions — the anon key never reaches the browser). Returns null when Supabase
 * Auth is not configured; admin then fails closed.
 */
export async function createStaffAuthClient() {
  const e = env();
  if (!e.SUPABASE_URL || !e.SUPABASE_ANON_KEY) return null;
  const cookieStore = await cookies();
  return createServerClient(e.SUPABASE_URL, e.SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component (read-only cookies); the proxy refreshes sessions.
        }
      },
    },
  });
}
