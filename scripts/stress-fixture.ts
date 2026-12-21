// Construct a dense, reproducible city using the real terrain and save validator.
import { city, terrain, type Kind } from "../src/core/world";
import { analyse } from "../src/core/simulation";
import { encode, decode } from "../src/core/save";
const build = (seed: string) => {
  const c = city(seed, "Stresswick", 2_000_000),
    map = terrain(seed);
  const open = (x: number, y: number) =>
    x >= 0 &&
    x < 64 &&
    y >= 0 &&
    y < 64 &&
    ["Grass", "Forest"].includes(map[x + 64 * y]);
  const add = (x: number, y: number, kind: Kind, level = 0) =>
    (c.lots[x + 64 * y] = { kind, level, progress: 0 });
  // Roads between rows of three-tile-deep blocks; vertical road spines connect them.
  const spines = [0, 17, 27, 63];
  for (const x of spines)
    for (let y = 0; y < 64; y++) if (open(x, y)) add(x, y, "Road");
  for (let y = 2; y < 63; y += 4) {
    for (let x = 0; x < 64; x++) if (open(x, y - 2)) add(x, y - 2, "Road");
    for (const [lo, hi] of [
      [1, 16],
      [28, 62],
    ]) {
      let run: number[] = [];
      const populate = () => {
        if (run.length >= 3) {
          const types: Kind[] = ["Homes", "Shops", "Homes", "Industry"];
          run.forEach((x, i) =>
            add(x, y, i === 0 ? "Coal" : types[(i - 1) % 4], i === 0 ? 0 : 3),
          );
        }
        run = [];
      };
      for (let x = lo + 1; x + 1 <= hi; x += 3) {
        let ok = false;
        for (let i = -1; i <= 1; i++) if (open(x + i, y - 2)) ok = true;
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) if (!open(x + i, y + j)) ok = false;
        if (ok) run.push(x);
        else populate();
      }
      populate();
    }
  }
  return decode(encode(c));
};
const c = build("Alder"),
  s = analyse(c);
if (
  s.zones.length < 150 ||
  s.pop < 10_000 ||
  s.zones.some((z) => !s.powered.has(z) || !s.access.has(z))
)
  throw new Error(
    "Stress fixture no longer meets the dense-city preconditions",
  );
console.error(
  JSON.stringify({
    zones: s.zones.length,
    powered: s.zones.filter((z) => s.powered.has(z)).length,
    served: s.zones.filter((z) => s.access.has(z)).length,
    pop: s.pop,
    roads: s.roads.size,
    capacity: s.capacity,
    required: s.required,
    net: s.net,
  }),
);
console.log(encode(c));
