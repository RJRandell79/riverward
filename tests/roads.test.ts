import { expect, test } from "vitest";
import { atlases, productionManifest, validate } from "../src/rendering/atlas";
import { roadSprites, roadDetail, roadSheet } from "../src/rendering/roads";
import { MAX_ZOOM } from "../src/camera";

test("review sheet covers every road mask once and is isolated from gameplay", () => {
  expect(productionManifest.some((s) => s.atlas === "roads")).toBe(false);
  validate([...productionManifest, ...roadSprites], {
    ...atlases,
    roads: roadSheet,
  });
  expect(new Set(roadSprites.map((s) => [s.x, s.y].join())).size).toBe(23);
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
