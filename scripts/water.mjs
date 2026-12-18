// Original Riverward pixel art. Regenerate with Node 22+ from the project root.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W = 512,
  H = 256,
  pixels = Buffer.alloc(W * H * 4);
let ox, oy, seed;
function begin(slot) {
  ox = (slot % 8) * 64;
  oy = Math.floor(slot / 8) * 64;
  seed = 55837 + slot * 3479;
}
function rnd(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function dot(x, y, c, a = 255) {
  if (x < 0 || x >= 64 || y < 0 || y >= 64) throw Error("Outside water cell");
  pixels.writeUInt32BE(c * 256 + a, 4 * ((oy + y) * W + ox + x));
}
function dash(x, y, length, c, a) {
  for (let i = 0; i < length; i++) dot(x + i, y, c, a);
}
// Surface colour stays quiet at gameplay zoom. Specular marks are separate.
for (let v = 0; v < 4; v++) {
  begin(v);
  for (let y = 0; y < 64; y++) dash(0, y, 64, 0x487f91);
  for (let i = 0; i < 36; i++) {
    const x = 4 + rnd(45),
      y = 2 + rnd(59);
    const c = [0x4c8394, 0x437b8e, 0x4a8292, 0x467d90][rnd(4)];
    for (let j = 0; j < 4; j++) dash(x + rnd(6), y + rnd(4), 3 + rnd(7), c);
  }
  begin(4 + v);
  for (let i = 0; i < 8; i++) {
    const x = 5 + rnd(45),
      y = 3 + i * 7 + rnd(6);
    dash(x, y, 3 + rnd(6), 0x86b8bb, 120);
    if (i % 3 === v % 3) {
      dash(x + 3, y + 1, 3 + rnd(4), 0x376675, 105);
      dash(x + 1, y, 2 + rnd(3), 0xc1d8cd, 153);
      dash(x + 9, y - 1, 2, 0x97c5c1, 135);
    }
  }
}
// Distance to adjacent land. Round the meeting of two banks, and use
// quarter circles where land only touches the water cell at a vertex.
function paintBank(mask, corner) {
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const d = [y, 63 - x, 63 - y, x];
      let distance = 100;
      if (corner >= 0) distance = Math.hypot(d[corner], d[(corner + 1) % 4]);
      else
        for (let side = 0; side < 4; side++) {
          if (!(mask & (1 << side))) continue;
          const along = d[(side + 1) % 4];
          const fade = Math.min(1, along / 12, (63 - along) / 12);
          const u =
            d[side] +
            fade *
              (1.25 * Math.sin(along * 0.12 + side * 2) +
                0.56 * Math.sin(along * 0.36 + side));
          // A 29 px inset leaves the centre of even a single-cell pond open.
          distance =
            distance < 29 && u < 29
              ? 29 - Math.hypot(29 - distance, 29 - u)
              : Math.min(distance, u);
        }
      if (distance > 20) continue;
      const seam = x === 0 || x === 63 || y === 0 || y === 63;
      const depth = distance + (seam ? 0 : (rnd(9) - 4) * 0.13);
      const speck = (n) => seam || rnd(n);
      if (depth < 0) dot(x, y, rnd(12) ? 0x92aa6d : 0x8ca465);
      else if (depth < 1.5) dot(x, y, speck(5) ? 0x859d58 : 0x93a966);
      else if (depth < 3) dot(x, y, speck(3) ? 0x998859 : 0xb5a369);
      else if (depth < 6) dot(x, y, speck(5) ? 0xd7c087 : 0xc7ae78);
      else if (depth < 7.5) dot(x, y, 0xb7a374);
      else if (depth < 9) dot(x, y, speck(5) ? 0x88b5a4 : 0xb8ceaf);
      else if (depth < 12) dot(x, y, 0x6aa69f);
      else if (depth < 16) dot(x, y, 0x579498, 235);
      else if (depth < 20) dot(x, y, 0x508c95, Math.round((20 - depth) * 48));
    }
}
for (let mask = 1; mask < 16; mask++) {
  begin(8 + mask);
  paintBank(mask, -1);
}
for (let side = 0; side < 4; side++) {
  begin(24 + side);
  paintBank(0, side);
  begin(28 + side);
  // Small reed beds and pebbles, kept clear of all corner joins.
  for (let i = 0; i < 6; i++) {
    const t = 18 + rnd(28);
    const x = [t, 57, t, 6][side],
      y = [6, t, 57, t][side];
    dot(x + 1, y + 1, 0x585948, 160);
    dash(x - 1, y, 3, 0x857d60);
    dash(x - 1, y - 1, 2, 0xdfd2a8);
  }
  for (let i = 0; i < 10; i++) {
    const t = 23 + rnd(11),
      r = 6 + rnd(4);
    const x = [t, 63 - r, t, r][side],
      y = [r, t, 63 - r, t][side];
    const h = 2 + rnd(4);
    dash(x, y, 3, 0x436758, 155);
    for (let j = 1; j <= h; j++) dot(x, y - j, j === h ? 0xb4bb69 : 0x547245);
    if (i % 3 === 0) dot(x, y - h, 0x976a42);
  }
}
// At an exposed vertex the radial shallows must meet both straight edges
// at exactly the same depth and colour. Verify the source pixels directly.
function pixel(slot, x, y) {
  return pixels.readUInt32BE(
    4 * ((Math.floor(slot / 8) * 64 + y) * W + (slot % 8) * 64 + x),
  );
}
for (let side = 0; side < 4; side++) {
  const next = (side + 1) % 4;
  for (let d = 0; d < 24; d++) {
    const x = [63, 63 - d, 0, d][side],
      y = [d, 63, 63 - d, 0][side];
    const u = [63 - d, 63, d, 0][side],
      v = [0, 63 - d, 63, d][side];
    if (
      pixel(24 + side, x, y) !== pixel(8 + (1 << side), x, y) ||
      pixel(24 + side, u, v) !== pixel(8 + (1 << next), u, v)
    )
      throw Error("Mismatched bank at side " + side + " depth " + d);
  }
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
  "public/water.png",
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
