import { Camera, MAX_ZOOM } from "../src/camera";
import { render } from "../src/render";
import { ConstructionHistory } from "../src/core/commands";
import { analyse } from "../src/core/simulation";
import { city, type City } from "../src/core/world";
import { N } from "../src/core/grid";

import { expect, test, vi } from "vitest";
import {
  preload,
  atlases,
  productionManifest,
  validate,
} from "../src/rendering/atlas";
import {
  roadSprites,
  roadDetail,
  roadSheet,
  signalLenses,
} from "../src/rendering/roads";

test("production uses the approved sheet for every road mask", () => {
  expect(productionManifest.filter((s) => s.atlas === "roads")).toEqual(
    roadSprites,
  );
  expect(atlases.roads).toBe(roadSheet);
  validate(productionManifest);
  expect(new Set(roadSprites.map((s) => [s.x, s.y].join())).size).toBe(35);
  expect(
    roadSprites.filter((s) => s.variant === 0).map((s) => s.connectivity),
  ).toEqual(Array.from({ length: 16 }, (_, i) => i));
  for (const s of roadSprites) {
    expect(s).toMatchObject({
      width: 64,
      height: 64,
      layer: "road",
      environment: "Road",
    });
    expect([s.x % 64, s.y % 64]).toEqual([0, 0]);
  }
});

test("signals and lamps are separate, maximum zoom only, and skip crossings", () => {
  for (let mask = 0; mask < 16; mask++) {
    for (const z of [19, 26, 64, MAX_ZOOM - 0.01])
      expect(roadDetail(mask, z, 0, 0)).toBeUndefined();
    expect(roadDetail(mask, MAX_ZOOM, 0, 0, true)).toBeUndefined();
    const detail = roadDetail(mask, MAX_ZOOM, 0, 0);
    if ([5, 10, 7, 11, 13, 14, 15].includes(mask)) {
      expect(roadSprites.find((s) => s.id === detail)).toMatchObject({
        variant: 1,
        connectivity: mask,
      });
    } else expect(detail).toBeUndefined();
  }
  expect(roadDetail(5, MAX_ZOOM, 0, 1)).toBeUndefined();
  expect(roadDetail(10, MAX_ZOOM, 1, 0)).toBeUndefined();
  expect(roadDetail(5, MAX_ZOOM, 1, 2)).toBe("furniture-5");
  expect(roadDetail(10, MAX_ZOOM, 2, 1)).toBe("furniture-10");
});

test("lens states stay on their approach and never add a missing arm", () => {
  for (const mask of [7, 11, 13, 14, 15]) {
    const ids = signalLenses(mask);
    expect(ids.length).toBe((mask === 15 ? 4 : 3) - (mask & 1));
    for (let side = 0; side < 4; side++) {
      const color = side % 2 ? "red" : "green";
      expect(ids.includes(`signal-${side}-${color}`)).toBe(
        side !== 0 && Boolean(mask & (1 << side)),
      );
    }
  }
  expect(signalLenses(10)).toEqual([]);
  for (const color of ["red", "amber", "green"] as const) {
    const ids = signalLenses(15, color, color);
    expect(ids).toHaveLength(3);
    ids.forEach((id, i) => {
      const side = i + 1;
      const frame = roadSprites.find((s) => s.id === id)!;
      expect(frame.x).toBe(side * 64);
      expect(frame.id).toBe(`signal-${side}-${color}`);
    });
  }
});

test("live road layers follow edits, crossings, zoom and undo on one canvas", async () => {
  const map = Array(N * N).fill("Grass");
  const history = new ConstructionHistory();
  const horizontal = history.apply(city(), map, {
    tool: "Road",
    a: { x: 31, y: 32 },
    b: { x: 33, y: 32 },
  });
  const vertical = { a: { x: 32, y: 31 }, b: { x: 32, y: 33 } };
  const cam = Object.assign(new Camera(), { w: 26, h: 26 });
  const paints: string[] = [];
  const g = {
    set fillStyle(color: string) {
      paints.push(color);
    },
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
  };
  const canvas = {
    width: 78,
    height: 78,
    getContext: () => g,
  } as unknown as HTMLCanvasElement;
  function slots(c: City, zoom = MAX_ZOOM) {
    cam.z = zoom;
    g.drawImage.mockClear();
    g.fillRect.mockClear();
    render(canvas, cam, c, map, analyse(c), "Map");
    return g.drawImage.mock.calls.map(([, x, y]) => x / 64 + y / 16);
  }
  expect(slots(horizontal)).toEqual([]);
  expect(paints).toContain("#525865");
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = roadSheet.width;
      naturalHeight = roadSheet.height;
      async decode() {}
    },
  );
  try {
    expect(await preload("roads")).toBe(true);
    expect(slots(horizontal)).toEqual([10, 17]);
    const crossing = history.apply(horizontal, map, {
      tool: "Line",
      ...vertical,
    });
    expect(slots(crossing)).toEqual([10]);
    expect(slots(history.undo(crossing))).toEqual([10, 17]);
    const junction = history.apply(horizontal, map, {
      tool: "Road",
      ...vertical,
    });
    expect(slots(junction, 26)).toEqual([15]);
    expect(slots(junction)).toEqual([15, 22, 25, 34, 27]);
    const tee = history.apply(junction, map, {
      tool: "Clear",
      a: vertical.a,
      b: vertical.a,
    });
    expect(slots(tee)).toEqual([14, 21, 25, 34, 27]);
    expect(slots(history.undo(tee))).toEqual([15, 22, 25, 34, 27]);
  } finally {
    vi.unstubAllGlobals();
  }
});
