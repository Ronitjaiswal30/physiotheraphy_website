import { formatPaise } from "@/lib/pricing/format";

/** Client-safe renderer for amounts the SERVER has quoted (booking flow). Never pass client-computed amounts. */
export function Amount({ paise, className }: { paise: number; className?: string }) {
  return <span className={["font-mono font-medium", className].filter(Boolean).join(" ")}>{formatPaise(paise)}</span>;
}
