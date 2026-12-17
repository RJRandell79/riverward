import { index, point, N } from "../core/grid";
import type { City } from "../core/world";

export const CARDINAL = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]] as const;
export const DIAGONAL = [[1,-1,1],[1,1,2],[-1,1,4],[-1,-1,8]] as const;

export function neighbourMask(id: number, matches: (id: number) => boolean, offsets: readonly (readonly [number,number,number])[] = CARDINAL): number {
  if (!Number.isInteger(id) || id < 0 || id >= N*N) return 0;
  const {x,y} = point(id);
  let mask = 0;
  for (const [dx,dy,bit] of offsets) {
    const j = index({x:x+dx,y:y+dy});
    if (j >= 0 && matches(j)) mask |= bit;
  }
  return mask;
}

// Visual cables deliberately exclude buildings that relay electrical power.
export function infrastructureMasks(c: City, id: number) {
  return {
    road: neighbourMask(id, j => c.lots[j]?.kind === "Road" || c.lots[j]?.kind === "Crossing"),
    wire: neighbourMask(id, j => c.lots[j]?.kind === "Line" || c.lots[j]?.kind === "Crossing"),
  };
}

// Out-of-map cells are not treated as a different terrain.
export function shorelineMasks(map: readonly string[], id: number) {
  const wet = map[id] === "Water";
  const opposite = (j: number) => (map[j] === "Water") !== wet;
  return { cardinal: neighbourMask(id, opposite), diagonal: neighbourMask(id, opposite, DIAGONAL) };
}

// Classifies complete perpendicular crossings; not a construction rule yet.
export function perpendicularCrossing(road: number, wire: number) {
  return (road === 5 && wire === 10) || (road === 10 && wire === 5);
}

// Independent of simulation RNG and stable across reloads.
export function terrainVariant(seed: string, id: number, category: string, count: number, mask = 0) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError("Invalid variant count");
  let hash = 2166136261;
  for (const ch of JSON.stringify([seed,id,category,mask])) {
    hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % count;
}
