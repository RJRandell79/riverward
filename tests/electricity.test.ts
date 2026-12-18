import { expect, test } from "vitest";
import { atlases, productionManifest, validate } from "../src/rendering/atlas";
import {
  electricitySheet,
  electricitySprites,
  electricityId,
} from "../src/rendering/electricity";
import { perpendicularCrossing } from "../src/core/connectivity";

test("review atlas covers every line mask and stays out of live drawing", () => {
  expect(atlases).not.toHaveProperty("electricity");
  validate([...productionManifest, ...electricitySprites], {
    ...atlases,
    electricity: electricitySheet,
  });
  expect(new Set(electricitySprites.map((s) => s.x + "," + s.y)).size).toBe(18);
  for (let m = 0; m < 16; m++) {
    expect(electricitySprites[m]).toMatchObject({
      id: electricityId(m),
      environment: "Line",
      layer: "electricity",
      width: 64,
      height: 64,
      connectivity: m,
    });
  }
  expect(electricityId(16)).toBeUndefined();
});

test("only perpendicular spans cross roads and zone endpoints need no pole", () => {
  for (let road = 0; road < 16; road++) {
    if (road !== 5 && road !== 10)
      expect(electricityId(0, road)).toBeUndefined();
    for (let wire = 0; wire < 16; wire++) {
      if (!perpendicularCrossing(road, wire)) continue;
      const span = electricitySprites.find(
        (s) => s.id === electricityId(wire, road),
      );
      expect(span).toMatchObject({
        environment: "Crossing",
        connectivity: wire,
        layer: "electricity",
      });
      for (const visible of [0, wire & 3, wire & 12])
        expect(electricityId(visible, road)).toBe(span?.id);
    }
  }
});

test("opposite edges align both wires on poles and unsupported spans", () => {
  for (const s of electricitySprites) {
    const a = s.attachments!,
      m = s.connectivity!;
    for (const [bit, key, points] of [
      [
        1,
        "n",
        [
          [25, 0],
          [39, 0],
        ],
      ],
      [
        2,
        "e",
        [
          [63, 16],
          [63, 30],
        ],
      ],
      [
        4,
        "s",
        [
          [25, 63],
          [39, 63],
        ],
      ],
      [
        8,
        "w",
        [
          [0, 16],
          [0, 30],
        ],
      ],
    ] as const)
      expect([a[key + "1"], a[key + "2"]]).toEqual(
        m & bit ? points : [undefined, undefined],
      );
  }
});
