export const INK = "#1b2330";
export const SUBINK = "#5b6472";
export const PAPER = "#f3f5f7";
export const CANVAS_BG = "#fbfcfd";
export const LINE = "#c3cad3";
export const ACCENT = "#2f6bff";

export const DEPT_COLORS: Record<string, string> = {
  Work: "#5b7ba6",
  Focus: "#3e8e8a",
  Meeting: "#c06b4e",
  Social: "#d4a24c",
  Support: "#8a8f98",
  Special: "#7e6a9e",
};

const DEFAULT_DEPT_PALETTE = [
  "#5b7ba6", "#3e8e8a", "#c06b4e",
  "#d4a24c", "#8a8f98", "#7e6a9e",
  "#4e8c5b", "#a66b5b", "#5b8ca6",
  "#8c7a4e",
];

let deptColorIndex = 0;
const deptColorCache: Record<string, string> = { ...DEPT_COLORS };

export function deptColor(dept: string): string {
  if (!deptColorCache[dept]) {
    deptColorCache[dept] = DEFAULT_DEPT_PALETTE[deptColorIndex % DEFAULT_DEPT_PALETTE.length];
    deptColorIndex++;
  }
  return deptColorCache[dept];
}

export const TIER_LABELS: Record<number, string> = {
  1: "Core",
  2: "Primary",
  3: "Secondary",
  4: "Support",
  5: "Ancillary",
};
