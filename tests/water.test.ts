import { LandscapeCache } from "../src/rendering/landscape";
import { expect, test } from "vitest";
import { atlases, productionManifest, validate } from "../src/rendering/atlas";
import {
  waterSprites,
  waterSheet,
  waterLayers,
  exposedCorners,
} from "../src/rendering/water";
import { shorelineMasks } from "../src/rendering/connectivity";
import { N } from "../src/core/grid";

test("water sheet is registered for gameplay and all cells have unique aligned sources", () => {
  expect(productionManifest.filter((s) => s.atlas === "water")).toEqual(
    waterSprites,
  );
  expect(atlases.water).toBe(waterSheet);
  validate(productionManifest);
  expect(new Set(waterSprites.map((s) => [s.x, s.y].join())).size).toBe(31);
  for (const s of waterSprites) {
    expect([s.width, s.height, s.x % 64, s.y % 64]).toEqual([64, 64, 0, 0]);
    expect(s.environment === "Shoreline").toBe(!!s.transitionMask);
  }
});

test("every neighbourhood draws a bed, surface and only the required bank and caps", () => {
  const ids = new Set(waterSprites.map((s) => s.id));
  const used = new Set<string>();
  for (let edges = 0; edges < 16; edges++)
    for (let corners = 0; corners < 16; corners++) {
      const id = edges * 16 + corners;
      const layers = waterLayers("River", id, edges, corners);
      expect(layers).toEqual(waterLayers("River", id, edges, corners));
      expect(layers[0]).toMatch(/^water-/);
      expect(layers[1]).toMatch(/^ripple-/);
      expect(layers.filter((s) => s.startsWith("bank-"))).toEqual(
        edges ? ["bank-" + edges] : [],
      );
      const adjacent = [3, 6, 12, 9];
      for (let i = 0; i < 4; i++) {
        const required = !!(corners & (1 << i)) && !(edges & adjacent[i]);
        expect(layers.includes("cape-" + i)).toBe(required);
        if (!(edges & (1 << i))) expect(layers).not.toContain("reeds-" + i);
      }
      for (const layer of layers) {
        expect(ids.has(layer)).toBe(true);
        used.add(layer);
      }
    }
  expect(used).toEqual(ids);
});

test("a forest and a rock frame a narrow stream without entering the water layer", () => {
  const map = Array<string>(N * N).fill("Water");
  const id = N + 1;
  expect(shorelineMasks(map, 0)).toEqual({ cardinal: 0, diagonal: 0 });
  map[id - 1] = "Forest";
  map[id + 1] = "Rock";
  const { cardinal, diagonal } = shorelineMasks(map, id);
  expect(cardinal).toBe(10);
  expect(waterLayers("River", id, cardinal, diagonal)).toContain("bank-10");
  expect(exposedCorners(10, 15)).toBe(0);
  map[id - N] = "Grass";
  map[id + N] = "Grass";
  expect(shorelineMasks(map, id).cardinal).toBe(15);
  expect(exposedCorners(0, 15)).toBe(15);
});

test("water cache preserves gallery choices and resets for another map or city", () => {
  const cache = new LandscapeCache();
  const map = Array<string>(N * N).fill("Water");
  const id = N + 1;
  map[0] = "Rock";
  cache.sync("River", map);
  const original = cache.waterAt(id, 0, 8);
  expect(original).toEqual(waterLayers("River", id, 0, 8));
  cache.sync("River", map);
  expect(cache.waterAt(id, 0, 8)).toBe(original);
  const changed = map.slice();
  changed[1] = "Forest";
  cache.sync("River", changed);
  expect(cache.waterAt(id, 1, 8)).toEqual(waterLayers("River", id, 1, 8));
  cache.sync("Lake", changed);
  expect(cache.waterAt(id, 1, 8)).toEqual(waterLayers("Lake", id, 1, 8));
  cache.sync("River", map);
  expect(cache.waterAt(id, 0, 8)).toEqual(original);
});
