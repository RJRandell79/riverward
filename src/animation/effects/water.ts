import { phase } from "../activity";
import { exposedCorners } from "../../rendering/water";

export function contrast(seed: string, id: number) {
  return 0.26 + 0.32 * phase(seed, id, "water-contrast");
}

// Work in source pixels. Leave space for the widest mark (12 px either
// side, 4 px above/below), sand, reeds and the rounded inner bank corners.
export function surface(
  seed: string,
  id: number,
  cardinal: number,
  diagonal: number,
) {
  const caps = exposedCorners(cardinal, diagonal);
  const edges = cardinal | caps | ((caps << 1) & 15) | (caps >> 3);
  const left = edges & 8 ? 29 : 13,
    right = edges & 2 ? 34 : 50;
  const top = edges & 1 ? 22 : 6,
    bottom = edges & 4 ? 41 : 57;
  const marks = Array.from({ length: 3 }, (_, i) => {
    let x =
      left + Math.floor(phase(seed, id, "water-x", i) * (right - left + 1));
    let y =
      top + Math.floor(phase(seed, id, "water-y", i) * (bottom - top + 1));
    // A narrow glint can approach the shallows perpendicular to a bank.
    let shallow = false;
    if (cardinal && i === 1) {
      shallow = true;
      let side = Math.floor(phase(seed, id, "water-edge") * 4);
      while (!(cardinal & (1 << side))) side = (side + 1) % 4;
      const along = 28 + Math.floor(phase(seed, id, "water-along") * 8);
      x = side === 1 ? 44 : side === 3 ? 19 : along;
      y = side === 0 ? 19 : side === 2 ? 44 : along;
    }
    return {
      x,
      y,
      shallow,
      ring: !shallow && phase(seed, id, "water-ring", i) < 0.18,
      length: 4 + Math.floor(phase(seed, id, "water-width", i) * 6),
    };
  });
  return {
    marks,
    period: 6800 + phase(seed, id, "water-period") * 4700,
    offset: phase(seed, id, "water-start") * 3,
    priority: phase(seed, id, "water-order"),
  };
}
export type WaterCell = ReturnType<typeof surface> & { x: number; y: number };
