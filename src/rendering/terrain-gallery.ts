import {
  manifest,
  createRenderer,
  atlases,
  productionManifest,
  type Sprite,
} from "./atlas";
import { CARDINAL, shorelineMasks, infrastructureMasks } from "./connectivity";
import { N, index } from "../core/grid";
import { city } from "../core/world";

import { sheet, landscape, sample, kinds } from "./landscape";

import { waterSheet, waterLayers } from "./water";

import { roadDetail, roadSheet, roadSprites, signalLenses } from "./roads";

export async function terrainGallery() {
  const { preload, sprite } = createRenderer({ ...atlases, roads: roadSheet }, [
    ...productionManifest,
    ...roadSprites,
  ]);
  document.title = "Riverward · Terrain and infrastructure";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study"><a href="./">← Riverward</a><h1>Terrain and infrastructure</h1><p>Isolated review · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p><p>Roads and junctions · Awaiting approval</p><p><a href="${roadSheet.url}">Road sheet</a> · <a href="${waterSheet.url}">Water sheet</a> · <a href="${sheet.url}">Approved landscape sheet</a></p><p>Choose 80 px for street lamps and traffic lights. Swipe across larger scenes.</p><div class="terrain-controls"><label>Tile scale <select id="terrain-scale"><option>19</option><option selected>26</option><option>64</option><option>80</option></select></label><label><input id="terrain-grid" type="checkbox"> Tile grid</label><label><input id="terrain-labels" type="checkbox" checked> Labels</label></div><p role="status">Loading atlases…</p><div id="terrain-samples"></div></div>`;
  const select = document.querySelector<HTMLSelectElement>("#terrain-scale")!,
    grid = document.querySelector<HTMLInputElement>("#terrain-grid")!,
    labels = document.querySelector<HTMLInputElement>("#terrain-labels")!,
    root = document.querySelector<HTMLElement>("#terrain-samples")!,
    status = document.querySelector<HTMLElement>("[role=status]")!;
  const loaded = await preload();
  status.textContent = loaded
    ? "Landscape loaded. Road artwork appears only in this gallery."
    : "One or more atlases unavailable; missing sprites are labelled.";
  function draw() {
    root.replaceChildren();
    const z = Number(select.value),
      edge = (n: number) => Math.round(n * z * devicePixelRatio);
    function group(name: string) {
      const title = document.createElement("h2"),
        row = document.createElement("div");
      title.textContent = name;
      row.className = "examples";
      row.style.cssText =
        "display:flex;flex-wrap:wrap;gap:12px;align-items:start";
      root.append(title, row);
      return (label: string, w = 1, h = w) => {
        const figure = document.createElement("figure"),
          c = document.createElement("canvas"),
          cap = document.createElement("figcaption");
        figure.style.cssText = "margin:0;max-width:100%;overflow:auto";
        c.width = edge(w);
        c.height = edge(h);
        c.style.cssText =
          "position:static;touch-action:auto;width:" +
          w * z +
          "px;height:" +
          h * z +
          "px";
        cap.textContent = label;
        cap.hidden = !labels.checked;
        figure.append(c, cap);
        row.append(figure);
        return c.getContext("2d")!;
      };
    }
    function rect(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) {
      g.fillStyle = color;
      g.fillRect(
        edge(x),
        edge(y),
        edge(x + w) - edge(x),
        edge(y + h) - edge(y),
      );
    }
    function outline(g: CanvasRenderingContext2D, x: number, y: number) {
      if (!grid.checked) return;
      g.strokeStyle = "#ffffff99";
      g.lineWidth = 1;
      g.strokeRect(
        edge(x) + 0.5,
        edge(y) + 0.5,
        edge(x + 1) - edge(x) - 1,
        edge(y + 1) - edge(y) - 1,
      );
    }
    function network(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      mask: number,
      color: string,
      width: number,
    ) {
      g.strokeStyle = color;
      g.lineWidth = Math.max(1, edge(width));
      g.beginPath();
      for (const [dx, dy, bit] of CARDINAL)
        if (mask & bit) {
          g.moveTo(edge(x + 0.5), edge(y + 0.5));
          g.lineTo(edge(x + 0.5 + dx * 0.5), edge(y + 0.5 + dy * 0.5));
        }
      g.stroke();
      rect(g, x + 0.5 - width / 2, y + 0.5 - width / 2, width, width, color);
    }
    function diagnostic(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      road: number,
      wire: number,
    ) {
      rect(g, x, y, 1, 1, "#71865c");
      if (road >= 0) network(g, x, y, road, "#444e57", 0.42);
      if (wire >= 0) network(g, x, y, wire, "#f3d69e", 0.06);
      outline(g, x, y);
    }
    const categories = [
      "Water",
      "Shoreline",
      "Road",
      "Line",
      "Crossing",
    ] as const;
    function artwork(g: CanvasRenderingContext2D, s: Sprite, x = 0, y = 0) {
      const ok = sprite(g, s.id, x + s.anchor[0], y + s.anchor[1], edge, edge);
      if (!ok) {
        rect(g, x, y, s.columns, s.rows, "#7d3e46");
      }
      for (let j = 0; j < s.rows; j++)
        for (let i = 0; i < s.columns; i++) outline(g, x + i, y + j);
      return ok;
    }
    const seed = "Alder Glen";
    function roadTile(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      mask: number,
    ) {
      const detail = roadDetail(mask, z, x, y);
      if (
        !sprite(g, "road-" + mask, x, y, edge, edge) ||
        (detail && !sprite(g, detail, x, y, edge, edge))
      )
        rect(g, x, y, 1, 1, "#7d3e46");
      if (detail)
        for (const id of signalLenses(mask)) sprite(g, id, x, y, edge, edge);
    }
    const streets = group("Street scenes");
    function street(
      label: string,
      rows: string[],
      buildings: [string, number, number][] = [],
    ) {
      const town = city(),
        w = rows[0].length,
        h = rows.length;
      const g = streets(label, w, h);
      const tiles = Array<string>(N * N).fill("Grass");
      rows.forEach((row, y) =>
        Array.from(row).forEach((cell, x) => {
          const id = index({ x, y });
          if (cell === "#")
            town.lots[id] = { kind: "Road", level: 0, progress: 0 };
          if (cell === "~") tiles[id] = "Water";
        }),
      );
      rows.forEach((row, y) =>
        Array.from(row).forEach((cell, x) => {
          const id = index({ x, y });
          if (cell === "~") {
            const m = shorelineMasks(tiles, id);
            for (const layer of waterLayers(seed, id, m.cardinal, m.diagonal))
              sprite(g, layer, x, y, edge, edge);
          } else {
            sprite(g, sample(seed, id, "Grass"), x, y, edge, edge);
            if (cell === "f")
              sprite(g, sample(seed, id, "Forest"), x, y, edge, edge);
            if (cell === "#")
              roadTile(g, x, y, infrastructureMasks(town, id).road);
          }
        }),
      );
      for (const [id, x, y] of buildings) sprite(g, id, x, y, edge, edge);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) outline(g, x, y);
      // Put the central junction in view even on a narrow phone at maximum zoom.
      const figure = g.canvas.parentElement!;
      figure.scrollLeft = Math.max(0, (w * z - figure.clientWidth) / 2);
    }
    street(
      "High Street · crossroads and side streets",
      [
        "....#....",
        "....#....",
        "....#....",
        "#########",
        ".#..#..#.",
        ".#..#..#.",
        ".#######.",
      ],
      [
        ["home-2-2-0", 2, 1],
        ["commercial-3-3-0", 6, 1],
        ["home-1-2-1", 2, 4],
        ["home-1-2-0", 3, 4],
        ["home-1-3-1", 5, 4],
        ["home-1-3-2", 6, 4],
      ],
    );
    street(
      "T-junction · residential street",
      ["ff.ff", "..#..", "..#..", "#####", "....."],
      [
        ["home-1-1-0", 0, 2],
        ["home-1-2-1", 1, 2],
        ["home-1-3-1", 3, 2],
        ["home-1-3-2", 4, 2],
      ],
    );
    street(
      "Industrial estate · bends and dead ends",
      [
        "f.......f",
        "f.......f",
        "f.......f",
        "f.......f",
        ".#######.",
        ".#.....#.",
        ".###.#.#.",
        "....f###.",
      ],
      [
        ["industrial-2-0-0", 2, 2],
        ["industrial-3-1-1", 6, 2],
      ],
    );
    street(
      "Riverside · straight run and woodland",
      [
        "ff..ff..ff..",
        "............",
        "############",
        "~~~~~~~~~~~~",
        "~~~.~~~~~~~.",
        "~...f..~~~..",
      ],
      [
        ["home-1-2-2", 3, 1],
        ["home-1-1-1", 4, 1],
        ["home-1-3-2", 5, 1],
      ],
    );
    const gallery = group("Road connections · N 1 · E 2 · S 4 · W 8");
    const names = [
      "Isolated",
      "End",
      "End",
      "Bend",
      "End",
      "Straight",
      "Bend",
      "T",
      "End",
      "Bend",
      "Straight",
      "T",
      "Bend",
      "T",
      "T",
      "Cross",
    ];
    names.forEach((name, mask) => {
      const g = gallery(mask + " · " + name);
      sprite(g, "Grass-0", 0, 0, edge, edge);
      roadTile(g, 0, 0, mask);
      outline(g, 0, 0);
    });
    const riverScenes = group("River and lake studies");
    function waterscape(title: string, rows: string[], homes = false) {
      const w = rows[0].length,
        h = rows.length;
      const g = riverScenes(title, w, h);
      // Stretch edge cells out of the crop so rivers can leave the frame.
      const tiles = Array<string>(N * N).fill("Grass");
      for (let y = 0; y <= h; y++)
        for (let x = 0; x <= w; x++) {
          if (rows[Math.min(y, h - 1)][Math.min(x, w - 1)] === "~")
            tiles[index({ x, y })] = "Water";
        }
      rows.forEach((row, y) =>
        Array.from(row).forEach((cell, x) => {
          const id = index({ x, y });
          const paint = (name: string) => {
            if (!sprite(g, name, x, y, edge, edge))
              rect(g, x, y, 1, 1, "#7d3e46");
          };
          if (cell === "~") {
            const m = shorelineMasks(tiles, id);
            for (const name of waterLayers(seed, id, m.cardinal, m.diagonal))
              paint(name);
          } else {
            paint(sample(seed, id, "Grass"));
            if (cell === "f" || cell === "r")
              paint(sample(seed, id, cell === "f" ? "Forest" : "Rock"));
          }
        }),
      );
      if (homes) {
        sprite(g, "home-2-2-0", 2, 2, edge, edge);
        for (let x = 1; x <= 3; x++)
          sprite(g, "home-1-2-" + (x - 1), x, 4, edge, edge);
      }
      rows.forEach((row, y) =>
        Array.from(row).forEach((_, x) => outline(g, x, y)),
      );
    }
    waterscape("River valley · woodland and stone", [
      "fff~~~..ffff",
      "ff.~~~~..fff",
      "f...~~~~~fff",
      "...rr.~~~~.f",
      "....rr..~~~.",
      "ff.....~~~~r",
      "fff..~~~~..r",
      "ff..~~~~..rr",
      "f..~~~...rrr",
    ]);
    waterscape(
      "Riverside homes",
      [
        "ffff..~~~.",
        "f....~~~.f",
        ".....~~..f",
        ".....~~~.f",
        "......~~~.",
        "ff....~~~.",
        "ffff.~~~..",
      ],
      true,
    );
    waterscape("Lake · one-tile island and peninsula", [
      "ff......ff",
      "f.~~~~~~.f",
      ".~~~~~~~~.",
      ".~~.~~...r",
      ".~~~~~~~.r",
      "..~~~~~~..",
      "ff..~~~..f",
      "fff.....ff",
    ]);
    waterscape("Narrow stream · tight bends and pond", [
      "f.~.....f",
      "f.~~~.~.f",
      "f...~...f",
      ".~~~~.~~~",
      ".~..~~~.r",
      ".~....rrr",
    ]);
    waterscape("Diagonal contacts · water at map edges", [
      "~~..~..",
      "~~.~.~~",
      "..~..~~",
      ".~.~~..",
      "~..~~~~",
    ]);
    waterscape("Open water · surface variation", Array(4).fill("~~~~~~~~~~"));
    const surface = group("Open water · bed and ripples");
    for (let i = 0; i < 4; i++) {
      const g = surface("Water " + (i + 1));
      sprite(g, "water-" + i, 0, 0, edge, edge);
      sprite(g, "ripple-" + i, 0, 0, edge, edge);
      outline(g, 0, 0);
    }
    for (const [name, diagonal] of [
      ["Banks · cardinal masks", false],
      ["Headlands · diagonal masks", true],
    ] as const) {
      const show = group(name);
      for (let m = 0; m < 16; m++) {
        const g = show(String(m));
        for (const layer of waterLayers(
          seed,
          m,
          diagonal ? 0 : m,
          diagonal ? m : 0,
        ))
          sprite(g, layer, 0, 0, edge, edge);
        outline(g, 0, 0);
      }
    }
    const edges = group("Reeds and pebbles");
    ["North", "East", "South", "West"].forEach((name, i) => {
      const g = edges(name);
      for (const layer of ["water-0", "bank-" + (1 << i), "reeds-" + i])
        sprite(g, layer, 0, 0, edge, edge);
      outline(g, 0, 0);
    });

    const scenes = group("Approved landscape · collection 1");
    function scene(title: string, rows: string[], homes = false) {
      const g = scenes(title, rows[0].length, rows.length);
      rows.forEach((row, y) =>
        Array.from(row).forEach((cell, x) => {
          const id = index({ x, y });
          const paint = (name: string) => {
            if (!sprite(g, name, x, y, edge, edge))
              rect(g, x, y, 1, 1, "#7d3e46");
          };
          paint(sample(seed, id, "Grass"));
          if (cell === "f" || cell === "r")
            paint(sample(seed, id, cell === "f" ? "Forest" : "Rock"));
        }),
      );
      if (homes) {
        sprite(g, "home-2-2-0", 3, 3, edge, edge);
        for (let x = 2; x <= 4; x++)
          sprite(g, "home-1-2-" + (x - 2), x, 5, edge, edge);
      }
      rows.forEach((row, y) =>
        Array.from(row).forEach((_, x) => outline(g, x, y)),
      );
    }
    scene("Upland meadow", [
      "ffff...rrrff",
      "fffff.rrr.ff",
      "fff...rr...f",
      "ff.....r....",
      "..f.........",
      ".....f....ff",
      "...fff..ffff",
      "..fffffffff.",
    ]);
    scene("Woodland edge · approved homes", [
      "ffffff..",
      "fff....f",
      "ff.....f",
      "f.....ff",
      "ff.....f",
      "f.......",
      "......rr",
    ]);
    scene("Open grass · repetition check", Array(5).fill("............"));
    for (const kind of kinds) {
      const show = group(kind);
      for (const s of landscape.filter((s) => s.environment === kind)) {
        const g = show(s.label);
        if (kind !== "Grass") sprite(g, "Grass-0", 0, 0, edge, edge);
        artwork(g, s);
      }
    }
    for (const category of categories) {
      const entries = manifest.filter((s) => s.environment === category);
      if (!entries.length) continue;
      const sample = group(category + " · registered artwork");
      for (const s of entries) artwork(sample(s.id, s.columns, s.rows), s);
    }
    const reference = group("Approved building artwork · renderer reference");
    for (const id of [
      "home-1-2-0",
      "commercial-2-2-0",
      "industrial-2-0-0",
      "coal",
    ]) {
      const s = manifest.find((s) => s.id === id);
      if (s) artwork(reference(s.id, s.columns, s.rows), s);
    }
    const wires = group("Electricity diagnostics");
    for (let m = 0; m < 16; m++) {
      diagnostic(wires(String(m)), 0, 0, -1, m);
    }
    const crossings = group("Perpendicular crossing diagnostics");
    for (const [r, w] of [
      [5, 10],
      [10, 5],
    ])
      diagnostic(crossings(r + "/" + w), 0, 0, r, w);
    const c = city(),
      layout = group("Assembled network diagnostic")(
        "Straight road and perpendicular power line",
        7,
        7,
      );
    for (let i = 0; i < 7; i++) {
      c.lots[index({ x: i, y: 3 })] = { kind: "Road", level: 0, progress: 0 };
      c.lots[index({ x: 3, y: i })] = { kind: "Line", level: 0, progress: 0 };
    }
    c.lots[index({ x: 3, y: 3 })] = { kind: "Crossing", level: 0, progress: 0 };
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const id = index({ x, y }),
          kind = c.lots[id]?.kind,
          m = infrastructureMasks(c, id);
        diagnostic(
          layout,
          x,
          y,
          kind === "Road" || kind === "Crossing" ? m.road : -1,
          kind === "Line" || kind === "Crossing" ? m.wire : -1,
        );
      }
  }
  select.onchange = grid.onchange = labels.onchange = draw;
  draw();
}
