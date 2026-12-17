import { expect, it } from "vitest";
import { starter } from "../src/core/starter";
import { index } from "../src/core/grid";
import { analyse } from "../src/core/simulation";
import { inspect, legend } from "../src/ui";

it("distinguishes a residential footprint from a road, crossing and open land", () => {
  const c = starter(),
    s = analyse(c);
  const read = (x: number, y: number) =>
    inspect(c, s, "Grass", index({ x, y }));
  const home = read(34, 31);
  expect(home).toContain("Homes");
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
