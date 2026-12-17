import { bandFor } from "./appearance";
import { index, N, point } from "./grid";
import { networks } from "./networks";
import { wire } from "./commands";
import { rules as r } from "./config";
import type { City } from "./world";
const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
const district = () => ({
  pop: 0,
  shops: 0,
  factories: 0,
  length: 0,
  traffic: 0,
});
const field = () => new Uint8Array(N * N);
export function analyse(c: City) {
  const n = networks(c),
    pollution = field(),
    traffic = field(),
    value = field();
  const groups = new Map<number, ReturnType<typeof district>>();
  for (const id of n.roads.values()) {
    if (!groups.has(id)) groups.set(id, district());
    groups.get(id)!.length++;
  }
  let pop = 0,
    employed = 0,
    jobs = 0,
    expense = n.roads.size * r.road,
    base = 0;
  for (const id of n.ids) {
    const { kind: k, level: l } = c.lots[id],
      d = groups.get(n.access.get(id)!);
    if (wire(k)) expense += r.line;
    if (k === "Coal") expense += r.plant;
    if (k === "Homes") {
      pop += l * r.residents;
      if (d) d.pop += l * r.residents;
    }
    if (d && n.powered.has(id)) {
      if (k === "Shops") d.shops += l * r.shops;
      if (k === "Industry") d.factories += l * r.factory;
    }
    const strength = k === "Coal" ? 74 : k === "Industry" ? l * 21 : 0;
    if (strength) {
      const p = point(id);
      for (let x = -7; x <= 7; x++)
        for (let y = -7; y <= 7; y++) {
          const j = index({ x: p.x + x, y: p.y + y });
          if (j >= 0)
            pollution[j] = clamp(
              pollution[j] + strength * Math.max(0, 1 - Math.hypot(x, y) / 8),
            );
        }
    }
  }
  for (const d of groups.values()) {
    const count = d.shops + d.factories,
      filled = Math.min(d.pop / 2, count);
    jobs += count;
    employed += filled;
    base += (filled * (45 * d.shops + 36 * d.factories)) / Math.max(1, count);
    d.traffic = clamp((100 * filled * 10) / (r.roadLimit * d.length));
  }
  for (const [i, key] of n.roads) traffic[i] = groups.get(key)!.traffic;
  for (let i = 0; i < value.length; i++) {
    const owner = n.owners.get(i);
    const d =
      owner === undefined ? undefined : groups.get(n.access.get(owner)!);
    value[i] = clamp(55 + (d ? 25 - d.traffic * 0.15 : 0) - pollution[i] * 0.8);
  }
  const income = Math.round(((base + pop * 18) * c.tax) / 100);
  const demand = { Homes: 0, Shops: 0, Industry: 0 },
    counts = { ...demand };
  const outlook = new Map<number, { score: number; reason: string }>();
  const penalty = (c.tax - r.baseTax) * 5;
  function scores(d: ReturnType<typeof district>) {
    return {
      Homes:
        68 + Math.min(35, (d.shops + d.factories - d.pop / 2) * 0.85) - penalty,
      Shops: 34 + d.pop * 0.48 - d.shops * 0.7 - penalty,
      Industry: 68 + d.pop * 0.42 - d.factories * 0.65 - penalty,
    };
  }
  for (const i of n.zones) {
    const k = c.lots[i].kind as keyof typeof demand,
      d = groups.get(n.access.get(i)!) || district();
    const score = clamp(
      scores(d)[k] +
        (k === "Homes" ? (value[i] - 70) * 0.45 : 0) -
        d.traffic * 0.13,
    );
    counts[k]++;
    demand[k] += score;
    const reason = !n.powered.has(i)
      ? "Needs power. Connect a line or check capacity."
      : !d.length
        ? "Needs a road touching an edge."
        : score >= 50
          ? c.lots[i].level === 3
            ? "Fully developed"
            : "Growing"
          : c.tax > 10
            ? "High taxes are limiting demand."
            : k === "Homes"
              ? value[i] < 45
                ? "Pollution lowers land value."
                : "Needs more jobs on this road network."
              : "Needs more residents on this road network.";
    outlook.set(i, {
      score: !n.powered.has(i) || !d.length ? 0 : score,
      reason,
    });
  }
  for (const k of Object.keys(demand) as (keyof typeof demand)[])
    demand[k] = counts[k]
      ? clamp(demand[k] / counts[k])
      : clamp(
          scores({
            ...district(),
            pop,
            shops: jobs * 0.4,
            factories: jobs * 0.6,
          })[k],
        );
  return {
    ...n,
    pop,
    jobs,
    employed,
    expense,
    income,
    net: income - expense,
    pollution,
    value,
    traffic,
    outlook,
    demand,
  };
}
export function tick(c: City, s = analyse(c)) {
  const lots = { ...c.lots };
  for (const [id, { score }] of s.outlook) {
    let { level, progress, kind } = lots[id];
    const dir = score >= 50 ? 1 : score < 20 ? -1 : 0;
    progress =
      dir === 0 || (dir === 1 && level === 3) || (dir === -1 && !level)
        ? 0
        : progress * dir < 0
          ? dir
          : progress + dir;
    if (Math.abs(progress) >= r.months) {
      level += dir;
      progress = 0;
    }
    const appearance =
      kind === "Homes" || kind === "Shops"
        ? { appearance: bandFor(s.value[id], lots[id].appearance) }
        : {};
    lots[id] = { level, progress, kind, ...appearance };
  }
  const month = c.month + 1;
  return { ...c, lots, month, cash: c.cash + (month % 12 === 0 ? s.net : 0) };
}
