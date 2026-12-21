import coalUrl from "/coal.png?url&inline";
import industrialUrl from "/industrial.png?url";
import commercialUrl from "/commercial.png?url&inline";
import url from "./residential.png?inline";
import { landscape, sheet } from "./landscape";
import { waterSheet, waterSprites } from "./water";
import { electricitySheet, electricitySprites } from "./electricity";
import { roadDetail, roadSheet, roadSprites, signalLenses } from "./roads";
import { TILE } from "./tile";
export { TILE };
export type EnvironmentCategory = "Grass" | "Forest" | "Rock" | "Water" | "Shoreline" | "Road" | "Line" | "Crossing";
export type EnvironmentLayer = "terrain" | "transition" | "detail" | "road" | "electricity";
export interface Sprite {
  id: string;
  category: string;
  atlas: string;
  x: number;
  y: number;
  width: number;
  height: number;
  columns: number;
  rows: number;
  anchor: [number, number];
  stage: number;
  band?: number;
  family?: number;
  variant: number;
  connectivity?: number;
  environment?: EnvironmentCategory;
  layer?: EnvironmentLayer;
  transitionMask?: { cardinal: number; diagonal: number };
  frames?: string[];
  attachments?: Record<string, [number, number]>;
}
export const atlases = {
  landscape: sheet,
  water: waterSheet,
  roads: roadSheet,
  electricity: electricitySheet,
  coal: { url: coalUrl, width: 3 * TILE, height: 3 * TILE },
  industrial: { url: industrialUrl, width: 1152, height: 1152 },
  commercial: { url: commercialUrl, width: 768, height: 1152 },
  residential: { url, width: 768, height: 896 },
};
export const key = (stage: number, band: number, v: number) =>
  `home-${stage}-${band}-${v}`;
