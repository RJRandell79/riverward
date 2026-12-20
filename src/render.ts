import type { CityActivity } from "./rendering/city-activity";
import { MAX_ZOOM } from "./camera";
import { electricityId } from "./rendering/electricity";
import { drawRoad, commercialId, industrialId, sprite } from "./rendering/atlas";
import { layout, paint } from "./rendering/residential";
import { bandFor } from "./core/appearance";
import { point, index, N } from "./core/grid";
import { CARDINAL, ConnectivityCache } from "./rendering/connectivity";
import { LandscapeCache } from "./rendering/landscape";
const caches = new WeakMap<HTMLCanvasElement, {
  connectivity: ConnectivityCache;
  landscape: LandscapeCache;
}>();
import { road, wire, type Tool, type preview } from "./core/commands";
import type { City, Kind } from "./core/world";
import type { analyse } from "./core/simulation";
import { Camera } from "./camera";
export type Mode = Tool | "Inspect";
export const colours = {
  Homes: "#63ce83",
  Shops: "#66bafa",
  Industry: "#ffca58",
};
export type Layer =
  "Map" | "Electricity" | "Land value" | "Pollution" | "Traffic" | "Zoning";
const ink = "#243849",
  white = "#fff3d3";
type Box = (x: number, y: number, w: number, h: number, color: string) => void;
function tree(b: Box, x: number, y: number, a: number) {
  b(x - 3, y + 2, 7, 2, "#628f52");
  b(x, y, 1, 4, "#6e533e");
  b(x - 3, y - 2, 6, 4, "#285f48");
  b(x - 2, y - 4, 4, 6, a ? "#398653" : "#458f49");
  b(x - 1, y - 5, 2, 3, a ? "#71af52" : "#8cbb52");
  b(x - 2, y - 3, 2, 2, "#93c65b");
}
function building(b: Box, k: Kind, l: number) {
  if (!l && k !== "Coal") return;
  if (k === "Homes") {
    for (let j = 0; j < l + 1; j++) {
      const x = 3 + (j % 2) * 11,
        y = 3 + Math.floor(j / 2) * 10;
      b(x + 1, y + 2, 9, 8, "#508761");
      b(x, y + 2, 9, 7, ink);
      b(x + 1, y + 3, 7, 5, white);
      b(x + 2, y + 5, 2, 2, "#4c8caa");
      b(x + 5, y + 5, 2, 4, "#835340");
      b(x + 1, y + 1, 7, 3, ink);
      b(x, y + 3, 9, 2, ink);
      b(x + 1, y + 3, 7, 1, "#be5133");
      b(x + 2, y + 1, 5, 2, j === 1 ? "#5686a3" : "#f5784c");
      b(x + 3, y, 3, 1, ink);
    }
    if (l < 2) tree(b, 8, 17, 0);
    if (l < 3) tree(b, 17, 18, 1);
  } else if (k === "Shops") {
    for (let j = 0; j < (l === 1 ? 1 : 2); j++) {
      const x = 3 + j * 9,
        y = (j ? 11 : 13) - l * 3;
      b(x + 1, y + 1, 9, 21 - y, "#426988");
      b(x, y, 9, 21 - y, ink);
      b(x + 1, y + 1, 7, 19 - y, "#eee8ce");
      for (let h = y + 4; h < 20; h += 3) {
        b(x + 1, h, 7, 2, "#2a577b");
        b(x + 2, h, 4, 1, "#77d6ed");
      }
      b(x + 1, y + 1, 7, 2, "#98aec5");
      b(x + 2, y, 3, 1, white);
    }
    if (l === 1) tree(b, 17, 16, 0);
  } else {
    const coal = k === "Coal";
    b(3, 10, 19, 12, "#886547");
    b(2, 9, 19, 12, ink);
    b(3, 10, 17, 10, coal ? "#718297" : "#d38a36");
    for (let j = 0; j < (coal ? 2 : l); j++) {
      const x = 4 + j * 6;
      b(x, 3, 4, 11, ink);
      b(x + 1, 4, 2, 9, "#c84c36");
      b(x + 1, 6, 2, 2, white);
      b(x + 1, 10, 2, 2, white);
    }
    b(2, 13, 19, 2, ink);
    b(3, 13, 17, 1, white);
    for (let x = 4; x < 19; x += 4) b(x, 16, 3, 2, ink);
    if (coal) {
      b(14, 6, 8, 9, ink);
      b(18, 7, 2, 3, "#ffd550");
      b(16, 9, 4, 2, "#ffd550");
      b(16, 11, 2, 3, "#ffd550");
    }
  }
}
function pole(b: Box) {
  b(11, 4, 2, 18, ink);
  b(6, 7, 12, 2, ink);
  b(7, 4, 2, 3, ink);
  b(15, 4, 2, 3, ink);
  b(12, 10, 1, 11, "#b57545");
  b(6, 4, 3, 1, white);
  b(15, 4, 3, 1, white);
}
export function render(
  canvas: HTMLCanvasElement,
  cam: Camera,
  c: City,
  map: string[],
  s: ReturnType<typeof analyse>,
  layer: Layer,
  plan?: ReturnType<typeof preview>,
  focus?: number,
  isBuilding = false,
  activity?: CityActivity,
) {
  let cache = caches.get(canvas);
  if (!cache) {
    cache = { connectivity: new ConnectivityCache(), landscape: new LandscapeCache() };
    caches.set(canvas, cache);
  }
  const { connectivity, landscape } = cache;
  connectivity.sync(c, map);
  landscape.sync(c.seed, map);
  const g = canvas.getContext("2d")!,
    d = canvas.width / cam.w,
    z = cam.z * d;
  const left = cam.x - cam.w / 2 / cam.z,
    top = cam.y - cam.h / 2 / cam.z;
  const X = (x: number) => Math.round((x - left) * z),
    Y = (y: number) => Math.round((y - top) * z);
  function box(x: number, y: number, unit: number): Box {
    return (u, v, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(
        X(x + u / unit),
        Y(y + v / unit),
        X(x + (u + w) / unit) - X(x + u / unit),
        Y(y + (v + h) / unit) - Y(y + v / unit),
      );
    };
  }
  const visible: number[] = [];
  g.fillStyle = "#487f91";
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (
    let y = Math.max(0, Math.floor(top));
    y < Math.min(N, top + cam.h / cam.z);
    y++
  )
    for (
      let x = Math.max(0, Math.floor(left));
      x < Math.min(N, left + cam.w / cam.z);
      x++
    ) {
      const i = x + y * N,
        b = box(x, y, 16),
        v = (Math.imul(i + 15, 1597334677) >>> 8) % 29;
      visible.push(i);
      const t = map[i], k = c.lots[i]?.kind;
      // Buildings and zoning fully cover all nine cells, including clipped edges.
      // Keep their IDs in visible so the later owner pass still draws them.
      const occupied = s.owners.has(i);
      if (occupied && !(k && (road(k) || wire(k)))) continue;
      if (t === "Water") {
        const mask = connectivity.cardinal[i];
        const layers = landscape.waterAt(i, mask, connectivity.diagonal[i]);
        // Every layer shares one image, so the bed also checks decode readiness.
        if (sprite(g, layers[0], x, y, X, Y)) {
          g.globalAlpha = activity?.water(c.seed, i, mask, connectivity.diagonal[i]) ?? 1;
          sprite(g, layers[1], x, y, X, Y);
          g.globalAlpha = 1;
          for (let j = 2; j < layers.length; j++)
            sprite(g, layers[j], x, y, X, Y);
        } else {
          b(0, 0, 16, 16, mask ? "#65c7ce" : "#439ed0");
          b(v % 11, (v % 12) + 2, 5, 1, "#82d5e2");
          if (v % 3 === 0) b(4, 11, 3, 1, "#bae7e9");
        }
      } else {
        // Sand is confined to water cells, even beside woodland.
        if (!sprite(g, landscape.base(i), x, y, X, Y)) {
          b(0, 0, 16, 16, ["#a0c76d", "#a7cd72", "#a3ca6e", "#a3c76b"][v % 4]);
          b((v % 12) + 1, (v % 11) + 2, 2, 1, "#80ad54");
          b((v % 9) + 3, v % 13, 2, 1, "#c0de7d");
        }
        if (!occupied && (t === "Forest" || t === "Rock") &&
            !sprite(g, landscape.detail(i, t), x, y, X, Y)) {
          if (t === "Forest") {
            tree(b, 4, 5 + (v % 3), v % 2);
            tree(b, 11, 8, 1);
            tree(b, 6, 12, 0);
          } else {
            b(2, 7, 12, 7, "#686f6d");
            b(4, 4, 8, 9, "#939690");
            b(5, 3, 5, 3, "#dfdcc1");
            b(3, 8, 5, 3, "#babdb2");
          }
        }
      }
      if (k && road(k) &&
          !drawRoad(g, connectivity.road[i], cam.z, x, y, X, Y, k === "Crossing",
            k !== "Crossing" && cam.z >= MAX_ZOOM && activity?.signal(i, connectivity.road[i]))) {
        // Keep the connected procedural surface while the atlas is unavailable.
        b(2, 2, 12, 12, "#525865");
        for (const [dx,dy,bit] of CARDINAL)
          if (connectivity.road[i] & bit) {
            b(2 + dx * 2, 2 + dy * 2, 12, 12, "#525865");
            b(7 + dx * 6, 7 + dy * 6, dx ? 3 : 2, dy ? 3 : 2, "#ffe9aa");
          }
      }
      if (k && wire(k)) {
        const mask = connectivity.wire[i];
        const id = electricityId(mask, k === "Crossing" ? connectivity.road[i] : undefined);
        if (id && k === "Crossing") activity?.crossing(i, id);
        if (!id || !sprite(g, id, x, y, X, Y)) {
          // Keep unrepresentable legacy junctions pole-free. Also used
          // while the atlas loads or if decoding fails.
          if (k === "Crossing") {
            const span = id === "span-10" ? 10 : id === "span-5" ? 5 : mask;
            const cable = box(x, y, 64);
            for (const [dx, dy, bit] of CARDINAL) {
              if (!(span & bit)) continue;
              for (const offset of [-7, 7]) {
                if (dx) cable(dx < 0 ? 0 : 31, 22 + offset, 33, 2, ink);
                else cable(31 + offset, dy < 0 ? 0 : 22, 2, dy < 0 ? 24 : 42, ink);
              }
            }
          } else {
            const u = box(x, y, 24);
            for (const [dx, dy, bit] of CARDINAL)
              if (mask & bit)
                u(dx < 0 ? 0 : 11, dy < 0 ? 0 : 7, dx ? 13 : 2, dy ? 17 : 1, ink);
            pole(u);
          }
        }
      }
      if (!isBuilding && cam.z >= 15) {
        g.fillStyle = "#21443426";
        g.fillRect(X(x), Y(y), 1, Math.ceil(z));
        g.fillRect(X(x), Y(y), Math.ceil(z), 1);
      }
    }
  // Resolve owners from every visible cell, including clipped buildings.
  const warnings: number[] = [];
  for (const i of new Set(visible.map((i) => s.owners.get(i)))) {
    if (i === undefined) continue;
    const { kind: k, level: l } = c.lots[i];
    if (k === "Road" || k === "Line" || k === "Crossing") continue;
    const p = point(i),
      b = box(p.x - 1, p.y - 1, 8);
    if (!s.powered.has(i) || (k !== "Coal" && !s.access.has(i)))
      warnings.push(i);
    if (
      k === "Homes" &&
      paint(
        g,
        layout(c.seed, i, l, c.lots[i].appearance ?? bandFor(s.value[i])),
        p.x,
        p.y,
        X,
        Y,
      )
    )
      continue;
    if (
      k === "Shops" &&
      l > 0 &&
      sprite(
        g,
        commercialId(c.seed, i, l, c.lots[i].appearance ?? bandFor(s.value[i])),
        p.x,
        p.y,
        X,
        Y,
      )
    )
      continue;
    if (
      k === "Industry" &&
      l > 0 &&
      sprite(g, industrialId(c.seed, i, l), p.x, p.y, X, Y)
    ) {
      if (s.powered.has(i) && s.access.has(i)) activity?.industry(c.seed, i, l);
      continue;
    }
    if (k === "Coal" && sprite(g, "coal", p.x, p.y, X, Y)) {
      if (s.powered.has(i)) activity?.plant(c.seed, i);
      continue;
    }
    // Existing procedural buildings double as the atlas failure fallback.
    b(0, 0, 24, 24, ink);
    b(0.5, 0.5, 23, 23, k === "Coal" ? "#bbb7a6" : colours[k]);
    building(b, k, l);
    if (!l && k !== "Coal") {
      g.fillStyle = ink;
      g.textAlign = "center";
      g.font = "bold " + Math.round(z) + "px monospace";
      g.fillText(
        { Homes: "R", Shops: "C", Industry: "I" }[k],
        X(p.x + 0.5),
        Y(p.y + 0.83),
      );
    }
  }
  if (layer !== "Map")
    for (const i of visible) {
      const { x, y } = point(i),
        id = s.owners.get(i);
      if (layer === "Zoning") {
        const k = id === undefined ? undefined : c.lots[id].kind;
        if (k === "Homes" || k === "Shops" || k === "Industry")
          box(x, y, 1)(0, 0, 1, 1, colours[k] + "bc");
        continue;
      }
      const v =
        layer === "Traffic"
          ? s.traffic[i]
          : layer === "Pollution"
            ? s.pollution[i]
            : s.value[i];
      const col =
        layer === "Electricity"
          ? id === undefined
            ? "#13243880"
            : s.powered.has(id)
              ? "#47fff688"
              : "#fa563b99"
          : layer === "Traffic" && !s.roads.has(i)
            ? "#12203977"
            : "hsla(" +
              (layer === "Land value" ? v : 100 - v) * 1.25 +
              ",90%,45%,.62)";
      box(x, y, 1)(0, 0, 1, 1, col);
    }
  for (const i of warnings) {
    const p = point(i),
      b = box(p.x - 1, p.y - 1, 8);
    b(17, 0, 7, 7, "#bd4029");
    b(20, 1, 1, 3, white);
    b(20, 5, 1, 1, white);
  }
  if (isBuilding) {
    g.beginPath();
    for (let x = Math.ceil(left); x <= Math.min(N, left + cam.w / cam.z); x++) {
      g.moveTo(X(x), 0);
      g.lineTo(X(x), canvas.height);
    }
    for (let y = Math.ceil(top); y <= Math.min(N, top + cam.h / cam.z); y++) {
      g.moveTo(0, Y(y));
      g.lineTo(canvas.width, Y(y));
    }
    g.lineWidth = d;
    g.strokeStyle = "#102c3d88";
    g.stroke();
  }
  for (const p of plan?.tiles ?? (focus === undefined ? [] : [point(focus)])) {
    const col = plan
      ? plan.bad.has(index(p)) || (plan.error && !plan.bad.size)
        ? "#ff4939"
        : "#00ffe1"
      : "#ffffff";
    box(p.x, p.y, 1)(0, 0, 1, 1, col + "77");
    g.lineWidth = 2 * d;
    g.strokeStyle = ink;
    g.strokeRect(X(p.x), Y(p.y), z, z);
    g.lineWidth = d;
    g.strokeStyle = col;
    g.strokeRect(X(p.x), Y(p.y), z, z);
  }
}
