import { city, terrain } from "./world";
import { commitLegacyFixture, type Tool } from "./commands";
import { tick } from "./simulation";
export function starter() {
  let c = city();
  const map = terrain(c.seed);
  function add(tool: Tool, x: number, y: number, u = x, v = y) {
    c = commitLegacyFixture(c, map, { tool, a: { x, y }, b: { x: u, y: v } });
  }
  add("Road", 27, 30, 42, 30);
  add("Road", 27, 34, 42, 34);
  add("Road", 30, 25, 30, 38);
  add("Road", 38, 25, 38, 38);
  add("Coal", 40, 36);
  add("Line", 28, 26, 40, 26);
  add("Line", 42, 26, 42, 36);
  add("Line", 40, 26, 42, 26);
  add("Line", 27, 30, 42, 30);
  for (const x of [28, 32, 35, 40]) add(x === 35 ? "Shops" : "Homes", x, 28);
  for (const x of [28, 32, 35, 40])
    add(x === 40 ? "Industry" : x === 32 ? "Shops" : "Homes", x, 32);
  for (const x of [28, 32, 35]) add(x === 28 ? "Homes" : "Industry", x, 36);
  add("Line", 27, 38, 40, 38);
  add("Line", 38, 26, 38, 38);
  for (let m = 0; m < 13; m++) c = tick(c);
  return c;
}
