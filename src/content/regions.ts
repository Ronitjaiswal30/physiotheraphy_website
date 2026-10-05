/**
 * Body Atlas regions (docs/PRE_IMPLEMENTATION_REVIEW.md §5.2). The region →
 * condition mapping is derived from `CONDITIONS[].regions`, so it cannot drift.
 * Only orthopedic conditions are mapped to anatomy.
 */
export const REGION_IDS = [
  "neck",
  "upper-back",
  "lower-back",
  "shoulder",
  "elbow",
  "wrist",
  "hip",
  "knee",
  "pelvis-core",
] as const;
export type RegionId = (typeof REGION_IDS)[number];

export interface RegionContent {
  id: RegionId;
  label: string;
  /** Which view of the 2D map / which camera side shows the region. */
  view: "front" | "back";
}

export const REGIONS: readonly RegionContent[] = [
  { id: "neck", label: "Neck", view: "back" },
  { id: "upper-back", label: "Upper back", view: "back" },
  { id: "lower-back", label: "Lower back", view: "back" },
  { id: "shoulder", label: "Shoulder", view: "front" },
  { id: "elbow", label: "Elbow", view: "front" },
  { id: "wrist", label: "Wrist", view: "front" },
  { id: "hip", label: "Hip", view: "front" },
  { id: "knee", label: "Knee", view: "front" },
  { id: "pelvis-core", label: "Pelvis & core", view: "front" },
];
