import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Admin proxy (Next.js 16 `proxy`, formerly middleware).
 *   - Optimistic redirect to /admin/login when no session cookie is present.
 *   - Refreshes the Supabase staff session cookie when Supabase Auth is configured.
 *   - Marks every admin response noindex.
 * This is NOT the security boundary: every admin page and action calls
 * `requireStaff()` (src/lib/auth/staff.ts).
 *
 * Reads process.env directly: the proxy must not import server-only modules.
 */
const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/mfa"];

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  response.headers.set("X-Robots-Tag", "noindex, nofollow");

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  let hasSupabaseUser = false;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    hasSupabaseUser = Boolean(data.user);
  }

  const path = request.nextUrl.pathname;
  if (PUBLIC_ADMIN_PATHS.some((p) => path === p || path.startsWith(`${p}/`))) return response;

  const hasDevSession = request.cookies.has("core_admin_dev");
  if (!hasSupabaseUser && !hasDevSession) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    const redirect = NextResponse.redirect(login);
    redirect.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
