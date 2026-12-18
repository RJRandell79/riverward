import { city } from "../core/world";
import { N } from "../core/grid";
import { analyse } from "../core/simulation";

export const middle = 4 * N + 5;
export const plots = [
  [2, 2, "Homes"],
  [8, 2, "Shops"],
  [2, 6, "Homes"],
  [8, 6, "Industry"],
] as const;
export function study(level: number, closed = false) {
  const c = city("Station Road");
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 11; x++) {
      if (x % 5 === 0 || y % 4 === 0)
        c.lots[x + y * N] = {
          kind: x === 4 && y === 4 ? "Crossing" : "Road",
          level: 0,
          progress: 0,
        };
    }
  if (closed) delete c.lots[middle + 2];
  for (const [x, y, kind] of plots)
    c.lots[x + y * N] = { kind, level, progress: 0 };
  const s = analyse(c);
  // Isolated visual fixture: assume off-screen supply for occupied premises.
  for (const id of s.zones) s.powered.add(id);
  return { c, s };
}
