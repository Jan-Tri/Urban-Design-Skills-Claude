
import type { SimNode } from "../engine/simulation";
import type { Adjacency } from "../types";

interface Props {
  nodes: SimNode[];
  adjacencies: Adjacency[];
  visible: boolean;
}

const TYPE_STROKE: Record<string, string> = {
  required: "#2f6bff",
  preferred: "#8a8f98",
  avoid: "#c06b4e",
};

export function EdgeLayer({ nodes, adjacencies, visible }: Props) {
  if (!visible) return null;
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  return (
    <g className="edge-layer" style={{ pointerEvents: "none" }}>
      {adjacencies.map(a => {
        const s = nodeMap.get(a.source);
        const t = nodeMap.get(a.target);
        if (!s || !t) return null;
        const opacity = 0.2 + (a.weight / 5) * 0.6;
        const strokeW = 0.5 + (a.weight / 5) * 2;
        const stroke = TYPE_STROKE[a.type] ?? "#8a8f98";
        const dash = a.type === "avoid" ? "4 3" : undefined;
        return (
          <line
            key={a.id}
            x1={s.x ?? 0} y1={s.y ?? 0}
            x2={t.x ?? 0} y2={t.y ?? 0}
            stroke={stroke}
            strokeWidth={strokeW}
            strokeOpacity={opacity}
            strokeDasharray={dash}
          />
        );
      })}
    </g>
  );
}
