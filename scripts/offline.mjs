import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const html = readFileSync("dist/index.html", "utf8");
const paths = Array.from(
  html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g),
  (m) => m[1],
);
if (!paths.some((path) => path.endsWith(".js")))
  throw new Error("Missing relative JavaScript entry in the offline cache");
// The gallery and map share these public files. Their names stay fixed across builds.
paths.push("animation.html", "industrial.png", "landscape.png", "water.png", "roads.png", "electricity.png", "vehicles.png");
const cache =
  "riverward-" +
  createHash("sha256")
    .update(html)
    .update(readFileSync("dist/animation.html"))
    .update(readFileSync("dist/industrial.png"))
    .update(readFileSync("dist/landscape.png"))
    .update(readFileSync("dist/water.png"))
    .update(readFileSync("dist/roads.png"))
    .update(readFileSync("dist/electricity.png"))
    .update(readFileSync("dist/vehicles.png"))
    .digest("hex")
    .slice(0, 16);
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  "const cacheName=" +
    JSON.stringify(cache) +
    ", files=" +
    JSON.stringify(paths) +
    ";\n" +
    worker,
);
