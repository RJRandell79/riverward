import sizes from "../src/rendering/vehicle-sizes.json";
import { fitsCap, reversing } from "../src/animation/traffic/lanes";
import { expect, test } from "vitest";
import {
  exits,
  junction,
  laneLength,
  light,
  position,
  step,
} from "../src/animation/traffic/lanes";
import { Traffic } from "../src/animation/traffic/traffic";
import { signalLenses } from "../src/rendering/roads";
import { study, middle } from "../src/rendering/traffic-study";
import { analyse } from "../src/core/simulation";
import { city } from "../src/core/world";
import { starter } from "../src/core/starter";
import { N } from "../src/core/grid";
import { budgets } from "../src/animation/activity";

test("all connected left-hand straights and curves meet at identical lane tangents", () => {
  const p = { x: 0, y: 0, angle: 0 };
  for (let mask = 1; mask < 16; mask++)
    for (let h = 0; h < 4; h++) {
      if (!(mask & (1 << ((h + 2) % 4)))) continue;
      const choices = exits[mask][h];
      expect(choices).not.toContain((h + 2) % 4);
      for (const direction of choices) {
        expect(mask & (1 << direction)).toBeTruthy();
        const a = position(
          { ...p },
          middle,
          h,
          direction,
          laneLength(h, direction),
        );
        const b = position(
          { ...p },
          middle + step[direction],
          direction,
          direction,
          0,
        );
        expect(a.x).toBeCloseTo(b.x);
        expect(a.y).toBeCloseTo(b.y);
        expect((a.angle + 360) % 360).toBe(b.angle);
      }
    }
  expect(position(p, 0, 1, 1, 32).y).toBe(24);
  expect(position(p, 0, 0, 0, 32).x).toBe(24);
});
test("UK cycle, no conflicting release and no illuminated rear face", () => {
  expect(
    [0, 6000, 7500, 16999, 17000, 17800].map((ms) => light(ms, 0)),
  ).toEqual(["green", "amber", "red", "red", "redAmber", "green"]);
  for (let t = 0; t < 17800; t += 100)
    if (light(t, 0) !== "red") expect(light(t, 1)).toBe("red");
  expect(signalLenses(15, "redAmber", "red")).toEqual([
    "signal-1-red",
    "signal-2-red",
    "signal-2-amber",
    "signal-3-red",
  ]);
});
test("five minutes of busy traffic stay on connected lanes and clear queues", () => {
  const { c, s } = study(3);
  const t = new Traffic();
  t.sync(c, s, "Full");
  let maxWait = 0,
    queued = 0,
    turns = 0,
    through = 0,
    minGap = 100;
  const phases = new Set<number>();
  for (let j = 0; j < 3000; j++) {
    t.advance(100);
    if (t.signal(middle, 0) === "green")
      phases.add(t.signal(5, 0) === "green" ? 1 : 0);
    let stopped = 0;
    for (const a of t.cars) {
      if (!s.roads.has(a.tile) || !s.roads.has(a.next))
        throw Error("Disconnected path");
      if (a.wait > 0.2) stopped++;
      maxWait = Math.max(maxWait, a.wait);
      if (junction(t.masks[a.tile]) && a.distance < 4) {
        if (a.out !== a.heading) turns++;
        else through++;
      }

      for (const b of t.cars)
        if (a !== b && a.heading === b.heading && a.tile === b.tile)
          minGap = Math.min(
            minGap,
            Math.abs(a.distance - b.distance) - a.half - b.half,
          );
    }
    queued = Math.max(queued, stopped);
  }
  expect(t.cars.length).toBe(17);
  expect(queued).toBeGreaterThan(2);
  expect(maxWait).toBeLessThan(60);
  expect(minGap).toBeGreaterThan(3);
  expect(turns).toBeGreaterThan(10);
  expect(through).toBeGreaterThan(10);
  expect(phases.size).toBe(2);
});
test("removing a road under a vehicle retires its path, reopening restores connectivity", () => {
  const { c, s } = study(3);
  const t = new Traffic();
  t.sync(c, s, "Full");
  const id = t.cars[0].tile;
  const lots = { ...c.lots };
  delete lots[id];
  t.sync({ ...c, lots }, analyse({ ...c, lots }), "Full");
  expect(t.cars.some((v) => v.tile === id || v.next === id)).toBe(false);
  t.sync(c, s, "Full");
  expect(t.masks[id]).toBeTruthy();
});
test("closing and reopening the street handles dead-end traffic without touching saves", () => {
  const t = new Traffic();
  for (const closed of [false, true, false]) {
    const { c, s } = study(3, closed);
    const before = JSON.stringify(c);
    t.sync(c, s, "Full");
    for (let i = 0; i < 600; i++) {
      t.advance(100);
      for (const v of t.cars)
        if (!s.roads.has(v.tile)) throw Error("Left the road");
    }
    expect(JSON.stringify(c)).toBe(before);
    expect(t.cars.length).toBeGreaterThan(0);
  }
});
test("real starter demand, activation limits and isolated roads", () => {
  const c = starter(),
    t = new Traffic();
  for (let x = 0; x < 6; x++)
    c.lots[N + x] = { kind: "Road", progress: 0, level: 0 };
  const s = analyse(c);
  t.sync(c, s, "Full");
  expect(t.cars.length).toBeGreaterThan(0);
  for (let j = 0; j < 200; j++) t.advance(100);
  expect(t.cars.every((v) => v.tile >= 2 * N)).toBe(true);
  const { c: district, s: snapshot } = study(3);
  t.sync(district, snapshot, "Full");
  const full = t.target;
  t.sync(district, snapshot, "Reduced");
  expect(t.target).toBeLessThan(full);
  expect(t.cars.length).toBeLessThanOrEqual(budgets.Reduced.vehicles);
  t.sync(district, snapshot, "Off");
  expect(t.cars).toHaveLength(0);
});

