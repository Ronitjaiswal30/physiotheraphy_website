/**
 * PROVISIONAL — PENDING CORE 3D ASSET (A-3D-1…7, ASSET_REQUIREMENTS §4).
 * A procedural, gender-neutral "clinical clay" mannequin built from primitives so the
 * 3D atlas pipeline (tiers, loading, fallbacks, selection sync, camera presets) is
 * complete before the artist's GLB exists. Replace `buildMannequin()` with the
 * optimised model (public/models/atlas/*) keeping the same `AtlasModel` shape.
 *
 * No anatomy: smooth capsules and spheres only (DESIGN_DIRECTION §8).
 * Units ≈ metres; feet at y = 0, facing +z.
 */
import { BufferGeometry, CapsuleGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { RegionId } from "@/content/regions";

export interface AtlasModel {
  /** The whole figure as ONE geometry (one draw call). */
  body: BufferGeometry;
  /** One merged geometry per region (left + right joints share a mesh). */
  regions: Record<RegionId, BufferGeometry>;
  /** Point the camera aims at (vertical centre of the figure). */
  target: Vector3;
}

type V = [number, number, number];

/** A capsule spanning from `a` to `b`. */
function limb(a: V, b: V, radius: number): BufferGeometry {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const dir = end.clone().sub(start);
  const geo = new CapsuleGeometry(radius, Math.max(dir.length() - 2 * radius, 0.001), 6, 16);
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize());
  return geo.applyMatrix4(new Matrix4().compose(start.add(end).multiplyScalar(0.5), rotation, new Vector3(1, 1, 1)));
}

function blob(center: V, radius: number, scale: V = [1, 1, 1]): BufferGeometry {
  const geo = new SphereGeometry(radius, 24, 16);
  return geo.applyMatrix4(new Matrix4().compose(new Vector3(...center), new Quaternion(), new Vector3(...scale)));
}

/** Mirror a point to the figure's other side. */
const m = ([x, y, z]: V): V => [-x, y, z];

// Joint landmarks (right side; the left side is mirrored).
const SHOULDER: V = [0.2, 1.38, 0];
const ELBOW: V = [0.25, 1.1, -0.01];
const WRIST: V = [0.29, 0.86, 0.02];
const HIP: V = [0.1, 0.9, 0];
const KNEE: V = [0.1, 0.5, 0.01];
const ANKLE: V = [0.1, 0.09, 0];

function merge(parts: BufferGeometry[]): BufferGeometry {
  // mergeGeometries needs identical attribute sets: capsules and spheres both carry position/normal/uv.
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  if (!merged) throw new Error("Atlas geometry merge failed");
  return merged;
}

export function buildMannequin(): AtlasModel {
  const side = (fn: (p: (v: V) => V) => BufferGeometry[]) => [...fn((v) => v), ...fn(m)];

  const body = merge([
    blob([0, 1.62, 0], 0.105, [0.92, 1.08, 1]), // head
    limb([0, 1.44, -0.01], [0, 1.54, 0], 0.05), // neck
    blob([0, 1.22, 0], 0.2, [1, 1.12, 0.62]), // chest + abdomen
    blob([0, 0.97, 0], 0.17, [1, 0.62, 0.7]), // pelvis
    ...side((p) => [
      blob(p(SHOULDER), 0.065),
      limb(p(SHOULDER), p(ELBOW), 0.05),
      limb(p(ELBOW), p(WRIST), 0.042),
      blob(p([0.305, 0.79, 0.03]), 0.045, [0.7, 1.3, 0.55]), // hand
      limb(p(HIP), p(KNEE), 0.075),
      limb(p(KNEE), p(ANKLE), 0.058),
      blob(p([0.1, 0.035, 0.05]), 0.05, [0.9, 0.6, 1.8]), // foot
    ]),
  ]);

  const regions: Record<RegionId, BufferGeometry> = {
    neck: limb([0, 1.43, -0.025], [0, 1.53, -0.015], 0.062),
    "upper-back": blob([0, 1.28, -0.07], 0.2, [0.95, 0.72, 0.42]),
    "lower-back": blob([0, 1.05, -0.07], 0.16, [0.92, 0.62, 0.42]),
    shoulder: merge(side((p) => [blob(p(SHOULDER), 0.085)])),
    elbow: merge(side((p) => [blob(p(ELBOW), 0.066)])),
    wrist: merge(side((p) => [blob(p(WRIST), 0.056)])),
    "pelvis-core": blob([0, 1.0, 0.06], 0.16, [1, 0.62, 0.5]),
    hip: merge(side((p) => [blob(p(HIP), 0.092)])),
    knee: merge(side((p) => [blob(p(KNEE), 0.085)])),
  };

  return { body, regions, target: new Vector3(0, 0.9, 0) };
}
