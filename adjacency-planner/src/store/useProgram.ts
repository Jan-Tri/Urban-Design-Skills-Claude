import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { ProgramDoc, Use, Adjacency, Footprint, Settings } from "../types";
import { nanoid } from "../lib/nanoid";

const DEFAULT_FOOTPRINT: Footprint = { shape: "pill", hx: 380, hy: 220 };

const DEFAULT_SETTINGS: Settings = {
  sizeMode: "area",
  radialOn: true,
  clusterOn: true,
  showEdges: true,
  conflictMode: "negotiate",
};

const SAMPLE_USES: Use[] = [
  { id: "u1", name: "Executive Suite", dept: "Work", tier: 1, area: 4000, seats: 20 },
  { id: "u2", name: "Open Office", dept: "Work", tier: 2, area: 12000, seats: 80 },
  { id: "u3", name: "Focus Pods", dept: "Focus", tier: 2, area: 2400, seats: 16 },
  { id: "u4", name: "Board Room", dept: "Meeting", tier: 1, area: 1200, seats: 20 },
  { id: "u5", name: "Conference A", dept: "Meeting", tier: 2, area: 600, seats: 10 },
  { id: "u6", name: "Conference B", dept: "Meeting", tier: 2, area: 600, seats: 10 },
  { id: "u7", name: "Café / Lounge", dept: "Social", tier: 2, area: 2000, seats: 40 },
  { id: "u8", name: "Reception", dept: "Social", tier: 1, area: 800, seats: 4 },
  { id: "u9", name: "IT / Server", dept: "Support", tier: 4, area: 400, seats: 0 },
  { id: "u10", name: "Storage", dept: "Support", tier: 5, area: 600, seats: 0 },
  { id: "u11", name: "Wellness Room", dept: "Special", tier: 3, area: 400, seats: 6 },
];

const SAMPLE_ADJ: Adjacency[] = [
  { id: "a1", source: "u1", target: "u4", weight: 5, type: "required" },
  { id: "a2", source: "u2", target: "u3", weight: 4, type: "preferred" },
  { id: "a3", source: "u2", target: "u5", weight: 3, type: "preferred" },
  { id: "a4", source: "u2", target: "u6", weight: 3, type: "preferred" },
  { id: "a5", source: "u7", target: "u8", weight: 4, type: "preferred" },
  { id: "a6", source: "u8", target: "u1", weight: 3, type: "preferred" },
  { id: "a7", source: "u9", target: "u10", weight: 2, type: "preferred" },
  { id: "a8", source: "u9", target: "u2", weight: 2, type: "avoid" },
];

interface ProgramStore extends ProgramDoc {
  // Mutations
  setName: (name: string) => void;
  addUse: (u?: Partial<Use>) => void;
  updateUse: (id: string, patch: Partial<Use>) => void;
  deleteUse: (id: string) => void;
  addAdjacency: (adj: Omit<Adjacency, "id">) => void;
  updateAdjacency: (id: string, patch: Partial<Adjacency>) => void;
  deleteAdjacency: (id: string) => void;
  setFootprint: (fp: Footprint) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  loadDoc: (doc: ProgramDoc) => void;
  // Node positions (persisted from sim)
  updatePositions: (positions: Record<string, { x: number; y: number }>) => void;
  togglePin: (id: string) => void;
}

const STORAGE_KEY = "adjacency-planner-doc";

function loadFromStorage(): Partial<ProgramDoc> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {};
}

function saveToStorage(doc: ProgramDoc) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
  } catch { /* ignore */ }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function debouncedSave(doc: ProgramDoc) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveToStorage(doc), 800);
}

const saved = loadFromStorage();

export const useProgram = create<ProgramStore>()(
  subscribeWithSelector((set, _get) => ({
    name: saved.name ?? "Untitled Program",
    uses: saved.uses ?? SAMPLE_USES,
    adjacencies: saved.adjacencies ?? SAMPLE_ADJ,
    footprint: saved.footprint ?? DEFAULT_FOOTPRINT,
    settings: { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) },

    setName: (name) => set(s => { const next = { ...s, name }; debouncedSave(next); return { name }; }),

    addUse: (u = {}) => set(s => {
      const newUse: Use = {
        id: nanoid(),
        name: u.name ?? "New Space",
        dept: u.dept ?? "Work",
        tier: u.tier ?? 3,
        area: u.area ?? 1000,
        seats: u.seats ?? 10,
        ...u,
      };
      const uses = [...s.uses, newUse];
      const next = { ...s, uses };
      debouncedSave(next);
      return { uses };
    }),

    updateUse: (id, patch) => set(s => {
      const uses = s.uses.map(u => u.id === id ? { ...u, ...patch } : u);
      const next = { ...s, uses };
      debouncedSave(next);
      return { uses };
    }),

    deleteUse: (id) => set(s => {
      const uses = s.uses.filter(u => u.id !== id);
      const adjacencies = s.adjacencies.filter(a => a.source !== id && a.target !== id);
      const next = { ...s, uses, adjacencies };
      debouncedSave(next);
      return { uses, adjacencies };
    }),

    addAdjacency: (adj) => set(s => {
      // Prevent duplicate
      const exists = s.adjacencies.some(
        a => (a.source === adj.source && a.target === adj.target) ||
             (a.source === adj.target && a.target === adj.source)
      );
      if (exists) return {};
      const adjacencies = [...s.adjacencies, { id: nanoid(), ...adj }];
      const next = { ...s, adjacencies };
      debouncedSave(next);
      return { adjacencies };
    }),

    updateAdjacency: (id, patch) => set(s => {
      const adjacencies = s.adjacencies.map(a => a.id === id ? { ...a, ...patch } : a);
      const next = { ...s, adjacencies };
      debouncedSave(next);
      return { adjacencies };
    }),

    deleteAdjacency: (id) => set(s => {
      const adjacencies = s.adjacencies.filter(a => a.id !== id);
      const next = { ...s, adjacencies };
      debouncedSave(next);
      return { adjacencies };
    }),

    setFootprint: (footprint) => set(s => {
      const next = { ...s, footprint };
      debouncedSave(next);
      return { footprint };
    }),

    updateSettings: (patch) => set(s => {
      const settings = { ...s.settings, ...patch };
      const next = { ...s, settings };
      debouncedSave(next);
      return { settings };
    }),

    loadDoc: (doc) => set(() => {
      saveToStorage(doc);
      return { ...doc };
    }),

    updatePositions: (positions) => set(s => {
      const uses = s.uses.map(u => {
        const p = positions[u.id];
        return p ? { ...u, x: p.x, y: p.y } : u;
      });
      const next = { ...s, uses };
      debouncedSave(next);
      return { uses };
    }),

    togglePin: (id) => set(s => {
      const uses = s.uses.map(u => u.id === id ? { ...u, pinned: !u.pinned } : u);
      const next = { ...s, uses };
      debouncedSave(next);
      return { uses };
    }),
  }))
);
