// Original Riverward electricity tiles. Run node scripts/electricity.mjs with Node 22+.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W = 384,
  H = 192,
  pixels = Buffer.alloc(W * H * 4);
function offset(slot, x, y) {
  if (x < 0 || x > 63 || y < 0 || y > 63)
    throw Error("Electricity artwork outside footprint");
  return ((Math.floor(slot / 6) * 64 + y) * W + (slot % 6) * 64 + x) * 4;
}
let slot;
function dot(x, y, color, a = 255) {
  pixels.writeUInt32BE(color * 256 + a, offset(slot, x, y));
}
function rect(x, y, w, h, color, a) {
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) dot(x + i, y + j, color, a);
}
const dark = 0x32424a,
  steel = 0x839392,
  light = 0xd2d6be,
  shade = 0x293938;
function beam(x, y, u, v, color, width = 1, a = 255) {
  const n = Math.max(Math.abs(u - x), Math.abs(v - y));
  for (let i = 0; i <= n; i++)
    rect(
      Math.round(x + ((u - x) * i) / n),
      Math.round(y + ((v - y) * i) / n),
      width,
      width,
      color,
      a,
    );
}
function tower() {
  // Splayed concrete shoes, open steel truss, folded channel crossarm.
  for (const x of [19, 39]) {
    rect(x + 3, 48, 10, 7, shade, 85);
    rect(x, 45, 8, 7, 0x5b635d);
    rect(x, 45, 8, 5, 0xaaa995);
    rect(x, 45, 7, 1, 0xd4cfad);
  }
  for (const d of [-1, 1]) {
    beam(32 + d * 9, 48, 47 + d * 8, 39, shade, 3, 82);
    beam(47 + d * 8, 39, 47 - d * 8, 47, shade, 2, 82);
  }
  beam(36, 37, 58, 37, shade, 3, 82);
  for (const d of [-1, 1]) {
    for (const [y, a, b] of [
      [24, 4, 6],
      [35, 6, 9],
    ]) {
      beam(31 - d * a, y, 31 + d * b, y + 11, d < 0 ? dark : 0x485959, 2);
      beam(31 - d * a, y, 31 + d * b, y + 11, d < 0 ? steel : light);
    }
    beam(30 + d * 9, 46, 30 + d * 3, 18, dark, 4);
    beam(30 + d * 9, 46, 30 + d * 3, 18, d < 0 ? light : steel, 2);
    beam(31 + d * 4, 30, 31 + d * 14, 22, dark, 2);
    beam(31 + d * 4, 29, 31 + d * 14, 21, steel);
  }
  rect(24, 35, 16, 3, dark);
  rect(24, 35, 16, 1, light);
  rect(15, 19, 34, 5, dark);
  rect(15, 19, 34, 2, light);
  rect(16, 21, 31, 1, steel);
  for (const x of [17, 32, 46]) {
    rect(x - 1, 13, 3, 7, dark);
    for (const y of [13, 16]) {
      rect(x - 2, y, 5, 2, 0x365757);
      rect(x - 2, y, 4, 1, 0x9ac5b8);
    }
    rect(x - 1, 12, 2, 1, light);
    rect(x - 1, 20, 2, 2, dark);
  }
}
function spans(mask) {
  for (let i = 0; i < 64; i++) {
    if (mask & (i < 32 ? 8 : 2)) {
      dot(i, 19, 0xe6e3ca, 150);
      rect(i, 20, 1, 2, 0x202d39);
      dot(i, 22, shade, 80);
    }
    if (mask & (i < 21 ? 1 : 4)) {
      dot(30, i, 0xe6e3ca, 150);
      rect(31, i, 2, 1, 0x202d39);
      dot(33, i, shade, 80);
    }
  }
}
for (slot = 0; slot < 18; slot++) {
  const mask = slot < 16 ? slot : slot === 16 ? 5 : 10;
  if (slot < 16) tower();
  spans(mask);
}
// Assert every connected edge matches its opposite on the reference straight.
for (let m = 0; m < 18; m++)
  for (let side = 0; side < 4; side++)
    for (let t = 0; t < 64; t++) {
      const x = [t, 63, t, 0][side],
        y = [0, t, 63, t][side];
      const expected = !((m < 16 ? m : m === 16 ? 5 : 10) & (1 << side))
        ? 0
        : pixels.readUInt32BE(side % 2 ? offset(17, 0, t) : offset(16, t, 0));
      if (pixels.readUInt32BE(offset(m, x, y)) !== expected)
        throw Error("Edge mismatch " + [m, side, t]);
    }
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
  "public/electricity.png",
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
