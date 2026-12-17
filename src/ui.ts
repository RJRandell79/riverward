import { industrialFamilies, industrialSite } from "./rendering/atlas";
import type { Mode, Layer } from "./render";
import type { City } from "./core/world";
import type { analyse } from "./core/simulation";
import { rules } from "./core/config";
import { road } from "./core/commands";

export const zones = ["Homes", "Shops", "Industry"] as const;
export const zoneNames = {
  Homes: "Residential",
  Shops: "Commercial",
  Industry: "Industrial",
} as const;
export function demandBar(score: number) {
  const direction = score < 0 ? "negative" : score > 0 ? "positive" : "zero";
  return `<span class="track" aria-hidden="true"><i data-direction="${direction}" style="--size:${Math.min(100, Math.abs(score)) / 2}%"></i></span>`;
}
export const svg = (path: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const paths: Record<Mode | Layer, string> = {
  Inspect: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6 M7 10q0-3 3-3",
  Homes: "M2 11l10-8 10 8 M5 10v11h14V10 M10 21v-7h4v7 M16 6V4h2v4",
  Shops:
    "M3 10l2-6h14l2 6q-2 5-6 1-3 4-6 0-4 4-6-1Z M5 13v8h14v-8 M9 21v-5h4v5 M9 10l1-6 M15 10l-1-6",
  Industry: "M3 21V10l6 4v-4l6 4 1-11h3l2 18Z M7 17h1m3 0h1m3 0h1",
  Road: "M3 21 8 3 M21 21 16 3 M12 4v2m0 4v3m0 4v4",
  Line: "M5 21 12 2l7 19 M5 7h14 M3 12h18 M8 13l9 7M16 13l-9 7 M4 12v2m16-2v2",
  Coal: "M2 21h20 M4 21V11h9v10 M6 11V4h3v7 M13 14h7v7 M8 15h1m-1 3h1 M19 2l-4 5h5l-3 4",
  Clear:
    "M3 14h11l2-2V9h-4l-2-5H4v10 M5 9h7 M5 17h9a2 2 0 0 1 0 4H5a2 2 0 0 1 0-4Z M20 11v7l2 3h-3l-3-6",
  Map: "M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2Z M9 3v15 M15 6v15",
  Electricity: "M14 2 4 14h7l-1 8 10-12h-7Z",
  "Land value": "M3 20h18M5 16v-3m6 3v-6m6 6V8 M3 9l6-5 5 1 6-3",
  Pollution: "M5 17a4 4 0 0 1 0-8 6 6 0 0 1 12-1 5 5 0 0 1 1 10 M8 15h7m-9 5h7",
  Zoning: "M3 3h18v18H3z M3 12h18M12 3v18",
  Traffic: "M3 17V9l3-5h12l3 5v8Z M3 9h18 M6 17v3m12-3v3 M6 13h2m8 0h2",
};
export const icon = (key: keyof typeof paths) => svg(paths[key]);
export const money = (v: number) => "£" + v.toLocaleString("en-GB");
type Stats = ReturnType<typeof analyse>;
export function inspect(c: City, s: Stats, terrain: string, i: number) {
  const id = s.owners.get(i),
    lot = id === undefined ? undefined : c.lots[id];
  const out = id === undefined ? undefined : s.outlook.get(id);
  const facts: string[] = [];
  if (lot && id !== undefined) {
    if (out) {
      if (lot.kind === "Industry" && lot.level > 0)
        facts.push(industrialFamilies[industrialSite(c.seed, id).family]);
      facts.push("Level " + lot.level);
      if (lot.kind === "Homes")
        facts.push(lot.level * rules.residents + " residents");
      facts.push(s.access.has(id) ? "Road access" : "No road");
    }
    if (lot.kind !== "Road")
      facts.push(s.powered.has(id) ? "Powered" : "No power");
    if (road(lot.kind)) facts.push("Traffic " + s.traffic[i]);
  }
  facts.push("Land value " + s.value[i], "Pollution " + s.pollution[i]);
  const title =
    lot?.kind === "Coal"
      ? "Coal plant"
      : lot?.kind === "Line"
        ? "Power line"
        : lot &&
            (lot.kind === "Homes" ||
              lot.kind === "Shops" ||
              lot.kind === "Industry")
          ? zoneNames[lot.kind]
          : (lot?.kind ?? terrain);
  return `<strong>${title}</strong> · ${facts.join(" · ")}${out ? "<div>" + out.reason + "</div>" : ""}`;
}
export const options: Layer[] = [
  "Map",
  "Electricity",
  "Land value",
  "Pollution",
  "Traffic",
  "Zoning",
];
export function legend(layer: Layer) {
  if (layer === "Zoning")
    return '<i style="background:#63ce83"></i>R <i style="background:#66bafa"></i>C <i style="background:#ffca58"></i>I';
  if (layer === "Map") return "";
  if (layer === "Electricity")
    return '<i class="on"></i>Powered <i class="off"></i>Off <i class="empty"></i>Empty';
  return `0 <i class="scale ${layer === "Land value" ? "value" : ""}"></i> 100${layer === "Traffic" ? " · roads only" : ""}`;
}
