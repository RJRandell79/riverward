import { expect, it, vi } from "vitest";
import {
  manifest,
  key,
  validate,
  preload,
  sprite,
} from "../src/rendering/atlas";
import { layout, occupied } from "../src/rendering/residential";
import { bandFor } from "../src/core/appearance";
import { analyse, tick } from "../src/core/simulation";
import { starter } from "../src/core/starter";
import { decode, encode } from "../src/core/save";
import { render } from "../src/render";
import { Camera } from "../src/camera";
import { city } from "../src/core/world";
it("covers every band and variant with correctly anchored cells", () => {
  validate(manifest);
  expect(manifest.length).toBe(34);
  for (let b = 0; b < 4; b++)
    for (let s = 1; s <= 3; s++)
      for (let v = 0; v < (s === 1 ? 4 : 2); v++) {
        const n = s === 1 ? 1 : 3;
        expect(manifest.find((m) => m.id === key(s, b, v))).toMatchObject({
          stage: s,
          variant: v,
          band: b,
          width: n * 64,
          height: n * 64,
          anchor: [n >> 1, n >> 1],
        });
      }
  const m = manifest[0];
  for (const invalid of [
    m,
    { ...m, id: "x", x: 768 },
    { ...m, id: "x", width: 63 },
    { ...m, id: "x", atlas: "bad" },
    { ...m, id: "x", frames: ["missing"] },
  ]) {
    expect(() => validate([m, invalid])).toThrow();
  }
  const f = (n: number) => n;
  expect(sprite({} as CanvasRenderingContext2D, "missing", 0, 0, f, f)).toBe(
    false,
  );
  expect(sprite({} as CanvasRenderingContext2D, "marker", 0, 0, f, f)).toBe(
    false,
  );
});
it("adds houses to a stable ring and reverses exactly on decline", () => {
  let prev = layout("A", 10, 0, 2);
  expect(prev.filter((x) => x === "plot")).toHaveLength(8);
  expect(prev[4]).toBe("marker");
  for (let i = 0; i <= 8; i++) {
    const next = layout("A", 10, 1, 2, i * 5);
    expect(next[4]).toBe("marker");
    expect(next.filter((x) => x.startsWith("home"))).toHaveLength(i);
    prev.forEach((x, j) => {
      if (x !== "plot") expect(next[j]).toBe(x);
    });
    prev = next;
  }
  expect(occupied(1)).toBe(1);
  expect(occupied(50)).toBe(8);
  for (let l of [2, 3, 2]) expect(layout("A", 10, l, 2)).toHaveLength(1);
  expect(layout("A", 10, 1, 2)).toEqual(prev);
  expect(
    layout("A", 10, 0, 2).filter((x) => x.startsWith("home")),
  ).toHaveLength(0);
});
it("retains finishes around each boundary and migrates old cities", () => {
  for (const [b, t] of [40, 55, 69].entries()) {
    expect(bandFor(t)).toBe(b + 1);
    expect(bandFor(t - 1)).toBe(b);
    expect(bandFor(t + 1, b)).toBe(b);
    expect(bandFor(t + 2, b)).toBe(b + 1);
    expect(bandFor(t - 2, b + 1)).toBe(b + 1);
    expect(bandFor(t - 3, b + 1)).toBe(b);
  }
  const c = starter(),
    old = decode(JSON.stringify({ version: 1, city: c })),
    id = 28 * 64 + 28;
  expect(old.lots[id].appearance).toBeUndefined();
  expect(analyse(old)).toEqual(analyse(c));
  expect(decode(encode(c))).toEqual(c);
  c.lots[id].appearance = 4;
  expect(() => decode(encode(c))).toThrow();
});
it("keeps the economy and progression independent of artwork", () => {
  let a = starter(),
    b = starter();
  const random = vi.spyOn(Math, "random");
  try {
    for (let i = 0; i < 24; i++) {
      if (i === 6) a.tax = b.tax = 20;
      for (const [id, lot] of Object.entries(a.lots))
        if (lot.kind === "Homes") {
          lot.appearance = 0;
          layout(a.seed, +id, lot.level, 0);
        }
      a = tick(a);
      b = tick(b);
      expect(analyse(a)).toEqual(analyse(b));
      expect(a.cash).toBe(b.cash);
    }
    expect(random).not.toHaveBeenCalled();
  } finally {
    random.mockRestore();
  }
});
it("paints the whole 3×3 when only one corner is visible, with zoning below warnings", async () => {
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 768;
      naturalHeight = 896;
      async decode() {}
    },
  );
  try {
    await preload();
    const c = city(),
      cam = new Camera();
    c.lots[65] = { kind: "Homes", level: 3, progress: 0 };
    Object.assign(cam, { x: 2.5, y: 2.5, z: 80, w: 80, h: 80 });
    const g = { drawImage: vi.fn(), fillRect: vi.fn() };
    const canvas = {
      width: 240,
      height: 240,
      getContext: () => g,
    } as unknown as HTMLCanvasElement;
    render(canvas, cam, c, Array(4096).fill("Grass"), analyse(c), "Zoning");
    expect(g.drawImage).toHaveBeenCalledTimes(1);
    expect(g.drawImage.mock.calls[0].slice(3)).toEqual([
      192, 192, -480, -480, 720, 720,
    ]);
    expect(g.fillRect.mock.calls.at(-4)).toEqual([0, 0, 240, 240]);
  } finally {
    vi.unstubAllGlobals();
  }
});
