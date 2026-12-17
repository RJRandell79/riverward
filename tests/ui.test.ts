import { expect, it } from "vitest";
import { starter } from "../src/core/starter";
import { index } from "../src/core/grid";
import { analyse } from "../src/core/simulation";
import { demandBar, inspect, legend } from "../src/ui";

it("distinguishes a residential footprint from a road, crossing and open land", () => {
  const c = starter(),
    s = analyse(c);
  const read = (x: number, y: number) =>
    inspect(c, s, "Grass", index({ x, y }));
  const home = read(34, 31);
  expect(home).toContain("Residential");
  expect(read(32, 32)).toContain("Commercial");
  expect(read(40, 32)).toContain("Industrial");
  expect(home).toContain("residents");
  expect(home).toContain(s.outlook.get(index({ x: 35, y: 32 }))!.reason);
  expect(home).not.toContain("Traffic");
  expect(read(35, 34)).toContain("Traffic");
  expect(read(35, 34)).not.toContain("power");
  expect(read(35, 30)).toContain("Crossing");
  expect(read(35, 30)).toContain("Powered");
  expect(read(35, 40)).not.toMatch(/Traffic|residents|power/i);
});
it("labels overlay directions and coverage", () => {
  expect(legend("Map")).toBe("");
  expect(legend("Electricity")).toMatch(/Powered.*Off.*Empty/);
  expect(legend("Traffic")).toContain("roads only");
  expect(legend("Land value")).not.toBe(legend("Pollution"));
});

it.each([
  [-100, "negative", 50],
  [-64, "negative", 32],
  [0, "zero", 0],
  [64, "positive", 32],
  [100, "positive", 50],
] as const)("plots %i relative to the midpoint", (value, direction, size) => {
  const bar = demandBar(value);
  expect(bar).toContain(`data-direction="${direction}"`);
  expect(bar).toContain(`--size:${size}%`);
});
it("identifies a developed industry from any tile and hides the family on an empty zone", () => {
  const c = starter(),
    id = index({ x: 40, y: 32 });
  c.lots[id].level = 1;
  for (const dx of [-1, 0, 1])
    for (const dy of [-1, 0, 1])
      expect(
        inspect(c, analyse(c), "Grass", index({ x: 40 + dx, y: 32 + dy })),
      ).toContain("Warehousing and logistics");
  c.lots[id].level = 0;
  expect(inspect(c, analyse(c), "Grass", id)).not.toContain(
    "Warehousing and logistics",
  );
});
