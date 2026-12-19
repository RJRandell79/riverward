import { coalPlumes, outlets, emissionPainter } from "./emissions";
import { trafficGallery } from "./traffic-gallery";
import { vehicleGallery } from "./vehicle-gallery";
import {
  active,
  animate,
  budgets,
  cycle,
  detailBudget,
  frameAt,
  motionPreference,
  phase,
  visible,
  type Playback,
} from "../animation/activity";
import {
  industrialSiteEffects,
  industryNotes,
} from "../animation/effects/industry";
import { machinery } from "./industrial-activity";
import { vehiclePainter } from "./vehicle";
import fleet from "/vehicles.png?url";
import {
  industrialFamilies,
  industrialKey,
  drawRoad,
  preload,
  sprite,
} from "./atlas";
import { sample } from "./landscape";
import { waterLayers } from "./water";

export async function animationGallery() {
  if (new URLSearchParams(location.search).has("traffic"))
    return trafficGallery();
  if (new URLSearchParams(location.search).has("vehicles"))
    return vehicleGallery();
  document.title = "Riverward · Animation gallery";
  document.body.className = "gallery";
  document.body.innerHTML = `<div class="study activity">
  <a href="${location.pathname}">← Riverward</a>
  <h1>Animation gallery</h1>
  <p role="status">Loading artwork…</p>
  <div id="review" hidden>
  <div class="terrain-controls">
    <label>Study <select id="scene"><option value="industry">Industry</option><option value="plant">Coal plant</option><option value="road" selected>Left-hand lanes</option><option value="water">Surface frames</option><option value="coal">Emitter positions</option></select></label>
    <label>Tile size <select id="scale"><option>10</option><option>19</option><option>26</option><option>64</option><option selected>80</option></select> px</label>
  </div>
  <div class="terrain-controls" id="works" hidden>
    <label>Family <select id="family">${industrialFamilies.map((name, i) => `<option value="${i}" ${i === 3 ? "selected" : ""}>${name}</option>`).join("")}</select></label>
    <label>Stage <select id="level"><option>1</option><option>2</option><option selected>3</option></select></label>
    <label>Variant <select id="variant"><option value="0">A</option><option value="1">B</option></select></label>
  </div>
  <div class="window"><div id="stage"><canvas aria-hidden="true"></canvas><canvas aria-label="Animation study" aria-describedby="note"></canvas></div></div>
  <div class="terrain-controls">
    <button id="play">Play</button>
    <label>Speed <select id="speed"><option value="1">1×</option><option value="4">4×</option></select></label>
    <label>Motion <select id="motion"><option>Full</option><option>Reduced</option><option>Off</option></select></label>
    <label><input type="checkbox" id="grid">Grid</label>
  </div>
  <div class="terrain-controls" id="sources" hidden>
    <label><input type="checkbox" id="steam" checked>Cooling towers</label>
    <label><input type="checkbox" id="smoke" checked>Chimney</label>
  </div>
  <p id="note"></p><p id="stats"></p>
  <p>Isolated preview. These controls leave your city and preferences untouched.</p>
  </div>
  <a class="motion-link" href="?animation&industry">Industrial activity →</a><br>
  <a class="motion-link" href="?animation&coal">Coal plant · Steam and smoke →</a><br>
  <a class="motion-link" href="?animation&traffic">Watch traffic and signals →</a><br>
  <a class="fleet-link" href="?animation&vehicles">Review vehicle artwork →</a>
  <p>Stage E2 · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p>
  </div>`;
  const get = (id: string) => document.getElementById(id)!;
  const select = (id: string) => get(id) as HTMLSelectElement;
  const status = document.querySelector<HTMLElement>("[role=status]")!;
  if (!(await preload())) {
    status.textContent =
      "An atlas could not be loaded. Reconnect and reload the gallery.";
    return;
  }
  status.remove();
  get("review").hidden = false;
  let delivery: ReturnType<typeof vehiclePainter> | undefined;
  const truck = new Image();
  truck.src = fleet;
  truck
    .decode()
    .then(() => {
      delivery = vehiclePainter(truck);
      loop.sync();
    })
    .catch(() => console.warn("Delivery vehicle unavailable"));
  let site: ReturnType<typeof industrialSiteEffects> | undefined;
  if (new URLSearchParams(location.search).has("industry"))
    select("scene").value = "industry";
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = select("motion");
  const state: Playback = {
    motion: motionPreference(null, media.matches),
    playing: !media.matches,
    hidden: document.hidden,
    blocked: false,
    speed: 1,
  };
  motion.value = state.motion;
  const [base, overlay] = Array.from(document.querySelectorAll("canvas"));
  const bg = base.getContext("2d")!,
    g = overlay.getContext("2d")!;
  const stage = get("stage"),
    pane = stage.parentElement!;
  const seed = "Alderwick";
  const points = Array.from({ length: 35 }, (_, i) => ({
    x: i % 7,
    y: Math.floor(i / 7),
    turf: sample(seed, i, "Grass"),
    bed: waterLayers(seed, i, 0, 0)[0],
    offset: phase(seed, i, "surface"),
  }));
  const water = [...points].sort(
    (a, b) =>
      phase(seed, a.x + 7 * a.y, "density") -
      phase(seed, b.x + 7 * b.y, "density"),
  );
  const ripples = ["ripple-0", "ripple-1", "ripple-2", "ripple-3"];
  const plumes = coalPlumes(seed, 17);
  let drawPlume: ReturnType<typeof emissionPainter> | undefined;
  const steam = get("steam") as HTMLInputElement,
    smoke = get("smoke") as HTMLInputElement;
  if (new URLSearchParams(location.search).has("coal"))
    select("scene").value = "plant";
  const anchors = outlets.map(([x, y], i) => ({
    x: 2 + x / 64,
    y: 1 + y / 64,
    offset: phase(seed, 17, "outlet", i),
  }));
  const lanes = [0, 1, 2, 3].map((i) => ({
    east: i % 2 === 0,
    offset: (i >> 1) / 2 + phase(seed, i % 2, "lane"),
  }));
  const view = { left: 0, top: 0, right: 7, bottom: 5 };
  let zoom = 80,
    pixels = 80,
    scene = "road";
  const edge = (x: number) => Math.round(x * pixels);
  function bounds() {
    view.left = pane.scrollLeft / zoom;
    view.right = view.left + pane.clientWidth / zoom;
  }
  function layout() {
    scene = select("scene").value;
    get("works").hidden = scene !== "industry";
    site =
      scene === "industry"
        ? industrialSiteEffects(
            seed,
            17,
            +select("family").value,
            +select("level").value,
            +select("variant").value,
          )
        : undefined;
    get("sources").hidden = scene !== "plant";
    zoom = Number(select("scale").value);
    pixels = zoom * Math.min(devicePixelRatio, 3);
    stage.style.width = 7 * zoom + "px";
    stage.style.height = 5 * zoom + "px";
    for (const c of [base, overlay]) {
      c.width = edge(7);
      c.height = edge(5);
    }
    pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
    bounds();
    for (const p of points) {
      sprite(bg, scene === "water" ? p.bed : p.turf, p.x, p.y, edge, edge);
      if (
        scene === "plant" &&
        p.y < 4 &&
        (p.x < 2 || p.x > 4) &&
        p.x + p.y !== 4
      )
        sprite(bg, sample(seed, p.y * 7 + p.x, "Forest"), p.x, p.y, edge, edge);
      if (
        (scene === "road" && p.y === 2) ||
        ((scene === "plant" || site) && p.y === 4)
      )
        drawRoad(bg, 10, zoom, p.x, p.y, edge, edge);
    }
    if (site)
      sprite(
        bg,
        industrialKey(site.stage, site.family, site.variant),
        3,
        2,
        edge,
        edge,
      );
    if (scene === "coal" || scene === "plant")
      sprite(bg, "coal", 3, 2, edge, edge);
    if ((get("grid") as HTMLInputElement).checked) {
      bg.fillStyle = "#10222b70";
      for (let i = 1; i < 7; i++) bg.fillRect(edge(i), 0, 1, base.height);
      for (let i = 1; i < 5; i++) bg.fillRect(0, edge(i), base.width, 1);
    }
    get("note").textContent = site
      ? industryNotes[site.family]
      : scene === "plant"
        ? "Compare the two steam plumes with the narrower grey smoke. Toggle each source group or select Off to inspect the original sprite."
        : scene === "road"
          ? "Gold travels east on the upper lane. Cream travels west on the lower lane. Swipe across the map at larger scales."
          : scene === "coal"
            ? "Pulses mark the two proposed tower outlets and the registered chimney. Check alignment at 80 px."
            : "Existing ripple sprites cycle at different phases. This tests frame playback before the water artwork review.";
  }
  let frames = 0,
    start = 0;
  function paint(ms: number) {
    g.clearRect(0, 0, overlay.width, overlay.height);
    const limits = budgets[state.motion];
    let count = 0;
    if (scene === "road" && limits.vehicles) {
      const n = state.motion === "Full" ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const p = lanes[i],
          t = cycle(ms, 5400, p.offset);
        const x = 7 * (p.east ? t : 1 - t),
          y = p.east ? 2.375 : 2.625;
        if (!visible(x, y, 0.1, view)) continue;
        const size = Math.max(1.25, zoom * 0.067) / zoom;
        g.fillStyle = p.east ? "#ffcc63" : "#fff3d3";
        g.fillRect(
          edge(x - size),
          edge(y - size / 2),
          edge(size * 2),
          edge(size),
        );
        count++;
      }
    } else if (site && limits.particles) {
      count += machinery(g, site, ms, state.motion, zoom, pixels, 2, 1);
      if (site.family === 0 && delivery) {
        // The gallery road has no network. Show a sample left-hand delivery pass.
        const t = cycle(ms, 12000 - site.stage * 1800, 0.36);
        if (t < 0.8) {
          delivery(
            g,
            (t * 10 - 0.5) * pixels,
            4.375 * pixels,
            site.stage === 3 ? 6 : 5,
            1,
            90,
            pixels / 64,
          );
          count++;
        }
      }
      let left = detailBudget(limits.particles, zoom);
      for (const vent of site.vents) {
        const smoke = vent.source.kind === "smoke";
        if (!smoke && zoom < 20) continue;
        const t = cycle(
          ms,
          vent.duration * (site.family === 4 ? 3.6 : 2.6),
          vent.particles[0].offset,
        );
        const opacity = smoke
          ? 0.85
          : Math.max(0, Math.sin(t * Math.PI * 2)) ** 2 *
            (site.family === 1 ? 0.38 : 0.75);
        if (opacity < 0.04) continue;
        drawPlume ??= emissionPainter();
        const n = drawPlume(
          g,
          vent,
          ms,
          state.motion,
          zoom,
          pixels,
          2,
          1,
          view,
          Math.min(left, smoke ? 14 : 7),
          opacity,
        );
        count += n;
        left -= n;
      }
    } else if (scene === "plant" && limits.particles) {
      drawPlume ??= emissionPainter();
      for (const source of plumes) {
        if (source.source.kind === "smoke" ? !smoke.checked : !steam.checked)
          continue;
        count += drawPlume(
          g,
          source,
          ms,
          state.motion,
          zoom,
          pixels,
          2,
          1,
          view,
          limits.particles - count,
        );
      }
    } else if (scene === "coal" && limits.particles) {
      g.strokeStyle = "#fff3d3";
      g.lineWidth = Math.max(1, pixels / 48);
      for (const a of anchors) {
        if (!visible(a.x, a.y, 0.16, view)) continue;
        g.beginPath();
        g.arc(
          edge(a.x),
          edge(a.y),
          edge(0.08 + 0.06 * cycle(ms, 2400, a.offset)),
          0,
          Math.PI * 2,
        );
        g.stroke();
        count++;
      }
    } else if (scene === "water") {
      const limit = detailBudget(Math.min(limits.ripples, 24), zoom);
      for (let i = 0; i < limit; i++) {
        const p = water[i];
        if (!visible(p.x + 0.5, p.y + 0.5, 0.5, view)) continue;
        sprite(g, frameAt(ripples, ms, 6400, p.offset), p.x, p.y, edge, edge);
        count++;
      }
    }
    const now = performance.now();
    if (!start || now - start >= 1000 || !active(state)) {
      const rate = active(state)
        ? start
          ? Math.round((frames * 1000) / (now - start)) + " fps"
          : "Running"
        : "Stopped";
      get("stats").textContent =
        rate +
        " · " +
        count +
        " visible · " +
        (ms / 1000).toFixed(1) +
        " s visual time";
      start = now;
      frames = 0;
    } else frames++;
  }
  layout();
  const loop = animate(state, paint);
  function sync() {
    get("play").textContent =
      state.playing && state.motion !== "Off" ? "Pause" : "Play";
    (get("play") as HTMLButtonElement).disabled = state.motion === "Off";
    frames = start = 0;
    loop.sync();
  }
  get("play").onclick = () => {
    state.playing = !state.playing;
    sync();
  };
  let explicit = false;
  motion.onchange = () => {
    explicit = true;
    state.motion = motionPreference(motion.value, media.matches);
    sync();
  };
  media.onchange = () => {
    if (explicit) return;
    state.motion = motionPreference(null, media.matches);
    if (media.matches) state.playing = false;
    motion.value = state.motion;
    sync();
  };
  select("speed").onchange = () => {
    state.speed = Number(select("speed").value);
    sync();
  };
  steam.onchange = smoke.onchange = sync;
  for (const id of ["scale", "scene", "grid", "family", "level", "variant"])
    get(id).onchange = () => {
      layout();
      sync();
    };
  pane.onscroll = () => {
    bounds();
    if (!active(state)) sync();
  };
  window.onresize = () => {
    layout();
    sync();
  };
  sync();
}
