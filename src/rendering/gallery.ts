import { bands, manifest, preload, sprite } from "./atlas";
import { layout, paint } from "./residential";
import { rules } from "../core/config";
export async function gallery() {
  document.title = "Riverward · Residential gallery";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study"><a href="./">← Riverward</a>
 <h1>Residential gallery</h1>
 ${location.protocol === "file:" ? "" : '<a href="./commercial.html">Commercial gallery →</a>'}<p>Isolated plots · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p>
 <label>Tile scale <select><option value="19">Phone · 19px</option><option value="26">26px</option><option value="64">Native · 64px</option><option value="80">Build · 80px</option></select></label>
 <label class="blind"><input type="checkbox"> Hide values and mix plots</label>
 <p role="status">Loading artwork…</p><div id="samples"></div></div>`;
  const select = document.querySelector("select")!,
    blind = document.querySelector<HTMLInputElement>(".blind input")!,
    samples = document.querySelector("#samples")!,
    status = document.querySelector("[role=status]")!;
  if (!(await preload("residential"))) {
    status.textContent = "Atlas unavailable. Reload to retry.";
    return;
  }
  status.textContent =
    "The one and four house examples use sample populations. Live zones gain 40 residents per level.";
  function show() {
    samples.replaceChildren();
    status.toggleAttribute("hidden", blind.checked);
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
    if (blind.checked) {
      const note = document.createElement("p");
      note.textContent =
        "Rank each street from low to very high. Each row contains all four values.";
      const reveal = document.createElement("details");
      reveal.innerHTML = "<summary>Reveal street values</summary>";
      const street = document.createElement("div");
      street.style.overflowX = "auto";
      const canvas = document.createElement("canvas");
      canvas.width = edge(15);
      canvas.height = edge(11);
      canvas.style.cssText =
        "position:static;touch-action:auto;width:" +
        15 * z +
        "px;height:" +
        11 * z +
        "px";
      const g = canvas.getContext("2d")!;
      g.fillStyle = "#454e59";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.strokeStyle = "#ddce9d";
      g.lineWidth = Math.max(1, edge(0.06));
      g.setLineDash([edge(0.3), edge(0.35)]);
      for (const x of [3.5, 7.5, 11.5]) {
        g.moveTo(edge(x), 0);
        g.lineTo(edge(x), canvas.height);
      }
      for (const y of [3.5, 7.5]) {
        g.moveTo(0, edge(y));
        g.lineTo(canvas.width, edge(y));
      }
      g.stroke();
      const order = [
        [2, 0, 3, 1],
        [1, 3, 2, 0],
        [3, 1, 0, 2],
      ];
      order.forEach((row, j) => {
        row.forEach((b, i) =>
          paint(
            g,
            layout("River", 1, j + 1, b, undefined, j % 2),
            4 * i + 1,
            4 * j + 1,
            edge,
            edge,
          ),
        );
        const answer = document.createElement("p");
        answer.textContent =
          ["Houses", "Mid-rise", "Towers"][j] +
          " · " +
          row.map((b) => bands[b]).join(" / ");
        reveal.append(answer);
      });
      street.append(canvas);
      samples.append(note, street, reveal);
      return;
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
      for (const s of manifest.filter(
        (s) => s.category === "Homes" && s.stage && s.band === b,
      )) {
        const g = example(
          ["", "House", "Block", "Tower"][s.stage] + " " + (s.variant + 1),
          s.columns,
        );
        sprite(g, s.id, ...s.anchor, edge, edge);
      }
    }
  }
  blind.onchange = show;
  select.onchange = show;
  show();
}
