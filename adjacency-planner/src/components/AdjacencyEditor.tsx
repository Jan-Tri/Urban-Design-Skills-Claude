
import { useProgram } from "../store/useProgram";
import type { AdjType, Adjacency } from "../types";

const WEIGHT_LABELS: Record<number, string> = { 1: "Low", 2: "Low+", 3: "Med", 4: "High", 5: "Critical" };
const TYPE_COLORS: Record<AdjType, string> = {
  preferred: "var(--subink)",
  required: "var(--accent)",
  avoid: "#c06b4e",
};

interface Props {
  linkMode: boolean;
  linkSourceId: string | null;
  onToggleLinkMode: () => void;
}

export function AdjacencyEditor({ linkMode, linkSourceId, onToggleLinkMode }: Props) {
  const { adjacencies, uses, updateAdjacency, deleteAdjacency } = useProgram();
  const nameOf = (id: string) => uses.find(u => u.id === id)?.name ?? id;

  return (
    <div className="adj-editor">
      <div className="panel-header">
        <span className="panel-title">Adjacencies</span>
        <span className="panel-count">{adjacencies.length}</span>
      </div>

      <div className="adj-link-bar">
        <button
          className={`link-btn${linkMode ? " active" : ""}`}
          onClick={onToggleLinkMode}
          title="Click two bubbles to create or remove an adjacency"
        >
          {linkMode
            ? (linkSourceId ? `→ pick target` : "pick source")
            : "Link spaces"}
        </button>
        {linkMode && <span className="link-hint">Click a bubble on the canvas</span>}
      </div>

      <div className="adj-list">
        {adjacencies.length === 0 && (
          <p className="empty-msg">No adjacencies yet. Use "Link spaces" to connect bubbles.</p>
        )}
        {adjacencies.map(a => (
          <AdjRow
            key={a.id}
            adj={a}
            sourceName={nameOf(a.source)}
            targetName={nameOf(a.target)}
            onUpdate={(patch) => updateAdjacency(a.id, patch)}
            onDelete={() => deleteAdjacency(a.id)}
          />
        ))}
      </div>
    </div>
  );
}

interface RowProps {
  adj: Adjacency;
  sourceName: string;
  targetName: string;
  onUpdate: (patch: Partial<Adjacency>) => void;
  onDelete: () => void;
}

function AdjRow({ adj, sourceName, targetName, onUpdate, onDelete }: RowProps) {
  return (
    <div className="adj-row">
      <div className="adj-names">
        <span className="adj-name">{sourceName}</span>
        <span className="adj-arrow" style={{ color: TYPE_COLORS[adj.type] }}>
          {adj.type === "avoid" ? "⊗" : "↔"}
        </span>
        <span className="adj-name">{targetName}</span>
      </div>
      <div className="adj-controls">
        <select
          className="adj-select"
          value={adj.type}
          onChange={e => onUpdate({ type: e.target.value as AdjType })}
        >
          <option value="preferred">Preferred</option>
          <option value="required">Required</option>
          <option value="avoid">Avoid</option>
        </select>
        <select
          className="adj-select"
          value={adj.weight}
          onChange={e => onUpdate({ weight: Number(e.target.value) as Adjacency["weight"] })}
        >
          {[1, 2, 3, 4, 5].map(w => (
            <option key={w} value={w}>{WEIGHT_LABELS[w]}</option>
          ))}
        </select>
        <button className="icon-btn delete-btn" onClick={onDelete} aria-label="Remove adjacency">×</button>
      </div>
    </div>
  );
}
