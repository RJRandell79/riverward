import { expect, test } from "vitest";
import { stresswick } from "../src/stresswick";
import { analyse } from "../src/core/simulation";
import { encode } from "../src/core/save";

test("the phone fixture reproduces the sustained performance benchmark", () => {
  const city = stresswick();
  const s = analyse(city);
  expect(city.name).toBe("Stresswick");
  expect(s.pop).toBe(12000);
  expect(s.zones).toHaveLength(195);
  expect(s.roads.size).toBe(1067);
  expect(s.zones.every(i => s.access.has(i) && s.powered.has(i))).toBe(true);
  expect(encode(stresswick())).toBe(encode(city));
});
