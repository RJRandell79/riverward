import { expect, it, vi } from "vitest";
import {
  manifest,
  atlases,
  industrialId,
  industrialKey,
  industrialSite,
  industrialFamilies,
  commercialId,
  commercialKey,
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
  expect(manifest.filter((m) => m.category === "Homes")).toHaveLength(34);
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
      set src(url: string) {
        const atlas = Object.values(atlases).find((a) => a.url === url)!;
        this.naturalHeight = atlas.height;
        this.naturalWidth = atlas.width;
      }
      async decode() {}
    },
  );
  try {
    expect(await preload()).toBe(true);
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
    c.lots[65] = { kind: "Coal", level: 0, progress: 0 };
    g.drawImage.mockClear();
    render(canvas, cam, c, Array(4096).fill("Grass"), analyse(c), "Map");
    expect(g.drawImage).toHaveBeenCalledTimes(1);
    expect(g.drawImage).toHaveBeenCalledWith(
      expect.objectContaining({ naturalWidth: 192, naturalHeight: 192 }),
      0,
      0,
      192,
      192,
      -480,
      -480,
      720,
      720,
    );
    c.lots[65].kind = "Shops";
    for (const stage of [1, 2, 3, 2, 1])
      for (let band = 0; band < 4; band++) {
        c.lots[65].level = stage;
        c.lots[65].appearance = band;
        g.drawImage.mockClear();
        render(canvas, cam, c, Array(4096).fill("Grass"), analyse(c), "Zoning");
        expect(g.drawImage).toHaveBeenCalledTimes(1);
        const [image, sx, sy, ...dims] = g.drawImage.mock.calls[0];
        expect(image.naturalHeight).toBe(1152);
        expect(sx).toBe(band * 192);
        expect(Math.floor(sy / 384)).toBe(stage - 1);
        expect(dims).toEqual([192, 192, -480, -480, 720, 720]);
      }
    c.lots[65].level = 0;
    const fillText = vi.fn();
    Object.assign(g, { fillText });
    g.drawImage.mockClear();
    render(canvas, cam, c, Array(4096).fill("Grass"), analyse(c), "Map");
    expect(g.drawImage).not.toHaveBeenCalled();
    expect(fillText.mock.calls[0][0]).toBe("C");
    c.lots[65] = { kind: "Industry", level: 0, progress: 0 };
    const { family, variant } = industrialSite(c.seed, 65);
    for (const level of [0, 1, 2, 3, 2, 1, 0]) {
      c.lots[65].level = level;
      g.drawImage.mockClear();
      fillText.mockClear();
      const stats = analyse(c);
      stats.value[65] = level % 2 ? 0 : 80;
      render(canvas, cam, c, Array(4096).fill("Grass"), stats, "Zoning");
      if (!level) {
        expect(g.drawImage).not.toHaveBeenCalled();
        expect(fillText.mock.calls[0][0]).toBe("I");
      } else {
        expect(g.drawImage).toHaveBeenCalledTimes(1);
        const [image, ...dims] = g.drawImage.mock.calls[0];
        expect(image.naturalWidth).toBe(1152);
        expect(dims).toEqual([
          ((level - 1) * 2 + variant) * 192,
          family * 192,
          192,
          192,
          -480,
          -480,
          720,
          720,
        ]);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
it("maps the 24 approved commercial cells and preserves each plot's variant", () => {
  expect(manifest.filter((m) => m.category === "Shops")).toHaveLength(24);
  const variants = new Set();
  for (let id = 0; id < 64; id++) {
    const variant = Number(commercialId("Alder", id, 1, 0).slice(-1));
    variants.add(variant);
    for (let stage = 1; stage <= 3; stage++)
      for (let band = 0; band < 4; band++) {
        const name = commercialId("Alder", id, stage, band);
        expect(name).toBe(commercialKey(stage, band, variant));
        expect(manifest.find((m) => m.id === name)).toMatchObject({
          category: "Shops",
          atlas: "commercial",
          x: band * 192,
          y: ((stage - 1) * 2 + variant) * 192,
          width: 192,
          height: 192,
          anchor: [1, 1],
          stage,
          band,
          variant,
        });
      }
  }
  expect(variants).toEqual(new Set([0, 1]));
});
it("loads older commercial lots, retains finishes through monthly changes and rejects invalid bands", () => {
  const c = starter(),
    id = 28 * 64 + 35;
  delete c.lots[id].appearance;
  const old = decode(encode(c));
  expect(old.lots[id].appearance).toBeUndefined();
  const stats = analyse(old);
  const next = tick(old, stats);
  expect(next.lots[id].appearance).toBe(bandFor(stats.value[id]));
  next.lots[id].appearance = 2;
  const saved = decode(encode(next));
  const s = analyse(saved);
  s.value[id] = 69;
  expect(tick(saved, s).lots[id].appearance).toBe(2);
  s.value[id] = 71;
  expect(tick(saved, s).lots[id].appearance).toBe(3);
  saved.lots[id].appearance = -1;
  expect(() => decode(encode(saved))).toThrow();
});
it("leaves employment, tax and commercial promotion independent of land-value artwork", () => {
  let a = starter(),
    b = starter();
  for (let i = 0; i < 16; i++) {
    for (const [id, lot] of Object.entries(a.lots))
      if (lot.kind === "Shops") {
        lot.appearance = 0;
        b.lots[+id].appearance = 3;
      }
    if (i === 4) a.tax = b.tax = 20;
    a = tick(a);
    b = tick(b);
    expect(analyse(a)).toEqual(analyse(b));
    expect(a.cash).toBe(b.cash);
  }
});
it("covers all industrial families, stages and variants without land-value bands", () => {
  const cells = manifest.filter((m) => m.category === "Industry");
  expect(cells).toHaveLength(36);
  expect(industrialFamilies).toHaveLength(6);
  const selected = new Set();
  for (let i = 0; i < 4096; i++)
    for (let stage = 1; stage <= 3; stage++)
      selected.add(industrialId("Alder", i, stage));
  expect(selected).toEqual(new Set(cells.map((m) => m.id)));
  for (let family = 0; family < 6; family++)
    for (let stage = 1; stage <= 3; stage++)
      for (let v = 0; v < 2; v++) {
        const cell = cells.find(
          (m) => m.id === industrialKey(stage, family, v),
        );
        expect(cell?.band).toBeUndefined();
        expect(cell).toMatchObject({
          family,
          stage,
          variant: v,
          atlas: "industrial",
          x: ((stage - 1) * 2 + v) * 192,
          y: family * 192,
          width: 192,
          height: 192,
          anchor: [1, 1],
        });
      }
});
it("reconstructs industrial sites in v1 and v2 without altering pollution, jobs or saves", () => {
  const c = starter(),
    before = encode(c),
    stats = analyse(c);
  for (const version of [1, 2]) {
    const restored = decode(JSON.stringify({ version, city: c }));
    for (const id of stats.zones)
      if (c.lots[id].kind === "Industry") {
        expect(industrialSite(restored.seed, id)).toEqual(
          industrialSite(c.seed, id),
        );
        expect(restored.lots[id].appearance).toBeUndefined();
      }
    expect(analyse(restored)).toEqual(stats);
  }
  expect(encode(c)).toBe(before);
});
