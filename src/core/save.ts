import { type City, terrain } from "./world";
import { footprint } from "./commands";
import { index, point } from "./grid";
export const encode = (city: City) => JSON.stringify({ version: 2, city });
export function decode(raw: string): City {
  if (raw.length > 1000000) throw Error("Large file");
  const { version, city: c } = JSON.parse(raw);
  const range = (n: number, a: number, b: number) =>
    Number.isSafeInteger(n) && n >= a && n <= b;
  if (
    (version !== 1 && version !== 2) ||
    !c ||
    ![c.name, c.seed].every(
      (v) => typeof v === "string" && v.trim() && v.length <= 64,
    ) ||
    !range(c.tax, 0, 20) ||
    !range(c.cash, -1e12, 1e12) ||
    !range(c.month, 0, 1e8) ||
    !c.lots ||
    typeof c.lots !== "object" ||
    Array.isArray(c.lots)
  )
    throw Error("Invalid city");
  const map = terrain(c.seed),
    used = new Set();
  for (const [key, l] of Object.entries((c as City).lots)) {
    if (version === 1) delete l.appearance;
    if (
      (l.appearance !== undefined &&
        ((l.kind !== "Homes" && l.kind !== "Shops") ||
          !range(l.appearance, 0, 3))) ||
      String(+key) !== key ||
      !range(+key, 0, 4095) ||
      ![
        "Road",
        "Line",
        "Crossing",
        "Coal",
        "Homes",
        "Shops",
        "Industry",
      ].includes(l.kind) ||
      !range(l.level, 0, 3) ||
      !range(l.progress, -3, 3)
    )
      throw Error("Invalid lot");
    for (const p of footprint(point(+key), l.kind)) {
      const i = index(p);
      if (!["Grass", "Forest"].includes(map[i]) || used.has(i))
        throw Error("Blocked lot");
      used.add(i);
    }
  }
  return c;
}
