import type { Footprint } from "../types";

// Returns positive if outside, negative if inside, zero on boundary
export function sdf(fp: Footprint, x: number, y: number): number {
  switch (fp.shape) {
    case "circle": {
      const R = fp.R ?? 300;
      return Math.sqrt(x * x + y * y) - R;
    }
    case "rect": {
      const hx = fp.hx ?? 400;
      const hy = fp.hy ?? 300;
      const dx = Math.abs(x) - hx;
      const dy = Math.abs(y) - hy;
      return Math.min(Math.max(dx, dy), 0) + Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2);
    }
    case "pill": {
      const hx = fp.hx ?? 400;
      const hy = fp.hy ?? 200;
      const r = Math.min(hx, hy);
      const ax = hx - r;
      const ay = hy - r;
      const dx = Math.abs(x) - ax;
      const dy = Math.abs(y) - ay;
      return Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) - r;
    }
    case "poly": {
      const verts = fp.poly ?? [];
      if (verts.length < 3) return 0;
      return sdfPoly(verts, x, y);
    }
    default:
      return 0;
  }
}

function sdfPoly(verts: [number, number][], px: number, py: number): number {
  const n = verts.length;
  let d = Infinity;
  let s = 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, ay] = verts[i];
    const [bx, by] = verts[j];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const nx = wx - ex * t;
    const ny = wy - ey * t;
    d = Math.min(d, nx * nx + ny * ny);
    if (py >= ay && py < by && wx * ey > wy * ex) s = -s;
    else if (py < ay && py >= by && wx * ey < wy * ex) s = -s;
  }
  return s * Math.sqrt(d);
}

// Gradient of the SDF at (x,y) — normalized, points outward
export function sdfGrad(fp: Footprint, x: number, y: number): [number, number] {
  const eps = 0.5;
  const dx = (sdf(fp, x + eps, y) - sdf(fp, x - eps, y)) / (2 * eps);
  const dy = (sdf(fp, x, y + eps) - sdf(fp, x, y - eps)) / (2 * eps);
  const len = Math.sqrt(dx * dx + dy * dy);
  return len < 1e-9 ? [0, 0] : [dx / len, dy / len];
}
