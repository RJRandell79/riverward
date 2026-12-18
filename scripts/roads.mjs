// Original Riverward road tiles. Run node scripts/roads.mjs with Node 22+.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W = 256,
  H = 576,
  pixels = Buffer.alloc(W * H * 4);
function offset(slot, x, y) {
  if (x < 0 || x > 63 || y < 0 || y > 63)
    throw Error("Road artwork outside footprint");
  return ((Math.floor(slot / 4) * 64 + y) * W + (slot % 4) * 64 + x) * 4;
}
let slot;
function dot(x, y, color, a = 255) {
  pixels.writeUInt32BE(color * 256 + a, offset(slot, x, y));
}
function rect(x, y, w, h, color, a) {
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) dot(x + i, y + j, color, a);
}
const paint = 0xe2ddc3;
// Distance from the road centre. Elbows follow a quarter circle, leaving
// the curve tangent to the adjoining straight at both boundaries.
function geometry(mask, x, y) {
  const u = x - 31.5,
    v = y - 31.5;
  if (!mask) {
    const dx = Math.abs(u) - 11,
      dy = Math.abs(v) - 8;
    return [
      Math.hypot(Math.max(0, dx), Math.max(0, dy)) +
        Math.min(0, Math.max(dx, dy)) +
        8,
      Math.abs(u) > Math.abs(v) ? y : x,
      false,
    ];
  }
  const arms = [-v, u, v, -u];
  const count = arms.filter((_, i) => mask & (1 << i)).length;
  if (count === 2 && mask !== 5 && mask !== 10) {
    const a = mask & 2 ? 63.5 - x : x + 0.5,
      b = mask & 4 ? 63.5 - y : y + 0.5;
    const along = Math.atan2(a, b) * 32;
    return [Math.abs(Math.hypot(a, b) - 32), along, true];
  }
  let d = Math.hypot(u, v),
    along = 0;
  for (let i = 0; i < 4; i++) {
    if (!(mask & (1 << i)) || arms[i] < 0) continue;
    const cross = Math.abs(arms[(i + 1) % 4]);
    if (cross < d) {
      d = cross;
      along = 31.5 - arms[i];
    }
  }
  // Round the kerb returns between two adjoining arms.
  if (count >= 3)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (!(mask & (1 << i)) || !(mask & (1 << j))) continue;
      const a = arms[i],
        b = arms[j];
      if (a > 0 && b > 0 && a < 24 && b < 24)
        d = 24 - Math.hypot(24 - a, 24 - b);
    }
  return [d, along, false];
}
for (slot = 0; slot < 16; slot++) {
  const junction = [7, 11, 13, 14, 15].includes(slot);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const [d, t, bend] = geometry(slot, x, y);
      const edge = x === 0 || x === 63 || y === 0 || y === 63;
      const grain = (x * 47 + y * 83 + x * y * 13) % 101;
      const light = geometry(slot, x + 0.4, y + 0.4)[0] < d;
      if (d >= 26) continue;
      let c;
      if (d < 16) {
        c = 0x545e67;
        if (d >= 14) c = 0x49535b;
        else if (!edge && grain < 4) c = grain < 2 ? 0x515962 : 0x5a646b;
        if (bend) {
          if (d < 0.56 && t % 16.75 >= 5 && t % 16.75 < 12) c = paint;
        } else if (
          slot &&
          !junction &&
          (x === 31 || y === 31) &&
          t % 16 >= 5 &&
          t % 16 < 12 &&
          d < 1
        )
          c = paint;
      } else if (d < 17) c = 0x39474e;
      else if (d < 18) c = light ? 0xc4c4af : 0xd5d3bb;
      else if (d < 24) {
        c = Math.floor(t) % 8 === 4 ? 0x999e98 : 0xb3b6ad;
        if (!edge && grain < 3) c = 0xbabcb2;
      } else if (d < 25) c = light ? 0xd3d2bc : 0x939990;
      else c = 0x636f65;
      dot(x, y, c);
    }
  if (junction) {
    // Stop bars on the approach half only (left-hand traffic).
    if (slot & 1) rect(33, 8, 12, 1, paint);
    if (slot & 2) rect(55, 33, 1, 12, paint);
    if (slot & 4) rect(19, 55, 12, 1, paint);
    if (slot & 8) rect(8, 19, 1, 12, paint);
  }
}
// Screen-upright hardware. Pole bases stay on paving, with shadows to SE.
function pole(x, y, h) {
  for (let j = 0; j < h; j++)
    rect(x + j, y + Math.floor(j * 0.6), 2, 2, 0x1c323b, 95);
  rect(x - 2, y - 1, 5, 3, 0x515d60);
  rect(x - 1, y - h, 3, h + 1, 0x344652);
  rect(x - 1, y - h, 1, h, 0x9caaab);
}
function eastWestArm(x, y, dir) {
  pole(x, y, 9);
  const a = dir > 0 ? x : x - 6;
  rect(a, y - 10, 7, 2, 0x384b55);
  rect(a, y - 10, 7, 1, 0xbcc8c1);
  const l = dir > 0 ? x + 4 : x - 9;
  rect(l, y - 11, 6, 4, 0x33454e);
  rect(l + 1, y - 11, 4, 1, 0xe5e4cf);
  rect(l + 1, y - 10, 4, 2, 0xffe4a1);
}
// On east-west streets, foreshorten the shaft and point the lantern
// across the kerb. Keep the light and shadow in world space.
function northSouthArm(x, y, dir) {
  const h = dir < 0 ? 5 : 3;
  pole(x, y, h);
  const top = y - h;
  const arm = dir < 0 ? top - 6 : top;
  rect(x - 1, arm, 2, 7, 0x384b55);
  rect(x - 1, arm, 1, 7, 0xbcc8c1);
  const head = dir < 0 ? top - 9 : top + 4;
  rect(x - 2, head, 4, 6, 0x33454e);
  rect(x - 2, head + 1, 1, 4, 0xe5e4cf);
  rect(x - 1, head + 1, 2, 4, 0xffe4a1);
}
// Approaches in N/E/S/W order. Only the heads rotate, never the posts.
const approaches = [
  [53, 12],
  [53, 53],
  [10, 53],
  [10, 12],
];
function signal(side, lit = -1) {
  const [x, y] = approaches[side];
  // Turn around the upright post. East and west show the casing in
  // profile, with a projecting hood above each vertically stacked lens.
  const facing = side === 1 ? 1 : side === 3 ? -1 : 0;
  if (lit < 0) {
    pole(x, y, 5);
    if (side === 0) {
      // North-east corner, viewed from behind. Recessed panel and mounting rail.
      rect(x - 3, y - 11, 7, 10, 0x2a3941);
      rect(x - 2, y - 11, 5, 1, 0xa6b5ae);
      rect(x - 2, y - 10, 5, 8, 0x48565c);
      rect(x - 2, y - 10, 1, 7, 0x65747a);
      rect(x - 1, y - 9, 3, 8, 0x34434a);
      rect(x, y - 9, 1, 8, 0x728085);
      return;
    }
    if (facing) {
      rect(x - 1, y - 11, 3, 10, 0x27383e);
      rect(x - 1, y - 10, 1, 8, 0x607077);
      rect(x - 1, y - 11, 3, 1, 0xa6b5ae);
      for (let i = 0; i < 3; i++) {
        const top = y - 11 + i * 3;
        rect(facing > 0 ? x + 1 : x - 4, top, 4, 1, 0x1e2c32);
        dot(x + 4 * facing, top + 1, 0x34434a);
      }
    } else {
      rect(x - 3, y - 11, 7, 10, 0x34434a);
      rect(x - 2, y - 10, 5, 9, 0x1e2c32);
      rect(x - 2, y - 11, 5, 1, 0xa6b5ae);
    }
  }
  for (let i = 0; i < 3; i++) {
    if (lit >= 0 && i !== lit) continue;
    const u = facing ? x + 2 * facing : x - 1;
    const v = y - 10 + i * 3;
    if (facing && lit < 0) {
      rect(u, v, 1, 2, 0x1e2c32);
      continue;
    }
    const color =
      lit < 0
        ? [0x854c44, 0x866f44, 0x336653][i]
        : [0xff7354, 0xffbb42, 0x62dda2][i];
    rect(u, v, facing ? 1 : 3, 2, color);
    if (!facing && lit >= 0) dot(u, v, 0xffedbc);
  }
}
slot = 16;
eastWestArm(11, 35, 1);
slot = 17;
northSouthArm(39, 52, -1);
for (const [i, mask] of [7, 11, 13, 14, 15].entries()) {
  slot = 18 + i;
  for (let side = 0; side < 4; side++) if (mask & (1 << side)) signal(side);
  // On the four-way crossing share the signal posts with two short lantern arms.
  if (mask === 15) {
    for (const [x, y] of [
      [53, 12],
      [10, 53],
    ]) {
      const a = x === 53 ? x - 10 : x + 3;
      rect(a, y - 8, 7, 2, 0x46565b);
      rect(a, y - 8, 7, 1, 0xbcc8c1);
      const l = x === 53 ? x - 12 : x + 8;
      rect(l, y - 9, 5, 4, 0x394955);
      rect(l + 1, y - 8, 3, 2, 0xffe4a1);
    }
  }
  if (!(mask & 1)) northSouthArm(53, 12, 1);
  if (!(mask & 2)) eastWestArm(53, 53, -1);
  if (!(mask & 4)) northSouthArm(10, 53, -1);
  if (!(mask & 8)) eastWestArm(10, 12, 1);
}
// Transparent active lenses, one row per colour, one column per approach.
for (let phase = 0; phase < 3; phase++)
  for (let side = 0; side < 4; side++) {
    slot = 24 + phase * 4 + side;
    signal(side, phase);
  }
// Assert every connected edge matches its opposite on the reference straight.
for (let m = 0; m < 16; m++)
  for (let side = 0; side < 4; side++)
    for (let t = 0; t < 64; t++) {
      const x = [t, 63, t, 0][side],
        y = [0, t, 63, t][side];
      const expected = !(m & (1 << side))
        ? 0
        : pixels.readUInt32BE(side % 2 ? offset(10, 0, t) : offset(5, t, 0));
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
  "public/roads.png",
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
