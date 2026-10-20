"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackSide, CanvasTexture, Color, MathUtils, MeshBasicMaterial, MeshMatcapMaterial, SRGBColorSpace, type Group } from "three";

import type { AtlasRendererProps } from "@/components/finder/types";
import type { RegionId } from "@/content/regions";

import { buildMannequin } from "./mannequin";

/**
 * 3D Body Atlas scene (TECHNICAL_ARCHITECTURE §8, DESIGN_DIRECTION §8). Loaded only via
 * `next/dynamic` from Atlas3DGate — never in the initial bundle. A VISUAL MIRROR of the
 * finder's region radio group: it reads `selected` and reports clicks via `onSelect`.
 *
 *   - frameloop "demand" (renders on interaction / camera tween only), DPR [1, 1.5]
 *   - no lights or shadows: a matcap "clinical clay" material built from tokens
 *   - camera presets: back regions turn the figure to its back; drag orbits the vertical axis only
 *   - FpsGuard: renders continuously for the first 2 s; < 30 fps → `onFail("low-fps")`
 */
export interface AtlasCanvasProps extends AtlasRendererProps {
  /** False while the atlas is far offscreen: rendering stops, the WebGL context is kept. */
  active: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  onFail: (reason: string) => void;
}

const FPS_SAMPLE_MS = 2000;
const MIN_FPS = 30;

/** Reads a token (e.g. --atlas3d-clay) resolved to a plain colour. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** A soft studio matcap painted from the clay tokens (no texture download). */
function clayMatcap(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.fillStyle = token("--atlas3d-clay");
  ctx.fillRect(0, 0, size, size);
  const light = ctx.createRadialGradient(size * 0.36, size * 0.3, 0, size * 0.5, size * 0.5, size * 0.62);
  light.addColorStop(0, token("--atlas3d-clay-light"));
  light.addColorStop(0.55, token("--atlas3d-clay"));
  light.addColorStop(1, token("--atlas3d-clay"));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, size, size);
  // Gentle occlusion towards the silhouette edge.
  const shade = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.3, size * 0.5, size * 0.5, size * 0.5);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(1, token("--atlas3d-clay-shade"));
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Figure({ selected, onSelect, available, regions, reducedMotion, dragOffsetRef }: AtlasRendererProps & { reducedMotion: boolean; dragOffsetRef: { current: number } }) {
  const model = useMemo(() => buildMannequin(), []);
  const group = useRef<Group>(null);
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  const materials = useMemo(() => {
    const clay = new MeshMatcapMaterial({ matcap: clayMatcap() });
    const hover = new Color(token("--atlas3d-region-hover"));
    const active = new Color(token("--atlas3d-region-active"));
    const rim = new MeshBasicMaterial({ color: new Color(token("--atlas3d-region-rim")), side: BackSide });
    return { clay, hover, active, rim };
  }, []);

  // Camera preset: back-view regions turn the figure around (vertical axis only).
  const view = regions.find((r) => r.id === selected)?.view ?? "front";
  const presetAngle = view === "back" ? Math.PI : 0;
  useEffect(() => {
    dragOffsetRef.current = 0;
    invalidate();
  }, [presetAngle, dragOffsetRef, invalidate]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const target = presetAngle + dragOffsetRef.current;
    const next = reducedMotion ? target : MathUtils.damp(g.rotation.y, target, 6, delta);
    g.rotation.y = Math.abs(next - target) < 0.001 ? target : next;
    if (g.rotation.y !== target) invalidate();
  });

  const regionIds = Object.keys(model.regions) as RegionId[];
  return (
    <group ref={group}>
      <mesh geometry={model.body} material={materials.clay} />
      {regionIds.map((id) => {
        const enabled = available.has(id);
        const isSelected = selected === id;
        const isHovered = hovered === id && enabled;
        return (
          <group key={id}>
            <mesh
              geometry={model.regions[id]}
              userData={{ region: id }}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                if (!enabled) return;
                e.stopPropagation();
                onSelect(id);
              }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                if (!enabled) return;
                e.stopPropagation();
                setHovered(id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                setHovered((h) => (h === id ? null : h));
                document.body.style.cursor = "";
              }}
            >
              {/* Idle: invisible (still clickable). Hover: soft spruce. Active: apricot at 45%. */}
              <meshBasicMaterial
                transparent
                depthWrite={false}
                color={isSelected ? materials.active : materials.hover}
                opacity={isSelected ? 0.45 : isHovered ? 0.35 : 0}
              />
            </mesh>
            {isSelected && <mesh geometry={model.regions[id]} material={materials.rim} scale={1.06} raycast={() => null} />}
          </group>
        );
      })}
    </group>
  );
}

/** Samples real frame rate for the first 2 s, then hands control back to the demand loop. */
function FpsGuard({ onDone, onFail }: { onDone: () => void; onFail: (reason: string) => void }) {
  const frames = useRef(0);
  const start = useRef<number | null>(null);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    const now = performance.now();
    start.current ??= now;
    frames.current++;
    const elapsed = now - start.current;
    if (elapsed >= FPS_SAMPLE_MS) {
      done.current = true;
      const fps = (frames.current * 1000) / elapsed;
      if (fps < MIN_FPS) onFail(`low-fps:${Math.round(fps)}`);
      else onDone();
    }
  });
  return null;
}

/** Signals readiness after the first rendered frame (the gate cross-fades then). */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function AtlasCanvas({ active, reducedMotion, onReady, onFail, ...atlas }: AtlasCanvasProps) {
  const [sampling, setSampling] = useState(true);
  const dragOffsetRef = useRef(0);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const invalidateRef = useRef<() => void>(() => {});

  const frameloop = !active ? "never" : sampling ? "always" : "demand";

  return (
    <div
      className="size-full touch-pan-y"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        if (!drag.current || drag.current.id !== e.pointerId) return;
        dragOffsetRef.current += (e.clientX - drag.current.x) * 0.01;
        drag.current.x = e.clientX;
        invalidateRef.current();
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <Canvas
        frameloop={frameloop}
        dpr={[1, 1.5]}
        flat
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0.95, 4.4], fov: 26, near: 0.1, far: 20 }}
        onCreated={({ gl, camera, invalidate }) => {
          invalidateRef.current = invalidate;
          camera.lookAt(0, 0.88, 0);
          gl.domElement.addEventListener("webglcontextlost", (event) => {
            event.preventDefault();
            onFail("webglcontextlost");
          });
        }}
        aria-hidden
      >
        <Figure {...atlas} reducedMotion={reducedMotion} dragOffsetRef={dragOffsetRef} />
        <FirstFrame onReady={onReady} />
        {sampling && <FpsGuard onDone={() => setSampling(false)} onFail={onFail} />}
      </Canvas>
    </div>
  );
}
