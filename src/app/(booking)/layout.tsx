import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

/** Calm, utilitarian layout: minimal header with a help link, no action bar, no 3D. */
export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader minimal />
      <main id="main" className="min-h-[60dvh]">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
