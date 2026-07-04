import React, { useRef, useState, useCallback, useEffect } from "react";
import type { SimNode } from "../engine/simulation";
import type { Footprint, Adjacency } from "../types";
import { Bubble } from "./Bubble";
import { EdgeLayer } from "./EdgeLayer";
import { FootprintLayer } from "./FootprintLayer";
import { dragStart, dragMove, dragEnd } from "../engine/simulation";

interface Props {
  nodes: SimNode[];
  adjacencies: Adjacency[];
  footprint: Footprint;
  showEdges: boolean;
  names: Record<string, string>;
  pinnedIds: Set<string>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  linkMode: boolean;
  linkSourceId: string | null;
  onLinkClick: (id: string) => void;
  drawMode: boolean;
  onDrawComplete: (verts: [number, number][]) => void;
  onNodeDragEnd: (id: string, x: number, y: number) => void;
}

const W = 900, H = 600;

export function Canvas({
  nodes, adjacencies, footprint, showEdges, names, pinnedIds,
  selectedId, onSelect, linkMode, linkSourceId, onLinkClick,
  drawMode, onDrawComplete, onNodeDragEnd,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drawVerts, setDrawVerts] = useState<[number, number][]>([]);
  const [mousePos, setMousePos] = useState<[number, number] | null>(null);

  // Reset draw verts when exiting draw mode
  useEffect(() => {
    if (!drawMode) setDrawVerts([]);
  }, [drawMode]);

  const svgPoint = useCallback((e: React.MouseEvent): [number, number] => {
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    return [
      (e.clientX - rect.left) * scaleX - W / 2,
      (e.clientY - rect.top) * scaleY - H / 2,
    ];
  }, []);

  const handleBubbleMouseDown = useCallback((id: string, e: React.MouseEvent) => {
    if (drawMode || linkMode) return;
    e.stopPropagation();
    setDragging(id);
    dragStart(id);
  }, [drawMode, linkMode]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const [x, y] = svgPoint(e);
    if (drawMode) {
      setMousePos([x, y]);
      return;
    }
    if (dragging) {
      dragMove(dragging, x, y);
    }
  }, [dragging, drawMode, svgPoint]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (dragging) {
      const [x, y] = svgPoint(e);
      dragEnd(dragging);
      onNodeDragEnd(dragging, x, y);
      setDragging(null);
    }
  }, [dragging, svgPoint, onNodeDragEnd]);

  const handleSvgClick = useCallback((e: React.MouseEvent) => {
    if (drawMode) {
      const [x, y] = svgPoint(e);
      // Close polygon if clicking near first vertex
      if (drawVerts.length >= 3) {
        const [fx, fy] = drawVerts[0];
        if (Math.hypot(x - fx, y - fy) < 14) {
          onDrawComplete(drawVerts);
          setDrawVerts([]);
          return;
        }
      }
      setDrawVerts(v => [...v, [x, y]]);
      return;
    }
    onSelect(null);
  }, [drawMode, drawVerts, svgPoint, onDrawComplete, onSelect]);

  const handleBubbleClick = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (linkMode) {
      onLinkClick(id);
      return;
    }
    onSelect(id === selectedId ? null : id);
  }, [linkMode, onLinkClick, selectedId, onSelect]);

  return (
    <svg
      ref={svgRef}
      viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`}
      style={{
        width: "100%",
        height: "100%",
        background: "var(--canvas-bg)",
        cursor: drawMode ? "crosshair" : linkMode ? "cell" : "default",
        display: "block",
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleSvgClick}
    >
      {/* Grid */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--line)" strokeWidth="0.4" strokeOpacity="0.5" />
        </pattern>
      </defs>
      <rect x={-W / 2} y={-H / 2} width={W} height={H} fill="url(#grid)" />

      <FootprintLayer
        footprint={footprint}
        drawMode={drawMode}
        drawVerts={drawVerts}
        mousePos={mousePos}
      />

      <EdgeLayer nodes={nodes} adjacencies={adjacencies} visible={showEdges} />

      {nodes.map(node => (
        <Bubble
          key={node.id}
          node={node}
          name={names[node.id] ?? node.id}
          selected={selectedId === node.id}
          linkSource={linkSourceId === node.id}
          pinned={pinnedIds.has(node.id)}
          onClick={handleBubbleClick}
          onMouseDown={handleBubbleMouseDown}
        />
      ))}
    </svg>
  );
}
