// Riverward coal station. Run node scripts/coal.mjs to regenerate the review PNG.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const S = 192,
  W = S,
  H = S,
  pixels = Buffer.alloc(W * H * 4);
const ink = "192e3b",
  gold = "d59d49",
  white = "fff5d9",
  red = "c34535",
  stone = "c5c1b2";
let seed = 1912;
function rand(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function box(x, y, w, h, c) {
  const colour = parseInt(c, 16) * 256 + 255;
  for (let j = Math.max(y, 0); j < Math.min(S, y + h); j++)
    for (let i = Math.max(x, 0); i < Math.min(S, x + w); i++) {
      const k = (j * W + i) * 4;
      if (c === "shade")
        for (let t = 0; t < 3; t++)
          pixels[k + t] = pixels[k + t] * 0.54 + [7, 12, 22][t];
      else pixels.writeUInt32BE(colour, k);
    }
}
function rim(x, y, w, h, a, b, d = 1) {
  box(x, y, w, d, a);
  box(x, y, d, h, a);
  box(x, y + h - d, w, d, b);
  box(x + w - d, y, d, h, b);
}
function shadow(x, y, w, h, d) {
  for (let i = 0; i < d; i++) {
    box(x + w + i, y + i + 1, 1, h, "shade");
    box(x + i, y + h + i, w, 1, "shade");
  }
}
function oval(x, y, w, h, c) {
  for (let j = -h; j <= h; j++) {
    const dx = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)));
    box(x - dx, y + j, dx * 2 + 1, 1, c);
  }
}
const yellow = "ffbf26",
  silver = "bbc6c4",
  slate = "465663";
box(0, 0, S, S, "777976");
for (let i = 0; i < 540; i++)
  box(rand(S), rand(S), rand(4) + 1, 1, rand(2) ? "696d6a" : "8a8b80");
rim(2, 2, 188, 188, silver, ink, 2);
for (let j = 6; j < 190; j += 12)
  for (let u of [3, 188]) {
    box(u - 1, j, 3, 2, ink);
    box(j, u - 1, 2, 3, ink);
  }
