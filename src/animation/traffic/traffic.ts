import { infrastructureMasks } from "../../core/connectivity";
import { N, near } from "../../core/grid";
import type { analyse } from "../../core/simulation";
import type { City } from "../../core/world";
import sizes from "../../rendering/vehicle-sizes.json";
import { budgets, phase, type Motion } from "../activity";
import {
  step,
  fitsCap,
  reversing,
  turnLimit,
  exits,
  junction,
  laneLength,
  position,
  light,
  halfCycle,
  type Pose,
} from "./lanes";

type Snapshot = ReturnType<typeof analyse>;
type Source = { tile: number; mix: number[]; weight: number };
type SyncInputs = {
  seed: string;
  motion: Motion;
  roads: Snapshot["roads"];
  contributors: Map<number, number>;
};
function sameValues(a: Map<number, number>, b: Map<number, number>) {
  if (a.size !== b.size) return false;
  for (const [id, value] of a) if (b.get(id) !== value) return false;
  return true;
}
type Car = Pose & {
  tile: number;
  heading: number;
  out: number;
  next: number;
  planned: number;
  distance: number;
  length: number;
  half: number;
  speed: number;
  cruise: number;
  row: number;
  color: number;
  entered: boolean;
  wait: number;
  age: number;
};
const gap = 6;
const mix = {
  Homes: [0, 0, 0, 1, 1, 2, 2, 3, 4],
  Shops: [0, 1, 1, 2, 3, 4, 4, 5, 5],
  Industry: [1, 4, 4, 5, 5, 6, 6, 6],
};

