import url from "/vehicles.png?url";
import type { Camera } from "../camera";
import type { City } from "../core/world";
import type { analyse } from "../core/simulation";
import { N } from "../core/grid";
import {
  active,
  visible,
  VisualClock,
  type Motion,
  type Playback,
} from "../animation/activity";
import { Traffic } from "../animation/traffic/traffic";
import { junction } from "../animation/traffic/lanes";
import { sprite } from "./atlas";
import { signalLenses } from "./roads";
import { vehiclePainter } from "./vehicle";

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
    this.signals.length = 0;
    this.spans.clear();
    if (
      !this.started ||
      !show ||
      !this.vehicle ||
      state.motion === "Off" ||
      !cam.w ||
      !cam.h
    )
      return;
    if (this.snapshot !== s || this.motion !== state.motion) {
      this.world.sync(city, s, state.motion);
      this.snapshot = s;
      this.motion = state.motion;
    }
    if (!s.roads.size) return;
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
  signal(id: number, mask: number) {
    if (id === this.focus || !junction(mask)) return false;
    this.signals.push(id);
    return true;
  }
  crossing(id: number, span: string) {
    this.spans.set(id, span);
  }
  frame(now: number, state: Playback, dirty: boolean) {
    const work =
      this.enabled &&
      (this.world.cars.length > 0 ||
        this.world.target > 0 ||
        this.signals.length > 0);
    const before = this.clock.time;
    if (!work) this.clock.suspend();
    const advance = work && this.clock.advance(now, state);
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
    if (!vehicle) return;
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
      if (!visible(x, y, 0.33, view)) continue;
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