test("a lead vehicle waits behind the line through red and amber, then moves on green", () => {
  const { c, s } = study(3);
  const t = new Traffic();
  t.sync(c, s, "Full");
  const lead = t.cars.find(
    (v) =>
      junction(t.masks[v.next]) && t.signal(v.next, v.heading % 2) === "red",
  )!;
  expect(lead).toBeDefined();
  t.cars.splice(0, t.cars.length, lead);
  t.target = 1;
  const tile = lead.tile,
    axis = lead.heading % 2;
  let stopped = false,
    ready = false;
  for (let frame = 0; frame < 1200; frame++) {
    t.advance(10);
    if (lead.entered) {
      expect(t.signal(lead.next, axis)).toBe("green");
      break;
    }
    if (t.signal(lead.next, axis) !== "green") {
      expect(lead.tile).toBe(tile);
      expect(lead.distance + lead.half).toBeLessThanOrEqual(61.001);
      if (lead.wait > 0.1) stopped = true;
      if (t.signal(lead.next, axis) === "redAmber") ready = true;
    }
  }
  expect([stopped, ready, lead.entered]).toEqual([true, true, true]);
});

test("a dense district stays within the Full and Reduced limits and vacant roads stay empty", () => {
  const c = city(),
    t = new Traffic();
  for (let y = 0; y < 60; y += 4) {
    for (let x = 0; x < 64; x++)
      c.lots[y * N + x] = { kind: "Road", level: 0, progress: 0 };
  }
  t.sync(c, analyse(c), "Full");
  expect(t.cars.length).toBe(0);
  for (let y = 2; y < 60; y += 4)
    for (let x = 1; x < 63; x += 3)
      c.lots[y * N + x] = { kind: "Homes", level: 3, progress: 0 };
  const s = analyse(c);
  for (const mode of ["Full", "Reduced"] as const) {
    t.sync(c, s, mode);
    expect(t.cars.length).toBe(budgets[mode].vehicles);
    for (let frame = 0; frame < 100; frame++) {
      t.advance(100);
      expect(t.cars.length).toBeLessThanOrEqual(budgets[mode].vehicles);
    }
  }
});

