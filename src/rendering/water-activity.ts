import {
  budgets,
  detailBudget,
  visible,
  type Motion,
} from "../animation/activity";
import type { WaterCell } from "../animation/effects/water";

// Paint small marks directly on the transparent layer. The caller supplies
// visible cells in stable priority order and the same transform as the bed.
export function waterActivity(
  g: CanvasRenderingContext2D,
  cells: WaterCell[],
  ms: number,
  motion: Motion,
  zoom: number,
  pixels: number,
  view: Parameters<typeof visible>[3],
) {
  const limit = detailBudget(budgets[motion].ripples, zoom);
  if (!limit) return 0;
  const reduced = motion === "Reduced";
  const scale = pixels / 64;
  const height = Math.max(1, Math.round(scale));
  let count = 0;
  g.save();
  for (const cell of cells) {
    if (count >= limit) break;
    if (!visible(cell.x + 0.5, cell.y + 0.5, 0.5, view)) continue;
    if (reduced && cell.priority > 0.55) continue;
    const clock = (reduced ? ms * 0.65 : ms) / cell.period + cell.offset;
    const index = Math.floor(clock);
    const mark = cell.marks[index % 3];
    const ring = mark.ring && zoom >= 48 && !reduced;
    const t = (clock - index) / (ring ? 0.36 : 0.49);
    if (t >= 1 || (zoom < 20 && (mark.shallow || cell.priority > 0.5)))
      continue;
    const fade = Math.sin(Math.PI * t);
    if (fade < 0.06) continue;
    const x = Math.round(
      (cell.x * 64 + mark.x + (mark.shallow ? 2 : 5) * (t - 0.5)) * scale,
    );
    const y = Math.round((cell.y * 64 + mark.y) * scale);
    const alpha = fade * fade * (reduced ? 0.42 : mark.shallow ? 0.56 : 0.72);
    g.globalAlpha = alpha;
    g.fillStyle = mark.shallow ? "#b8ceaf" : "#97c5c1";
    if (ring) {
      const rx = Math.max(1, Math.round((2 + 7 * t) * scale)),
        ry = Math.max(1, Math.round((1 + 3 * t) * scale));
      const half = Math.round(rx * 0.55);
      g.fillRect(x - half, y - ry, 2 * half, height);
      g.fillRect(x - half, y + ry, 2 * half, height);
      if (ry > height) {
        const bridge = Math.max(height, rx - half - height);
        g.fillRect(x - rx + height, y - ry + height, bridge, height);
        g.fillRect(x + half, y - ry + height, bridge, height);
        g.fillRect(x - rx + height, y + ry - height, bridge, height);
        g.fillRect(x + half, y + ry - height, bridge, height);
      }
      g.fillRect(x - rx, y - height, 2 * height, 2 * height);
      g.fillRect(x + rx - height, y - height, 2 * height, 2 * height);
    } else {
      const width = Math.max(
        1,
        Math.round(
          (mark.shallow ? 5 : mark.length) * (0.55 + 0.7 * fade) * scale,
        ),
      );
      const start = x - Math.floor(width / 2);
      g.fillRect(start, y, width, height);
      if (zoom >= 26) {
        g.globalAlpha = alpha * 0.65;
        g.fillStyle = "#376675";
        g.fillRect(
          start + height,
          y + height,
          Math.max(1, width - height),
          height,
        );
      }
      if (zoom >= 48 && !reduced && !mark.shallow) {
        g.fillStyle = "#c1d8cd";
        g.fillRect(
          start + Math.round(t * width * 0.6),
          y,
          Math.ceil(width * 0.38),
          height,
        );
        g.fillStyle = "#86b8bb";
        g.fillRect(start - height, y - 2 * height, 2 * height, height);
      }
    }
    count++;
  }
  g.restore();
  return count;
}
