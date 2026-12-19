import { expect, it } from "vitest";
import {
  industrialSiteEffects,
  industryNotes,
} from "../src/animation/effects/industry";
import { industrialFamilies, manifest } from "../src/rendering/atlas";

it("covers all 36 masters without placing exhaust on sealed roofs", () => {
  expect(industryNotes).toHaveLength(industrialFamilies.length);
  const sites = manifest.filter((m) => m.atlas === "industrial");
  expect(sites).toHaveLength(36);
  for (const m of sites) {
    const family = m.family!,
      stage = m.stage;
    const site = industrialSiteEffects("works", 10, family, stage, m.variant);
    expect(site.parts.length + site.vents.length).toBeGreaterThan(0);
    expect(site.vents).toHaveLength([0, 1, stage, stage, stage, 0][family]);
    for (const { source } of site.vents) {
      expect(source.kind).toBe(family === 3 ? "smoke" : "steam");
      if (family === 1 || family === 2)
        expect(site.parts).toContainEqual(
          expect.objectContaining({ kind: "fan", x: source.x, y: source.y }),
        );
    }
    for (const { x, y } of [
      ...site.parts,
      ...site.vents.map((v) => v.source),
    ]) {
      expect(x).toBeGreaterThan(0);
      expect(y).toBeGreaterThan(0);
      expect(x).toBeLessThan(m.width);
      expect(y).toBeLessThan(m.height);
    }
  }
});
it("mirrors the actual stack spacing and staggers neighbouring works", () => {
  const works = (id: number, v: number) =>
    industrialSiteEffects("works", id, 3, 3, v);
  const stackXs = (v: number) => works(1, v).vents.map((e) => e.source.x);
  expect(stackXs(0)).toEqual([155, 134, 113]);
  expect(stackXs(1)).toEqual([23, 44, 65]);
  expect(works(1, 1)).toEqual(works(1, 1));
  expect(works(1, 1).vents[0].particles).not.toEqual(
    works(4, 1).vents[0].particles,
  );
});
