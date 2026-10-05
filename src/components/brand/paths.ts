/**
 * Geometry helpers for "The Recovery Line" (DESIGN_DIRECTION §1). Pure functions →
 * deterministic SVG paths, identical on server and client.
 */

/** A horizontal line whose waver decays to calm: tentative → steady. */
export function settlingPath(opts: { width: number; y: number; amplitude: number; settleAt?: number; wavelength?: number; step?: number }): string {
  const { width, y, amplitude, settleAt = 0.6, wavelength = 38, step = 6 } = opts;
  const points: string[] = [];
  for (let x = 0; x <= width; x += step) {
    const t = x / width;
    const decay = t >= settleAt ? 0 : Math.pow(1 - t / settleAt, 1.6);
    const yy = y + amplitude * decay * Math.sin((x / wavelength) * Math.PI * 2);
    points.push(`${points.length === 0 ? "M" : "L"}${x.toFixed(1)} ${yy.toFixed(1)}`);
  }
  return points.join(" ");
}

/** A gentle sine wave (breath). */
export function wavePath(opts: { width: number; y: number; amplitude: number; cycles: number; step?: number }): string {
  const { width, y, amplitude, cycles, step = 4 } = opts;
  const points: string[] = [];
  for (let x = 0; x <= width; x += step) {
    const yy = y - amplitude * Math.sin((x / width) * cycles * Math.PI * 2);
    points.push(`${points.length === 0 ? "M" : "L"}${x.toFixed(1)} ${yy.toFixed(1)}`);
  }
  return points.join(" ");
}

/** SVG arc around (cx, cy) from startDeg to endDeg (0° = +x axis, clockwise in screen space). */
export function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweep = endDeg > startDeg ? 1 : 0;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
