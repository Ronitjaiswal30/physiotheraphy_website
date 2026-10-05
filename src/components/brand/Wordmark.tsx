import { SITE } from "@/content/site";
import { cn } from "@/lib/cn";

/**
 * PROVISIONAL wordmark — PENDING CORE BRAND ASSETS (C-BR-1). Replace this one
 * component with the real logo; nothing else depends on its internals.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 font-display text-2xl font-medium tracking-tight", className)}>
      {SITE.name}
      <svg viewBox="0 0 28 10" className="h-2.5 w-7 self-center" aria-hidden focusable="false">
        <path d="M1 7 C 6 1, 9 9, 14 5 S 22 3, 27 5" fill="none" stroke="var(--color-line)" strokeWidth={2.5} strokeLinecap="round" />
      </svg>
    </span>
  );
}
