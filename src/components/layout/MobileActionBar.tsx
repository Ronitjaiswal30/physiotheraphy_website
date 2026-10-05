import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";

import { BOOK_CTA } from "@/content/navigation";
import { SITE, telHref, whatsappHref } from "@/content/site";

/**
 * Persistent mobile bar: Call · WhatsApp · Book (DESIGN_DIRECTION §6).
 * Call/WhatsApp appear only once CORE supplies real numbers (C-CO-4, C-CO-5).
 * Not rendered inside the (booking) layout.
 */
export function MobileActionBar() {
  const phone = telHref(SITE.phone);
  const whatsapp = whatsappHref(SITE.whatsapp);
  const item = "flex min-h-14 flex-1 items-center justify-center gap-2 font-semibold";
  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-hairline bg-card pb-[env(safe-area-inset-bottom)] shadow-2 md:hidden"
    >
      {phone && (
        <a href={phone} className={`${item} text-action-secondary`}>
          <Phone aria-hidden className="size-5" /> Call
        </a>
      )}
      {whatsapp && (
        <a href={whatsapp} className={`${item} text-action-secondary`} rel="noopener noreferrer" target="_blank">
          <MessageCircle aria-hidden className="size-5" /> WhatsApp
        </a>
      )}
      <Link href={BOOK_CTA.href} className={`${item} bg-action text-on-action`}>
        {BOOK_CTA.label}
      </Link>
    </nav>
  );
}
