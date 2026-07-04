import React, { useState, useEffect, useRef, useCallback } from "react";
import { useProgram } from "./store/useProgram";
import type { SimNode } from "./engine/simulation";
import { initSimulation, reheat, resolveNow } from "./engine/simulation";
import { Canvas } from "./components/Canvas";
import { ProgramTable } from "./components/ProgramTable";
import { AdjacencyEditor } from "./components/AdjacencyEditor";
import { Toolbar } from "./components/Toolbar";
import { FeasibilityPanel } from "./components/FeasibilityPanel";
import { Legend } from "./components/Legend";
import { ExportMenu } from "./components/ExportMenu";
import "./index.css";

export default function App() {
  const { uses, adjacencies, footprint, settings, setFootprint, updatePositions, addAdjacency } = useProgram();
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const didMount = useRef(false);

  // Boot simulation once
  useEffect(() => {
    const initial = initSimulation(uses, adjacencies, footprint, settings, (ns) => setNodes([...ns]));
    setNodes([...initial]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reheat on changes after mount
  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return; }
    reheat(uses, adjacencies, footprint, settings);
  }, [uses, adjacencies, footprint, settings]);

  const handleLinkClick = useCallback((id: string) => {
    if (!linkSourceId) {
      setLinkSourceId(id);
    } else if (linkSourceId === id) {
      setLinkSourceId(null);
    } else {
      addAdjacency({ source: linkSourceId, target: id, weight: 3, type: "preferred" });
      setLinkSourceId(null);
      setLinkMode(false);
    }
  }, [linkSourceId, addAdjacency]);

  const handleToggleLinkMode = useCallback(() => {
    setLinkMode(m => !m);
    setLinkSourceId(null);
  }, []);

  const handleDrawComplete = useCallback((verts: [number, number][]) => {
    setFootprint({ shape: "poly", poly: verts });
    setDrawMode(false);
  }, [setFootprint]);

  const handleResolve = useCallback(() => {
    const result = resolveNow(uses, adjacencies, footprint, settings);
    setNodes([...result]);
  }, [uses, adjacencies, footprint, settings]);

  const handleNodeDragEnd = useCallback((id: string, x: number, y: number) => {
    updatePositions({ [id]: { x, y } });
  }, [updatePositions]);

  const names: Record<string, string> = {};
  const pinnedIds = new Set<string>();
  for (const u of uses) {
    names[u.id] = u.name;
    if (u.pinned) pinnedIds.add(u.id);
  }

  const totalSF = uses.reduce((s, u) => s + u.area, 0);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-wordmark">
          <span className="wordmark-main">Adjacency</span>
          <span className="wordmark-sub">Planner</span>
        </div>
        <Toolbar
          drawMode={drawMode}
          onToggleDrawMode={() => setDrawMode(m => !m)}
          onResolve={handleResolve}
        />
        <ExportMenu svgRef={svgRef as React.RefObject<SVGSVGElement>} />
      </header>

      <div className="app-body">
        <aside className="sidebar-left">
          <ProgramTable selectedId={selectedId} onSelect={setSelectedId} />
          <Legend />
        </aside>

        <main
          className="canvas-area"
          ref={r => {
            const svg = r?.querySelector("svg");
            if (svg) svgRef.current = svg as SVGSVGElement;
          }}
        >
          <Canvas
            nodes={nodes}
            adjacencies={adjacencies}
            footprint={footprint}
            showEdges={settings.showEdges}
            names={names}
            pinnedIds={pinnedIds}
            selectedId={selectedId}
            onSelect={setSelectedId}
            linkMode={linkMode}
            linkSourceId={linkSourceId}
            onLinkClick={handleLinkClick}
            drawMode={drawMode}
            onDrawComplete={handleDrawComplete}
            onNodeDragEnd={handleNodeDragEnd}
          />
        </main>

        <aside className="sidebar-right">
          <AdjacencyEditor
            linkMode={linkMode}
            linkSourceId={linkSourceId}
            onToggleLinkMode={handleToggleLinkMode}
          />
          <FeasibilityPanel nodes={nodes} footprint={footprint} totalSF={totalSF} />
        </aside>
      </div>
    </div>
  );
}
