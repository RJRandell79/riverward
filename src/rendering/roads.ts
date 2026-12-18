import roadUrl from "/roads.png?url";
import { MAX_ZOOM } from "../camera";
import { TILE, type Sprite } from "./atlas";

export const roadSheet = { url: roadUrl, width: 4 * TILE, height: 6 * TILE };
const detailMasks = [5, 10, 7, 11, 13, 14, 15];
const masks = Array.from({ length: 16 }, (_, i) => i);
export const roadSprites: Sprite[] = [...masks, ...detailMasks].map(
  (connectivity, slot) => ({
    id: (slot < 16 ? "road-" : "furniture-") + connectivity,
    category: "Road",
    environment: "Road",
    layer: "road",
    atlas: "roads",
    x: (slot % 4) * TILE,
    y: Math.floor(slot / 4) * TILE,
    width: TILE,
    height: TILE,
    columns: 1,
    rows: 1,
    anchor: [0, 0],
    stage: 0,
    variant: slot < 16 ? 0 : 1,
    connectivity,
  }),
);
const details = new Map(
  roadSprites.slice(16).map((s) => [s.connectivity, s.id]),
);
// CSS zoom controls visibility, independent of the device pixel ratio.
// Space lamps along long straights and leave shared tiles clear for the cable.
export function roadDetail(
  mask: number,
  zoom: number,
  x: number,
  y: number,
  crossing = false,
) {
  if (zoom < MAX_ZOOM || crossing) return;
  if ((mask === 5 && y % 2 === 1) || (mask === 10 && x % 2 === 1)) return;
  return details.get(mask);
}
