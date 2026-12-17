import { key, sprite } from "./atlas";
import { rules } from "../core/config";
export const thresholds = [40, 55, 69];
export function bandFor(value: number, previous?: number) {
  let b = previous ?? 0;
  const margin = previous === undefined ? 0 : 2;
  while (b < 3 && value >= thresholds[b] + margin) b++;
  while (b > 0 && value < thresholds[b - 1] - margin) b--;
  return b;
}
export const occupied = (population: number) =>
  Math.min(8, Math.max(0, Math.ceil((population * 8) / rules.residents)));
function hash(seed: string, id: number) {
  let n = id;
  for (let i = 0; i < seed.length; i++)
    n = Math.imul(n ^ seed.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}
const ring = [0, 1, 2, 5, 8, 7, 6, 3];
export function layout(
  seed: string,
  id: number,
  stage: number,
  band: number,
  population = stage * rules.residents,
  variant?: number,
) {
  const h = hash(seed, id);
  if (stage > 1) return [key(stage, band, variant ?? h & 1)];
  const plots = Array<string>(9).fill("plot");
  plots[4] = "marker";
  if (stage === 1)
    for (let j = 0; j < occupied(population); j++) {
      const p = ring[(h + 3 * j) & 7];
      plots[p] = key(1, band, (h >>> (3 + p * 2)) & 3);
    }
  return plots;
}
export function paint(
  g: CanvasRenderingContext2D,
  plots: string[],
  x: number,
  y: number,
  X: (x: number) => number,
  Y: (y: number) => number,
) {
  g.imageSmoothingEnabled = false;
  if (plots.length === 1) return sprite(g, plots[0], x, y, X, Y);
  for (let i = 0; i < 9; i++) {
    const u = x + (i % 3) - 1,
      v = y + Math.floor(i / 3) - 1;
    if (i === 4 && !sprite(g, "plot", u, v, X, Y)) return false;
    if (!sprite(g, plots[i], u, v, X, Y)) return false;
  }
  return true;
}
