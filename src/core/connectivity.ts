import { index, point, N } from "./grid";
import type { City, Kind } from "./world";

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
export function masksFor(id: number, kindAt: (id: number) => Kind | undefined) {
  return {
    road: neighbourMask(id, j => kindAt(j) === "Road" || kindAt(j) === "Crossing"),
    wire: neighbourMask(id, j => kindAt(j) === "Line" || kindAt(j) === "Crossing"),
  };
}
export function infrastructureMasks(c: City, id: number) {
  return masksFor(id, j => c.lots[j]?.kind);
}
export function perpendicularCrossing(road: number, wire: number) {
  return (road === 5 && wire === 10) || (road === 10 && wire === 5);
}

// A zone footprint is an electrical endpoint, not a visual wire tile.
// Actual energisation and relay remain the responsibility of networks().
export function crossingMasks(id: number, kindAt: (id: number) => Kind | undefined, buildingAt: (id: number) => boolean) {
  const m = masksFor(id, kindAt);
  const axis = m.road === 5 ? 10 : m.road === 10 ? 5 : 0;
  return { road: m.road, wire: m.wire | (axis & neighbourMask(id, buildingAt)) };
}
