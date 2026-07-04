import type { ProgramDoc } from "../types";

export function downloadJSON(doc: ProgramDoc) {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
  trigger(blob, `${doc.name.replace(/\s+/g, "-").toLowerCase()}.json`);
}

export function downloadSVG(svgEl: SVGSVGElement) {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  // Inline computed styles on text elements
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const blob = new Blob([clone.outerHTML], { type: "image/svg+xml" });
  trigger(blob, "bubble-diagram.svg");
}

export async function downloadPNG(svgEl: SVGSVGElement, scale = 2) {
  const w = svgEl.viewBox.baseVal.width;
  const h = svgEl.viewBox.baseVal.height;
  const svgStr = new XMLSerializer().serializeToString(svgEl);
  const img = new Image();
  const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = rej;
    img.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  URL.revokeObjectURL(url);
  canvas.toBlob(blob => {
    if (blob) trigger(blob, "bubble-diagram.png");
  }, "image/png");
}

function trigger(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function parseDoc(file: File): Promise<ProgramDoc> {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = e => {
      try { res(JSON.parse(e.target!.result as string)); }
      catch { rej(new Error("Invalid JSON")); }
    };
    reader.onerror = rej;
    reader.readAsText(file);
  });
}
