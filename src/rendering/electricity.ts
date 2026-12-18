import url from "/electricity.png?url";
import { createRenderer, type Sprite } from "./atlas";
import { TILE } from "./tile";

// Independent review renderer. Do not preload these images on the live map.
export const electricitySheet = { url, width: 6 * TILE, height: 3 * TILE };
export const electricitySprites = Array.from(
  { length: 18 },
  (_, slot): Sprite => {
    const environment = slot < 16 ? "Line" : "Crossing";
    const connectivity = slot < 16 ? slot : slot === 16 ? 5 : 10;
    const attachments: Record<string, [number, number]> = {};
    if (connectivity & 1) {
      attachments.n1 = [25, 0];
      attachments.n2 = [39, 0];
    }
    if (connectivity & 2) {
      attachments.e1 = [63, 16];
      attachments.e2 = [63, 30];
    }
    if (connectivity & 4) {
      attachments.s1 = [25, 63];
      attachments.s2 = [39, 63];
    }
    if (connectivity & 8) {
      attachments.w1 = [0, 16];
      attachments.w2 = [0, 30];
    }
    return {
      id: (slot < 16 ? "line-" : "span-") + connectivity,
      category: environment,
      environment,
      layer: "electricity",
      atlas: "electricity",
      connectivity,
      x: (slot % 6) * TILE,
      y: Math.floor(slot / 6) * TILE,
      width: TILE,
      height: TILE,
      columns: 1,
      rows: 1,
      anchor: [0, 0],
      stage: 0,
      variant: 0,
      attachments,
    };
  },
);
export const electricity = createRenderer(
  { electricity: electricitySheet },
  electricitySprites,
);

// A straight crossing reaches both verges even with a zone at either end.
export function electricityId(wire: number, road?: number) {
  if (road === undefined)
    return wire < 16 ? electricitySprites[wire]?.id : undefined;
  if (road === 5) return "span-10";
  if (road === 10) return "span-5";
}
