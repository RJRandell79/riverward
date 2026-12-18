import landscapeUrl from "/landscape.png?url";
import type { Sprite } from "./atlas";
import { terrainVariant } from "./connectivity";

import { TILE } from "./tile";
import { waterLayers } from "./water";
export const sheet = { url: landscapeUrl, width: 8 * TILE, height: 3 * TILE };
export const studies = {
  Grass: [
    "Meadow",
    "Light",
    "Shade",
    "Tufts",
    "Dry earth",
    "Seed heads",
    "Mixed",
    "Thin turf",
  ],
  Forest: [
    "Open oak",
    "Broadleaf",
    "Open pine",
    "Conifers",
    "Mixed",
    "Mature",
    "Clearing",
    "Edge",
  ],
  Rock: ["Ledge", "Boulders", "Outcrop", "Ridge", "Slabs", "Scree"],
};
type Kind = keyof typeof studies;
export const kinds = Object.keys(studies) as Kind[];
export const landscape = kinds.flatMap((environment, row) =>
  studies[environment].map((label, variant): Sprite & { label: string } => ({
    id: environment + "-" + variant,
    label,
    category: environment,
    environment,
    layer: environment === "Grass" ? "terrain" : "detail",
    atlas: "landscape",
    x: variant * TILE,
    y: row * TILE,
    width: TILE,
    height: TILE,
    columns: 1,
    rows: 1,
    anchor: [0, 0],
    stage: 0,
    variant,
  })),
);
export function sample(seed: string, id: number, kind: Kind) {
  return kind + "-" + terrainVariant(seed, id, kind, studies[kind].length);
}

// Cache only visible cells, keeping the same choices as the gallery.
// Tile IDs include both coordinates. Ownership can change without a reroll.
export class LandscapeCache {
  private seed?: string;
  private map?: readonly string[];
  private grass: string[] = [];
  private details: string[] = [];
  private water: string[][] = [];

  sync(seed: string, map: readonly string[]) {
    if (seed === this.seed && map === this.map) return;
    this.seed = seed;
    this.map = map;
    this.grass = [];
    this.details = [];
    this.water = [];
  }

  // Both masks belong to the immutable map snapshot passed to sync().
  waterAt(id: number, cardinal: number, diagonal: number) {
    return (this.water[id] ??= waterLayers(this.seed!, id, cardinal, diagonal));
  }

  base(id: number) {
    return (this.grass[id] ??= sample(this.seed!, id, "Grass"));
  }

  detail(id: number, kind: "Forest" | "Rock") {
    return (this.details[id] ??= sample(this.seed!, id, kind));
  }
}
