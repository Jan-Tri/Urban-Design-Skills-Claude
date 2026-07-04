import * as d3 from "d3-force";
import type { Use, Adjacency, Footprint, Settings, SizeMode } from "../types";
import { radiusOf, autoFitK } from "./sizing";
import { forceCluster, forceContain, forceAvoidPair } from "./forces";

type AnyForce = d3.Force<SimNode, undefined>;

export interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  dept: string;
  tier: number;
  r: number;
  // d3 simulation owns x,y,vx,vy,fx,fy
}

const GAP = 6;
const REDUCED_MOTION_TICKS = 600;

type OnTick = (nodes: SimNode[]) => void;

let sim: d3.Simulation<SimNode, undefined> | null = null;
let currentNodes: SimNode[] = [];
let onTickCb: OnTick | null = null;

function buildNodes(uses: Use[], mode: SizeMode, fp: Footprint, prevNodes: SimNode[]): SimNode[] {
  const k = autoFitK(uses, fp, mode);
  return uses.map(u => {
    const prev = prevNodes.find(n => n.id === u.id);
    const r = radiusOf(u, mode, k);
    return {
      id: u.id,
      dept: u.dept,
      tier: u.tier,
      r,
      x: prev?.x ?? (Math.random() - 0.5) * 100,
      y: prev?.y ?? (Math.random() - 0.5) * 100,
      vx: 0,
      vy: 0,
      fx: u.pinned ? (prev?.x ?? 0) : undefined,
      fy: u.pinned ? (prev?.y ?? 0) : undefined,
    };
  });
}

export function initSimulation(
  uses: Use[],
  adjacencies: Adjacency[],
  fp: Footprint,
  settings: Settings,
  onTick: OnTick
): SimNode[] {
  if (sim) sim.stop();
  onTickCb = onTick;

  const nodes = buildNodes(uses, settings.sizeMode, fp, currentNodes);
  currentNodes = nodes;

  const preferMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  sim = d3.forceSimulation(nodes)
    .alphaDecay(0.02)
    .velocityDecay(0.4);

  rebuildForces(sim, nodes, adjacencies, fp, settings);

  if (preferMotion) {
    sim.on("tick", () => {
      onTickCb?.(currentNodes);
    });
  } else {
    for (let i = 0; i < REDUCED_MOTION_TICKS; i++) sim.tick();
    onTickCb?.(currentNodes);
    sim.stop();
  }

  return nodes;
}

function rebuildForces(
  s: d3.Simulation<SimNode, undefined>,
  nodes: SimNode[],
  adjacencies: Adjacency[],
  fp: Footprint,
  settings: Settings
) {
  // Clear all named forces
  s.force("link", null)
    .force("collide", null)
    .force("charge", null)
    .force("radial", null)
    .force("cluster", null)
    .force("contain", null);

  // Remove previously registered avoid pair forces (dynamic names, up to 20)
  for (let i = 0; i < 20; i++) s.force(`avoid_${i}`, null);

  const normalAdj = adjacencies.filter(a => a.type !== "avoid");
  const avoidAdj = adjacencies.filter(a => a.type === "avoid");

  // Link force for preferred/required adjacencies
  if (normalAdj.length > 0) {
    const linkForce = d3.forceLink<SimNode, d3.SimulationLinkDatum<SimNode>>(
      normalAdj.map(a => ({ source: a.source, target: a.target, weight: a.weight, type: a.type }))
    )
      .id(d => d.id)
      .distance(d => {
        const src = d.source as SimNode;
        const tgt = d.target as SimNode;
        return (src.r ?? 20) + (tgt.r ?? 20) + GAP;
      })
      .strength(d => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const w = (d as any).weight as number ?? 3;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const t = (d as any).type as string;
        return (t === "required" ? 0.9 : 0.3) * (w / 5);
      });
    s.force("link", linkForce);
  }

  // Collide
  s.force("collide", d3.forceCollide<SimNode>().radius(d => d.r + GAP / 2).strength(0.8));

  // Mild charge
  s.force("charge", d3.forceManyBody().strength(-15));

  // Radial: tier-based centrality
  if (settings.radialOn) {
    const maxTier = 5;
    const minHalfExtent = Math.min(
      fp.hx ?? fp.R ?? 300,
      fp.hy ?? fp.R ?? 300
    );
    s.force(
      "radial",
      d3.forceRadial<SimNode>(
        d => ((d.tier - 0.5) / maxTier) * minHalfExtent,
        0, 0
      ).strength(0.15)
    );
  }

  // Cluster: dept-based
  if (settings.clusterOn) {
    const clusterStrength = settings.conflictMode === "tier-wins" ? 0.1
      : settings.conflictMode === "cluster-in-tier" ? 0.4
      : 0.25;
    s.force("cluster", forceCluster(clusterStrength).initialize(nodes) as unknown as AnyForce);
  }

  // Contain in footprint
  s.force("contain", forceContain(() => fp, n => n.r) as unknown as AnyForce);

  // Avoid pairs
  avoidAdj.forEach((a, i) => {
    s.force(`avoid_${i}`, forceAvoidPair(a.source, a.target, 120) as unknown as AnyForce);
  });
}

