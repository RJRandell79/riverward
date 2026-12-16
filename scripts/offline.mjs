import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const html = readFileSync("dist/index.html", "utf8");
const paths = Array.from(
  html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g),
  (m) => m[1],
);
if (!paths.some((path) => path.endsWith(".js")))
  throw new Error("Missing relative JavaScript entry in the offline cache");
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
