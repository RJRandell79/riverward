import { expect, it } from "vitest";
import { surface, type WaterCell } from "../src/animation/effects/water";
import { waterActivity } from "../src/rendering/water-activity";
import { exposedCorners } from "../src/rendering/water";

const view = { left: 0, top: 0, right: 10, bottom: 10 };
const noop = () => {};
function painter(fillRect: (...a: number[]) => void) {
  return {
    save: noop,
    restore: noop,
    fillRect,
  } as unknown as CanvasRenderingContext2D;
}

it("keeps the whole mark clear of banks, exposed corners and tile seams across 256 neighbourhoods", () => {
  for (let id = 0; id < 256; id++) {
    const c = id & 15,
      d = id >> 4,
      caps = exposedCorners(c, d);
    const cell = { ...surface("delta", id, c, d), x: 0, y: 0, offset: 0 };
    const g = painter((x, y, w, h) => {
      const inset = [y, 64 - x - w, 64 - y - h, x];
      for (let side = 0; side < 4; side++) {
        if (inset[side] < 1 || (c & (1 << side) && inset[side] < 14))
          throw Error("bank " + id);
        if (
          caps & (1 << side) &&
          Math.hypot(inset[side], inset[(side + 1) % 4]) < 14
        )
          throw Error("cape " + id);
      }
    });
    for (let step = 0; step < 180; step++)
      waterActivity(g, [cell], (cell.period * step) / 60, "Full", 64, 64, view);
  }
});
it("stays inside the viewport and motion budgets even when every mark peaks together", () => {
  const cells: WaterCell[] = Array.from({ length: 100 }, (_, i) => ({
    ...surface("pool", i, 0, 0),
    x: i % 10,
    y: Math.floor(i / 10),
    offset: 0.2,
    priority: 0,
  }));
  const g = painter(noop);
  expect(waterActivity(g, cells, 0, "Full", 80, 80, view)).toBe(48);
  expect(waterActivity(g, cells, 0, "Reduced", 80, 80, view)).toBe(16);
  expect(waterActivity(g, cells, 0, "Full", 10, 10, view)).toBe(12);
  expect(waterActivity(g, cells, 0, "Off", 80, 80, view)).toBe(0);
  expect(
    waterActivity(g, cells, 0, "Full", 80, 80, {
      ...view,
      right: 1,
      bottom: 1,
    }),
  ).toBe(1);
});
it("preserves phases on reload and varies neighbouring water", () => {
  const a = surface("lake", 12, 1, 0);
  expect(surface("lake", 12, 1, 0)).toEqual(a);
  expect(surface("lake", 13, 1, 0).period).not.toEqual(a.period);
  expect(a.marks[1].shallow).toBe(true);
});
