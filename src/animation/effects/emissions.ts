import { cycle, phase, type Motion } from "../activity";

export type Source = {
  x: number;
  y: number;
  kind: "steam" | "smoke";
  scale?: number;
};
export function emitter(
  seed: string,
  id: number,
  source: Source,
  channel: string,
) {
  const smoke = source.kind === "smoke";
  const count = smoke ? 14 : 12;
  const start = phase(seed, id, channel);
  const duration =
    (smoke ? 4000 : 3200) + phase(seed, id, channel + "-period") * 680;
  const particles = Array.from({ length: count }, (_, i) => ({
    offset:
      (start + (i + phase(seed, id, channel + "-time", i) * 0.45) / count) % 1,
    side: 2 * phase(seed, id, channel + "-spread", i) - 1,
    strength: 0.74 + 0.26 * phase(seed, id, channel + "-density", i),
    variant: Math.floor(4 * phase(seed, id, channel + "-shape", i)),
  }));
  return { source, particles, duration };
}
export type Emitter = ReturnType<typeof emitter>;
export type Puff = { x: number; y: number; size: number; opacity: number };
export function stride(motion: Motion, zoom: number) {
  if (motion === "Off") return 0;
  return (motion === "Full" ? 1 : 2) * (zoom < 20 ? 3 : zoom < 48 ? 2 : 1);
}

// Reuse a single result while sampling the individual plumes. Distances
// are source pixels. Every source shares the same easterly breeze.
export function puff(out: Puff, e: Emitter, i: number, ms: number) {
  const { source, particles, duration } = e;
  const p = particles[i],
    t = cycle(ms, duration, p.offset),
    smoke = source.kind === "smoke";
  const breeze = 1 + 0.09 * Math.sin(ms / 5900);
  out.x =
    source.x +
    (smoke ? 33 : 21) * t * t * breeze +
    p.side * (smoke ? 1.6 : 7.5) * (1 + 0.5 * t) +
    t * 2 * Math.sin(ms / 900 + p.offset * 9);
  out.y = source.y - (smoke ? 67 : 54) * t;
  out.size = (smoke ? 7 + 32 * t : 17 + 34 * t) * p.strength;
  out.opacity =
    Math.min(1, t * 13) * (1 - t) ** 1.45 * p.strength * (smoke ? 0.87 : 0.8);
  if (source.scale !== undefined) {
    out.x = source.x + (out.x - source.x) * source.scale;
    out.y = source.y + (out.y - source.y) * source.scale;
    out.size *= source.scale;
  }
  return out;
}
