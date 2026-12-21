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
// The road cap is a 16 px semicircle. Ease towards the centre before
// steering around the cap so the outer corners stay on the asphalt.
const approach = 30,
  radiusU = 5.5,
  arc = Math.PI * radiusU;
const total = 2 * approach + arc;
export const reversing = (heading: number, out: number) =>
  out === (heading + 2) % 4;
export function fitsCap(width: number, length: number) {
  return Math.hypot(radiusU + width / 2, length / 2) < 16;
}
export function turnLimit(distance: number) {
  // Brake before the arc, crawl around it and accelerate on the return leg.
  return Math.sqrt(
    11 ** 2 +
      2 * 60 * Math.max(0, approach - distance, distance - approach - arc),
  );
}
export function laneLength(incoming: number, out: number) {
  if (out < 0) return 28;
  if (reversing(incoming, out)) return total;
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
  let forward = distance,
    lateral = 0,
    theta = 0;
  if (reversing(incoming, out)) {
    if (distance >= approach && distance <= approach + arc) {
      theta = (distance - approach) / radiusU;
      forward = approach + radiusU * Math.sin(theta);
      lateral = 8 - radiusU * Math.cos(theta);
    } else {
      const returning = distance > approach;
      forward = returning ? total - distance : distance;
      const u = forward / approach;
      const shift = (8 - radiusU) * u * u * (3 - 2 * u);
      const angle = Math.atan(((8 - radiusU) * 6 * u * (1 - u)) / approach);
      lateral = returning ? 16 - shift : shift;
      theta = returning ? Math.PI - angle : angle;
    }
  } else if (out >= 0 && incoming !== out) {
    const right = (incoming + 1) % 4 === out;
    const bend = right ? 1 : -1,
      radius = right ? 40 : 24;
    theta = (bend * distance) / radius;
    forward = radius * Math.sin(Math.abs(theta));
    lateral = bend * radius * (1 - Math.cos(theta));
  }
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
