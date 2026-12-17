import commercialUrl from "/commercial.png?url&inline";
import url from "./residential.png?inline";
export const TILE = 64;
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
  band: number;
  variant: number;
  connectivity?: number;
  frames?: string[];
  attachments?: Record<string, [number, number]>;
}
export const atlases = {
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
export const bands = ["Low", "Moderate", "High", "Very high"];
export const manifest: Sprite[] = [];
function add(
  id: string,
  x: number,
  y: number,
  stage = 0,
  band = 0,
  variant = 0,
  atlas: keyof typeof atlases = "residential",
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
export function validate(entries: Sprite[]) {
  const ids = new Set<string>();
  for (const s of entries) {
    const atlas = atlases[s.atlas as keyof typeof atlases];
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
    ids.add(s.id);
  }
  for (const s of entries)
    for (const frame of s.frames ?? [])
      if (!ids.has(frame)) throw Error("Missing frame " + frame);
}
validate(manifest);
const sprites = new Map(manifest.map((s) => [s.id, s]));
const images = new Map<string, HTMLImageElement>();
export async function preload(only?: keyof typeof atlases) {
  await Promise.all(
    Object.entries(atlases).map(async ([id, a]) => {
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
  return only ? images.has(only) : images.size === Object.keys(atlases).length;
}
export function sprite(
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
