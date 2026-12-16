import { expect, test } from "vitest";
import { index, point, near } from "../src/core/grid";
test("edges never wrap", () => {
  expect(index(point(4095))).toBe(4095);
  expect(index({ x: 64, y: 0 })).toBe(-1);
  expect(near(63)).toEqual([62, 127]);
});
import { terrain, city } from "../src/core/world";
import { Camera } from "../src/camera";
test("repeatable landscapes", () => {
  expect(terrain("x")).toEqual(terrain("x"));
  expect(terrain("x")).not.toEqual(terrain("y"));
});
test("zoom keeps anchor", () => {
  const c = new Camera(),
    p = { x: 103, y: 42 };
  const before = c.tile(p);
  c.move(p, p, 2);
  expect(c.tile(p)).toEqual(before);
});
import { commit, preview, type Tool } from "../src/core/commands";
const map = terrain("Alder");
const build = (tool: Tool, x: number, y: number, u = x, v = y) => ({
  tool,
  a: { x, y },
  b: { x: u, y: v },
});
test("Manhattan price, atomic rejection, snapshot refund", () => {
  const c = city(),
    r = commit(c, map, build("Road", 30, 30, 33, 31));
  expect(r.cash).toBe(c.cash - 60);
  expect(commit(r, map, build("Homes", 32, 31))).toBe(r);
  expect(
    commit(r, map, build("Line", 30, 28, 30, 32)).lots[30 * 64 + 30].kind,
  ).toBe("Crossing");
  expect(c.cash).toBe(12000);
  expect(c.lots).toEqual({});
});
test("bounds and bankruptcy", () => {
  const c = city();
  expect(commit(c, map, build("Coal", 0, 0))).toBe(c);
  c.cash = 5;
  expect(preview(c, map, build("Road", 30, 30)).error).toMatch(/funds/);
});
import { networks } from "../src/core/networks";
const town = () =>
  [
    build("Coal", 28, 27),
    build("Line", 30, 28, 37, 28),
    build("Road", 29, 32, 38, 32),
    build("Homes", 31, 30),
    build("Industry", 34, 30),
    build("Shops", 37, 30),
  ].reduce((c, b) => commit(c, map, b), city());
const home = 31 + 30 * 64;
test("disconnected feeders and split roads", () => {
  const c = town(),
    n = networks(c);
  expect(n.powered.has(home)).toBe(true);
  expect(n.access.get(home)).toEqual(n.access.get(home + 6));
  const split = networks(
    commit(commit(c, map, build("Clear", 30, 28)), map, build("Clear", 33, 32)),
  );
  expect(split.powered.has(home)).toBe(false);
  expect(split.access.get(home)).not.toEqual(split.access.get(home + 6));
});
import { analyse, tick } from "../src/core/simulation";
const run = (c: ReturnType<typeof city>, n: number) => {
  while (n--) c = tick(c);
  return c;
};
test("development, employment, yearly accounts and tax", () => {
  const c = run(town(), 11),
    s = analyse(c);
  expect(s.pop).toBe(80);
  expect(s.employed).toBe(40);
  expect(s.jobs).toBeGreaterThan(0);
  expect(tick(c).cash).toBe(c.cash + s.income - s.expense);
  expect(analyse({ ...c, tax: 16 }).income).toBeCloseTo(2 * s.income, -1);
  expect(run({ ...c, tax: 20 }, 24).lots[home].level).toBeLessThan(2);
});
test("disconnected land stays vacant and replay is stable", () => {
  expect(
    analyse(run(commit(town(), map, build("Clear", 28, 27)), 16)).pop,
  ).toBe(0);
  expect(run(town(), 40)).toEqual(run(town(), 40));
});
import { encode, decode } from "../src/core/save";
import { starter } from "../src/core/starter";
test("starter town and deterministic JSON continuation", () => {
  const c = starter();
  expect(analyse(c).pop).toBeGreaterThan(0);
  expect(tick(decode(encode(c)))).toEqual(tick(c));
  expect(() => decode("{}")).toThrow();
});
import { ConstructionHistory } from "../src/core/commands";
test("undo restores exact city after time passes and ignores failed builds", () => {
  const h = new ConstructionHistory(),
    c = town(),
    next = h.apply(c, map, build("Clear", 31, 30));
  expect(next.lots[home]).toBeUndefined();
  h.apply(next, map, build("Coal", 0, 0));
  expect(h.length).toBe(1);
  expect(h.undo(run(next, 6))).toEqual(c);
  expect(h.length).toBe(0);
});
test("station cannot supply more than its capacity", () => {
  const c = city(),
    flat = Array(4096).fill("Grass");
  let next = commit(c, flat, build("Coal", 2, 2));
  for (let x = 5; x < 50; x += 3) {
    next = commit(next, flat, build("Homes", x, 2));
    next.lots[128 + x].level = 3;
  }
  const stats = analyse(next);
  expect(stats.required).toBe(120);
  expect(stats.used).toBe(96);
  expect(stats.powered.has(175)).toBe(false);
});
test("a coal plant can drive a town into debt", () => {
  const c = commit(city("Alder", "Town", 1800), map, build("Coal", 31, 30));
  expect(run(c, 12).cash).toBe(-360);
});
test("reject malformed or overlapping save records", () => {
  const c = town();
  c.lots[home + 1] = c.lots[home];
  expect(() => decode(encode(c))).toThrow();
  expect(() => decode('{"version":2}')).toThrow();
});
