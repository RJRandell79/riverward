import { test, expect, vi } from "vitest";
import {
  atlases,
  manifest,
  productionManifest,
  preload,
  validate,
  sprite,
} from "../src/rendering/atlas";
import { electricitySprites } from "../src/rendering/electricity";
import { roadSprites } from "../src/rendering/roads";
import { waterSprites } from "../src/rendering/water";
import { kinds, landscape, sample, sheet } from "../src/rendering/landscape";

import { render } from "../src/render";
import { Camera } from "../src/camera";
import { analyse } from "../src/core/simulation";
import { city, type City } from "../src/core/world";
import { ConstructionHistory } from "../src/core/commands";
import { N, index } from "../src/core/grid";

test("production uses the approved landscape cells alongside all building records", () => {
  validate(productionManifest);
  expect(productionManifest).toEqual([
    ...manifest,
    ...landscape,
    ...waterSprites,
    ...roadSprites,
    ...electricitySprites,
  ]);
  expect(atlases.landscape).toBe(sheet);
  expect(new Set(landscape.map((s) => [s.x, s.y].join())).size).toBe(22);
  expect(
    kinds.map((k) => landscape.filter((s) => s.environment === k).length),
  ).toEqual([8, 8, 6]);
  for (const s of landscape) {
    expect([s.x % 64, s.y % 64, s.width, s.height]).toEqual([0, 0, 64, 64]);
    expect(s.layer).toBe(s.environment === "Grass" ? "terrain" : "detail");
    expect(
      sprite({} as CanvasRenderingContext2D, s.id, 0, 0, Number, Number),
    ).toBe(false);
  }
});
test("review scenes select reproducible variants across all three rows", () => {
  for (const kind of kinds) {
    const picks = () =>
      Array.from({ length: 512 }, (_, i) => sample("Alder Glen", i, kind));
    expect(picks()).toEqual(picks());
    expect(new Set(picks())).toEqual(
      new Set(landscape.filter((s) => s.environment === kind).map((s) => s.id)),
    );
  }
});

test("map draws approved layers, clears woodland during construction and restores it on undo", async () => {
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = sheet.width;
      naturalHeight = sheet.height;
      async decode() {}
    },
  );
  try {
    const cam = Object.assign(new Camera(), {
      x: 32.5,
      y: 32.5,
      z: 26,
      w: 26,
      h: 26,
    });
    const g = { drawImage: vi.fn(), fillText: vi.fn(), fillRect: vi.fn() };
    const canvas = {
      width: 78,
      height: 78,
      getContext: () => g,
    } as unknown as HTMLCanvasElement;
    const a = { x: 32, y: 32 },
      id = index(a),
      c = city(),
      history = new ConstructionHistory();
    const forest = Array<string>(N * N).fill("Forest");
    function draw(state: City, map = forest) {
      g.drawImage.mockClear();
      render(canvas, cam, state, map, analyse(state), "Map");
      return g.drawImage.mock.calls.map((call) => call.slice(1));
    }
    function expected(state: City, kind: "Grass" | "Forest" | "Rock") {
      const s = landscape.find((s) => s.id === sample(state.seed, id, kind))!;
      return [s.x, s.y, 64, 64, 0, 0, 78, 78];
    }
    expect(draw(c)).toEqual([]); // procedural fallback before preload
    expect(await preload("landscape")).toBe(true);
    const original = [expected(c, "Grass"), expected(c, "Forest")];
    expect(draw(c)).toEqual(original);
    for (const tool of ["Road", "Line", "Homes"] as const) {
      const built = history.apply(c, forest, { tool, a, b: a });
      expect(draw(built)).toEqual(tool === "Homes" ? [] : [original[0]]);
      expect(draw(history.undo(built))).toEqual(original);
    }
    const other = city("Other");
    expect(draw(other)).toEqual([
      expected(other, "Grass"),
      expected(other, "Forest"),
    ]);
    expect(draw(other, Array(N * N).fill("Rock"))).toEqual([
      expected(other, "Grass"),
      expected(other, "Rock"),
    ]);
    expect(draw(other, Array(N * N).fill("Water"))).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }
});
