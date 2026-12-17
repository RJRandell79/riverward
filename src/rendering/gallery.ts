import { bands, manifest, preload, sprite } from "./atlas";
import { layout, paint } from "./residential";
import { rules } from "../core/config";
export async function gallery() {
  document.title = "Riverward · Residential gallery";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study"><a href="./">← Riverward</a>
 <h1>Residential gallery</h1><p>Isolated plots · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p>
 <label>Tile scale <select><option value="19">Phone · 19px</option><option value="26">26px</option><option value="64">Native · 64px</option><option value="80">Build · 80px</option></select></label>
 <p role="status">Loading artwork…</p><div id="samples"></div></div>`;
  const select = document.querySelector("select")!,
    samples = document.querySelector("#samples")!,
    status = document.querySelector("[role=status]")!;
  if (!(await preload())) {
    status.textContent = "Atlas unavailable. Reload to retry.";
    return;
  }
  status.textContent =
    "The one and four house examples use sample populations. Live zones gain 40 residents per level.";
  function show() {
    samples.replaceChildren();
    const z = Number(select.value),
      edge = (v: number) => Math.round(v * z * devicePixelRatio);
    function group(name: string) {
      const title = document.createElement("h2"),
        row = document.createElement("div");
      title.textContent = name;
      row.className = "examples";
      samples.append(title, row);
      return (label: string, n = 3) => {
        const cell = document.createElement("figure"),
          canvas = document.createElement("canvas"),
          caption = document.createElement("figcaption");
        canvas.width = canvas.height = edge(n);
        canvas.style.width = canvas.style.height = n * z + "px";
        caption.textContent = label;
        cell.append(canvas, caption);
        row.append(cell);
        const g = canvas.getContext("2d")!;
        g.imageSmoothingEnabled = edge(1) < 48;
        if (g.imageSmoothingEnabled) g.imageSmoothingQuality = "medium";
        return g;
      };
    }
    const growth = group("Growth · high value");
    for (const [i, label] of [
      "Empty",
      "One",
      "Four",
      "Eight",
      "Mid-rise",
      "Tower",
    ].entries()) {
      const stage = [0, 1, 1, 1, 2, 3][i];
      paint(
        growth(label),
        layout(
          "River",
          1,
          stage,
          2,
          ([0, 1, 4, 8, 8, 8][i] * rules.residents) / 8,
          0,
        ),
        1,
        1,
        edge,
        edge,
      );
    }
    for (const [stage, title] of ["Houses", "Mid-rise", "Towers"].entries()) {
      const example = group(title + " · land value");
      bands.forEach((band, b) =>
        paint(
          example(band),
          layout("River", 1, stage + 1, b, undefined, 0),
          1,
          1,
          edge,
          edge,
        ),
      );
    }
    for (const [b, band] of bands.entries()) {
      const example = group(band + " · all variants");
      for (const s of manifest.filter((s) => s.stage && s.band === b)) {
        const g = example(
          ["", "House", "Block", "Tower"][s.stage] + " " + (s.variant + 1),
          s.columns,
        );
        sprite(g, s.id, ...s.anchor, edge, edge);
      }
    }
  }
  select.onchange = show;
  show();
}
