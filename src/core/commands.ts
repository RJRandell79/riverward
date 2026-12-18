import { index, point, near, type Point } from "./grid";
import type { City, Kind } from "./world";
import { crossingMasks, perpendicularCrossing } from "./connectivity";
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
// Can the remaining arms still form a perpendicular crossing? A missing
// arm is normal during repairs. Conflicting axes only occur in older layouts.
function canFinishCrossing({ road, wire }: { road: number; wire: number }) {
  return ((road & 5) === 0 && (wire & 10) === 0) ||
    ((road & 10) === 0 && (wire & 5) === 0);
}

function planConstruction(c: City, map: string[], { tool, a, b }: Command, legacyFixture = false) {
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
  if (!error && line && !legacyFixture) {
    // Evaluate the complete proposed drag, including neighbouring existing crossings.
    const after = (id: number) => changes.has(id) ? changes.get(id) ?? undefined : c.lots[id]?.kind;
    const before = (id: number) => c.lots[id]?.kind;
    const buildingAt = (id: number) => {
      const owner = owners.get(id);
      if (owner === undefined) return false;
      const kind = after(owner);
      return kind !== undefined && !road(kind) && !wire(kind);
    };
    const affected = new Set<number>();
    for (const id of changes.keys()) {
      affected.add(id);
      for (const j of near(id)) affected.add(j);
    }
    for (const id of affected) {
      if (after(id) !== "Crossing") continue;
      const next = crossingMasks(id, after, buildingAt);
      if (perpendicularCrossing(next.road,next.wire)) continue;
      if (before(id) === "Crossing") {
        const old = crossingMasks(id, before, buildingAt);
        if (old.road === next.road && old.wire === next.wire) continue;
        // Rebuilding adjacent road tiles must not require simultaneous cable
        // repairs. Preserve any viable axis, but don't let a pre-existing
        // legacy overlap block a road. New shared tiles always check above.
        if (tool === "Road" && (canFinishCrossing(next) || !canFinishCrossing(old)))
          continue;
      }
      bad.add(id);
      for (const j of near(id)) if (changes.has(j)) bad.add(j);
      error = "Power lines must cross straight roads at 90°";
    }
  }
  const cost = changes.size * price[tool];
  if (!error && !cost) error = "Already built";
  if (!error && cost > c.cash) error = "Insufficient funds";
  return { cost, error, tiles, bad, changes };
}
export function preview(c: City, map: string[], cmd: Command) {
  return planConstruction(c,map,cmd);
}
function applyPlan(c: City, map: string[], cmd: Command, legacyFixture = false) {
  const plan = planConstruction(c,map,cmd,legacyFixture);
  if (plan.error) return c;
  const lots = { ...c.lots };
  for (const [id, kind] of plan.changes)
    if (kind) lots[id] = { kind, level: 0, progress: 0 };
    else delete lots[id];
  return { ...c, cash: c.cash - plan.cost, lots };
}

export function commit(c: City, map: string[], cmd: Command) {
  return applyPlan(c,map,cmd);
}
// Only for reproducing the historical built-in Alderwick sample, never player tools.
export function commitLegacyFixture(c: City, map: string[], cmd: Command) {
  return applyPlan(c,map,cmd,true);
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
