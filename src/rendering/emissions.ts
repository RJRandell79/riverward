import { manifest } from "./atlas";
import {
  emitter,
  puff,
  stride,
  type Emitter,
} from "../animation/effects/emissions";
import { visible, type Motion } from "../animation/activity";

// Four small, pixel-stepped silhouettes per material. Soft edges are
// drawn once. No canvas filters, gradients or image creation per frame.
function cloud(smoke: boolean, variant: number) {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 26;
  const g = c.getContext("2d")!;
  const lobes = [
    [9, 14, 7],
    [16, 9 + (variant % 2) * 2, 8],
    [22, 13, 7],
    [14, 17, 7],
    [21, 18, 5],
    [6 + variant * 6, 9, 4],
  ];
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      let depth = -100;
      for (const [cx, cy, r] of lobes)
        depth = Math.max(depth, r - Math.hypot(x - cx, y - cy));
      if (depth < -1) continue;
      const sun = x * 0.24 + y - depth * 0.38;
      g.fillStyle = smoke
        ? sun < 12
          ? "#c5c9c8"
          : sun < 19
            ? "#9ca5a9"
            : "#737f89"
        : sun < 12
          ? "#fffef6"
          : sun < 19
            ? "#f0f6f5"
            : "#c6d7df";
      g.globalAlpha =
        depth < 0 ? 0.16 : depth < 1 ? 0.45 : depth < 2 ? 0.76 : 1;
      g.fillRect(x, y, 1, 1);
    }
  return c;
}
export function emissionPainter() {
  const sheets = {
    steam: Array.from({ length: 4 }, (_, i) => cloud(false, i)),
    smoke: Array.from({ length: 4 }, (_, i) => cloud(true, i)),
  };
  const p = { x: 0, y: 0, size: 0, opacity: 0 };
  return function draw(
    g: CanvasRenderingContext2D,
    source: Emitter,
    ms: number,
    motion: Motion,
    zoom: number,
    pixels: number,
    x: number,
    y: number,
    view: Parameters<typeof visible>[3],
    remaining: number,
    opacity = 1,
  ) {
    if (motion === "Off" || remaining <= 0) return 0;
    // Keep a spread of ages even when many plants share the frame budget.
    const step = Math.max(
      stride(motion, zoom),
      Math.ceil(source.particles.length / remaining),
    );
    let count = 0;
    const frames = sheets[source.source.kind];
    g.save();
    g.imageSmoothingEnabled = pixels < 48;
    for (
      let i = 0;
      i < source.particles.length && count < remaining;
      i += step
    ) {
      puff(p, source, i, ms);
      const u = x + p.x / 64,
        v = y + p.y / 64;
      if (p.opacity < 0.012 || !visible(u, v, p.size / 128, view)) continue;
      const w = Math.max(2, Math.round((p.size * pixels) / 64)),
        h = Math.round((w * 26) / 32);
      g.globalAlpha = p.opacity * opacity;
      g.drawImage(
        frames[source.particles[i].variant],
        Math.round(u * pixels - w / 2),
        Math.round(v * pixels - h / 2),
        w,
        h,
      );
      count++;
    }
    g.restore();
    return count;
  };
}

const { towerWest, towerEast, chimney } = manifest.find(
  (s) => s.id === "coal",
)!.attachments!;
export const outlets = [towerWest, towerEast, chimney];
export function coalPlumes(seed: string, id: number) {
  return outlets.map(([x, y], i) =>
    emitter(
      seed,
      id,
      { x, y, kind: i === 2 ? "smoke" : "steam" },
      "outlet-" + i,
    ),
  );
}
