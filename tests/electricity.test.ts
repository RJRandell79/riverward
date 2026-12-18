import { Camera } from "../src/camera";
import { render } from "../src/render";
import { ConstructionHistory } from "../src/core/commands";
import { city, type City } from "../src/core/world";
import { N } from "../src/core/grid";
import { analyse } from "../src/core/simulation";
import { decode, encode } from "../src/core/save";
import { expect, test, vi } from "vitest";
import {
  preload,
  atlases,
  productionManifest,
  validate,
} from "../src/rendering/atlas";
import {
  electricitySheet,
  electricitySprites,
  electricityId,
} from "../src/rendering/electricity";
import { perpendicularCrossing } from "../src/core/connectivity";

test("production uses all approved electricity sprites", () => {
  expect(atlases.electricity).toBe(electricitySheet);
  expect(productionManifest.filter((s) => s.atlas === "electricity")).toEqual(
    electricitySprites,
  );
  validate(productionManifest);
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

test("live wires survive save/load, crossing edits, demolition and undo", async () => {
  const map = Array(N * N).fill("Grass"),
    history = new ConstructionHistory();
  const a = { x: 32, y: 32 },
    vertical = { a: { x: 32, y: 31 }, b: { x: 32, y: 33 } },
    horizontal = { a: { x: 31, y: 32 }, b: { x: 33, y: 32 } };
  const cam = Object.assign(new Camera(), { w: 26, h: 26 });
  const g = { drawImage: vi.fn(), fillRect: vi.fn(), fillText: vi.fn() };
  const canvas = {
    width: 78,
    height: 78,
    getContext: () => g,
  } as unknown as HTMLCanvasElement;
  function slots(c: City) {
    g.drawImage.mockClear();
    render(canvas, cam, c, map, analyse(c), "Map");
    return g.drawImage.mock.calls.map(([, x, y]) => x / 64 + (6 * y) / 64);
  }
  const line = history.apply(city(), map, { tool: "Line", ...vertical });
  expect(slots(line)).toEqual([]);
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = electricitySheet.width;
      naturalHeight = electricitySheet.height;
      async decode() {}
    },
  );
  try {
    expect(await preload("electricity")).toBe(true);
    expect(slots(line)).toEqual([5]);
    const end = history.apply(line, map, {
      tool: "Clear",
      a: vertical.a,
      b: vertical.a,
    });
    expect(slots(end)).toEqual([4]);
    expect(slots(history.undo(end))).toEqual([5]);
    const crossing = history.apply(line, map, { tool: "Road", ...horizontal });
    expect(slots(crossing)).toEqual([16]);
    expect(slots(decode(encode(crossing)))).toEqual([16]);
    const empty = history.apply(crossing, map, { tool: "Clear", a, b: a });
    expect(slots(empty)).toEqual([]);
    expect(slots(history.undo(empty))).toEqual([16]);
    let zones = history.apply(city(), map, { tool: "Road", ...vertical });
    for (const x of [30, 34])
      zones = history.apply(zones, map, {
        tool: "Homes",
        a: { x, y: 32 },
        b: { x, y: 32 },
      });
    expect(slots(history.apply(zones, map, { tool: "Line", a, b: a }))).toEqual(
      [17],
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("historical overlaps retain existing wire axes", () => {
  expect(electricityId(5, 5)).toBe("span-5");
  expect(electricityId(10, 10)).toBe("span-10");
  expect(electricityId(15, 15)).toBeUndefined();
});
