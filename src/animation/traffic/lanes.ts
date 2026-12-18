import { N } from "../../core/grid";

// Clockwise travel headings N E S W. Distances are in 64 px source tiles.
export const step = [-N, 1, N, -1];
const dx = [0, 1, 0, -1],
  dy = [-1, 0, 1, 0];
const junctions = new Set([7, 11, 13, 14, 15]);
export const junction = (mask: number) => junctions.has(mask);
export const exits = Array.from({ length: 16 }, (_, mask) =>
  step.map((_, heading) =>
    [heading, (heading + 3) % 4, (heading + 1) % 4].filter(
      (d) => mask & (1 << d),
    ),
  ),
);
export function laneLength(incoming: number, out: number) {
  if (out < 0) return 28;
  if (incoming === out) return 64;
  return (((incoming + 1) % 4 === out ? 40 : 24) * Math.PI) / 2;
}
export type Pose = { x: number; y: number; angle: number };
export function position(
  p: Pose,
  tile: number,
  incoming: number,
  out: number,
  distance: number,
) {
  const x = dx[incoming],
    y = dy[incoming];
  const right = (incoming + 1) % 4 === out;
  const bend = out < 0 || incoming === out ? 0 : right ? 1 : -1;
  const radius = right ? 40 : 24;
  const theta = (bend * distance) / radius;
  const forward = bend ? radius * Math.sin(Math.abs(theta)) : distance;
  const lateral = bend * radius * (1 - Math.cos(theta));
  p.x = (tile % N) * 64 + 32 + x * (forward - 32) + y * (8 - lateral);
  p.y = Math.floor(tile / N) * 64 + 32 + y * (forward - 32) - x * (8 - lateral);
  p.angle = incoming * 90 + (theta * 180) / Math.PI;
  return p;
}

export type Light = "red" | "redAmber" | "green" | "amber";
export const halfCycle = 8900;
export function light(ms: number, axis: number): Light {
  const t = (ms + axis * halfCycle) % (2 * halfCycle);
  if (t < 6000) return "green";
  if (t < 7500) return "amber";
  if (t < 2 * halfCycle - 800) return "red";
  return "redAmber";
}
