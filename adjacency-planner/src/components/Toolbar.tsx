
import { useProgram } from "../store/useProgram";
import type { SizeMode, ShapeKind, Settings } from "../types";

interface Props {
  drawMode: boolean;
  onToggleDrawMode: () => void;
  onResolve: () => void;
}

const SIZE_MODES: { value: SizeMode; label: string }[] = [
  { value: "area", label: "SF" },
  { value: "seats", label: "Seats" },
  { value: "tier", label: "Tier" },
];

const SHAPES: { value: ShapeKind; label: string }[] = [
  { value: "pill", label: "Pill" },
  { value: "rect", label: "Rect" },
  { value: "circle", label: "Circle" },
  { value: "poly", label: "Draw" },
];

const CONFLICT_OPTIONS = [
  { value: "negotiate", label: "Negotiate" },
  { value: "tier-wins", label: "Tier wins" },
  { value: "cluster-in-tier", label: "Cluster/tier" },
] as const;

export function Toolbar({ drawMode, onToggleDrawMode, onResolve }: Props) {
  const { settings, footprint, updateSettings, setFootprint } = useProgram();

  function setShape(shape: ShapeKind) {
    if (shape === "poly") {
      onToggleDrawMode();
      return;
    }
    const defaults: Record<ShapeKind, object> = {
      pill: { shape: "pill", hx: 380, hy: 220 },
      rect: { shape: "rect", hx: 400, hy: 260 },
      circle: { shape: "circle", R: 300 },
      poly: {},
    };
    setFootprint({ ...footprint, ...defaults[shape] });
  }

  const currentShape = drawMode ? "poly" : footprint.shape;

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <span className="toolbar-label">Size</span>
        {SIZE_MODES.map(m => (
          <button
            key={m.value}
            className={`toolbar-btn${settings.sizeMode === m.value ? " active" : ""}`}
            onClick={() => updateSettings({ sizeMode: m.value })}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="toolbar-sep" />

      <div className="toolbar-group">
        <span className="toolbar-label">Footprint</span>
        {SHAPES.map(s => (
          <button
            key={s.value}
            className={`toolbar-btn${currentShape === s.value ? " active" : ""}`}
            onClick={() => setShape(s.value)}
          >
            {s.value === "poly" && drawMode ? "Done" : s.label}
          </button>
        ))}
      </div>

      <div className="toolbar-sep" />

      <div className="toolbar-group">
        <span className="toolbar-label">Forces</span>
        <button
          className={`toolbar-btn${settings.radialOn ? " active" : ""}`}
          onClick={() => updateSettings({ radialOn: !settings.radialOn })}
          title="Tier-based centrality"
        >
          Radial
        </button>
        <button
          className={`toolbar-btn${settings.clusterOn ? " active" : ""}`}
          onClick={() => updateSettings({ clusterOn: !settings.clusterOn })}
          title="Department clustering"
        >
          Cluster
        </button>
        <button
          className={`toolbar-btn${settings.showEdges ? " active" : ""}`}
          onClick={() => updateSettings({ showEdges: !settings.showEdges })}
        >
          Edges
        </button>
      </div>

      <div className="toolbar-sep" />

      <div className="toolbar-group">
        <span className="toolbar-label">Conflict</span>
        <select
          className="toolbar-select"
          value={settings.conflictMode}
          onChange={e => updateSettings({ conflictMode: e.target.value as Settings["conflictMode"] })}
        >
          {CONFLICT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="toolbar-sep" />

      <button className="toolbar-btn resolve-btn" onClick={onResolve} title="Re-run the force simulation">
        Re-solve ↺
      </button>
    </div>
  );
}

