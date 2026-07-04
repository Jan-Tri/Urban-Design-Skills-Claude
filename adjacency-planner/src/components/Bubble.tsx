import React from "react";
import type { SimNode } from "../engine/simulation";
import { deptColor } from "../lib/palette";

interface Props {
  node: SimNode;
  selected: boolean;
  linkSource: boolean;
  name: string;
  pinned: boolean;
  onClick: (id: string, e: React.MouseEvent) => void;
  onMouseDown: (id: string, e: React.MouseEvent) => void;
}

export function Bubble({ node, selected, linkSource, name, pinned, onClick, onMouseDown }: Props) {
  const { id, x = 0, y = 0, r } = node;
  const fill = deptColor(node.dept);
  const strokeW = selected || linkSource ? 2.5 : 1.5;
  const strokeC = selected ? "#2f6bff" : linkSource ? "#f0a500" : "#ffffff";
  const maxChars = Math.floor((r * 1.4) / 6);
  const label = name.length > maxChars ? name.slice(0, maxChars - 1) + "…" : name;

  return (
    <g
      transform={`translate(${x},${y})`}
      onClick={e => onClick(id, e)}
      onMouseDown={e => onMouseDown(id, e)}
      style={{ cursor: "grab" }}
      tabIndex={0}
      role="button"
      aria-label={name}
    >
      <circle
        r={r}
        fill={fill}
        fillOpacity={0.85}
        stroke={strokeC}
        strokeWidth={strokeW}
      />
      {pinned && (
        <circle r={4} cx={r - 5} cy={-(r - 5)} fill="#ffffff" stroke="#1b2330" strokeWidth={1} />
      )}
      {r > 20 && (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={Math.max(9, Math.min(r * 0.28, 13))}
          fontFamily="ui-monospace, monospace"
          fill="#ffffff"
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          {label}
        </text>
      )}
    </g>
  );
}