export function plotHash(seed: string, id: number) {
  let n = id;
  for (let i = 0; i < seed.length; i++)
    n = Math.imul(n ^ seed.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}
export const commercialKey = (stage: number, band: number, variant: number) =>
  `commercial-${stage}-${band}-${variant}`;
export function commercialId(
  seed: string,
  id: number,
  stage: number,
  band: number,
) {
  return commercialKey(stage, band, plotHash(seed, id) & 1);
}
// The row order matches the approved sheet. Keep this mapping stable for old cities.
export const industrialFamilies = [
  "Warehousing and logistics",
  "Light manufacturing",
  "Food processing",
  "Heavy manufacturing",
  "Chemical processing",
  "High-tech manufacturing",
] as const;
export function industrialSite(seed: string, id: number) {
  const choice = plotHash(seed, id) % (industrialFamilies.length * 2);
  return { family: choice >> 1, variant: choice & 1 };
}
export const industrialKey = (stage: number, family: number, variant: number) =>
  `industrial-${stage}-${family}-${variant}`;
export function industrialId(seed: string, id: number, stage: number) {
  const { family, variant } = industrialSite(seed, id);
  return industrialKey(stage, family, variant);
}
export const bands = ["Low", "Moderate", "High", "Very high"];
export const manifest: Sprite[] = [];
function add(
  id: string,
  x: number,
  y: number,
  stage = 0,
  band = 0,
  variant = 0,
  atlas: "commercial" | "residential" = "residential",
) {
  const n = atlas === "commercial" || stage > 1 ? 3 : 1;
  manifest.push({
    id,
    category: atlas === "commercial" ? "Shops" : "Homes",
    atlas,
    x,
    y,
    width: n * TILE,
    height: n * TILE,
    columns: n,
    rows: n,
    anchor: [n >> 1, n >> 1],
    stage,
    band,
    variant,
  });
}
add("plot", 512, 0);
add("marker", 576, 0);
for (let band = 0; band < 4; band++) {
  for (let row = 0; row < 6; row++) {
    const stage = 1 + (row >> 1),
      variant = row % 2;
    add(
      commercialKey(stage, band, variant),
      band * 192,
      row * 192,
      stage,
      band,
      variant,
      "commercial",
    );
  }
  for (let v = 0; v < 4; v++)
    add(
      key(1, band, v),
      ((band % 2) * 4 + v) * 64,
      (band >> 1) * 64,
      1,
      band,
      v,
    );
  for (let row = 0; row < 4; row++) {
    const stage = 2 + (row >> 1),
      v = row % 2;
    add(key(stage, band, v), band * 192, 128 + row * 192, stage, band, v);
  }
}
for (let family = 0; family < industrialFamilies.length; family++) {
  for (let stage = 1; stage <= 3; stage++)
    for (let variant = 0; variant < 2; variant++) {
      const size = TILE * 3;
      manifest.push({
        id: industrialKey(stage, family, variant),
        category: "Industry",
        atlas: "industrial",
        x: ((stage - 1) * 2 + variant) * size,
        y: family * size,
        width: size,
        height: size,
        columns: 3,
        rows: 3,
        anchor: [1, 1],
        stage,
        family,
        variant,
      });
    }
}
manifest.push({
  id: "coal",
  category: "Coal",
  atlas: "coal",
  x: 0,
  y: 0,
  width: 3 * TILE,
  height: 3 * TILE,
  columns: 3,
  rows: 3,
  anchor: [1, 1],
  stage: 0,
  variant: 0,
  attachments: { towerWest: [36, 24], towerEast: [98, 24], chimney: [156, 12] },
});
type Sources = Record<string, {url:string; width:number; height:number}>;
export function validate(entries: Sprite[], sources: Sources = atlases) {
  const ids = new Set<string>();
  for (const s of entries) {
    const atlas = sources[s.atlas];
    if (
      !s.id ||
      ids.has(s.id) ||
      !atlas?.url ||
      ![s.x, s.y, s.rows, s.columns, ...s.anchor].every(
        (n) => Number.isInteger(n) && n >= 0,
      ) ||
      s.width !== s.columns * TILE ||
      s.height !== s.rows * TILE ||
      s.anchor[0] >= s.columns ||
      s.anchor[1] >= s.rows ||
      s.x + s.width > atlas.width ||
      s.y + s.height > atlas.height
    )
      throw Error("Invalid sprite " + s.id);
    const validMask = (n: number) => Number.isInteger(n) && n >= 0 && n <= 15;
    if (s.connectivity !== undefined && !validMask(s.connectivity))
      throw Error("Invalid connectivity " + s.id);
    if (s.transitionMask && (!validMask(s.transitionMask.cardinal) || !validMask(s.transitionMask.diagonal)))
      throw Error("Invalid transition " + s.id);
    if (s.environment) {
      const layers: Record<EnvironmentCategory, EnvironmentLayer[]> = {
        Grass: ["terrain", "detail"], Forest: ["terrain", "detail"], Rock: ["terrain", "detail"],
        Water: ["terrain", "detail"], Shoreline: ["transition"], Road: ["road"],
        Line: ["electricity"], Crossing: ["road", "electricity"],
      };
      if (s.columns !== 1 || s.rows !== 1 || !s.layer || !layers[s.environment]?.includes(s.layer) ||
          !Number.isInteger(s.variant) || s.variant < 0)
        throw Error("Invalid environment sprite " + s.id);
    } else if (s.layer || s.transitionMask) throw Error("Missing environment category " + s.id);
    ids.add(s.id);
  }
  for (const s of entries)
    for (const frame of s.frames ?? [])
      if (!ids.has(frame)) throw Error("Missing frame " + frame);
}
// Separate image caches let isolated galleries review unreleased sheets.
export function createRenderer<T extends Sources>(sources:T, entries:Sprite[]) {
  validate(entries, sources);
  const sprites = new Map(entries.map((s) => [s.id, s]));
  const images = new Map<string, HTMLImageElement>();
  async function preload(only?: keyof T & string) {
    await Promise.all(
      Object.entries(sources).map(async ([id, a]) => {
        if (only && id !== only) return;
        const image = new Image();
        image.src = a.url;
        try {
          await image.decode();
          if (image.naturalWidth !== a.width || image.naturalHeight !== a.height)
            throw Error("Unexpected atlas size");
          images.set(id, image);
        } catch (error) {
          console.warn("Using fallback for " + id, error);
        }
      }),
    );
    return only ? images.has(only) : images.size === Object.keys(sources).length;
  }
  function sprite(
    g: CanvasRenderingContext2D,
    id: string,
    x: number,
    y: number,
    X: (x: number) => number,
    Y: (y: number) => number,
  ) {
    const s = sprites.get(id),
      image = s && images.get(s.atlas);
    if (!s || !image) return false;
    // Filter when reducing heavily, keep the original pixel edges near native size.
    g.imageSmoothingEnabled = X(1) - X(0) < 48;
    if (g.imageSmoothingEnabled) g.imageSmoothingQuality = "medium";
    const u = x - s.anchor[0],
      v = y - s.anchor[1];
    g.drawImage(
      image,
      s.x,
      s.y,
      s.width,
      s.height,
      X(u),
      Y(v),
      X(u + s.columns) - X(u),
      Y(v + s.rows) - Y(v),
    );
    return true;
  }
  return {preload, sprite};
}
export const productionManifest = [...manifest, ...landscape, ...waterSprites, ...roadSprites, ...electricitySprites];
export const {preload, sprite} = createRenderer(atlases, productionManifest);

// Share the approved composition between the gallery and the live map.
// Precompute static lens IDs once, including empty lists for non-junctions.
const lenses = Array.from({ length: 16 }, (_, mask) => signalLenses(mask));
export function drawRoad(
  g: CanvasRenderingContext2D, mask: number, zoom: number,
  x: number, y: number, X: (n: number) => number, Y: (n: number) => number,
  crossing = false, dynamicSignals = false,
) {
  if (!sprite(g, roadSprites[mask].id, x, y, X, Y)) return false;
  const detail = roadDetail(mask, zoom, x, y, crossing);
  if (detail) {
    sprite(g, detail, x, y, X, Y);
    if (!dynamicSignals) for (const id of lenses[mask]) sprite(g, id, x, y, X, Y);
  }
  return true;
}
