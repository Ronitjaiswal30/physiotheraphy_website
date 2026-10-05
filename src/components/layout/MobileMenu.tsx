"use client";

import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { BOOK_CTA, FOOTER_NAV, PRIMARY_NAV } from "@/content/navigation";
import { SITE } from "@/content/site";

import { LinkButton } from "../ui/Button";
import { NavLinks } from "./NavLinks";

/**
 * Mobile menu: modal dialog with focus trap, Escape to close, focus restore and
 * background scroll lock. Hidden from md upwards.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(true)}
        className="inline-flex size-12 items-center justify-center rounded-pill"
      >
        <Menu aria-hidden className="size-6" />
        <span className="sr-only">Open menu</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label={`${SITE.name} menu`}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-page px-(--gutter) pb-10 pt-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-medium">{SITE.name}</span>
            <button type="button" onClick={close} className="inline-flex size-12 items-center justify-center rounded-pill">
              <X aria-hidden className="size-6" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-6 flex flex-col gap-8">
            <NavLinks items={PRIMARY_NAV} onNavigate={close} className="flex flex-col" linkClassName="w-full font-display text-2xl" />
            <div>
              <p className="eyebrow text-secondary">{FOOTER_NAV[0].title}</p>
              <NavLinks items={FOOTER_NAV[0].items} onNavigate={close} className="mt-2 flex flex-col" linkClassName="w-full text-lg" />
            </div>
          </nav>
          <LinkButton href={BOOK_CTA.href} className="mt-8 w-full" onClick={close}>
            {BOOK_CTA.label}
          </LinkButton>
        </div>
      )}
    </div>
  );
}
