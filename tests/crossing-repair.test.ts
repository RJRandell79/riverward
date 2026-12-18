import { expect, test } from "vitest";
import { commit, ConstructionHistory, preview, type Tool } from "../src/core/commands";
import { price } from "../src/core/config";
import { index, N, point } from "../src/core/grid";
import { decode, encode } from "../src/core/save";
import { starter } from "../src/core/starter";
import { city, terrain } from "../src/core/world";

const map = Array<string>(N * N).fill("Grass");
const at = (tool: Tool, x: number, y: number, u = x, v = y) =>
  ({ tool, a: { x, y }, b: { x: u, y: v } });

test("a cleared crossing can be rebuilt road first, then cable, with separate costs and undo", () => {
  for (const vertical of [false, true]) {
    const across = (tool: Tool) => at(tool, 30, 32, 34, 32);
    const down = (tool: Tool) => at(tool, 32, 30, 32, 34);
    const road = commit(city(), map, vertical ? down("Road") : across("Road"));
    const original = commit(road, map, vertical ? across("Line") : down("Line"));
    const id = index({ x: 32, y: 32 });
    expect(original.lots[id].kind).toBe("Crossing");
    const h = new ConstructionHistory();
    const empty = h.apply(original, map, at("Clear", 32, 32));
    expect(empty.lots[id]).toBeUndefined();
    const repaired = h.apply(empty, map, at("Road", 32, 32));
    expect(repaired.lots[id].kind).toBe("Road");
    expect(repaired.cash).toBe(empty.cash - price.Road);
    const wired = h.apply(repaired, map, at("Line", 32, 32));
    expect(wired.lots).toEqual(original.lots);
    expect(wired.cash).toBe(repaired.cash - price.Line);
    expect(h.undo(wired)).toBe(repaired);
    expect(h.undo(repaired)).toBe(empty);
  }
});

test("neighbouring crossing repairs preserve the axis while a cable arm is missing", () => {
  let c = commit(city(), map, at("Road", 30, 32, 34, 32));
  c = commit(c, map, at("Line", 32, 30, 32, 34));
  c = commit(c, map, at("Clear", 32, 31));
  c = commit(c, map, at("Clear", 31, 32));
  expect(preview(c, map, at("Road", 32, 31)).error).toMatch(/90/);
  const restored = commit(c, map, at("Road", 30, 32, 34, 32));
  expect(restored.cash).toBe(c.cash - price.Road);
  expect(commit(restored, map, at("Line", 32, 31)).cash).toBe(restored.cash - price.Line);
});

test("restored Alderwick saves allow road replacement at every cleared crossing", () => {
  const c = decode(encode(starter()));
  const land = terrain(c.seed);
  const crossings = Object.keys(c.lots).map(Number).filter(id => c.lots[id].kind === "Crossing");
  expect(crossings.length).toBeGreaterThan(0);
  for (const id of crossings) {
    const { x, y } = point(id);
    const cleared = commit(c, land, at("Clear", x, y));
    expect(preview(cleared, land, at("Road", x, y)).error).toBe("");
    const restored = commit(cleared, land, at("Road", x, y));
    expect(restored.lots[id].kind).toBe("Road");
    if (x === 32 && y === 30) {
      // The original starter ran a cable along this street.
      expect(preview(restored, land, at("Line", x, y)).error).toMatch(/90/);
    }
  }
});
