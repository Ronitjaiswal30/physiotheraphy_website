import { Fragment } from "react";

import { Price } from "@/components/pricing/Price";
import type { FaqItem } from "@/content/faq";
import type { ServiceType } from "@/lib/domain/states";

/** Renders `{price:SERVICE}` tokens from the pricing source; everything else is plain text. */
function Answer({ text }: { text: string }) {
  const parts = text.split(/(\{price:(?:ONLINE|HOME)\})/);
  return (
    <>
      {parts.map((part, i) => {
        const match = part.match(/^\{price:(ONLINE|HOME)\}$/);
        return match ? <Price key={i} service={match[1] as ServiceType} /> : <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

/** Native <details>/<summary> accordion — works without JavaScript, keyboard and screen-reader friendly. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-(--color-border-subtle) border-y border-hairline">
      {items.map((item) => (
        <details key={item.id} className="group py-1">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden className="font-mono text-xl text-accent transition-transform duration-(--dur-base) group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="measure pb-5 text-secondary">
            <Answer text={item.answer} />
          </p>
        </details>
      ))}
    </div>
  );
}

/** Plain-text answers for FAQPage structured data (prices resolved to text). */
export function faqPlainText(text: string, prices: Partial<Record<ServiceType, string>>): string {
  return text.replace(/\{price:(ONLINE|HOME)\}/g, (_, s: ServiceType) => prices[s] ?? "");
}
