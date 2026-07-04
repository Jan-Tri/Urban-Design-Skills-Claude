import type { Use, Footprint, SizeMode } from "../types";
import { sdf, sdfGrad } from "./sdf";

const MIN_R = 14;
const PACK_TARGET = 0.55;

function footprintArea(fp: Footprint): number {
  switch (fp.shape) {
    case "circle": return Math.PI * (fp.R ?? 300) ** 2;
    case "rect": return 4 * (fp.hx ?? 400) * (fp.hy ?? 300);
    case "pill": {
      const hx = fp.hx ?? 400, hy = fp.hy ?? 200;
      const r = Math.min(hx, hy);
      return Math.PI * r * r + 4 * (hx - r) * (hy - r);
    }
    case "poly": {
      const verts = fp.poly ?? [];
      let area = 0;
      for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
        area += verts[j][0] * verts[i][1];
        area -= verts[i][0] * verts[j][1];
      }
      return Math.abs(area) / 2;
    }
  }
}

export function radiusOf(u: Use, mode: SizeMode, k: number): number {
  const TIER_RADII = [80, 60, 45, 32, 22];
  switch (mode) {
    case "area": return Math.max(MIN_R, k * Math.sqrt(u.area / Math.PI));
    case "seats": {
      const sf = u.seatSf ?? 150;
      const effectiveArea = u.seats > 0 ? u.seats * sf : u.area;
      return Math.max(MIN_R, k * Math.sqrt(effectiveArea / Math.PI));
    }
    case "tier": return TIER_RADII[u.tier - 1];
  }
}

export function autoFitK(uses: Use[], fp: Footprint, mode: SizeMode): number {
  if (mode === "tier") return 1;
  const fpArea = footprintArea(fp);
  const totalProgramArea = uses.reduce((s, u) => {
    const a = mode === "seats" ? (u.seats > 0 ? u.seats * (u.seatSf ?? 150) : u.area) : u.area;
    return s + a;
  }, 0);
  if (totalProgramArea === 0) return 1;
  // packed area = sum(π r² ) = sum(π (k √(A/π))²) = k² · totalProgramArea
  const k = Math.sqrt((PACK_TARGET * fpArea) / totalProgramArea);
  return Math.max(0.2, Math.min(k, 5));
}

// Returns a point inside the footprint (used for initial placement)
export function insidePoint(fp: Footprint): [number, number] {
  if (fp.shape === "poly" && fp.poly && fp.poly.length >= 3) {
    // centroid
    let cx = 0, cy = 0;
    for (const [x, y] of fp.poly) { cx += x; cy += y; }
    return [cx / fp.poly.length, cy / fp.poly.length];
  }
  return [0, 0];
}

export function clampToFootprint(
  fp: Footprint,
  x: number,
  y: number,
  r: number
): [number, number] {
  const d = sdf(fp, x, y);
  if (d + r <= 0) return [x, y];
  const overshoot = d + r;
  const [gx, gy] = sdfGrad(fp, x, y);
  return [x - gx * overshoot, y - gy * overshoot];
}
