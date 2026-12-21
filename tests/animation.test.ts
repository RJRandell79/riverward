import { expect, test } from "vitest";
import {
  VisualClock,
  phase,
  motionPreference,
  detailBudget,
  budgets,
  frameAt,
  visible,
  type Playback,
} from "../src/animation/activity";
import { starter } from "../src/core/starter";
import { tick } from "../src/core/simulation";

const play: Playback = {
  motion: "Full",
  playing: true,
  hidden: false,
  blocked: false,
  speed: 1,
};
test.each([
  { playing: false },
  { hidden: true },
  { blocked: true },
  { motion: "Off" as const },
])("suspends with %o and discards elapsed wall time", (pause) => {
  const clock = new VisualClock();
  clock.advance(0, play);
  clock.advance(50, play);
  expect(clock.advance(110, { ...play, ...pause })).toBe(false);
  clock.advance(60000, play);
  expect(clock.time).toBe(50);
  clock.advance(60050, play);
  expect(clock.time).toBe(100);
});
test("caps speed and long frame gaps", () => {
  const clock = new VisualClock();
  clock.advance(0, play);
  clock.advance(100, { ...play, speed: 4 });
  expect(clock.time).toBe(150);
  clock.advance(300, play);
  expect(clock.time).toBe(250);
  clock.advance(9000, play);
  expect(clock.time).toBe(250);
});
test.each(["Full", "Reduced"] as const)(
  "refresh independent playback in %s mode",
  (motion) => {
    for (const hz of [30, 60, 120]) {
      const clock = new VisualClock();
      let draws = 0;
      for (let n = 0; n <= hz; n++)
        if (clock.advance((1000 * n) / hz, { ...play, motion })) draws++;
      expect(draws).toBe(Math.min(hz, budgets[motion].fps) + 1);
      expect(clock.time).toBeCloseTo(1000);
    }
  },
);
test("device preference is the default unless explicitly overridden", () => {
  expect(motionPreference(null, true)).toBe("Reduced");
  expect(motionPreference("invalid", false)).toBe("Full");
  expect(motionPreference("Full", true)).toBe("Full");
  expect(motionPreference("Off", false)).toBe("Off");
});
test("independent phases and frame selection do not change monthly results", () => {
  let a = starter(),
    b = starter();
  const offset = phase(a.seed, 5, "steam");
  expect(offset).not.toBe(phase(a.seed, 5, "steam", 1));
  expect(offset).not.toBe(phase(a.seed, 6, "steam"));
  for (let n = 0; n < 12; n++) {
    a = tick(a);
    for (let i = 0; i < 100; i++) phase(b.seed, i, "water", n);
    b = tick(b);
  }
  expect(b).toEqual(a);
  expect(phase(a.seed, 5, "steam")).toBe(offset);
  expect(frameAt(["a", "b"], 750, 1000)).toBe("b");
  expect(frameAt(["a", "b"], 750, 1000, 0.25)).toBe("a");
});
test("culls beyond the viewport while retaining clipped effects and limiting density", () => {
  const view = { left: 0, right: 10, top: 3, bottom: 8 };
  expect(visible(-0.1, 4, 0.2, view)).toBe(true);
  expect(visible(5, 9, 0.2, view)).toBe(false);
  expect(
    [10, 19, 26, 64, 80].map((z) => detailBudget(budgets.Full.ripples, z)),
  ).toEqual([12, 12, 24, 48, 48]);
  expect(detailBudget(budgets.Off.particles, 80)).toBe(0);
});
test.each([10, 15])(
  "water-only redraws cap at %i Hz without losing elapsed time",
  (max) => {
    const clock = new VisualClock();
    let draws = 0;
    for (let n = 0; n <= 60; n++)
      if (clock.advance((1000 * n) / 60, play, max)) draws++;
    expect(draws).toBe(max + 1);
    expect(clock.time).toBeCloseTo(1000);
  },
);
