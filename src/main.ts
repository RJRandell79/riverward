import "./style.css";
import { BuildZoom, Camera, gestures, MAX_ZOOM } from "./camera";
import { city, terrain, type City } from "./core/world";
import { ConstructionHistory, preview, type Command } from "./core/commands";
import { price } from "./core/config";
import { index } from "./core/grid";
import { analyse, tick } from "./core/simulation";
import { encode, decode } from "./core/save";
import { stresswick } from "./stresswick";
import { starter } from "./core/starter";
import {
  zones,
  zoneNames,
  demandBar,
  icon,
  svg,
  inspect,
  legend,
  options,
  money,
} from "./ui";
import { render, type Mode, type Layer } from "./render";
import { slot } from "./storage";
import { preload } from "./rendering/atlas";
import { gallery } from "./rendering/gallery";
import { terrainGallery } from "./rendering/terrain-gallery";
import { animationGallery } from "./rendering/animation-gallery";
import { CityActivity } from "./rendering/city-activity";
import { motionPreference, preferenceKey, type Playback } from "./animation/activity";
if (new URLSearchParams(location.search).has("animation")) animationGallery();
else if (new URLSearchParams(location.search).has("terrain")) terrainGallery();
else if (new URLSearchParams(location.search).has("sprites")) gallery();
else startGame();
function startGame() {
  const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
  const canvas = document.querySelector("canvas")!,
    dialog = document.querySelector("dialog")!,
    cam = new Camera();
  const buildZoom = new BuildZoom(cam);
  const preference = "riverward.autoZoom";
  let autoZoom = true;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let savedMotion: string | null = null;
  try {
    savedMotion = localStorage.getItem(preferenceKey);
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
  const layers = svg(
    "M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17",
  );
  const undoIcon = svg("M4 10H15A6 6 0 0 1 15 22H11 M10 4L4 10L10 16");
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
  $("header").innerHTML = `
<section id="top">
${btn("menu", "City menu", svg("M3 5H21M3 12H21M3 19H21"))}
<strong id="name"></strong>
<div id="clock"><b id="date"></b><small id="state"></small></div>
${btn("pause", "Play", "")}${btn("speed", "Simulation speed", "1×")}
</section>
<section id="stats">
<button id="info" title="City budget"><span><small>Treasury</small><b id="cash"></b><small id="net"></small></span>
<span><small>Population</small><b id="pop"></b></span></button>
<button id="rci" title="Zone demand"><small>Demand</small><span id="bars" aria-hidden="true"></span></button>
</section>`;
  $("main").insertAdjacentHTML(
    "beforeend",
    `
<aside>${btn("layers", "Map layers", layers + '<span id="layer"></span>')}${btn("normal", "Return to normal map", svg("M6 6l12 12M18 6 6 18"))}</aside>
<div id="legend"></div>
<div id="zoom">${btn("plus", "Zoom in", "+")}${btn("minus", "Zoom out", "−")}</div>
<div id="notice" role="status"></div>`,
  );
  $("footer").innerHTML = `
<div id="plan" role="region" aria-label="Selection" hidden>
<div id="text" role="status" aria-atomic="true"></div>
${btn("cancel", "Cancel")}${btn("confirm", "Confirm")}
</div><div id="tools" role="group" aria-label="City tools"></div>`;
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
    ...zones.map((k) => zoneNames[k]),
    "Road",
    "Power line",
    "Coal plant",
    "Bulldoze",
  ];
  for (const [j, m] of modes.entries()) {
    const b = document.createElement("button");
    b.id = m;
    b.textContent = labels[j];
    b.insertAdjacentHTML("afterbegin", icon(m));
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
  const date = (v: number) =>
    "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[v % 12] +
    " " +
    (2000 + Math.floor(v / 12));
  let startup = document.getElementById("startup");
  let frame = 0,
    timer = 0,
    last = 0;
  const activity = new CityActivity(canvas);
  const playback: Playback = { playing, speed, hidden: false, blocked: false, motion: "Off" };
  let dirty = true;
  function draw() {
    dirty = true;
    schedule();
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paintFrame);
  }
  function paintFrame(now: number) {
    frame = 0;
    const mapChanged = dirty;
    dirty = false;
    const show = mode === "Inspect" && layer === "Map";
    playback.playing = playing;
    playback.speed = speed;
    playback.hidden = document.hidden;
    playback.blocked = !show || dialog.open || !document.hasFocus();
    playback.motion = motionPreference(savedMotion, reduced.matches);
    if (mapChanged) {
      if (buildZoom.step(now)) draw();
      const overlay = activity.prepare(c, s, cam, playback, show, focus);
      render(canvas, cam, c, map, s, layer, plan, focus, mode !== "Inspect", overlay);
      if (startup) {
        startup.remove();
        startup = null;
      }
      $("#plus").toggleAttribute("disabled", cam.z >= MAX_ZOOM);
    }
    if (activity.frame(now, playback, mapChanged)) schedule();
  }
  reduced.addEventListener("change", draw);
  window.addEventListener("blur", () => activity.suspend());
  window.addEventListener("focus", draw);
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
  function notice(
    msg: string,
    tone: "info" | "success" | "warning" | "error" = "info",
  ) {
    const el = $("#notice");
    el.dataset.tone = tone;
    el.textContent = msg;
    clearTimeout(timer);
    timer = window.setTimeout(
      () => (el.textContent = ""),
      tone === "error" ? 6000 : 3400,
    );
  }
  function bar() {
    $("#name").textContent = c.name;
    $("#name").title = c.name;
    $("#date").textContent = date(c.month);
    $("#state").textContent =
      mode !== "Inspect" ? "Build pause" : playing ? "Running" : "Paused";
    $("#pop").textContent = s.pop.toLocaleString("en-GB");
    $("#cash").textContent = money(c.cash);
    $("#info").ariaLabel =
      `Budget. Treasury ${money(c.cash)}, estimated annual balance ${money(s.net)}, population ${s.pop}`;
    $("#net").textContent =
      "Est. " + (s.net >= 0 ? "+" : "−") + money(Math.abs(s.net)) + "/yr";
    $("#net").className = s.net >= 0 ? "good" : "low";
    const summary = zones
      .map((k) => zoneNames[k] + " " + s.demand[k])
      .join(", ");
    if ($("#rci").ariaLabel !== "Demand. " + summary) {
      $("#rci").ariaLabel = "Demand. " + summary;
      $("#bars").innerHTML = zones
        .map((k) => {
          const letter = zoneNames[k][0];
          return `<span class="${letter}">${demandBar(s.demand[k])}${letter}</span>`;
        })
        .join("");
    }
    const building = mode !== "Inspect";
    const label = building ? "Paused" : playing ? "Pause" : "Play";
    $("#pause").innerHTML =
      svg(building || playing ? "M8 5V19M16 5V19" : "M7 4L19 12L7 20Z") +
      "<span>" +
      label +
      "</span>";
    $("#pause").ariaLabel = $("#pause").title = label;
    $("#speed").innerHTML = "<b>" + speed + "×</b><span>Speed</span>";
    $("#speed").ariaLabel = "Simulation speed " + speed + "×";
    $("#pause").toggleAttribute("disabled", mode !== "Inspect");
    if (mode !== "Inspect")
      $("#pause").ariaLabel = $("#pause").title = "Paused for construction";
    $("#layer").textContent = layer === "Map" ? "" : layer;
    $("#layers").ariaLabel = "Map layers, current " + layer;
    $("#normal").hidden = layer === "Map";
    $("#legend").innerHTML = legend(layer);
    $("#undo").toggleAttribute("disabled", !history.length);
    for (const k of modes)
      $("#" + k).setAttribute("aria-pressed", String(k === mode));
    contextPanel();
  }
  function contextPanel() {
    $("#plan").hidden = mode === "Inspect" && focus === undefined;
    $("#plan").className = mode === "Inspect" ? "sheet" : "purchase";
    $("#cancel").textContent =
      $("#cancel").ariaLabel =
      $("#cancel").title =
        mode === "Inspect" ? "Close" : "Cancel";
    $("#confirm").hidden = !cmd;
    $("#confirm").toggleAttribute("disabled", !plan || !!plan.error);
    const text = $("#text");
    text.className = plan?.error ? "low" : "";
    if (mode !== "Inspect") {
      const line = mode === "Road" || mode === "Line";
      const label = labels[modes.indexOf(mode)];
      const action = mode === "Clear" ? "Clear" : "Build";
      if (plan) {
        const n = plan.changes.size;
        const count =
          line && !plan.error
            ? n + " new tile" + (n === 1 ? "" : "s")
            : plan.tiles.length +
              " tile" +
              (plan.tiles.length === 1 ? "" : "s");
        const status = plan.error || "Ready";
        const details = `<strong>${label} · ${count}</strong> · ${status}<div>Cost ${money(plan.cost)}${!plan.error || plan.error === "Insufficient funds" ? " · After " + money(c.cash - plan.cost) : ""}</div>`;
        if (details !== text.dataset.preview) {
          text.innerHTML = details;
          text.dataset.preview = details;
        }
        $("#confirm").textContent =
          $("#confirm").ariaLabel =
          $("#confirm").title =
            plan.error ? "Unavailable" : action + " " + money(plan.cost);
      } else {
        text.innerHTML = `<strong>${label} · ${money(price[mode])}${line ? "/tile" : ""}</strong><div>${line ? "Drag a path" : mode === "Clear" ? "Tap to preview removal" : "Tap centre of 3×3"}</div>`;
      }
    } else if (focus !== undefined) {
      text.innerHTML = inspect(c, s, map[focus], focus);
    } else text.textContent = "";
    draw();
  }
  function clear() {
    plan = cmd = focus = undefined;
    delete $("#text").dataset.preview;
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
  function save(key = "auto", insertOnly = false) {
    return slot(key, encode(c), insertOnly).catch(() => {
      notice("Storage unavailable. Export a backup.", "error");
      return undefined;
    });
  }
  function load(next: City) {
    activity.reset();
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
    $("#" + id).onclick = () => {
      if (!canvas.dataset.active) fn();
    };
  }
  function dismiss() {
    if (canvas.dataset.active) return;
    if (mode !== "Inspect") notice("Construction cancelled · No charge");
    select("Inspect");
    $("#Inspect").focus({ preventScroll: true });
  }
  click("cancel", dismiss);
  click("confirm", () => {
    if (!cmd || !plan || plan.error || canvas.dataset.active) return;
    const next = history.apply(c, map, cmd);
    if (next === c) return;
    notice(
      (mode === "Clear" ? "Cleared" : "Built") + " · Spent " + money(plan.cost),
      "success",
    );
    c = next;
    refresh();
    $("#Inspect").focus({ preventScroll: true });
    save();
  });
  click("pause", () => {
    playing = !playing;
    notice(playing ? "Running at " + speed + "×" : "Simulation paused");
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
      "<section>" +
      (dialog.open ? btn("back", "Back to menu", svg("M15 5l-7 7 7 7")) : "") +
      "<h2 id=heading>" +
      title +
      "</h2>" +
      btn("close", "Close", "✕") +
      "</section>" +
      html;
    if ($("#back"))
      click("back", () => {
        dialog.close();
        files();
      });
    click("close", () => dialog.close());
    dialog.setAttribute("aria-labelledby", "heading");
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("#close").focus();
  }
  dialog.onclose = () => { last = performance.now(); draw(); };
  click("undo", () => {
    if (canvas.dataset.active) return;
    const prev = history.previous;
    if (!prev) return;
    function undo() {
      c = history.undo(c);
      notice(
        "Construction undone · " + money(c.cash) + " remaining",
        "success",
      );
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
  function choose(k: Layer) {
    layer = k;
    dialog.close();
    bar();
    $("#layers").focus();
  }
  click("normal", () => choose("Map"));
  click("layers", () => {
    panel(
      "Map layers",
      options
        .map((k, i) => btn("l" + i, k, icon(k) + k + (layer === k ? " ✓" : "")))
        .join(""),
    );
    options.forEach((k, i) => {
      $("#l" + i).setAttribute("aria-pressed", String(layer === k));
      click("l" + i, () => choose(k));
    });
  });
  function budget() {
    const rows = () =>
      [
        ["Population", s.pop.toLocaleString("en-GB")],
        ["Employed / jobs", s.employed + " / " + s.jobs],
        [
          "Power used / capacity",
          s.used + " / " + s.capacity + " (" + s.required + " needed)",
        ],
        ["Treasury", money(c.cash)],
        ["Annual income", money(s.income)],
        ["Annual costs", money(s.expense)],
        ["Est. annual balance", money(s.net)],
      ]
        .map(([a, b]) => "<section>" + a + "<b>" + b + "</b></section>")
        .join("");
    function update() {
      $("#numbers").innerHTML = rows();
      $("#rate").textContent = c.tax + "%";
      $("#demand").innerHTML = zones
        .map((k) => {
          const label = zoneNames[k],
            score = s.demand[k];
          return `<section><span class="${label[0]}">${label}</span>${demandBar(score)}<b>${score}</b></section>`;
        })
        .join("");
    }
    panel(
      "City budget",
      '<div id="numbers"></div><label>Tax rate <b id="rate"></b><input id="tax" type="range" min="0" max="20" value="' +
        c.tax +
        '"></label><h3>Zone demand</h3><div id="demand"></div><p>The centre line marks zero. Higher scores favour growth. Local conditions vary.</p><p>Accounts settle in December. High taxes slow growth. Each district needs homes and jobs on connected roads.</p>',
    );
    $("#tax").oninput = (e) => {
      c = { ...c, tax: +(e.target as HTMLInputElement).value };
      s = analyse(c);
      update();
      bar();
    };
    $("#tax").onchange = () => save();
    update();
  }
  click("info", budget);
  click("rci", budget);
  function files() {
    panel(
      "Riverward",
      btn("budget", "City budget & tax") +
        btn("guide", "How to play") +
        '<h3>City management</h3><p id="seed"></p>' +
        btn("new", "New city") +
        '<div id="slots"></div><p id="saved" role="status"></p><h3>Performance test</h3><p>Stresswick · 12,000 residents · 195 developed zones</p><button id="stress" disabled>Checking slots…</button><p>Device storage can be cleared. Export a backup before changing devices.</p>' +
        btn("export", "Export JSON") +
        '<label class="file">Import JSON<input id="import" type="file" accept=".json,application/json"></label><p id="error" role="alert"></p>' +
        '<h3>Preferences</h3><label class="precision"><input id="autoZoom" type="checkbox">Auto-zoom when building</label><label class="precision">Animation<select id="motion"><option>Full</option><option>Reduced</option><option>Off</option></select></label><h3>About Riverward</h3><small id="build"></small>',
    );
    click("budget", budget);
    $("#build").textContent =
      "v" +
      import.meta.env.VITE_VERSION +
      " · Build " +
      import.meta.env.VITE_BUILD;
    const toggle = document.querySelector<HTMLInputElement>("#autoZoom")!;
    const motion = document.querySelector<HTMLSelectElement>("#motion")!;
    motion.value = motionPreference(savedMotion, reduced.matches);
    motion.onchange = () => {
      savedMotion = motion.value;
      draw();
      try {
        localStorage.setItem(preferenceKey, savedMotion);
      } catch {
        $("#error").textContent = "Animation preference applies to this session only.";
      }
    };
    toggle.checked = autoZoom;
    toggle.onchange = () => {
      autoZoom = toggle.checked;
      updateZoom();
      try {
        localStorage.setItem(preference, autoZoom ? "on" : "off");
      } catch {
        $("#error").textContent =
          "Zoom preference applies to this session only.";
      }
    };
    $("#seed").textContent = c.name + " · Map seed " + c.seed;
    const list = $("#slots");
    const stress = document.querySelector<HTMLButtonElement>("#stress")!;
    const manual = ["1", "2", "3"];
    const empty = new Set<string>(),
      dense = new Set<string>();
    const rows = new Map<string, () => Promise<void>>();
    let busy = false;
    function offerTest() {
      const existing = manual.find((k) => dense.has(k));
      const target = manual.find((k) => empty.has(k));
      stress.disabled = busy || !!existing || !target;
      stress.textContent = existing
        ? "Stresswick in slot " + existing
        : target
          ? "Add Stresswick to slot " + target
          : "No empty slots";
      stress.onclick = async () => {
        if (!target || busy || existing) return;
        busy = true;
        stress.disabled = true;
        let message: string;
        try {
          await slot(target, encode(stresswick()), true);
          message =
            "Stresswick added to slot " + target + ". Tap Load to test.";
        } catch {
          message =
            "Could not add Stresswick. Check free slots and device storage.";
        }
        await rows.get(target)!();
        busy = false;
        if (list.isConnected) {
          $("#saved").textContent = message;
          offerTest();
        }
      };
    }
    for (const key of ["auto", ...manual]) {
      const row = document.createElement("section");
      list.append(row);
      async function display() {
        let raw: string | undefined;
        empty.delete(key);
        dense.delete(key);
        try {
          raw = await slot(key);
        } catch {
          row.textContent =
            (key === "auto" ? "Autosave" : "Slot " + key) + " · Unavailable";
          return;
        }
        if (raw === undefined) empty.add(key);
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
            const isTest = data.name === "Stresswick" && data.seed === "Alder";
            if (isTest) dense.add(key);
            action("Load", () => {
              if (
                isTest &&
                !confirm(
                  "Loading Stresswick will replace your autosave. Save your current city in a separate slot or export it first. Continue?",
                )
              )
                return;
              load(data);
              notice("City loaded", "success");
              save();
            });
          } catch {
            label.textContent += " · Invalid";
          }
        if (key !== "auto")
          action("Save", async () => {
            if (
              busy ||
              (raw !== undefined && !confirm("Replace slot " + key + "?"))
            )
              return;
            busy = true;
            stress.disabled = true;
            const ok = await save(key, raw === undefined);
            await display();
            busy = false;
            if (!list.isConnected) return;
            offerTest();
            $("#saved").textContent = ok
              ? "City saved to slot " + key
              : "Could not save. Check the slot and device storage.";
          });
      }
      rows.set(key, display);
    }
    Promise.all([...rows.values()].map((display) => display())).then(offerTest);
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
          notice("City imported", "success");
          save();
        }
      } catch {
        $("#error").textContent = "Invalid or unsupported save file.";
      }
    };
    click("guide", () =>
      panel(
        "How to play",
        "<p>Drag in Inspect to explore. Pinch or use two fingers to move with a tool selected. Tap a tile to inspect it. Construction zooms in automatically. Adjust the zoom with a pinch or the zoom buttons. Confirm or cancel to return to your previous scale. You can switch off auto-zoom in the menu.</p><p>Start with a coal plant. Drag a road and place 3×3 residential and industrial zones against its edges. Run a power line from beside the plant to any edge of a zone. Zones that share an edge pass power on immediately, even when vacant.</p><p>Confirm each purchase, then press Play. Tap Speed to switch between 1× and 4×. Add commercial zones once residents arrive. Red marks mean missing power or road access. Tap Treasury for demand and tax. Aim for a green annual balance.</p>",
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
      contextPanel();
    },
    () => {
      if (cmd) notice("Preview cancelled", "warning");
      clear();
    },
  );
  window.onkeydown = (e) => {
    if (e.key === "Escape" && !dialog.open && !$("#plan").hidden) dismiss();
  };
  // An interrupted launch must not replace a saved city with the starter.
  let autosaveRead = false;
  document.onvisibilitychange = () => {
    last = performance.now();
    activity.suspend();
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (autosaveRead) save();
    } else draw();
  };
  window.onpagehide = () => { if (autosaveRead) save(); };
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
  preload().then(draw);
  activity.load().then(draw);
  resize();
  centre();
  bar();
  new ResizeObserver(resize).observe(canvas);
  const initial = c;
  slot("auto")
    .then((raw) => {
      if (raw && c === initial && !playing && !cmd) load(decode(raw));
      autosaveRead = true;
    })
    .catch(() => notice("Autosave unavailable. Check saved cities.", "error"));
  if (
    import.meta.env.PROD &&
    "serviceWorker" in navigator &&
    location.protocol !== "file:"
  ) {
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js")
      .catch(() => notice("Offline reload unavailable", "error"));
  }
}
