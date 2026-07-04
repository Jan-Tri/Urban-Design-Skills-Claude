
import { useProgram } from "../store/useProgram";
import { deptColor, TIER_LABELS } from "../lib/palette";

export function Legend() {
  const { uses } = useProgram();

  // Collect unique depts present in the program
  const depts = [...new Set(uses.map(u => u.dept))].sort();
  // Collect tiers present
  const tiers = [...new Set(uses.map(u => u.tier))].sort((a, b) => a - b);

  return (
    <div className="legend">
      <div className="legend-section">
        <span className="legend-heading">Departments</span>
        <div className="legend-items">
          {depts.map(d => (
            <div key={d} className="legend-item">
              <span className="legend-dot" style={{ background: deptColor(d) }} />
              <span className="legend-label">{d}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="legend-section">
        <span className="legend-heading">Tiers</span>
        <div className="legend-items tier-legend">
          {tiers.map(t => (
            <div key={t} className="legend-item">
              <span className="tier-badge">T{t}</span>
              <span className="legend-label">{TIER_LABELS[t]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="legend-section">
        <span className="legend-heading">Adjacency</span>
        <div className="legend-items">
          <div className="legend-item"><span className="edge-sample required" />Required</div>
          <div className="legend-item"><span className="edge-sample preferred" />Preferred</div>
          <div className="legend-item"><span className="edge-sample avoid" />Avoid</div>
        </div>
      </div>
    </div>
  );
}