box(73, 146, 43, 46, "535b60");
for (let x of [75, 112]) box(x, 154, 2, 34, yellow);
for (let y = 162; y < 192; y += 9) box(94, y, 2, 5, stone);
// Coal stockyard with low retaining walls and an inclined conveyor.
box(8, 99, 56, 82, ink);
rim(8, 99, 56, 82, stone, slate, 3);
for (let i = 0; i < 330; i++) {
  const x = 16 + rand(38),
    y = 109 + rand(63);
  oval(x, y, 3 + rand(5), 3, ["202432", "303442", "111927", "2c303a"][rand(4)]);
  box(x - 2, y - 2, 2, 1, "61636b");
}
for (let j = 0; j < 58; j++) {
  box(29 + j, 159 - j, 18, 1, "shade");
  box(24 + j, 152 - j, 17, 1, ink);
  box(26 + j, 152 - j, 12, 1, j % 5 ? "58626b" : "879194");
  for (let x of [25, 39]) box(x + j, 152 - j, 2, 1, gold);
}
// Turbine hall with south-facing brick piers, clerestory and switchgear.
shadow(64, 77, 112, 70, 9);
box(64, 77, 112, 70, ink);
box(66, 119, 108, 26, "a04c35");
for (let x = 69; x < 167; x += 13) {
  box(x, 122, 10, 18, ink);
  box(x + 1, 124, 8, 13, "5595a4");
  box(x + 1, 124, 8, 3, "9cd5d1");
  box(x + 4, 124, 1, 14, ink);
  box(x, 130, 10, 1, ink);
  box(x - 2, 121, 2, 22, "d7824f");
}
box(64, 77, 112, 44, "617987");
rim(64, 77, 112, 44, white, ink, 2);
for (let x = 68; x < 174; x += 5) box(x, 80, 1, 38, "455963");
for (let x of [70, 82, 144, 156]) {
  box(x, 85, 9, 29, ink);
  box(x + 1, 86, 7, 26, "9fbcc2");
  for (let y = 92; y < 111; y += 7) box(x, y, 9, 2, slate);
}
box(86, 132, 16, 16, ink);
box(88, 134, 12, 12, slate);
box(84, 130, 20, 4, gold);
for (let x of [123, 143, 163]) {
  shadow(x, 156, 15, 22, 3);
  box(x, 156, 15, 22, ink);
  for (let i = 1; i < 15; i += 3) box(x + i, 158, 2, 17, "829695");
  for (let y of [156, 175]) box(x + 3, y, 9, 3, silver);
}
for (let y of [153, 180]) box(120, y, 61, 2, "bc8050");
function coolingTower(cx, cy) {
  oval(cx + 6, cy + 47, 31, 14, "shade");
  oval(cx, cy + 40, 30, 16, ink);
  for (let i = -26; i < 27; i += 6)
    box(
      cx + i,
      cy + 40,
      2,
      Math.round(15 * Math.sqrt(1 - (i * i) / 900)),
      stone,
    );
  // Flared concrete shell. Append a curved skirt to the last scan lines.
  for (let j = 40; j >= 0; j--) {
    const r = Math.round(20 + 10 * ((j - 12) / 28) ** 2);
    for (let i = -r; i <= r; i++) {
      const t = i / r;
      const c =
        t < -0.96 || t > 0.96
          ? ink
          : t < -0.76
            ? "b2ada0"
            : t < -0.38
              ? "f5e4c2"
              : t < 0.05
                ? "ddcfb4"
                : t < 0.38
                  ? "b4ae9f"
                  : t < 0.7
                    ? "898b88"
                    : "59636a";
      const y = cy + j + Math.round(12 * Math.sqrt(Math.max(0, 1 - t * t)));
      box(cx + i, y, 1, 3, j >= 38 ? slate : c);
    }
  }
  oval(cx, cy, 23, 15, ink);
  oval(cx, cy - 1, 22, 14, white);
  oval(cx, cy, 19, 12, "8b8882");
  oval(cx, cy + 1, 17, 10, "3f4c57");
  oval(cx, cy + 3, 15, 8, "222f39");
  oval(cx + 2, cy + 4, 11, 5, "18232c");
}
coolingTower(36, 23);
coolingTower(98, 23);
// One tall banded stack, separate from the two cooling towers.
box(138, 63, 38, 26, "7e3e2e");
rim(138, 63, 38, 26, "e18a5c", ink, 2);
for (let j = 0; j < 69; j++) {
  const r = 8 + Math.floor(j / 14);
  box(156 - r + 10, 20 + j, r * 2, 1, "shade");
}
for (let j = 0; j < 70; j++) {
  const r = 8 + Math.floor(j / 14);
  const stripe = j % 25 < 10;
  box(156 - r, 12 + j, r * 2 + 1, 1, ink);
  box(157 - r, 12 + j, r * 2 - 1, 1, stripe ? red : stone);
  box(159 - r, 12 + j, 3, 1, stripe ? "fa9166" : white);
  box(153 + r, 12 + j, 3, 1, stripe ? "843d36" : "707574");
}
oval(156, 12, 9, 6, ink);
oval(156, 11, 8, 5, "df805e");
oval(156, 11, 6, 3, ink);
// Power emblem on the raised service roof.
shadow(99, 83, 38, 34, 4);
box(99, 83, 38, 34, ink);
rim(99, 83, 38, 34, silver, slate, 2);
for (let y = 0; y < 28; y++) {
  const start =
    y < 14 ? 119 - Math.floor(y * 0.77) : 118 - Math.floor((y - 14) * 0.45);
  const end =
    y < 12 ? 127 - Math.floor(y * 0.5) : 130 - Math.floor((y - 12) * 1.12);
  box(start, 86 + y, Math.max(1, end - start), 1, y < 14 ? yellow : "ffa81d");
}
// RGBA PNG, Sub filter for the repeated edges.
function uint(n) {
  const u = Buffer.alloc(4);
  u.writeUInt32BE(n);
  return u;
}
function chunk(name, data) {
  let bytes = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([uint(data.length), bytes, uint(crc32(bytes))]);
}
const stride = W * 4,
  buf = Buffer.alloc((stride + 1) * H);
for (let y = 0; y < H; y++) {
  buf[y * (stride + 1)] = 1;
  for (let i = 0; i < stride; i++)
    buf[y * (stride + 1) + 1 + i] =
      pixels[y * stride + i] - (i < 4 ? 0 : pixels[y * stride + i - 4]);
}
writeFileSync(
  "public/coal.png",
  Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk(
      "IHDR",
      Buffer.concat([uint(W), uint(H), Buffer.from([8, 6, 0, 0, 0])]),
    ),
    chunk("IDAT", deflateSync(buf, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]),
);
