import React, { useRef } from "react";
import { useProgram } from "../store/useProgram";
import { downloadJSON, downloadSVG, downloadPNG, parseDoc } from "../lib/export";

interface Props {
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export function ExportMenu({ svgRef }: Props) {
  const { name, uses, adjacencies, footprint, settings, loadDoc } = useProgram();
  const fileRef = useRef<HTMLInputElement>(null);

  const doc = { name, uses, adjacencies, footprint, settings };

  function handleLoad(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    parseDoc(file).then(loadDoc).catch(() => alert("Could not parse file."));
    e.target.value = "";
  }

  return (
    <div className="export-menu">
      <button className="export-btn" onClick={() => downloadJSON(doc)}>JSON</button>
      <button
        className="export-btn"
        onClick={() => { if (svgRef.current) downloadSVG(svgRef.current); }}
      >SVG</button>
      <button
        className="export-btn"
        onClick={() => { if (svgRef.current) downloadPNG(svgRef.current); }}
      >PNG</button>
      <button className="export-btn" onClick={() => fileRef.current?.click()}>Load</button>
      <input ref={fileRef} type="file" accept=".json" style={{ display: "none" }} onChange={handleLoad} />
    </div>
  );
}
