import { expect, it } from "vitest";
import { emitter, puff, stride } from "../src/animation/effects/emissions";

const tower = { x: 36, y: 24, kind: "steam" } as const;
const west = emitter("test", 17, tower, "west");
const stack = emitter("test", 17, { x: 156, y: 12, kind: "smoke" }, "stack");

it("reproduces independent tower phases without advancing the city", () => {
  expect(emitter("test", 17, tower, "west")).toEqual(west);
  const east = emitter("test", 17, { ...tower, x: 98 }, "east");
  expect(east.particles[0].offset).not.toBe(west.particles[0].offset);
  expect(east.duration).not.toBe(west.duration);
  expect([west, east, stack].reduce((n, e) => n + e.particles.length, 0)).toBe(
    38,
  );
});
it("rises, expands and drifts east before a transparent reset", () => {
  for (const e of [west, stack]) {
    const at = (t: number) =>
      puff(
        { x: 0, y: 0, size: 0, opacity: 0 },
        e,
        0,
        (1 - e.particles[0].offset + t) * e.duration,
      );
    const early = at(0.1),
      late = at(0.9);
    expect(at(0).opacity).toBeCloseTo(0);
    expect(at(0).y).toBeCloseTo(e.source.y);
    expect(late.y).toBeLessThan(early.y);
    expect(late.x).toBeGreaterThan(early.x);
    expect(late.size).toBeGreaterThan(early.size);
    expect(late.opacity).toBeLessThan(early.opacity);
    expect(at(0.99999).opacity).toBeCloseTo(0);
  }
});
it("thins the same particle sets with distance and reduced motion", () => {
  expect([80, 26, 10].map((z) => stride("Reduced", z))).toEqual([2, 4, 6]);
  expect(stride("Full", 80)).toBe(1);
  expect(stride("Off", 80)).toBe(0);
});
