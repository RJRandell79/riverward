import waterUrl from "/water.png?url";
import type { Sprite } from "./atlas";
import { TILE } from "./tile";
import { terrainVariant } from "./connectivity";

export const waterSheet = { url: waterUrl, width: 8 * TILE, height: 4 * TILE };
export const waterSprites: Sprite[] = [];
function add(
  slot: number,
  id: string,
  variant: number,
  layer: "terrain" | "detail" | "transition",
  cardinal = 0,
  diagonal = 0,
) {
  const environment = layer === "transition" ? "Shoreline" : "Water";
  waterSprites.push({
    id,
    variant,
    layer,
    category: environment,
    environment,
    atlas: "water",
    stage: 0,
    width: TILE,
    height: TILE,
    x: (slot % 8) * TILE,
    y: Math.floor(slot / 8) * TILE,
    columns: 1,
    rows: 1,
    anchor: [0, 0],
    ...(layer === "transition"
      ? { transitionMask: { cardinal, diagonal } }
      : {}),
  });
}
for (let v = 0; v < 4; v++) {
  add(v, "water-" + v, v, "terrain");
  add(4 + v, "ripple-" + v, v, "detail");
  add(24 + v, "cape-" + v, 0, "transition", 0, 1 << v);
  add(28 + v, "reeds-" + v, 1, "transition", 1 << v);
}
for (let mask = 1; mask < 16; mask++)
  add(8 + mask, "bank-" + mask, 0, "transition", mask);

// Only detached diagonals need a cap. Either adjoining edge owns its corner.
export function exposedCorners(cardinal: number, diagonal: number) {
  return diagonal & ~(cardinal | (cardinal >> 1) | ((cardinal & 1) << 3)) & 15;
}

// Ordered from deep water to bank detail. Surface glints can gain frames
// independently of the bed, fixed bank and decorative reeds.
export function waterLayers(
  seed: string,
  id: number,
  cardinal: number,
  diagonal: number,
) {
  const layers = [
    "water-" + terrainVariant(seed, id, "Water", 4),
    "ripple-" + (terrainVariant(seed, id, "Ripple", 65536) >>> 14),
  ];
  if (cardinal) layers.push("bank-" + cardinal);
  const caps = exposedCorners(cardinal, diagonal);
  for (let side = 0; side < 4; side++) {
    if (caps & (1 << side)) layers.push("cape-" + side);
    if (
      cardinal & (1 << side) &&
      terrainVariant(seed, id, "Reeds" + side, 5, cardinal) === 0
    )
      layers.push("reeds-" + side);
  }
  return layers;
}
