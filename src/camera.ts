import { N, type Point } from "./core/grid";
export const MAX_ZOOM = 80;
export class Camera {
  x = 32.5;
  y = 32.5;
  z = 26;
  w = 0;
  h = 0;
  zoomTo(z: number) {
    const centre = { x: this.w / 2, y: this.h / 2 };
    // Preserve exact zoom thresholds even after fractional animation frames.
    this.moveTo(centre, centre, z);
  }
  tile(p: Point) {
    return {
      x: Math.floor(this.x + (p.x - this.w / 2) / this.z),
      y: Math.floor(this.y + (p.y - this.h / 2) / this.z),
    };
  }
  move(a: Point, b: Point, scale = 1) {
    this.moveTo(a, b, this.z * scale);
  }
  private moveTo(a: Point, b: Point, target: number) {
    const z = Math.min(
      MAX_ZOOM,
      Math.max(10, this.w / N, this.h / N, target),
    );
    const axis = (c: number, u: number, v: number, l: number) => {
      const r = Math.min(N / 2, l / (2 * z));
      return Math.max(
        r,
        Math.min(N - r, c + (u - l / 2) / this.z - (v - l / 2) / z),
      );
    };
    this.x = axis(this.x, a.x, b.x, this.w);
    this.y = axis(this.y, a.y, b.y, this.h);
    this.z = z;
  }
}
// Keep the original scale through tool changes, even after a manual pinch.
export class BuildZoom {
  private restore?: number;
  private animation?: { from: number; to: number; start: number };
  constructor(private cam: Camera) {}
  set(building: boolean, now: number, reducedMotion: boolean) {
    if (building === (this.restore !== undefined)) return;
    const to = building ? MAX_ZOOM : this.restore!;
    this.restore = building ? (this.animation?.to ?? this.cam.z) : undefined;
    this.stop();
    if (reducedMotion || this.cam.z === to) this.cam.zoomTo(to);
    else this.animation = { from: this.cam.z, to, start: now };
  }
  stop() {
    this.animation = undefined;
  }
  step(now: number) {
    if (!this.animation) return false;
    const { from, to, start } = this.animation;
    const t = Math.max(0, Math.min(1, (now - start) / 200));
    this.cam.zoomTo(to + (from - to) * (1 - t) ** 3);
    if (t === 1) this.stop();
    return !!this.animation;
  }
}
export function gestures(
  el: HTMLCanvasElement,
  cam: Camera,
  draw: () => void,
  building: () => boolean,
  act: (a: Point, b: Point) => void,
  cancel: () => void,
) {
  const fingers = new Map<number, Point>();
  let origin: Point,
    multi = false,
    moved = false;
  const pos = (e: MouseEvent) => ({
    x: e.clientX - el.getBoundingClientRect().left,
    y: e.clientY - el.getBoundingClientRect().top,
  });
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = (a: Point, b: Point) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    el.dataset.active = "true";
    el.setPointerCapture(e.pointerId);
    if (!fingers.size) {
      origin = pos(e);
      multi = moved = false;
    } else {
      multi = true;
      cancel();
    }
    fingers.set(e.pointerId, pos(e));
  };
  el.onpointermove = (e) => {
    const a = fingers.get(e.pointerId);
    if (!a) return;
    const b = pos(e),
      other = [...fingers].find(([k]) => k !== e.pointerId)?.[1];
    if (!moved && !multi && dist(origin, b) < 5) return;
    moved = true;
    fingers.set(e.pointerId, b);
    if (other)
      cam.move(
        mid(a, other),
        mid(b, other),
        dist(b, other) / Math.max(1, dist(a, other)),
      );
    else if (building() && !multi) act(cam.tile(origin), cam.tile(b));
    else cam.move(a, b);
    draw();
  };
  el.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) delete el.dataset.active;
    if (multi) return;
    const p = pos(e);
    if (p.x < 0 || p.x >= cam.w || p.y < 0 || p.y >= cam.h) {
      cancel();
      return;
    }
    if (building() || !moved) act(cam.tile(origin), cam.tile(p));
  };
  el.onlostpointercapture = el.onpointercancel = (e) => {
    if (fingers.delete(e.pointerId)) {
      if (!fingers.size) delete el.dataset.active;
      multi = true;
      cancel();
    }
  };
  el.onwheel = (e) => {
    e.preventDefault();
    if (!fingers.size) {
      cam.move(pos(e), pos(e), Math.exp(-e.deltaY * 0.001));
      draw();
    }
  };
}