test("dead-end curves keep the whole body inside the kerb and meet the return lane", () => {
  expect(sizes.map((s) => fitsCap(s.width, s.length))).toEqual([
    true,
    true,
    true,
    true,
    true,
    false,
    false,
  ]);
  for (let h = 0; h < 4; h++) {
    const outDir = (h + 2) % 4,
      length = laneLength(h, outDir);
    const p = { x: 0, y: 0, angle: 0 };
    const exit = position({ ...p }, middle + step[outDir], outDir, outDir, 0);
    let maxRadius = 0;
    for (let i = 0; i <= 500; i++) {
      position(p, middle, h, outDir, (length * i) / 500);
      const theta = (p.angle * Math.PI) / 180;
      for (const a of [-11, 11])
        for (const b of [-5.5, 5.5]) {
          const x = p.x - 5.5 * 64 + a * Math.sin(theta) + b * Math.cos(theta);
          const y = p.y - 4.5 * 64 - a * Math.cos(theta) + b * Math.sin(theta);
          const forward = [-y, x, y, -x][h],
            side = h % 2 ? y : x;
          maxRadius = Math.max(
            maxRadius,
            Math.hypot(side, Math.max(0, forward)),
          );
        }
    }
    expect(maxRadius).toBeLessThan(16);
    expect(p.x).toBeCloseTo(exit.x);
    expect(p.y).toBeCloseTo(exit.y);
    expect((p.angle + 360) % 360).toBeCloseTo(exit.angle);
  }
});
test("both ends of the eastern closure let vehicles return without sharing a turning area", () => {
  const { c, s } = study(3, true);
  const t = new Traffic();
  t.sync(c, s, "Full");
  const caps = [middle + 1, middle + 3];
  const completed = new Set<number>();
  const turning = new Map<(typeof t.cars)[number], number>();
  let maxWait = 0;
  for (let frame = 0; frame < 6000; frame++) {
    t.advance(50);
    for (const tile of caps) {
      const inside = t.cars.filter((v) => v.tile === tile);
      if (inside.length > 1)
        throw Error("Turning space occupied by two vehicles");
      const v = inside[0];
      if (v && reversing(v.heading, v.out)) turning.set(v, tile);
    }
    for (const [v, tile] of turning) {
      if (!t.cars.includes(v)) throw Error("Lost vehicle during turn");
      if (v.tile !== tile) {
        expect(v.tile).toBe(tile === middle + 1 ? middle : middle + 4);
        completed.add(tile);
        turning.delete(v);
      }
    }
    for (const v of t.cars) maxWait = Math.max(v.wait, maxWait);
  }

  expect(completed.size).toBe(2);
  expect(maxWait).toBeLessThan(60);
});

test("unchanged monthly snapshots preserve vehicles and avoid rebuilding traffic", () => {
  const { c, s } = study(3),
    t = new Traffic();
  expect(t.sync(c, s, "Full")).toBe(true);
  t.advance(100);
  const cars = JSON.stringify(t.cars);
  // Month, cash, appearance and progress do not change effective demand.
  const next = {
    ...c,
    month: c.month + 1,
    cash: c.cash + 100,
    lots: { ...c.lots },
  };
  const id = s.zones.find((id) => next.lots[id].kind === "Homes")!;
  next.lots[id] = { ...next.lots[id], progress: 1, appearance: 2 };
  const snapshot = () => {
    const snap = analyse(next);
    for (const zone of snap.zones) snap.powered.add(zone);
    return snap;
  };
  expect(t.sync(next, snapshot(), "Full")).toBe(false);
  expect(JSON.stringify(t.cars)).toBe(cars);
  // A real density change must refresh demand even on the same road network.
  next.lots[id] = { ...next.lots[id], level: 1 };
  expect(t.sync(next, snapshot(), "Full")).toBe(true);
  expect(t.sync(next, snapshot(), "Reduced")).toBe(true);
  expect(t.sync(next, snapshot(), "Reduced")).toBe(false);
});

test("a power or road change still rebuilds traffic on a new monthly snapshot", () => {
  const c = starter(),
    t = new Traffic();
  expect(t.sync(c, analyse(c), "Full")).toBe(true);
  const coal = Object.keys(c.lots).find((id) => c.lots[+id].kind === "Coal")!;
  const changed = { ...c, lots: { ...c.lots } };
  delete changed.lots[+coal];
  expect(t.sync(changed, analyse(changed), "Full")).toBe(true);
  const road = Object.keys(changed.lots).find(
    (id) => changed.lots[+id].kind === "Road",
  )!;
  const closed = { ...changed, lots: { ...changed.lots } };
  delete closed.lots[+road];
  expect(t.sync(closed, analyse(closed), "Full")).toBe(true);
  expect(t.sync(changed, analyse(changed), "Full")).toBe(true);
});
