import { Price } from "@/components/pricing/Price";
import { LinkButton } from "@/components/ui/Button";
import { SERVICES } from "@/content/services";
import type { ServiceType } from "@/lib/domain/states";

const LABEL: Record<ServiceType, string> = {
  HOME: "Book Home Physiotherapy",
  ONLINE: "Book Online Consultation",
};

/** Compact "ways to start" used on inner pages; order follows the page's context. Prices from the pricing source. */
export function WaysToStartInline({ order = ["HOME", "ONLINE"], condition }: { order?: ServiceType[]; condition?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {order.map((service, i) => {
        const s = SERVICES[service];
        const href = `/book?service=${s.param}${condition ? `&condition=${condition}` : ""}`;
        return (
          <div key={service} className="flex flex-col gap-3 rounded-lg border border-hairline bg-card p-6">
            <p className="font-display text-xl">{s.name}</p>
            <p className="font-mono text-2xl">
              <Price service={service} />
            </p>
            <p className="text-secondary">{s.summary}</p>
            <LinkButton href={href} variant={i === 0 ? "primary" : "secondary"} className="mt-2 self-start">
              {LABEL[service]}
            </LinkButton>
          </div>
        );
      })}
    </div>
  );
}
