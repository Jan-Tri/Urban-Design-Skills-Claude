
import type { Footprint } from "../types";

interface Props {
  footprint: Footprint;
  drawMode: boolean;
  drawVerts: [number, number][];
  mousePos: [number, number] | null;
}

function footprintPath(fp: Footprint): string {
  switch (fp.shape) {
    case "circle": {
      const R = fp.R ?? 300;
      return `M ${-R},0 A ${R},${R} 0 1 0 ${R},0 A ${R},${R} 0 1 0 ${-R},0`;
    }
    case "rect": {
      const hx = fp.hx ?? 400, hy = fp.hy ?? 300;
      return `M ${-hx},${-hy} H ${hx} V ${hy} H ${-hx} Z`;
    }
    case "pill": {
      const hx = fp.hx ?? 400, hy = fp.hy ?? 200;
      const r = Math.min(hx, hy);
      const ax = hx - r, ay = hy - r;
      return [
        `M ${-ax},${-hy}`,
        `A ${r},${r} 0 0 1 ${ax},${-hy}`,
        `L ${hx},${-ay}`,
        `A ${r},${r} 0 0 1 ${hx},${ay}`,
        `L ${ax},${hy}`,
        `A ${r},${r} 0 0 1 ${-ax},${hy}`,
        `L ${-hx},${ay}`,
        `A ${r},${r} 0 0 1 ${-hx},${-ay}`,
        "Z",
      ].join(" ");
    }
    case "poly": {
      const v = fp.poly ?? [];
      if (v.length < 2) return "";
      return `M ${v.map(([x, y]) => `${x},${y}`).join(" L ")} Z`;
    }
  }
}

export function FootprintLayer({ footprint, drawMode, drawVerts, mousePos }: Props) {
  const path = footprintPath(footprint);

  return (
    <g className="footprint-layer">
      {/* Main boundary */}
      {!drawMode && (
        <path
          d={path}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
          strokeOpacity={0.4}
        />
      )}

      {/* Draw mode preview */}
      {drawMode && drawVerts.length > 0 && (
        <>
          <polyline
            points={[...drawVerts, ...(mousePos ? [mousePos] : [])].map(([x, y]) => `${x},${y}`).join(" ")}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          {drawVerts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={4} fill="var(--accent)" stroke="#fff" strokeWidth={1} />
          ))}
          {mousePos && (
            <circle cx={mousePos[0]} cy={mousePos[1]} r={3} fill="var(--accent)" fillOpacity={0.5} />
          )}
        </>
      )}
    </g>
  );
}