export function reheat(
  uses?: Use[],
  adjacencies?: Adjacency[],
  fp?: Footprint,
  settings?: Settings
) {
  if (!sim) return;

  if (uses && fp && settings) {
    const k = autoFitK(uses, fp, settings.sizeMode);
    // Update radii
    for (const node of currentNodes) {
      const u = uses.find(u => u.id === node.id);
      if (u) {
        node.r = radiusOf(u, settings.sizeMode, k);
        node.dept = u.dept;
        node.tier = u.tier;
        if (u.pinned) {
          node.fx = node.x;
          node.fy = node.y;
        } else {
          node.fx = undefined;
          node.fy = undefined;
        }
      }
    }
    if (adjacencies) rebuildForces(sim, currentNodes, adjacencies, fp, settings);
  }

  sim.alpha(0.3).restart();
}

export function pinNode(id: string, x: number, y: number, pinned: boolean) {
  const n = currentNodes.find(n => n.id === id);
  if (!n) return;
  if (pinned) {
    n.fx = x;
    n.fy = y;
  } else {
    n.fx = undefined;
    n.fy = undefined;
  }
}

export function dragStart(id: string) {
  const n = currentNodes.find(n => n.id === id);
  if (!n) return;
  if (!sim) return;
  sim.alphaTarget(0.1).restart();
  n.fx = n.x;
  n.fy = n.y;
}

export function dragMove(id: string, x: number, y: number) {
  const n = currentNodes.find(n => n.id === id);
  if (!n) return;
  n.fx = x;
  n.fy = y;
}

export function dragEnd(id: string, pinned?: boolean) {
  const n = currentNodes.find(n => n.id === id);
  if (!n || !sim) return;
  sim.alphaTarget(0);
  if (!pinned) {
    n.fx = undefined;
    n.fy = undefined;
  }
}

export function stopSimulation() {
  sim?.stop();
}

export function getNodes(): SimNode[] {
  return currentNodes;
}

export function resolveNow(
  uses: Use[],
  adjacencies: Adjacency[],
  fp: Footprint,
  settings: Settings
): SimNode[] {
  if (!sim) return currentNodes;
  sim.stop();
  const nodes = buildNodes(uses, settings.sizeMode, fp, currentNodes);
  currentNodes = nodes;
  sim.nodes(nodes);
  rebuildForces(sim, nodes, adjacencies, fp, settings);
  for (let i = 0; i < REDUCED_MOTION_TICKS; i++) sim.tick();
  sim.stop();
  onTickCb?.(currentNodes);
  return currentNodes;
}
