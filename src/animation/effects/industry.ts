import { phase } from "../activity";
import { emitter } from "./emissions";

export const industryNotes = [
  "Watch the loading shutters, parked lorries and passing delivery traffic.",
  "The fans below the sawtooth roofs turn at different speeds. Look for a faint wisp from the first vent.",
  "The processing hall releases brief white steam through its roof fans. The silos stay sealed.",
  "The stacks smoke independently. Watch the heat rise and fall inside each furnace door.",
  "Short releases of vapour come from the narrow process towers. The storage tanks stay quiet.",
  "Look for small equipment lights and cooling fans between the solar arrays. These sites produce no smoke.",
];

// Coordinates follow the 192 px masters in scripts/industrial.mjs.
// Resolve each attachment once when a site appears or changes stage.
export function industrialSiteEffects(
  seed: string,
  id: number,
  family: number,
  stage: number,
  variant: number,
) {
  const s = stage - 1,
    v = variant === 1;
  type Kind = "fan" | "light" | "door" | "cab" | "furnace";
  const parts: {
    kind: Kind;
    x: number;
    y: number;
    offset: number;
    period: number;
  }[] = [];
  const vents: ReturnType<typeof emitter>[] = [];
  function part(kind: Kind, x: number, y: number, period: number) {
    const n = parts.length;
    parts.push({
      kind,
      x,
      y,
      offset: phase(seed, id, kind, n),
      period: period * (1 + phase(seed, id, kind + "-speed", n) * 0.35),
    });
  }
  function vent(x: number, y: number, scale: number, smoke = false) {
    vents.push(
      emitter(
        seed,
        id,
        { x, y, kind: smoke ? "smoke" : "steam", scale },
        "vent-" + vents.length,
      ),
    );
  }
  switch (family) {
    case 0:
      for (let i = 0; i < stage; i++) {
        part(
          "door",
          v ? 21 + i * 22 : 24 + i * 22,
          v ? 66 + s * 15 : 78 + s * 6,
          8500,
        );
        if (!v) part("cab", 26 + i * 22, 127 + s * 6, 10800);
      }
      if (v) {
        part("cab", 23, 116 + s * 15, 9800);
        part("cab", 106, 100 + s * 14, 13000);
        if (s) part("cab", 150, 136, 9000);
      }
      break;
    case 1:
      for (let i = 0; i < stage; i++)
        part("fan", v ? 77 + i * 20 : 43 + i * 23, v ? 119 : 121, 690);
      vent(v ? 77 : 43, v ? 119 : 121, 0.4);
      break;
    case 2:
      for (let i = 0; i < stage; i++) {
        part("fan", 71 + i * 21, 118, 1060);
        vent(71 + i * 21, 118, 0.62);
      }
      break;
    case 3:
      for (let i = 0; i < stage; i++)
        vent(v ? 23 + i * 21 : 155 - i * 21, 18 + (i % 2) * 9, 0.82, true);
      for (const x of [v ? 88 : 32, v ? 120 : 64])
        part("furnace", x, 120, 3200);
      break;
    case 4:
      for (let i = 0; i < stage; i++)
        vent(v ? 23 + i * 26 : 167 - i * 26, 32 + i * 13, 0.51);
      break;
    case 5:
      if (!v) {
        part("fan", 95, 60 - s * 14, 1430);
        if (s) part("fan", 95, 79 - s * 14, 1260);
      } else if (s === 2) {
        part("fan", 95, 21, 1210);
        part("fan", 95, 38, 1480);
      }
      if (s === 2)
        for (const x of [v ? 53 : 56, 133]) {
          part("fan", x - 10, v ? 68 : 67, 1360);
          part("fan", x + 9, v ? 68 : 67, 1620);
        }
      if (v) for (const x of [31, 110]) part("light", x, 29 - s * 4, 4700);
      else part("light", 41 - s * 5, 48 - s * 14, 5100);
      break;
  }
  return { parts, vents, family, stage, variant };
}
