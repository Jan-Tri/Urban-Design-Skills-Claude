
import type { Footprint } from "../types";
import type { SimNode } from "../engine/simulation";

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

interface Props {
  nodes: SimNode[];
  footprint: Footprint;
  totalSF: number;
}

export function FeasibilityPanel({ nodes, footprint, totalSF }: Props) {
  const packedArea = nodes.reduce((s, n) => s + Math.PI * n.r * n.r, 0);
  const fpArea = footprintArea(footprint);
  const density = fpArea > 0 ? packedArea / fpArea : 0;
  const pct = Math.round(density * 100);
  const warn = density > 0.85;
  const crit = density > 1.0;

  const barColor = crit ? "#c06b4e" : warn ? "#d4a24c" : "var(--accent)";

  return (
    <div className="feasibility-panel">
      <div className="panel-header">
        <span className="panel-title">Feasibility</span>
      </div>

      <div className="feas-metric">
        <span className="feas-label">Pack density</span>
        <span className="feas-value" style={{ color: crit ? "#c06b4e" : warn ? "#d4a24c" : undefined }}>
          {pct}%
        </span>
      </div>

      <div className="density-bar-bg">
        <div
          className="density-bar-fill"
          style={{ width: `${Math.min(100, pct)}%`, background: barColor }}
        />
        <div className="density-bar-mark" style={{ left: "85%" }} title="Warning threshold (85%)" />
      </div>

      {crit && (
        <p className="feas-warn crit">Program exceeds footprint capacity — reduce area or enlarge footprint.</p>
      )}
      {!crit && warn && (
        <p className="feas-warn">Approaching capacity. Some bubbles may overlap.</p>
      )}

      <div className="feas-metric" style={{ marginTop: 12 }}>
        <span className="feas-label">Total program</span>
        <span className="feas-value">{totalSF.toLocaleString()} sf</span>
      </div>
      <div className="feas-metric">
        <span className="feas-label">Spaces</span>
        <span className="feas-value">{nodes.length}</span>
      </div>
    </div>
  );
}
