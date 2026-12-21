import { surface, contrast, type WaterCell } from "../animation/effects/water";
import { waterActivity } from "./water-activity";
import { coalPlumes, emissionPainter } from "./emissions";
import url from "/vehicles.png?url";
import type { Camera } from "../camera";
import type { City } from "../core/world";
import type { analyse } from "../core/simulation";
import { N } from "../core/grid";
import {
  active,
  budgets,
  detailBudget,
  visible,
  VisualClock,
  type Motion,
  type Playback,
} from "../animation/activity";
import { Traffic } from "../animation/traffic/traffic";
import { junction } from "../animation/traffic/lanes";
import { industrialSite, sprite } from "./atlas";
import { signalLenses } from "./roads";
import { vehiclePainter } from "./vehicle";

import { industrialSiteEffects } from "../animation/effects/industry";
import { machinery, industrialPlumes } from "./industrial-activity";
type Works = ReturnType<typeof industrialSiteEffects> & { id: number };

// The static renderer records only visible hardware when the map changes.
// This surface is created on first play and never receives pointer events.
export class CityActivity {
  private world = new Traffic();
  private clock = new VisualClock();
  private snapshot?: ReturnType<typeof analyse>;
  private motion?: Motion;
  private vehicle?: ReturnType<typeof vehiclePainter>;
  private overlay = document.createElement("canvas");
  private g = this.overlay.getContext("2d")!;
  private factories: Works[] = [];
  private sites = new Map<number, Works>();
  private ventCount = 0;
  private wet: WaterCell[] = [];
  private river: (WaterCell & { contrast: number })[] = [];
  private plants: number[] = [];
  private cache = new Map<number, ReturnType<typeof coalPlumes>>();
  private plume?: ReturnType<typeof emissionPainter>;
  private zoom = 1;
  private signals: number[] = [];
  private spans = new Map<number, string>();
  private lenses = new Map<string, string[]>();
  private z = 1;
  private view = { left: 0, top: 0, right: 0, bottom: 0 };
  private X = (x: number) => Math.round((x - this.view.left) * this.z);
  private Y = (y: number) => Math.round((y - this.view.top) * this.z);
  private focus?: number;
  private started = false;
  private enabled = false;
  constructor(private canvas: HTMLCanvasElement) {
    this.overlay.id = "activity";
    this.overlay.setAttribute("aria-hidden", "true");
    this.overlay.style.pointerEvents = "none";
  }
  async load() {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      if (image.naturalWidth === 96 && image.naturalHeight === 266)
        this.vehicle = vehiclePainter(image);
    } catch {
      console.warn("Vehicle artwork unavailable. Using static roads.");
    }
  }
  reset() {
    this.clock.suspend();
    this.world = new Traffic();
    this.snapshot = undefined;
    this.started = false;
    this.enabled = false;
    this.overlay.remove();
    this.river.length = 0;
    this.cache.clear();
    this.sites.clear();
    this.factories.length = 0;
  }
  prepare(
    city: City,
    s: ReturnType<typeof analyse>,
    cam: Camera,
    state: Playback,
    show: boolean,
    focus?: number,
  ) {
    if (state.playing) this.started = true;
    this.enabled = false;
    this.overlay.hidden = true;
    this.wet.length = 0;
    this.plants.length = 0;
    this.factories.length = 0;
    this.ventCount = 0;
    this.signals.length = 0;
    this.spans.clear();
    if (!this.started || !show || state.motion === "Off" || !cam.w || !cam.h)
      return;
    if (this.snapshot !== s || this.motion !== state.motion) {
      this.world.sync(city, s, state.motion);
      this.snapshot = s;
      this.motion = state.motion;
    }
    this.zoom = cam.z;
    this.focus = focus;
    this.z = (cam.z * this.canvas.width) / cam.w;
    this.view.left = cam.x - cam.w / (2 * cam.z);
    this.view.top = cam.y - cam.h / (2 * cam.z);
    this.view.right = this.view.left + cam.w / cam.z;
    this.view.bottom = this.view.top + cam.h / cam.z;
    if (this.overlay.width !== this.canvas.width)
      this.overlay.width = this.canvas.width;
    if (this.overlay.height !== this.canvas.height)
      this.overlay.height = this.canvas.height;
    if (!this.overlay.isConnected) this.canvas.after(this.overlay);
    this.enabled = true;
    this.overlay.hidden = false;
    return this;
  }
  water(seed: string, id: number, cardinal: number, diagonal: number) {
    // Terrain is immutable until reset. Retain only cells visited in this city.
    const cell = (this.river[id] ??= {
      ...surface(seed, id, cardinal, diagonal),
      x: id % N,
      y: Math.floor(id / N),
      contrast: contrast(seed, id),
    });
    this.wet.push(cell);
    return cell.contrast;
  }
  plant(seed: string, id: number) {
    if (this.plants.length >= 16) return;
    if (!this.cache.has(id)) {
      if (this.cache.size >= 32)
        for (const key of this.cache.keys()) {
          if (!this.plants.includes(key)) {
            this.cache.delete(key);
            break;
          }
        }
      this.cache.set(id, coalPlumes(seed, id));
    }
    this.plants.push(id);
  }
  industry(seed: string, id: number, stage: number) {
    if (
      this.factories.length >=
      detailBudget(this.motion === "Reduced" ? 24 : 48, this.zoom)
    )
      return;
    let site = this.sites.get(id);
    const { family, variant } = site ?? industrialSite(seed, id);
    // Skip inactive detail before allocating an emitter set.
    if (this.zoom < 20 && family !== 3) return;
    if (this.zoom < 26 && family === 0) return;
    if (this.zoom < 48 && family === 5) return;
    if (!site || site.stage !== stage) {
      site = { id, ...industrialSiteEffects(seed, id, family, stage, variant) };
      if (this.sites.size >= 96 && !this.sites.has(id))
        this.sites.delete(this.sites.keys().next().value!);
      this.sites.set(id, site);
    }
    this.factories.push(site);
    this.ventCount += site.vents.length;
  }
  signal(id: number, mask: number) {
    if (!this.vehicle || id === this.focus || !junction(mask)) return false;
    this.signals.push(id);
    return true;
  }
  crossing(id: number, span: string) {
    this.spans.set(id, span);
  }
  frame(now: number, state: Playback, dirty: boolean) {
    const busy =
      this.plants.length > 0 ||
      this.factories.length > 0 ||
      (this.vehicle && (this.world.cars.length > 0 || this.world.target > 0)) ||
      this.signals.length > 0;
    const work = this.enabled && (busy || this.wet.length > 0);
    if (dirty && this.wet.length)
      this.wet.sort((a, b) => a.priority - b.priority);
    const before = this.clock.time;
    if (!work) this.clock.suspend();
    const advance =
      work &&
      this.clock.advance(
        now,
        state,
        busy ? 60 : state.motion === "Reduced" ? 10 : 15,
      );
    if (advance) this.world.advance(this.clock.time - before);
    if (this.enabled && (dirty || advance)) this.paint();
    return work && active(state);
  }
  suspend() {
    this.clock.suspend();
  }
  private paint() {
    const { g, world, X, Y, z, view, vehicle } = this;
    g.clearRect(0, 0, this.overlay.width, this.overlay.height);
    if (this.wet.length && this.motion) {
      g.save();
      g.translate(-view.left * z, -view.top * z);
      waterActivity(
        g,
        this.wet,
        this.clock.time,
        this.motion,
        this.zoom,
        z,
        view,
      );
      g.restore();
    }
    if ((this.plants.length || this.factories.length) && this.motion) {
      this.plume ??= emissionPainter();
      const limit = detailBudget(budgets[this.motion].particles, this.zoom);
      const share = Math.max(
        1,
        Math.floor(limit / (3 * this.plants.length + this.ventCount || 1)),
      );
      let remaining = limit;
      g.save();
      g.translate(-view.left * z, -view.top * z);
      for (const id of this.plants) {
        if (!remaining) break;
        for (const source of this.cache.get(id)!) {
          remaining -= this.plume(
            g,
            source,
            this.clock.time,
            this.motion,
            this.zoom,
            z,
            (id % N) - 1,
            Math.floor(id / N) - 1,
            view,
            Math.min(remaining, share),
          );
        }
      }
      for (const site of this.factories) {
        const x = (site.id % N) - 1,
          y = Math.floor(site.id / N) - 1;
        machinery(g, site, this.clock.time, this.motion, this.zoom, z, x, y);
        if (remaining && site.vents.length)
          remaining -= industrialPlumes(
            g,
            site,
            this.clock.time,
            this.motion,
            this.zoom,
            z,
            x,
            y,
            view,
            this.plume,
            remaining,
            share,
          );
      }
      g.restore();
    }
    for (const id of this.signals) {
      const m = world.masks[id],
        ns = world.signal(id, 0),
        ew = world.signal(id, 1);
      const key = m + ns + ew;
      let lenses = this.lenses.get(key);
      if (!lenses) {
        lenses = signalLenses(m, ns, ew);
        this.lenses.set(key, lenses);
      }
      for (const lens of lenses)
        sprite(g, lens, id % N, Math.floor(id / N), X, Y);
    }
    for (const car of world.cars) {
      const x = car.x / 64,
        y = car.y / 64;
      if (!vehicle || !visible(x, y, 0.33, view)) continue;
      g.globalAlpha = Math.min(
        1,
        car.age * 3,
        car.out < 0 ? (car.length - car.distance) / 18 : 1,
      );
      vehicle(
        g,
        (x - view.left) * z,
        (y - view.top) * z,
        car.row,
        car.color,
        car.angle,
        z / 64,
      );
    }
    g.globalAlpha = 1;
    for (const [id, span] of this.spans)
      sprite(g, span, id % N, Math.floor(id / N), X, Y);
    if (this.focus !== undefined) {
      const x = this.focus % N,
        y = Math.floor(this.focus / N);
      g.clearRect(X(x) - 2, Y(y) - 2, Math.ceil(z) + 4, Math.ceil(z) + 4);
    }
  }
}
