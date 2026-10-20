import Link from "next/link";

import { Container } from "@/components/layout/Container";
import { requireStaff } from "@/lib/auth/staff";

import { logout } from "../actions";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/physiotherapists", label: "Physiotherapists" },
  { href: "/admin/availability", label: "Availability" },
  { href: "/admin/offers", label: "Offers & pricing" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <>
      <header className="border-b border-hairline bg-card">
        <Container className="flex min-h-14 flex-wrap items-center justify-between gap-3">
          <nav aria-label="Admin" className="flex flex-wrap gap-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="py-3 font-semibold underline-offset-4 hover:underline">
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={logout} className="flex items-center gap-3 text-sm">
            <span className="text-secondary">
              {staff.name}
              {staff.method === "dev-login" && " · DEV LOGIN"}
            </span>
            <button type="submit" className="min-h-12 font-semibold underline">
              Sign out
            </button>
          </form>
        </Container>
      </header>
      <Container className="py-8">{children}</Container>
    </>
  );
}
