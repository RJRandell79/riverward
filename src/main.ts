import "./style.css";
import { BuildZoom, Camera, gestures, MAX_ZOOM } from "./camera";
import { city, terrain, type City } from "./core/world";
import { ConstructionHistory, preview, type Command } from "./core/commands";
import { price } from "./core/config";
import { index } from "./core/grid";
import { analyse, tick } from "./core/simulation";
import { encode, decode } from "./core/save";
import { starter } from "./core/starter";
import { icon, render, type Mode, type Layer } from "./render";
import { slot } from "./storage";
const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
const canvas = document.querySelector("canvas")!,
  dialog = document.querySelector("dialog")!,
  cam = new Camera();
const buildZoom = new BuildZoom(cam);
const preference = "riverward.autoZoom";
let autoZoom = true;
try {
  autoZoom = localStorage.getItem(preference) !== "off";
} catch {
  /* session only */
}
function updateZoom() {
  buildZoom.set(
    autoZoom && mode !== "Inspect",
    performance.now(),
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  draw();
}
canvas.addEventListener("pointerdown", () => buildZoom.stop());
canvas.addEventListener("wheel", () => buildZoom.stop());
const svg = (path: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
const layers = svg("M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17");
const chart = svg("M4 19V11H7V19Z M11 19V4H14V19Z M18 19V8H21V19Z");
const undoIcon = svg("M4 10H15A6 6 0 0 1 15 22H11 M10 4L4 10L10 16");
const people = svg(
  "M5 21V18Q5 13 12 13T19 18V21 M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7",
);
const btn = (id: string, label: string, content = label) =>
  '<button id="' +
  id +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '">' +
  content +
  "</button>";
$("header").innerHTML =
  "<section>" +
  btn("menu", "Cities and saves", svg("M3 5H21M3 12H21M3 19H21")) +
  '<strong id="name"></strong><span id="date"></span>' +
  btn("pause", "Play", "▶") +
  btn("speed", "Simulation speed", "1×") +
  '</section><section id="stats"><span>' +
  people +
  '<b id="pop"></b></span><span><em>£</em><b id="cash"></b></span><small id="net"></small>' +
  btn("info", "City budget", chart) +
  "</section>";
$("main").insertAdjacentHTML(
  "beforeend",
  "<aside>" +
    btn("layers", "Map layers", layers + '<span id="layer"></span>') +
    '</aside><div id="zoom">' +
    btn("plus", "Zoom in", "+") +
    btn("minus", "Zoom out", "−") +
    '</div><div id="notice" role="status"></div>',
);
$("footer").innerHTML =
  '<div id="plan"><div id="text"></div>' +
  btn("cancel", "Cancel", "✕") +
  btn("confirm", "Confirm") +
  '</div><div id="tools"></div>';
const modes: Mode[] = [
  "Inspect",
  "Homes",
  "Shops",
  "Industry",
  "Road",
  "Line",
  "Coal",
  "Clear",
];
const labels = [
  "Inspect",
  "Housing",
  "Shops",
  "Industry",
  "Road",
  "Power line",
  "Coal plant",
  "Bulldoze",
];
for (const [j, m] of modes.entries()) {
  const b = document.createElement("button");
  b.id = m;
  b.textContent = labels[j];
  b.prepend(icon(m));
  b.onclick = () => select(m);
  $("#tools").append(b);
}
$("main").insertAdjacentHTML(
  "beforeend",
  btn("undo", "Undo construction", undoIcon),
);
let c = starter(),
  map = terrain(c.seed),
  s = analyse(c),
  mode: Mode = "Inspect",
  layer: Layer = "Map",
  speed = 1,
  playing = false,
  cmd: Command | undefined,
  plan: ReturnType<typeof preview> | undefined,
  focus: number | undefined;
const history = new ConstructionHistory();
const money = (v: number) => "£" + v.toLocaleString("en-GB");
const date = (v: number) =>
  "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[v % 12] +
  " " +
  (2000 + Math.floor(v / 12));
let frame = 0,
  timer = 0,
  last = 0;
function draw() {
  if (frame) return;
  frame = requestAnimationFrame((now) => {
    frame = 0;
    if (buildZoom.step(now)) draw();
    render(canvas, cam, c, map, s, layer, plan, focus, mode !== "Inspect");
    $("#plus").toggleAttribute("disabled", cam.z >= MAX_ZOOM);
  });
}
function centre() {
  cam.x = 34.5;
  cam.y = 32.5;
  cam.z = Math.min(46, Math.max(16, cam.w / 21));
  resize();
}
function resize() {
  cam.w = canvas.clientWidth;
  cam.h = canvas.clientHeight;
  canvas.width = Math.round(cam.w * devicePixelRatio);
  canvas.height = Math.round(cam.h * devicePixelRatio);
  cam.move({ x: 0, y: 0 }, { x: 0, y: 0 });
  draw();
}
function notice(msg: string) {
  $("#notice").textContent = msg;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("#notice").textContent = ""), 3400);
}
function bar() {
  $("#name").textContent = c.name;
  $("#date").textContent = date(c.month);
  $("#pop").textContent = s.pop.toLocaleString();
  $("#cash").textContent = c.cash.toLocaleString("en-GB");
  $("#net").textContent =
    (s.net >= 0 ? "+" : "−") + money(Math.abs(s.net)) + "/yr";
  $("#net").className = s.net >= 0 ? "good" : "low";
  $("#pause").innerHTML =
    playing && mode === "Inspect"
      ? svg("M8 5V19M16 5V19")
      : svg("M7 4L19 12L7 20Z");
  $("#pause").ariaLabel = $("#pause").title =
    playing && mode === "Inspect" ? "Pause" : "Play";
  $("#speed").textContent = speed + "×";
  $("#layer").textContent = layer === "Map" ? "" : layer;
  $("#undo").toggleAttribute("disabled", !history.length);
  for (const k of modes)
    $("#" + k).setAttribute("aria-pressed", String(k === mode));
  const show = mode !== "Inspect" || focus !== undefined;
  $("#plan").hidden = !show;
  $("#confirm").hidden = !cmd;
  $("#confirm").toggleAttribute("disabled", !!plan?.error);
  if (mode !== "Inspect") {
    const line = mode === "Road" || mode === "Line";
    $("#text").textContent = plan
      ? (plan.error ||
          labels[modes.indexOf(mode)] + " · " + plan.tiles.length + " tiles") +
        "  ·  " +
        money(plan.cost)
      : labels[modes.indexOf(mode)] +
        " · " +
        money(price[mode]) +
        (line
          ? "/tile · Drag a path"
          : mode === "Clear"
            ? " · Tap to remove"
            : " · Tap centre of 3×3");
  } else if (focus !== undefined) {
    const i = focus,
      id = s.owners.get(i),
      l = id === undefined ? undefined : c.lots[id],
      out = id === undefined ? undefined : s.outlook.get(id);
    $("#text").textContent =
      (l
        ? l.kind +
          (out ? " L" + l.level : "") +
          (s.powered.has(id!) ? " ⚡" : "")
        : map[i]) +
      " · Value " +
      s.value[i] +
      " · Pollution " +
      s.pollution[i] +
      " · Traffic " +
      s.traffic[i] +
      (out ? " — " + out.reason : "");
  }
  draw();
}
function clear() {
  plan = cmd = focus = undefined;
  bar();
}
function select(m: Mode) {
  if (canvas.dataset.active) return;
  mode = m;
  updateZoom();
  last = performance.now();
  clear();
}
function refresh() {
  s = analyse(c);
  select("Inspect");
}
function save(key = "auto") {
  return slot(key, encode(c)).catch(() => {
    notice("Storage unavailable. Export a backup.");
    return undefined;
  });
}
function load(next: City) {
  c = next;
  map = terrain(c.seed);
  history.clear();
  playing = false;
  layer = "Map";
  dialog.close();
  refresh();
  buildZoom.stop();
  centre();
}
function click(id: string, fn: () => void) {
  $("#" + id).onclick = fn;
}
click("cancel", () => select("Inspect"));
click("confirm", () => {
  if (!cmd || canvas.dataset.active) return;
  const next = history.apply(c, map, cmd);
  if (next === c) return;
  c = next;
  refresh();
  save();
});
click("pause", () => {
  if (mode !== "Inspect") {
    notice("Finish or cancel construction first");
    return;
  }
  playing = !playing;
  last = performance.now();
  bar();
});
click("speed", () => {
  speed = speed === 1 ? 4 : 1;
  bar();
});
for (const [id, k] of [
  ["plus", 1.3],
  ["minus", 1 / 1.3],
] as const)
  click(id, () => {
    if (canvas.dataset.active) return;
    buildZoom.stop();
    cam.zoomTo(cam.z * k);
    draw();
  });
