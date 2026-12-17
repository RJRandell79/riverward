import { N, point } from "./grid";
export type Kind =
  "Homes" | "Shops" | "Industry" | "Coal" | "Road" | "Line" | "Crossing";
export type Lot = {
  kind: Kind;
  level: number;
  progress: number;
  appearance?: number;
};
export type City = {
  name: string;
  seed: string;
  cash: number;
  month: number;
  tax: number;
  lots: Record<number, Lot>;
};
export function city(seed = "Alder", name = "Alderwick", cash = 12000): City {
  return { seed, name, cash, month: 0, tax: 8, lots: {} };
}
export function terrain(seed: string) {
  let s = 1234;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  const random = () =>
    (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  const phase = random() * 6;
  const patches = Array.from({ length: 55 }, (_, j) => ({
    x: random() * 64,
    y: random() * 64,
    w: 2 + random() * 6,
    h: 2 + random() * 6,
    type: j < 47 ? "Forest" : "Rock",
  }));
  return Array.from({ length: N * N }, (_, i) => {
    const { x, y } = point(i);
    const d = Math.abs(
      x - 20 - 4 * Math.sin(y * 0.18 + phase) - 2 * Math.sin(y * 0.31),
    );
    if (x < 27 && d < 2.65 + 0.7 * Math.sin(y * 0.4)) return "Water";
    if (x >= 27 && x <= 43 && y >= 23 && y <= 41) return "Grass";
    return (
      patches.find(
        (p) =>
          ((x - p.x) / p.w) ** 2 + ((y - p.y) / p.h) ** 2 <
          0.85 + random() * 0.3,
      )?.type || "Grass"
    );
  });
}
