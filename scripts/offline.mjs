import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const html = readFileSync("dist/index.html", "utf8");
const paths = Array.from(
  html.matchAll(/(?:src|href)="\/sim-city-remake\/(assets\/[^"]+)"/g),
  (m) => m[1],
);
const cache =
  "riverward-" + createHash("sha256").update(html).digest("hex").slice(0, 16);
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  "const cacheName=" +
    JSON.stringify(cache) +
    ", files=" +
    JSON.stringify(["./", "./index.html", ...paths]) +
    ";\n" +
    worker,
);
