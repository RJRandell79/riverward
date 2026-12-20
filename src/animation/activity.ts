import { terrainVariant } from "../rendering/connectivity";

export const budgets = {
  Full: { fps: 60, vehicles: 160, particles: 160, ripples: 48 },
  Reduced: { fps: 30, vehicles: 60, particles: 48, ripples: 16 },
  Off: { fps: 0, vehicles: 0, particles: 0, ripples: 0 },
} as const;
export type Motion = keyof typeof budgets;
export const preferenceKey = "riverward.animation";
export function motionPreference(
  saved: string | null,
  reduced: boolean,
): Motion {
  if (saved === "Off" || saved === "Full" || saved === "Reduced") return saved;
  return reduced ? "Reduced" : "Full";
}

// Compute once when creating an instance, independently of the city clock.
export function phase(
  seed: string,
  tile: number,
  channel: string,
  instance = 0,
) {
  return terrainVariant(seed, tile, channel, 65536, instance) / 65536;
}
export function cycle(ms: number, period: number, offset = 0) {
  return (ms / period + offset) % 1;
}
export function frameAt<T>(
  frames: readonly T[],
  ms: number,
  period: number,
  offset = 0,
) {
  return frames[Math.floor(cycle(ms, period, offset) * frames.length)];
}

export function visible(
  x: number,
  y: number,
  radius: number,
  view: {
    left: number;
    top: number;
    right: number;
    bottom: number;
  },
) {
  return (
    x + radius >= view.left &&
    x - radius < view.right &&
    y + radius >= view.top &&
    y - radius < view.bottom
  );
}

export function detailBudget(limit: number, zoom: number) {
  return Math.floor(limit * (zoom < 20 ? 0.25 : zoom < 48 ? 0.5 : 1));
}

export interface Playback {
  motion: Motion;
  playing: boolean;
  speed: number;
  hidden: boolean;
  blocked: boolean;
}
export function active(state: Playback) {
  return (
    state.playing && state.motion !== "Off" && !state.hidden && !state.blocked
  );
}

// All times in milliseconds. Ignore long stalls, and never accumulate a backlog.
export class VisualClock {
  time = 0;
  private last?: number;
  private due = 0;
  suspend() {
    this.last = undefined;
  }
  advance(now: number, state: Playback, maxFps = 60) {
    if (!active(state)) {
      this.suspend();
      return false;
    }
    const interval = 1000 / Math.min(maxFps, budgets[state.motion].fps);
    if (this.last === undefined || now - this.last > 250 || now < this.last) {
      this.last = now;
      this.due = now + interval;
      return true;
    }
    if (now + 0.5 < this.due) return false;
    this.time += Math.min(100, now - this.last) * (state.speed > 1 ? 1.5 : 1);
    this.last = now;
    this.due += interval;
    if (this.due <= now) this.due = now + interval;
    return true;
  }
}

// One pending callback at most. The city need not install a loop until it
// has an approved animated layer. Call sync after playback or UI changes.
export function animate(state: Playback, paint: (ms: number) => void) {
  const clock = new VisualClock();
  let pending: number | undefined;
  function step(now: number) {
    pending = undefined;
    if (clock.advance(now, state)) paint(clock.time);
    if (active(state)) pending = requestAnimationFrame(step);
  }
  function sync() {
    if (pending !== undefined) cancelAnimationFrame(pending);
    clock.suspend();
    pending = active(state) ? requestAnimationFrame(step) : undefined;
    paint(clock.time);
  }
  function visibility() {
    state.hidden = document.hidden;
    sync();
  }
  document.addEventListener("visibilitychange", visibility);
  visibility();
  return {
    sync,
    dispose() {
      if (pending !== undefined) cancelAnimationFrame(pending);
      document.removeEventListener("visibilitychange", visibility);
    },
  };
}