function panel(title: string, html: string) {
  dialog.innerHTML =
    "<section><h2>" +
    title +
    "</h2>" +
    btn("close", "Close", "✕") +
    "</section>" +
    html;
  click("close", () => dialog.close());
  if (!dialog.open) dialog.showModal();
}
dialog.onclose = () => (last = performance.now());
click("undo", () => {
  const prev = history.previous;
  if (!prev) return;
  function undo() {
    c = history.undo(c);
    dialog.close();
    refresh();
    save();
  }
  if (c.month === prev.month && c.tax === prev.tax) undo();
  else {
    panel(
      "Undo construction",
      "<p>Restore the city and its budget to " +
        date(prev.month) +
        "? Later growth and tax changes will be lost.</p>" +
        btn("restore", "Restore " + money(prev.cash)),
    );
    click("restore", undo);
  }
});
click("layers", () => {
  const options: Layer[] = [
    "Map",
    "Electricity",
    "Land value",
    "Pollution",
    "Traffic",
  ];
  const hints = [
    "Terrain and buildings",
    "Cyan powered · red off",
    "Green high · red low",
    "Red heavy · green clean",
    "Red busy · green quiet",
  ];
  panel(
    "Map layers",
    options
      .map((k, i) =>
        btn(
          "l" + i,
          k,
          (layer === k ? "✓ " : "") + k + "<small>" + hints[i] + "</small>",
        ),
      )
      .join(""),
  );
  options.forEach((k, i) =>
    click("l" + i, () => {
      layer = k;
      dialog.close();
      bar();
    }),
  );
});
click("info", () => {
  const rows = () =>
    [
      ["Population", s.pop],
      ["Employed / jobs", s.employed + " / " + s.jobs],
      [
        "Power used / capacity",
        s.used + " / " + s.capacity + " (" + s.required + " needed)",
      ],
      ["Treasury", money(c.cash)],
      ["Annual income", money(s.income)],
      ["Annual costs", money(s.expense)],
      ["Annual balance", money(s.net)],
    ]
      .map(([a, b]) => "<section>" + a + "<b>" + b + "</b></section>")
      .join("");
  function update() {
    $("#numbers").innerHTML = rows();
    $("#rate").textContent = c.tax + "%";
    $("#demand").innerHTML = Object.entries(s.demand)
      .map(
        ([k, v]) =>
          "<section>" +
          k +
          '<meter max="100" value="' +
          v +
          '"></meter>' +
          v +
          "</section>",
      )
      .join("");
  }
  panel(
    "City budget",
    '<div id="numbers"></div><label>Tax rate <b id="rate"></b><input id="tax" type="range" min="0" max="20" value="' +
      c.tax +
      '"></label><h3>Demand</h3><div id="demand"></div><p>Accounts settle in December. High taxes slow growth. Each district needs homes and jobs on connected roads.</p>',
  );
  $("#tax").oninput = (e) => {
    c = { ...c, tax: +(e.target as HTMLInputElement).value };
    s = analyse(c);
    update();
    bar();
  };
  $("#tax").onchange = () => save();
  update();
});
function files() {
  panel(
    "Riverward",
    '<small id="build"></small><p id="seed"></p>' +
      '<label class="precision"><input id="autoZoom" type="checkbox">Auto-zoom when building</label>' +
      btn("new", "New city") +
      btn("guide", "How to play") +
      '<h3>Saved cities</h3><div id="slots"></div><p>Device storage can be cleared. Export a backup before changing devices.</p>' +
      btn("export", "Export JSON") +
      '<label class="file">Import JSON<input id="import" type="file" accept=".json,application/json"></label><p id="error" role="alert"></p>',
  );
  $("#build").textContent =
    "v" +
    import.meta.env.VITE_VERSION +
    " · Build " +
    import.meta.env.VITE_BUILD;
  const toggle = document.querySelector<HTMLInputElement>("#autoZoom")!;
  toggle.checked = autoZoom;
  toggle.onchange = () => {
    autoZoom = toggle.checked;
    updateZoom();
    try {
      localStorage.setItem(preference, autoZoom ? "on" : "off");
    } catch {
      $("#error").textContent = "Zoom preference applies to this session only.";
    }
  };
  $("#seed").textContent = "Map seed · " + c.seed;
  const list = $("#slots");
  for (const key of ["auto", "1", "2", "3"]) {
    const row = document.createElement("section");
    list.append(row);
    async function display() {
      const raw = await slot(key).catch(() => undefined);
      row.replaceChildren();
      const label = document.createElement("span");
      row.append(label);
      label.textContent = key === "auto" ? "Autosave" : "Slot " + key;
      function action(t: string, fn: () => void) {
        const b = document.createElement("button");
        b.textContent = t;
        b.onclick = fn;
        row.append(b);
      }
      if (raw)
        try {
          const data = decode(raw);
          label.textContent += " · " + data.name + " · " + date(data.month);
          action("Load", () => {
            load(data);
            save();
          });
        } catch {
          label.textContent += " · Invalid";
        }
      if (key !== "auto")
        action("Save", async () => {
          if (raw && !confirm("Replace slot " + key + "?")) return;
          if (await save(key)) display();
          else $("#error").textContent = "Could not save";
        });
    }
    display();
  }
  click("export", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([encode(c)], { type: "application/json" }),
    );
    a.download = "Riverward-" + c.month + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  $("#import").onchange = async (e) => {
    try {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      if (f.size > 1000000) throw Error();
      const next = decode(await f.text());
      if (confirm("Replace current city with " + next.name + "?")) {
        load(next);
        save();
      }
    } catch {
      $("#error").textContent = "Invalid or unsupported save file.";
    }
  };
  click("guide", () =>
    panel(
      "How to play",
      "<p>Drag in Inspect to explore. Pinch or use two fingers to move with a tool selected. Tap a tile to inspect it. Construction zooms in automatically. Adjust the zoom with a pinch or the zoom buttons. Confirm or cancel to return to your previous scale. You can switch off auto-zoom in the menu.</p><p>Start with a coal plant. Drag a road and place 3×3 housing and industry against its edges. Run a power line from the plant to the blocks. Developed buildings pass power onwards.</p><p>Confirm each purchase, then press ▶. Add shops once residents arrive. Red marks mean missing power or road access. Check the chart for demand and tax. Aim for a green annual balance.</p>",
    ),
  );
  click("new", () => {
    panel(
      "New city",
      '<form><label>City name<input required maxlength="24" name="town" value="Rivermere"></label><label>Map seed<input required maxlength="64" name="seed" value="' +
        Math.floor(Math.random() * 1e7) +
        '"></label><label>Starting treasury (£)<input type="number" name="cash" required min="0" max="999999" value="12000"></label><p>This replaces your autosave. Keep a manual save to return to this city.</p><button>Start city</button></form>',
    );
    $("form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target as HTMLFormElement);
      load(
        city(
          String(f.get("seed")).trim() || "River",
          String(f.get("town")).trim() || "Town",
          Number(f.get("cash")),
        ),
      );
      save();
      notice("Start with a coal plant and a road");
    };
  });
}
click("menu", files);
gestures(
  canvas,
  cam,
  draw,
  () => mode !== "Inspect",
  (a, b) => {
    if (mode === "Inspect") focus = index(b) >= 0 ? index(b) : undefined;
    else {
      cmd = { tool: mode, a, b };
      plan = preview(c, map, cmd);
    }
    bar();
  },
  clear,
);
window.onkeydown = (e) => {
  if (e.key === "Escape" && !dialog.open) select("Inspect");
};
document.onvisibilitychange = () => {
  last = performance.now();
  if (document.hidden) save();
};
window.onpagehide = () => save();
setInterval(() => {
  const now = performance.now();
  if (
    !playing ||
    mode !== "Inspect" ||
    dialog.open ||
    document.hidden ||
    !document.hasFocus() ||
    now - last > 4000
  ) {
    last = now;
    return;
  }
  if (now - last >= 1600 / speed) {
    last = now;
    c = tick(c, s);
    s = analyse(c);
    bar();
    if (c.month % 6 === 0) save();
  }
}, 50);
resize();
centre();
bar();
new ResizeObserver(resize).observe(canvas);
const initial = c;
slot("auto")
  .then((raw) => {
    if (raw && c === initial && !playing && !cmd) load(decode(raw));
  })
  .catch(() => notice("Autosave unavailable. Check saved cities."));
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch(() => notice("Offline reload unavailable"));
}
