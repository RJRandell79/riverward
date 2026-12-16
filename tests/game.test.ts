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
