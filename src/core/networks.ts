import { near } from "./grid";
import { occupancy, road, wire } from "./commands";
import { rules } from "./config";
import type { City } from "./world";
export function networks(c: City) {
  const owners = occupancy(c),
    ids = Object.keys(c.lots).map(Number);
  const roads = new Map<number, number>(),
    access = new Map<number, number>(),
    powered = new Set<number>(),
    edges = new Map<number, Set<number>>();
  const kind = (i: number) => c.lots[i].kind;
  const zones = ids.filter(
    (i) => !road(kind(i)) && !wire(kind(i)) && kind(i) !== "Coal",
  );
  for (const id of ids) {
    edges.set(id, new Set());
    if (!road(kind(id)) || roads.has(id)) continue;
    const queue = [id];
    roads.set(id, id);
    for (const i of queue)
      for (const n of near(i))
        if (!roads.has(n) && c.lots[n] && road(kind(n))) {
          roads.set(n, id);
          queue.push(n);
        }
  }
  for (const [tile, id] of owners)
    for (const n of near(tile)) {
      const j = owners.get(n);
      if (j === undefined || id === j) continue;
      if (roads.has(j) && !access.has(id)) access.set(id, roads.get(j)!);
      if (kind(id) !== "Road" && kind(j) !== "Road") edges.get(id)!.add(j);
    }
  let capacity = 0,
    used = 0;
  const load = (i: number) =>
    wire(kind(i)) || kind(i) === "Coal" ? 0 : 2 + c.lots[i].level * 2;
  // Each generator extends the energised frontier. A brownout cannot relay power.
  for (const plant of ids.filter((i) => kind(i) === "Coal")) {
    capacity += rules.capacity;
    let remaining = rules.capacity;
    const queue = new Set([plant]);
    for (const i of queue) {
      const draw = powered.has(i) ? 0 : load(i);
      if (draw > remaining) continue;
      powered.add(i);
      remaining -= draw;
      used += draw;
      // Every supplied footprint relays power, even before development.
      for (const j of edges.get(i)!) queue.add(j);
    }
  }
  return {
    ids,
    zones,
    owners,
    roads,
    access,
    powered,
    capacity,
    used,
    required: zones.reduce((s, i) => s + load(i), 0),
  };
}
