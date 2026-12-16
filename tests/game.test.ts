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