// A transient projection. Never writes to the supplied city or analysis.
export class Traffic {
  readonly cars: Car[] = [];
  readonly masks = new Uint8Array(N * N);
  private offsets = new Float64Array(N * N);
  private sources: Source[] = [];
  private seed = "";
  private elapsed = 0;
  private nextSpawn = 0;
  private demand = 0;
  private lanes = new Map<number, Car[]>();
  private occupied: Car[][] = [];
  private owners = new Map<number, Car[]>();
  private seedValue = 1;
  private inputs?: SyncInputs;
  target = 0;
  get time() {
    return this.elapsed;
  }
  signal(id: number, axis: number) {
    return light(this.elapsed + this.offsets[id], axis);
  }
  private random() {
    this.seedValue = (Math.imul(this.seedValue, 1664525) + 1013904223) >>> 0;
    return this.seedValue / 4294967296;
  }
  private choose(tile: number, heading: number, row: number) {
    const options = exits[this.masks[tile]][heading];
    if (!options.length) {
      const back = (heading + 2) % 4;
      const { width, length } = sizes[row];
      return this.masks[tile] === 1 << back && fitsCap(width, length)
        ? back
        : -1;
    }
    if (options.length === 1) return options[0];
    // Keep vehicles too long to turn out of short stubs when another route exists.
    if (!fitsCap(sizes[row].width, sizes[row].length)) {
      const onward = options.filter(
        (d) => exits[this.masks[tile + step[d]]][d].length,
      );
      if (onward.length && onward.length < options.length)
        return onward[Math.floor(this.random() * onward.length)];
    }
    if (options[0] === heading && this.random() < 0.42) return heading;
    return options[Math.floor(this.random() * options.length)];
  }
  sync(city: City, s: Snapshot, motion: Motion) {
    // A monthly analysis is a new object even when no roads or traffic-
    // generating development changed. Compare effective inputs, not object
    // identity: leave live lanes, routes and junction reservations intact.
    const contributors = new Map<number, number>();
    for (const id of s.zones) {
      const group = s.access.get(id);
      const { kind, level } = city.lots[id];
      if (group === undefined || !level) continue;
      const type =
        kind === "Homes"
          ? 0
          : kind === "Shops"
            ? 1
            : kind === "Industry"
              ? 2
              : -1;
      if (type < 0 || (type !== 0 && !s.powered.has(id))) continue;
      contributors.set(id, group * 12 + type * 4 + level);
    }
    const previous = this.inputs;
    if (
      previous &&
      previous.seed === city.seed &&
      previous.motion === motion &&
      sameValues(previous.roads, s.roads) &&
      sameValues(previous.contributors, contributors) &&
      (this.cars.length || !this.target)
    )
      return false;
    this.inputs = { seed: city.seed, motion, roads: s.roads, contributors };
    if (this.seed !== city.seed) {
      this.cars.length = 0;
      this.seed = city.seed;
      this.seedValue = Math.floor(phase(city.seed, 0, "vehicles") * 4294967296);
      this.elapsed = this.nextSpawn = 0;
    }
    this.masks.fill(0);
    this.sources.length = 0;
    this.demand = 0;
    this.lanes.clear();
    this.owners.clear();
    for (const id of s.roads.keys()) {
      const m = (this.masks[id] = infrastructureMasks(city, id).road);
      if (junction(m))
        this.offsets[id] = phase(city.seed, id, "signals") * 2 * halfCycle;
    }
    // Give each developed zone its own frontage. A disconnected component
    // cannot borrow demand from a busy district on the other side of town.
    const frontage = new Map<number, Set<number>>();
    for (const [tile, owner] of s.owners) {
      if (!s.access.has(owner)) continue;
      for (const road of near(tile)) {
        if (!s.roads.has(road) || s.roads.get(road) !== s.access.get(owner))
          continue;
        const roads = frontage.get(owner) ?? new Set<number>();
        roads.add(road);
        frontage.set(owner, roads);
      }
    }
    const served = new Set<number>();
    for (const [id, roads] of frontage) {
      const { kind, level } = city.lots[id];
      if (
        !level ||
        (kind !== "Homes" && kind !== "Shops" && kind !== "Industry")
      )
        continue;
      if (kind !== "Homes" && !s.powered.has(id)) continue;
      const group = s.access.get(id)!;
      served.add(group);
      const strength = level * (kind === "Homes" ? 1.55 : 1.15);
      this.demand += strength;
      const candidates = new Set<number>();
      for (const tile of roads) {
        for (const n of [tile, ...near(tile)]) {
          const m = this.masks[n];
          if (s.roads.get(n) === group && (m === 5 || m === 10))
            candidates.add(n);
        }
      }
      for (const tile of candidates)
        this.sources.push({
          tile,
          mix: mix[kind],
          weight: strength / candidates.size,
        });
    }
    let count = 0;
    for (const group of s.roads.values()) if (served.has(group)) count++;
    this.target = Math.min(
      budgets[motion].vehicles,
      Math.floor(count * 0.85),
      Math.ceil(this.demand * (motion === "Reduced" ? 0.45 : 1)),
    );
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i],
        mask = this.masks[c.tile];
      // Replan the next tile when the road closes or reopens. A vehicle
      // already turning finishes the manoeuvre before choosing another exit.
      if (
        c.next >= 0 &&
        this.masks[c.next] &&
        (c.planned < 0 ||
          reversing(c.out, c.planned) ||
          !(this.masks[c.next] & (1 << c.planned)))
      ) {
        c.planned = this.choose(c.next, c.out, c.row);
      }
      if (
        !served.has(s.roads.get(c.tile)!) ||
        !(mask & (1 << ((c.heading + 2) % 4))) ||
        (c.out >= 0 && !(mask & (1 << c.out))) ||
        (c.planned >= 0 && !(this.masks[c.next] & (1 << c.planned)))
      ) {
        this.cars.splice(i, 1);
        continue;
      }
      if (c.entered && !junction(this.masks[c.next])) c.entered = false;
    }
    this.cars.length = Math.min(this.cars.length, this.target);
    for (const c of this.cars) {
      if (c.entered) this.reserve(c.next, c);
      if (junction(this.masks[c.tile])) this.reserve(c.tile, c);
      const prev = c.tile - step[c.heading];
      if (c.distance <= c.half + 2 && junction(this.masks[prev]))
        this.reserve(prev, c);
    }
    this.index();
    if (!this.cars.length)
      for (
        let j = 0;
        j < this.target * 3 && this.cars.length < this.target;
        j++
      )
        this.spawn(true);
    return true;
  }
  private reserve(id: number, c: Car) {
    let group = this.owners.get(id);
    if (!group) {
      group = [];
      this.owners.set(id, group);
    }
    group.push(c);
  }
  private bin(c: Car) {
    const key = c.tile * 4 + c.heading;
    let lane = this.lanes.get(key);
    if (!lane) {
      lane = [];
      this.lanes.set(key, lane);
    }
    if (!lane.length) this.occupied.push(lane);
    lane.push(c);
  }
  private index() {
    for (const group of this.occupied) group.length = 0;
    this.occupied.length = 0;
    for (const c of this.cars) this.bin(c);
  }
  private spawn(initial: boolean) {
    if (!this.sources.length) return;
    let pick = this.random() * this.sources.reduce((n, s) => n + s.weight, 0);
    const source =
      this.sources.find((s) => (pick -= s.weight) <= 0) ?? this.sources[0];
    const { tile, mix } = source;
    const heading =
      (this.masks[tile] === 5 ? 0 : 1) + (this.random() < 0.5 ? 0 : 2);
    const row = mix[Math.floor(this.random() * mix.length)];
    const half = sizes[row].length / 2;
    if (this.lanes.get(tile * 4 + heading)?.length) return;
    const prev = tile - step[heading];
    if (
      this.owners.get(prev)?.length ||
      this.cars.some(
        (c) =>
          c.next === tile && c.out === heading && c.length - c.distance < 36,
      )
    )
      return;
    const distance = 24 + this.random() * 14;
    const next = tile + step[heading];
    if (
      this.lanes
        .get(next * 4 + heading)
        ?.some((v) => 64 - distance + v.distance < half + v.half + gap)
    )
      return;
    const cruise = (row === 6 ? 49 : 60) + this.random() * 12;
    const c: Car = {
      tile,
      heading,
      out: heading,
      next,
      planned: this.choose(next, heading, row),
      distance,
      length: 64,
      half,
      speed: initial ? cruise : 0,
      cruise,
      row,
      color: Math.floor(this.random() * sizes[row].colors.length),
      entered: false,
      wait: 0,
      age: initial ? 1 : 0,
      x: 0,
      y: 0,
      angle: 0,
    };
    position(c, tile, heading, heading, distance);
    this.cars.push(c);
    this.bin(c);
  }
  private clear(c: Car) {
    if (this.signal(c.next, c.out % 2) !== "green") return false;
    // Opposing through and left movements can share a green. A right
    // turn, a merging path or a vehicle still clearing the exit must wait.
    const owners = this.owners.get(c.next);
    if (owners)
      for (const other of owners) {
        const incoming = other.next === c.next ? other.out : other.heading;
        const outgoing = other.next === c.next ? other.planned : other.out;
        if (
          (other.tile !== c.next && other.next !== c.next) ||
          incoming !== (c.out + 2) % 4 ||
          outgoing === (incoming + 1) % 4 ||
          c.planned === (c.out + 1) % 4
        )
          return false;
      }
    const exit = c.next + step[c.planned];
    const lane = this.lanes.get(exit * 4 + c.planned);
    // Waiting traffic can take another exit at the junction instead of
    // joining a queue for a turning area that is still occupied.
    if (
      c.wait > 3 &&
      lane?.length &&
      !exits[this.masks[exit]][c.planned].length
    ) {
      const alternate = exits[this.masks[c.next]][c.out].find(
        (d) => exits[this.masks[c.next + step[d]]][d].length,
      );
      if (alternate !== undefined) {
        c.planned = alternate;
        return false;
      }
    }
    if (
      lane?.some(
        (v) =>
          reversing(v.heading, v.out) || v.distance - v.half < 2 * c.half + gap,
      )
    )
      return false;
    if (junction(this.masks[exit]) && this.owners.get(exit)?.length)
      return false;
    // Yield across the opposing lane to an approaching through vehicle.
    // The opposing through lane leads into the very cap this car is
    // vacating. It cannot enter until the returning vehicle departs.
    if (!reversing(c.heading, c.out) && c.planned === (c.out + 1) % 4) {
      const opposite = (c.out + 2) % 4;
      const other = this.lanes.get((c.next - step[opposite]) * 4 + opposite);
      if (
        other?.some(
          (v) => v.planned === opposite && v.length - v.distance - v.half < 30,
        )
      )
        return false;
    }
    return true;
  }
  private update(dt: number) {
    this.elapsed += dt * 1000;
    this.index();
    for (const [tile, group] of this.owners) {
      for (let i = group.length - 1; i >= 0; i--) {
        const c = group[i];
        if (
          c.tile !== tile &&
          !(c.entered && c.next === tile) &&
          c.distance > c.half + 2
        )
          group.splice(i, 1);
      }
      if (!group.length) this.owners.delete(tile);
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      c.age += dt;
      const left = c.length - c.distance;
      let room = Infinity;
      const here = this.lanes.get(c.tile * 4 + c.heading)!;
      for (const other of here)
        if (other !== c && other.distance > c.distance)
          room = Math.min(
            room,
            other.distance - c.distance - c.half - other.half - gap,
          );
      if (c.out >= 0) {
        const ahead = this.lanes.get(c.next * 4 + c.out);
        if (ahead)
          for (const v of ahead)
            // Keep the turning area exclusive until the returning car leaves.
            room = Math.min(
              room,
              reversing(v.heading, v.out)
                ? left - c.half - gap
                : left + v.distance - c.half - v.half - gap,
            );
        if (junction(this.masks[c.next]) && !c.entered) {
          const stop = left - c.half - 3;
          if (room >= stop && this.clear(c)) {
            if (stop <= 4) {
              this.reserve(c.next, c);
              c.entered = true;
            }
          } else room = Math.min(room, stop);
        }
      }
      const turn = c.heading !== c.out || (left < 24 && c.planned !== c.out);
      const speed = Math.min(
        c.cruise * (turn ? 0.75 : 1),
        reversing(c.heading, c.out) ? turnLimit(c.distance) : Infinity,
        Math.sqrt(2 * 110 * Math.max(0, room)),
      );
      c.speed = Math.max(0, Math.min(c.speed + 72 * dt, speed));
      const travel = Math.max(0, Math.min(room, c.speed * dt));
      c.wait = travel < 0.001 ? c.wait + dt : 0;
      c.distance += travel;
      if (c.distance >= c.length) {
        if (c.out < 0) {
          this.cars.splice(i, 1);
          continue;
        }
        c.distance -= c.length;
        c.tile = c.next;
        c.heading = c.out;
        c.out = c.planned;
        c.entered = false;
        c.length = laneLength(c.heading, c.out);
        c.next = c.out < 0 ? -1 : c.tile + step[c.out];
        c.planned = c.next < 0 ? -1 : this.choose(c.next, c.out, c.row);
      }
      position(c, c.tile, c.heading, c.out, c.distance);
    }
    if (this.cars.length < this.target && this.elapsed >= this.nextSpawn) {
      this.spawn(false);
      this.nextSpawn = this.elapsed + 450;
    }
  }
  advance(ms: number) {
    const elapsed = Math.min(150, ms);
    const n = Math.ceil(elapsed / (1000 / 60));
    for (let i = 0; i < n; i++) this.update(elapsed / n / 1000);
  }
}
