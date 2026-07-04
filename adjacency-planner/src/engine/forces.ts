import type { SimNode } from "./simulation";
import type { Footprint } from "../types";
import { sdf, sdfGrad } from "./sdf";

// Custom force: pull nodes toward their department centroid
export function forceCluster(strength = 0.3) {
  let nodes: SimNode[] = [];
  let _strength = strength;

  function force(alpha: number) {
    const centroids: Record<string, { x: number; y: number; n: number }> = {};
    for (const n of nodes) {
      const d = n.dept;
      if (!centroids[d]) centroids[d] = { x: 0, y: 0, n: 0 };
      centroids[d].x += n.x ?? 0;
      centroids[d].y += n.y ?? 0;
      centroids[d].n++;
    }
    for (const d in centroids) {
      centroids[d].x /= centroids[d].n;
      centroids[d].y /= centroids[d].n;
    }
    for (const n of nodes) {
      const c = centroids[n.dept];
      if (!c) continue;
      n.vx = (n.vx ?? 0) + (c.x - (n.x ?? 0)) * _strength * alpha;
      n.vy = (n.vy ?? 0) + (c.y - (n.y ?? 0)) * _strength * alpha;
    }
  }

  force.initialize = (ns: SimNode[]) => { nodes = ns; };
  force.strength = (s?: number) => {
    if (s === undefined) return _strength;
    _strength = s;
    return force;
  };
  return force;
}

// Custom force: SDF containment — push nodes that overshoot the boundary back in
export function forceContain(footprint: () => Footprint, radiusFn: (n: SimNode) => number) {
  let nodes: SimNode[] = [];

  function force(_alpha: number) {
    const fp = footprint();
    for (const n of nodes) {
      if (n.fx != null) continue; // pinned
      const x = n.x ?? 0;
      const y = n.y ?? 0;
      const r = radiusFn(n);
      const d = sdf(fp, x, y);
      if (d + r > 0) {
        const overshoot = d + r + 1;
        const [gx, gy] = sdfGrad(fp, x, y);
        n.x = x - gx * overshoot;
        n.y = y - gy * overshoot;
        // damp velocity toward boundary
        const dot = (n.vx ?? 0) * gx + (n.vy ?? 0) * gy;
        if (dot > 0) {
          n.vx = (n.vx ?? 0) - gx * dot;
          n.vy = (n.vy ?? 0) - gy * dot;
        }
      }
    }
  }

  force.initialize = (ns: SimNode[]) => { nodes = ns; };
  return force;
}

// Extra repulsion between a specific pair (for "avoid" adjacencies)
export function forceAvoidPair(sourceId: string, targetId: string, strength = 80) {
  let nodes: SimNode[] = [];

  function force(_alpha: number) {
    const a = nodes.find(n => n.id === sourceId);
    const b = nodes.find(n => n.id === targetId);
    if (!a || !b) return;
    const dx = (a.x ?? 0) - (b.x ?? 0);
    const dy = (a.y ?? 0) - (b.y ?? 0);
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const f = strength / (dist * dist);
    const nx = (dx / dist) * f;
    const ny = (dy / dist) * f;
    a.vx = (a.vx ?? 0) + nx;
    a.vy = (a.vy ?? 0) + ny;
    b.vx = (b.vx ?? 0) - nx;
    b.vy = (b.vy ?? 0) - ny;
  }

  force.initialize = (ns: SimNode[]) => { nodes = ns; };
  return force;
}
