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
const shade = 0x293938,
  bark = 0x553e2e,
  wood = 0x96653b,
  sun = 0xd7a76e;
const xs = [25, 39],
  ys = [16, 30];
function pole() {
  for (let i = 0; i < 21; i++)
    rect(30 + i, 48 + Math.floor(i / 3), 6, 4, shade, 85);
  rect(45, 54, 14, 3, shade, 85);
  rect(27, 48, 11, 4, shade, 85);
  rect(29, 12, 6, 38, bark);
  rect(29, 12, 4, 35, wood);
  rect(29, 13, 1, 31, sun);
  rect(31, 33, 1, 9, 0xb9814d);
  rect(29, 12, 6, 2, sun);
  rect(29, 44, 6, 2, 0x735238);
}
function arm(x, y, u, v) {
  const n = Math.max(Math.abs(x - u), Math.abs(y - v));
  for (let i = 0; i <= n; i++) {
    const a = x + ((u - x) * i) / n,
      b = y + ((v - y) * i) / n;
    rect(a - 2, b - 2, 5, 5, bark);
  }
  for (let i = 0; i <= n; i++) {
    const a = x + ((u - x) * i) / n,
      b = y + ((v - y) * i) / n;
    rect(a - 2, b - 2, 4, 4, sun);
    rect(a - 1, b - 1, 3, 3, wood);
  }
}
function pin(x, y) {
  rect(x - 2, y - 2, 6, 6, 0x354039);
  rect(x - 2, y - 2, 5, 5, 0x85a59e);
  rect(x - 2, y - 2, 4, 2, 0xe2e3cb);
}
// Draw the two conductors as separate paths. The outer wire travels
// farther on both axes, so neither bend crosses its partner.
function spans(mask, supported) {
  const vertical = mask & 5,
    horizontal = mask & 10;
  const bend = vertical && horizontal && vertical !== 5 && horizontal !== 10;
  const pins = [];
  if (supported) {
    pole();
    if (bend) {
      const flip = mask === 3 || mask === 12;
      pins.push([25, flip ? 30 : 16], [39, flip ? 16 : 30]);
      arm(...pins[0], ...pins[1]);
    } else {
      if (vertical || !mask) {
        arm(21, 23, 43, 23);
        for (const x of xs) pins.push([x, 23]);
      }
      if (horizontal) {
        arm(32, 13, 32, 33);
        for (const y of ys) pins.push([32, y]);
      }
    }
    for (const p of pins) pin(...p);
  }
  for (const color of [0xe5debf, 0x24303a]) {
    const rim = color !== 0x24303a;
    for (let i = 0; i < 2; i++) {
      const x = xs[i],
        y = bend ? pins[i][1] : ys[i];
      const u = bend ? x : 32,
        v = bend ? y : 23;
      function wire(a, b, w, h) {
        if (rim) {
          const left = a > 0 ? 1 : 0,
            top = b > 0 ? 1 : 0;
          rect(a - left, b - top, w + left, h + top, color, 135);
        } else rect(a, b, w, h, color);
      }
      if (mask & 1) wire(x - 1, 0, 2, v + 1);
      if (mask & 4) wire(x - 1, v - 1, 2, 65 - v);
      if (mask & 8) wire(0, y - 1, u + 1, 2);
      if (mask & 2) wire(u - 1, y - 1, 65 - u, 2);
    }
  }
}
for (slot = 0; slot < 18; slot++)
  spans(slot < 16 ? slot : slot === 16 ? 5 : 10, slot < 16);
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
// The two wires must stay separated all the way through every elbow.
for (const m of [3, 6, 9, 12]) {
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const expected = xs.some((u, i) => {
        const v = ys[m === 3 || m === 12 ? 1 - i : i];
        return (
          (x >= u - 1 && x <= u && (m & 1 ? y <= v : y >= v - 1)) ||
          (y >= v - 1 && y <= v && (m & 2 ? x >= u - 1 : x <= u))
        );
      });
      const ink = pixels.readUInt32BE(offset(m, x, y)) === 0x24303aff;
      if (ink !== expected) throw Error("Broken conductor " + [m, x, y]);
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
