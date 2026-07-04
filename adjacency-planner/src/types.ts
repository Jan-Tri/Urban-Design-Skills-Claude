export type Dept = string;
export type Tier = 1 | 2 | 3 | 4 | 5;
export type SizeMode = "area" | "seats" | "tier";
export type ShapeKind = "pill" | "rect" | "circle" | "poly";
export type AdjType = "preferred" | "required" | "avoid";

export interface Use {
  id: string;
  name: string;
  dept: Dept;
  tier: Tier;
  area: number;         // programmed sf
  seats: number;        // headcount/capacity (0 for service spaces)
  seatSf?: number;      // optional per-use sf/person override (default 150)
  pinned?: boolean;
  x?: number;
  y?: number;
}

export interface Adjacency {
  id: string;
  source: string;       // Use.id
  target: string;       // Use.id
  weight: 1 | 2 | 3 | 4 | 5;
  type: AdjType;
}

export interface Footprint {
  shape: ShapeKind;
  hx?: number;          // rect/pill half-extents
  hy?: number;
  R?: number;           // circle radius
  poly?: [number, number][];
}

export interface Settings {
  sizeMode: SizeMode;
  radialOn: boolean;
  clusterOn: boolean;
  showEdges: boolean;
  conflictMode: "negotiate" | "tier-wins" | "cluster-in-tier";
}

export interface ProgramDoc {
  name: string;
  uses: Use[];
  adjacencies: Adjacency[];
  footprint: Footprint;
  settings: Settings;
}
