import type { RegionId } from "@/content/regions";
import type { RehabDomain, ServiceType } from "@/lib/domain/states";

/** Serializable finder data, built on the server from the content registry. */
export interface FinderCondition {
  slug: string;
  name: string;
  domain: RehabDomain;
  regions: RegionId[];
  recommendedServices: ServiceType[];
}

export interface FinderRegion {
  id: RegionId;
  label: string;
  view: "front" | "back";
}

export interface FinderData {
  conditions: FinderCondition[];
  regions: FinderRegion[];
  domains: { slug: RehabDomain; name: string; lens: string }[];
  prices: Partial<Record<ServiceType, { display: "exact" | "from"; amountPaise: number }>>;
}

/**
 * Body Atlas renderer boundary (PRE_IMPLEMENTATION_REVIEW §5).
 * The 2D map implements this today; a future, lazily-loaded 3D atlas implements the
 * same props. Renderers are VISUAL MIRRORS (aria-hidden): the accessible region radio
 * group in the DOM is always the source of truth and works without any renderer.
 */
export interface AtlasRendererProps {
  regions: FinderRegion[];
  selected: RegionId | null;
  onSelect: (id: RegionId) => void;
  /** Regions that have at least one condition (others are not interactive). */
  available: ReadonlySet<RegionId>;
}
