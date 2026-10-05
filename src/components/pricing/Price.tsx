import type { ServiceType } from "@/lib/domain/states";
import { formatPaise } from "@/lib/pricing/format";
import { getPublicPricing } from "@/lib/pricing/public";

/**
 * The only server-side price renderer (TECHNICAL_ARCHITECTURE §7). Reads the
 * pricing source; renders nothing if the service has no displayable price.
 */
export async function Price({ service, className }: { service: ServiceType; className?: string }) {
  const pricing = await getPublicPricing();
  const price = pricing.prices[service];
  if (!price) return null;
  return (
    <span className={className}>
      {price.display === "from" && <span className="font-body">from </span>}
      <span className="font-mono font-medium">{formatPaise(price.amountPaise)}</span>
    </span>
  );
}

