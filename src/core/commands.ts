import { index, point, type Point } from "./grid";
import type { City, Kind } from "./world";
import { price } from "./config";
export type Tool = keyof typeof price;
export type Command = { tool: Tool; a: Point; b: Point };
export const road = (k: Kind) => k === "Road" || k === "Crossing";
export const wire = (k: Kind) => k === "Line" || k === "Crossing";
export function footprint(p: Point, k: Kind) {
  if (road(k) || wire(k)) return [p];
  return Array.from({ length: 9 }, (_, i) => ({
    x: p.x + (i % 3) - 1,
    y: p.y + Math.floor(i / 3) - 1,
  }));
}
export function occupancy(c: City) {
  const owners = new Map<number, number>();
  for (const [key, l] of Object.entries(c.lots))
    for (const p of footprint(point(+key), l.kind)) owners.set(index(p), +key);
  return owners;
}
function path(a: Point, b: Point) {
  let { x, y } = a;
  const result = [a];
  while (x !== b.x) {
    x += Math.sign(b.x - x);
    result.push({ x, y });
  }
  while (y !== b.y) {
    y += Math.sign(b.y - y);
    result.push({ x, y });
  }
  return result;
}
export function preview(c: City, map: string[], { tool, a, b }: Command) {
  const owners = occupancy(c),
    tiles: Point[] = [],
    bad = new Set<number>(),
    changes = new Map<number, Kind | null>();
  let error = "";
  const line = tool === "Road" || tool === "Line";
  if (index(b) < 0 || (line && index(a) < 0)) error = "Outside map";
  else if (tool === "Clear") {
    const id = owners.get(index(b));
    if (id === undefined) {
      tiles.push(b);
      bad.add(index(b));
      error = "Nothing to clear";
    } else {
      tiles.push(...footprint(point(id), c.lots[id].kind));
      changes.set(id, null);
    }
  } else {
    tiles.push(...(line ? path(a, b) : footprint(b, tool)));
    for (const p of tiles) {
      const i = index(p),
        id = owners.get(i),
        old = id === undefined ? undefined : c.lots[id].kind;
      if (line && old && (old === tool || old === "Crossing")) continue;
      if (
        i < 0 ||
        !["Grass", "Forest"].includes(map[i]) ||
        (old && !(line && (road(old) || wire(old))))
      ) {
        bad.add(i);
        error =
          i < 0
            ? "Outside map"
            : old
              ? "Occupied"
              : map[i] + " blocks construction";
      } else if (line) changes.set(i, old ? "Crossing" : tool);
    }
    if (!line) changes.set(index(b), tool);
  }
  const cost = changes.size * price[tool];
  if (!error && !cost) error = "Already built";
  if (!error && cost > c.cash) error = "Insufficient funds";
  return { cost, error, tiles, bad, changes };
}
export function commit(c: City, map: string[], cmd: Command) {
  const plan = preview(c, map, cmd);
  if (plan.error) return c;
  const lots = { ...c.lots };
  for (const [id, kind] of plan.changes)
    if (kind) lots[id] = { kind, level: 0, progress: 0 };
    else delete lots[id];
  return { ...c, cash: c.cash - plan.cost, lots };
}

export class ConstructionHistory {
  private snapshots: City[] = [];
  get length() {
    return this.snapshots.length;
  }
  get previous() {
    return this.snapshots.at(-1);
  }
  clear() {
    this.snapshots = [];
  }
  apply(c: City, map: string[], command: Command) {
    const next = commit(c, map, command);
    if (next !== c) {
      this.snapshots.push(c);
      if (this.length > 30) this.snapshots.shift();
    }
    return next;
  }
  undo(c: City) {
    return this.snapshots.pop() ?? c;
  }
}
