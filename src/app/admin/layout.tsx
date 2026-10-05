import type { Metadata } from "next";

/** Admin shell: separate from the public site, never indexed (TECHNICAL_ARCHITECTURE §10). */
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · CORE admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="min-h-dvh bg-subtle">
      {children}
    </main>
  );
}
