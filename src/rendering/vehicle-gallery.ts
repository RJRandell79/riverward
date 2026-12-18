import url from "/vehicles.png?url";
import sizes from "./vehicle-sizes.json";
import {
  commercialKey,
  drawRoad,
  industrialKey,
  key,
  preload,
  sprite,
} from "./atlas";
import { sample } from "./landscape";

const names = [
  "Hatchback",
  "Family car",
  "Estate",
  "Sports car",
  "Panel van",
  "Delivery van",
  "Rigid lorry",
];
const headings = [0, 90, 180, 270, 45, 135, 315];

// Fixed review scenes. No simulation, route state or save access.
export async function vehicleGallery() {
  document.title = "Riverward · Vehicle study";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study activity fleet">
 <a href="?animation">← Animation gallery</a>
 <h1>Vehicles on Riverward roads</h1>
 <p>Stage C · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD} · <a download="vehicles.png" href="${url}">Source PNG</a></p>
 <p role="status">Loading artwork…</p>
 <div hidden id="fleet">
 <div class="terrain-controls">
 <label>Road scale <select id="scale"><option>10</option><option>19</option><option>26</option><option>64</option><option selected>80</option></select> px</label>
 <label><input type="checkbox" id="queue" checked>Queue at red</label>
 </div>
 <p>Swipe across larger scenes. Turn off the queue to compare spacing on the same street.</p>
 <div id="proof">
 <section><h2>Vehicle collection</h2><span id="finishes"></span></section>
 <div class="window"><canvas id="catalogue" aria-label="Seven vehicle types in all colours with selected headings"></canvas></div>
 <section><h2>Station Road</h2><span id="flow"></span></section>
 <div class="window"><canvas id="district" aria-label="Traffic at a crossroads between houses, shops and warehouses"></canvas></div>
 <section><h2>Mill Lane</h2><span id="bend"></span></section>
 <div class="window"><canvas id="curve" aria-label="Two bends, a power crossing and opposing vehicles"></canvas></div>
 </div>
 <p>Static artwork study. The queue shows how a delay could look. City traffic and finances are unchanged.</p>
 </div></div>`;
  const image = new Image();
  image.src = url;
  const status = document.querySelector<HTMLElement>("[role=status]")!;
  if (
    !(await preload()) ||
    !(await image.decode().then(
      () => image.width === 96 && image.height === 266,
      () => false,
    ))
  ) {
    status.textContent =
      "An atlas could not be loaded. Reconnect and reload the gallery.";
    return;
  }
  status.remove();
  document.getElementById("fleet")!.hidden = false;
  const scale = document.querySelector<HTMLSelectElement>("#scale")!;
  const queue = document.querySelector<HTMLInputElement>("#queue")!;
  function surface(id: string, w: number, h: number) {
    const c = document.querySelector<HTMLCanvasElement>("#" + id)!;
    const d = Math.min(3, devicePixelRatio);
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
    c.style.width = w + "px";
    c.style.height = h + "px";
    const g = c.getContext("2d")!;
    g.scale(d, d);
    const pane = c.parentElement!;
    pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
    return g;
  }
  function vehicle(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    row: number,
    col: number,
    angle: number,
    k: number,
  ) {
    const { width: w, length: l } = sizes[row];
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    // Cast the shadow in map space, irrespective of travel direction.
    g.save();
    g.translate(1, 1.5);
    g.rotate((angle * Math.PI) / 180);
    g.fillStyle = "#0b182c66";
    g.fillRect(-w / 2, -l / 2, w, l);
    g.restore();
    g.rotate((angle * Math.PI) / 180);
    g.imageSmoothingEnabled = k * devicePixelRatio < 0.75;
    g.drawImage(image, 16 * col + 2, 38 * row + 2, w, l, -w / 2, -l / 2, w, l);
    g.restore();
  }
  function catalogue() {
    const available = document.getElementById("proof")!.clientWidth;
    const small = available < 560;
    const k = small ? 2 : 3;
    const w = small ? Math.max(296, Math.min(424, available)) : 560;
    const label = small ? 91 : 127;
    const last = small ? Math.max(58, Math.floor(w * 0.21)) : 132;
    const gap = (w - label - last) / 6;
    document.getElementById("finishes")!.textContent =
      "32 finishes · " + k + "×";
    const heights = sizes.map((s) => s.length * k + 12);
    const g = surface(
      "catalogue",
      w,
      heights.reduce((a, b) => a + b, 0),
    );
    let top = 0;
    sizes.forEach(({ width, length, colors }, i) => {
      const h = heights[i];
      const y = top + h / 2;
      g.fillStyle = i % 2 ? "#364954" : "#3e525d";
      g.fillRect(0, top, w, h);
      g.fillStyle = "#fff3d3";
      g.font = small ? "bold 12px system-ui" : "bold 15px system-ui";
      g.fillText(names[i], small ? 6 : 14, y - 2);
      g.font = small ? "11px system-ui" : "13px system-ui";
      g.fillStyle = "#bcd1d2";
      g.fillText(width + " × " + length + " px", small ? 6 : 14, y + 14);
      colors.forEach((_, j) =>
        vehicle(g, Math.round(label + gap * (j + 0.5)), y, i, j, 0, k),
      );
      g.fillStyle = "#263b46";
      g.fillRect(w - last, top, last, h);
      vehicle(g, w - last / 2, y, i, 0, headings[i], k);
      top += h;
    });
  }
  function draw() {
    const z = Number(scale.value),
      k = z / 64;
    const edge = (n: number) => Math.round(n * z);
    const district = surface("district", 7 * z, 7 * z),
      curve = surface("curve", 7 * z, 3 * z);
    const tile = (
      g: CanvasRenderingContext2D,
      id: string,
      x: number,
      y: number,
    ) => sprite(g, id, x, y, edge, edge);
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const turf = sample("Fleet", y * 64 + x, "Grass");
        tile(district, turf, x, y);
        if (x === 3 || y === 3)
          drawRoad(
            district,
            x === 3 ? (y === 3 ? 15 : 5) : 10,
            z,
            x,
            y,
            edge,
            edge,
          );
        if (y < 3) {
          tile(curve, turf, x, y);
          const mask =
            y === 1
              ? [0, 3, 10, 10, 10, 12, 0][x]
              : x === (y === 0 ? 1 : 5)
                ? 5
                : 0;
          if (mask) drawRoad(curve, mask, z, x, y, edge, edge, x === 3);
          else if (x === 3) tile(curve, y === 0 ? "line-4" : "line-1", x, y);
          else if ((x + y) % 3 !== 1)
            tile(curve, sample("Fleet", y * 64 + x, "Forest"), x, y);
        }
      }
    for (let i = 0; i < 9; i++)
      tile(
        district,
        i === 4 ? "marker" : key(1, 2, i % 4),
        i % 3,
        Math.floor(i / 3),
      );
    tile(district, commercialKey(2, 2, 0), 5, 1);
    tile(district, key(2, 1, 1), 1, 5);
    tile(district, industrialKey(2, 0, 1), 5, 5);
    function place(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      row: number,
      col: number,
      angle: number,
    ) {
      vehicle(g, x * k, y * k, row, col, angle, k);
    }
    // Place queued bodies from their front bumpers, allowing for longer trucks.
    function approach(east: boolean, types: number[]) {
      let front = east ? 189 : 259;
      const direction = east ? 1 : -1;
      for (const row of types) {
        const length = sizes[row].length;
        place(
          district,
          front - (direction * length) / 2,
          east ? 216 : 232,
          row,
          0,
          east ? 90 : 270,
        );
        front -= direction * (length + (queue.checked ? 6 : 48));
      }
    }
    approach(true, queue.checked ? [0, 2, 4, 3, 6, 1] : [0, 2, 4]);
    approach(false, queue.checked ? [5, 1, 3] : [5, 1]);
    place(district, 216, 63, 1, 2, 0);
    place(district, 216, 214, 3, 1, 0);
    place(district, 216, 367, 4, 1, 0);
    place(district, 232, 114, 2, 2, 180);
    place(district, 232, 299, 6, 0, 180);
    place(curve, 88, 26, 1, 0, 0);
    place(curve, 104, 44, 0, 1, 180);
    // Bend centres are (128,64) and (320,128). Radius 24 inside, 40 outside.
    const q = Math.SQRT1_2;
    for (const r of [24, 40]) {
      place(
        curve,
        128 - r * q,
        64 + r * q,
        r === 24 ? 0 : 2,
        r === 24 ? 0 : 2,
        r === 24 ? 135 : 315,
      );
      place(
        curve,
        320 + r * q,
        128 - r * q,
        r === 24 ? 3 : 1,
        r === 24 ? 0 : 3,
        r === 24 ? 315 : 135,
      );
    }
    place(curve, 166, 88, 6, 1, 90);
    place(curve, 224, 88, 2, 0, 90);
    place(curve, 288, 88, 0, 1, 90);
    place(curve, 195, 104, 5, 1, 270);
    place(curve, 266, 104, 4, 0, 270);
    place(curve, 344, 165, 1, 4, 0);
    place(curve, 360, 170, 5, 2, 180);
    tile(curve, "span-5", 3, 1);
    document.getElementById("flow")!.textContent =
      (queue.checked ? "Queue" : "Spaced") + " · " + z + " px";
    document.getElementById("bend")!.textContent =
      "Left-hand traffic · " + z + " px";
  }
  catalogue();
  draw();
  queue.onchange = scale.onchange = draw;
  window.onresize = () => {
    catalogue();
    draw();
  };
}
