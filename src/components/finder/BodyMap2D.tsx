"use client";

import type { RegionId } from "@/content/regions";

import type { AtlasRendererProps } from "./types";

/**
 * 2D Body Atlas renderer — front and back views side by side, so back regions
 * never need rotation. aria-hidden: pointer/touch convenience only; keyboard and
 * screen-reader users use the region radio group (the source of truth).
 * Style: flat "clinical clay" silhouettes (DESIGN_DIRECTION §8). No anatomy.
 */
type Shape = { kind: "circle"; cx: number; cy: number; r: number } | { kind: "rect"; x: number; y: number; w: number; h: number; rx: number };

const REGION_SHAPES: Record<RegionId, { view: "front" | "back"; shapes: Shape[] }> = {
  neck: { view: "back", shapes: [{ kind: "rect", x: 87, y: 56, w: 26, h: 28, rx: 9 }] },
  "upper-back": { view: "back", shapes: [{ kind: "rect", x: 69, y: 90, w: 62, h: 58, rx: 14 }] },
  "lower-back": { view: "back", shapes: [{ kind: "rect", x: 73, y: 154, w: 54, h: 52, rx: 14 }] },
  shoulder: { view: "front", shapes: [{ kind: "circle", cx: 66, cy: 93, r: 15 }, { kind: "circle", cx: 134, cy: 93, r: 15 }] },
  elbow: { view: "front", shapes: [{ kind: "circle", cx: 48, cy: 170, r: 13 }, { kind: "circle", cx: 152, cy: 170, r: 13 }] },
  wrist: { view: "front", shapes: [{ kind: "circle", cx: 40, cy: 238, r: 12 }, { kind: "circle", cx: 160, cy: 238, r: 12 }] },
  "pelvis-core": { view: "front", shapes: [{ kind: "rect", x: 73, y: 176, w: 54, h: 40, rx: 12 }] },
  hip: { view: "front", shapes: [{ kind: "circle", cx: 72, cy: 236, r: 15 }, { kind: "circle", cx: 128, cy: 236, r: 15 }] },
  knee: { view: "front", shapes: [{ kind: "circle", cx: 81, cy: 340, r: 15 }, { kind: "circle", cx: 119, cy: 340, r: 15 }] },
};

function Silhouette() {
  const limb = { stroke: "var(--color-silhouette)", strokeLinecap: "round" as const, fill: "none" };
  return (
    <g>
      <circle cx={100} cy={38} r={24} fill="var(--color-silhouette)" />
      <rect x={89} y={58} width={22} height={24} rx={8} fill="var(--color-silhouette)" />
      <path d="M62 86 Q100 74 138 86 L142 150 Q140 192 132 214 L68 214 Q60 192 58 150 Z" fill="var(--color-silhouette)" />
      <path d="M68 210 L132 210 L136 248 Q100 262 64 248 Z" fill="var(--color-silhouette)" />
      <polyline points="64,92 48,170 40,238" strokeWidth={19} strokeLinejoin="round" {...limb} />
      <polyline points="136,92 152,170 160,238" strokeWidth={19} strokeLinejoin="round" {...limb} />
      <polyline points="84,246 81,340 80,418" strokeWidth={27} strokeLinejoin="round" {...limb} />
      <polyline points="116,246 119,340 120,418" strokeWidth={27} strokeLinejoin="round" {...limb} />
      <ellipse cx={76} cy={428} rx={16} ry={7} fill="var(--color-silhouette)" />
      <ellipse cx={124} cy={428} rx={16} ry={7} fill="var(--color-silhouette)" />
    </g>
  );
}

function RegionShape({ shape, className }: { shape: Shape; className: string }) {
  return shape.kind === "circle" ? (
    <circle cx={shape.cx} cy={shape.cy} r={shape.r} className={className} />
  ) : (
    <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.rx} className={className} />
  );
}

function View({ view, selected, onSelect, available }: { view: "front" | "back" } & Omit<AtlasRendererProps, "regions">) {
  const entries = (Object.entries(REGION_SHAPES) as [RegionId, (typeof REGION_SHAPES)[RegionId]][]).filter(([, r]) => r.view === view);
  return (
    <figure className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 200 440" className="h-auto w-full max-w-[13rem]" aria-hidden focusable="false">
        <Silhouette />
        {entries.map(([id, region]) => {
          const isSelected = selected === id;
          const enabled = available.has(id);
          return (
            <g
              key={id}
              data-region={id}
              onClick={enabled ? () => onSelect(id) : undefined}
              className={enabled ? "cursor-pointer" : undefined}
            >
              {region.shapes.map((shape, i) => (
                <RegionShape
                  key={i}
                  shape={shape}
                  className={[
                    "transition-[fill,stroke] duration-(--dur-base)",
                    isSelected
                      ? "fill-(--atlas-region-active-fill) stroke-(--atlas-region-active-outline) [stroke-width:2.5]"
                      : enabled
                        ? "fill-(--atlas-region-idle) stroke-transparent hover:fill-(--atlas-region-hover)"
                        : "fill-transparent",
                  ].join(" ")}
                />
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="eyebrow text-secondary">{view === "front" ? "Front" : "Back"}</figcaption>
    </figure>
  );
}

export function BodyMap2D(props: AtlasRendererProps) {
  return (
    <div className="grid grid-cols-2 gap-4" data-atlas="2d">
      <View view="front" selected={props.selected} onSelect={props.onSelect} available={props.available} />
      <View view="back" selected={props.selected} onSelect={props.onSelect} available={props.available} />
    </div>
  );
}
