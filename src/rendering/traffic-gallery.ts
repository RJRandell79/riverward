import url from "/vehicles.png?url";
import { N } from "../core/grid";
import {
  animate,
  motionPreference,
  visible,
  type Playback,
} from "../animation/activity";
import { Traffic } from "../animation/traffic/traffic";
import { junction, type Light } from "../animation/traffic/lanes";
import {
  drawRoad,
  sprite,
  preload,
  commercialKey,
  industrialKey,
  key,
} from "./atlas";
import { roadDetail, signalLenses } from "./roads";
import { vehiclePainter } from "./vehicle";
import { sample } from "./landscape";
import { middle, plots, study } from "./traffic-study";

export async function trafficGallery() {
  document.title = "Riverward · Traffic and signals";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study activity streets">
 <a href="?animation">← Animation gallery</a>
 <h1>Traffic and signals</h1>
 <p>Station Road · Stage D · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p>
 <p role="status">Loading the district…</p>
 <div hidden id="traffic">
 <div class="terrain-controls">
 <button id="play">Pause</button>
 <label>Speed <select id="speed"><option value="1">1×</option><option value="4">4×</option></select></label>
 <label>Tile <select id="scale"><option>10</option><option>19</option><option>26</option><option selected>32</option><option>48</option><option>64</option><option>80</option></select> px</label>
 </div>
 <div id="viewport"><div id="stage"><canvas aria-hidden="true"></canvas><canvas aria-label="Vehicles on a grid of streets with four T-junctions and a central crossroads"></canvas></div></div>
 <div class="signal-panel"><b>Central lights</b><span id="ns"></span><span id="ew"></span></div>
 <p id="stats"></p>
 <div class="terrain-controls">
 <label>District <select id="density"><option value="1">Quiet</option><option value="2">Growing</option><option value="3" selected>Busy</option></select></label>
 <label>Motion <select id="motion"><option>Full</option><option>Reduced</option><option>Off</option></select></label>
 <label><input type="checkbox" id="closure">Close the road east of the crossroads</label>
 </div>
 <p>Choose 80 px to see the signal heads. Swipe to follow a vehicle. Try closing and reopening the road while traffic is moving.</p>
 <p>This isolated district assumes power at all four buildings. Changes here leave your city untouched.</p>
 </div></div>`;
  const get = (id: string) => document.getElementById(id)!;
  const select = (id: string) => get(id) as HTMLSelectElement;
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
    status.textContent = "Artwork unavailable. Reconnect and reload.";
    return;
  }
  status.remove();
  get("traffic").hidden = false;
  const vehicle = vehiclePainter(image);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const state: Playback = {
    motion: motionPreference(null, media.matches),
    playing: !media.matches,
    hidden: document.hidden,
    blocked: false,
    speed: 1,
  };
  select("motion").value = state.motion;
  const world = new Traffic();
  const [base, overlay] = Array.from(document.querySelectorAll("canvas"));
  const bg = base.getContext("2d")!,
    g = overlay.getContext("2d")!;
  const pane = get("viewport"),
    stage = get("stage");
  const closure = get("closure") as HTMLInputElement;
  const reviewTurn = new URLSearchParams(location.search).has("closed");
  if (reviewTurn) {
    closure.checked = true;
    select("scale").value = "80";
  }
  const signals: number[] = [];
  const view = { left: 0, top: 0, right: 11, bottom: 9 };
  let z = 32,
    pixel = 32,
    previous = 0,
    lastReport = -1000;
  const edge = (v: number) => Math.round(v * pixel);
  function bounds() {
    view.left = pane.scrollLeft / z;
    view.right = view.left + pane.clientWidth / z;
    view.top = pane.scrollTop / z;
    view.bottom = view.top + pane.clientHeight / z;
  }
  function layout() {
    z = Number(select("scale").value);
    pixel = z * Math.min(3, devicePixelRatio);
    const level = Number(select("density").value);
    const { c, s } = study(level, closure.checked);
    world.sync(c, s, state.motion);
    stage.style.width = 11 * z + "px";
    stage.style.height = 9 * z + "px";
    for (const canvas of [base, overlay]) {
      canvas.width = edge(11);
      canvas.height = edge(9);
    }
    pane.scrollLeft =
      (pane.scrollWidth - pane.clientWidth) / 2 + (reviewTurn ? 2 * z : 0);
    pane.scrollTop = (pane.scrollHeight - pane.clientHeight) / 2;
    bounds();
    signals.length = 0;
    const tile = (id: string, x: number, y: number) =>
      sprite(bg, id, x, y, edge, edge);
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 11; x++) {
        const id = x + y * N,
          m = world.masks[id];
        tile(sample(c.seed, id, "Grass"), x, y);
        if (junction(m)) {
          signals.push(id);
          tile("road-" + m, x, y);
          const detail = roadDetail(m, z, x, y);
          if (detail) tile(detail, x, y);
        } else if (s.roads.has(id))
          drawRoad(bg, m, z, x, y, edge, edge, id === middle - 1);
        else if (x === 4)
          tile(
            y === 3
              ? "line-4"
              : y === 5
                ? "line-1"
                : sample(c.seed, id, "Forest"),
            x,
            y,
          );
        else if (x === 6 && y !== 4) tile(sample(c.seed, id, "Forest"), x, y);
      }
    for (const [x, y, kind] of plots) {
      if (kind === "Industry") tile(industrialKey(level, 0, 0), x, y);
      else if (kind === "Shops") tile(commercialKey(level, 2, 1), x, y);
      else if (level === 1 || y === 2) {
        for (let j = 0; j < 9; j++)
          tile(
            j === 4 ? "marker" : key(1, y === 2 ? 2 : 1, j % 4),
            x + (j % 3) - 1,
            y + Math.floor(j / 3) - 1,
          );
      } else tile(key(level, 1, 1), x, y);
    }
  }
  const lenses = new Map<string, string[]>();
  const label: Record<Light, string> = {
    green: "Green",
    red: "Red",
    amber: "Amber",
    redAmber: "Red + amber",
  };
  function paint(ms: number) {
    world.advance(ms - previous);
    previous = ms;
    g.clearRect(
      edge(view.left) - 1,
      edge(view.top) - 1,
      edge(view.right - view.left) + 2,
      edge(view.bottom - view.top) + 2,
    );
    let waiting = 0;
    const off = state.motion === "Off";
    for (const id of signals) {
      const x = id % N,
        y = Math.floor(id / N);
      const ns = off ? "green" : world.signal(id, 0),
        ew = off ? "red" : world.signal(id, 1);
      if (id === middle) {
        for (const [name, axis, colour] of [
          ["ns", "N–S", ns],
          ["ew", "E–W", ew],
        ] as const) {
          const el = get(name);
          if (el.dataset.light !== colour) {
            el.dataset.light = colour;
            el.textContent = axis + " " + label[colour];
          }
        }
      }
      if (z < 80 || !visible(x + 0.5, y + 0.5, 0.5, view)) continue;
      const m = world.masks[id],
        k = m + ns + ew;
      if (!lenses.has(k)) lenses.set(k, signalLenses(m, ns, ew));
      for (const lens of lenses.get(k)!) sprite(g, lens, x, y, edge, edge);
    }
    for (const car of world.cars) {
      if (car.wait > 0.15) waiting++;
      if (!visible(car.x / 64, car.y / 64, 0.32, view)) continue;
      g.globalAlpha = Math.min(
        1,
        car.age * 3,
        car.out < 0 ? (car.length - car.distance) / 18 : 1,
      );
      vehicle(
        g,
        (car.x * pixel) / 64,
        (car.y * pixel) / 64,
        car.row,
        car.color,
        car.angle,
        pixel / 64,
      );
    }
    g.globalAlpha = 1;
    sprite(g, "span-5", 4, 4, edge, edge);
    if (ms - lastReport >= 300 || !state.playing) {
      get("stats").textContent =
        world.cars.length +
        " vehicles · " +
        waiting +
        " waiting across the district";
      lastReport = ms;
    }
  }
  layout();
  const loop = animate(state, paint);
  function sync() {
    get("play").textContent =
      state.playing && state.motion !== "Off" ? "Pause" : "Play";
    (get("play") as HTMLButtonElement).disabled = state.motion === "Off";
    lastReport = -1000;
    loop.sync();
  }
  function refresh() {
    layout();
    sync();
  }
  get("play").onclick = () => {
    state.playing = !state.playing;
    sync();
  };
  select("speed").onchange = () => {
    state.speed = Number(select("speed").value);
    sync();
  };
  let explicit = false;
  select("motion").onchange = () => {
    explicit = true;
    state.motion = motionPreference(select("motion").value, media.matches);
    refresh();
  };
  media.onchange = () => {
    if (explicit) return;
    state.motion = motionPreference(null, media.matches);
    select("motion").value = state.motion;
    if (media.matches) state.playing = false;
    refresh();
  };
  for (const id of ["scale", "density", "closure"]) get(id).onchange = refresh;
  pane.onscroll = () => {
    bounds();
    if (!state.playing || state.motion === "Off") sync();
  };
  window.onresize = refresh;
  sync();
}
