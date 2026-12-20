import type { emissionPainter } from "./emissions";
import type { visible } from "../animation/activity";
import { cycle, type Motion } from "../animation/activity";
import type { industrialSiteEffects } from "../animation/effects/industry";

// Cover only the rotor, retaining the original casing and cast shadow.
function rotor(frame: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 13;
  const g = c.getContext("2d")!;
  const a = (frame * Math.PI) / 16;
  for (let y = -6; y <= 6; y++)
    for (let x = -6; x <= 6; x++) {
      const r = x * x + y * y;
      if (r > 36) continue;
      const u = x * Math.cos(a) + y * Math.sin(a),
        v = y * Math.cos(a) - x * Math.sin(a);
      g.fillStyle =
        r <= 4
          ? "#c5c1b2"
          : r > 25 || Math.min(Math.abs(u), Math.abs(v)) < 1.45
            ? "#192e3b"
            : "#536c7a";
      g.fillRect(x + 6, y + 6, 1, 1);
    }
  return c;
}
let frames: HTMLCanvasElement[] | undefined;
export function machinery(
  g: CanvasRenderingContext2D,
  site: ReturnType<typeof industrialSiteEffects>,
  ms: number,
  motion: Motion,
  zoom: number,
  pixels: number,
  x: number,
  y: number,
) {
  if (zoom < 26 || motion === "Off") return 0;
  g.save();
  g.translate(x * pixels, y * pixels);
  g.scale(pixels / 64, pixels / 64);
  g.imageSmoothingEnabled = false;
  let count = 0;
  for (const p of site.parts) {
    const { kind, x, y } = p;
    const t = cycle(ms * (motion === "Reduced" ? 0.5 : 1), p.period, p.offset);
    const wave = 0.5 - 0.5 * Math.cos(t * 2 * Math.PI);
    g.globalAlpha = 1;
    switch (kind) {
      case "fan":
        if (zoom < 48) continue;
        frames ??= Array.from({ length: 8 }, (_, i) => rotor(i));
        g.drawImage(frames[Math.floor(t * 8)], x - 6, y - 6);
        break;
      case "door": {
        const h = Math.round(10 * Math.max(0, Math.min(1, (wave - 0.2) * 1.9)));
        if (!h) continue;
        g.fillStyle = "#829397";
        g.fillRect(x, y + 5, 12, h);
        g.fillStyle = "#526772";
        for (let i = 1; i < h; i += 3) g.fillRect(x, y + 5 + i, 12, 1);
        break;
      }
      case "cab":
      case "light":
        if (zoom < 48) continue;
        g.globalAlpha = 0.15 + 0.85 * wave ** 5;
        g.fillStyle = kind === "cab" ? "#fff3b3" : "#37ffe1";
        if (kind === "cab") {
          g.fillRect(x, y - 1, 2, 2);
          g.fillRect(x + 7, y - 1, 2, 2);
        } else {
          g.fillStyle = "#193f50";
          g.fillRect(x, y, 6, 4);
          g.fillStyle = "#64ffdf";
          g.fillRect(x + 1, y + 1, 4, 2);
        }
        break;
      case "furnace":
        g.globalAlpha = 0.32 + 0.48 * wave;
        g.fillStyle = "#ffdd72";
        g.fillRect(
          x,
          y + 5 - Math.round(wave * 5),
          12,
          4 + Math.round(wave * 5),
        );
        break;
    }
    count++;
  }
  g.restore();
  return count;
}

export function industrialPlumes(
  g: CanvasRenderingContext2D,
  site: ReturnType<typeof industrialSiteEffects>,
  ms: number,
  motion: Motion,
  zoom: number,
  pixels: number,
  x: number,
  y: number,
  view: Parameters<typeof visible>[3],
  drawPlume: ReturnType<typeof emissionPainter>,
  limit: number,
  share = 14,
) {
  let left = limit;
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
    if (!left) break;
    const n = drawPlume(
      g,
      vent,
      ms,
      motion,
      zoom,
      pixels,
      x,
      y,
      view,
      Math.min(left, share, smoke ? 14 : 7),
      opacity,
    );

    left -= n;
  }

  return limit - left;
}
