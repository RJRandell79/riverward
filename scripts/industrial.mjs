// Original Riverward industrial review sprites. Raster helpers follow the commercial sheet.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const S = 192,
  W = 6 * S,
  H = 6 * S,
  pixels = Buffer.alloc(W * H * 4);
const ink = "192e3b",
  gold = "d59d49",
  sun = "ffe9a1",
  white = "fff5d9",
  blue = "347c95",
  red = "c34535",
  stone = "c5c1b2";
let column, row, seed;
function rand(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function box(x, y, w, h, c) {
  const colour = parseInt(c, 16) * 256 + 255;
  for (let j = Math.max(y, 0); j < Math.min(S, y + h); j++)
    for (let i = Math.max(x, 0); i < Math.min(S, x + w); i++) {
      const k = ((row * S + j) * W + column * S + i) * 4;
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
function disc(x, y, r, c) {
  for (let j = -r; j <= r; j++) {
    let dx = Math.floor(Math.sqrt(r * r - j * j));
    box(x - dx, y + j, dx * 2 + 1, 1, c);
  }
}
function tree(x, y, r = 7) {
  disc(x + 3, y + 4, r, "shade");
  disc(x, y, r, "204f45");
  disc(x - 1, y - 1, r - 1, "438348");
  for (let i = 0; i < r; i++)
    disc(
      x + rand(r) - (r >> 1) - 1,
      y + rand(r) - (r >> 1) - 1,
      2,
      i % 2 ? "71a443" : "55943d",
    );
  disc(x - 3, y - 3, 2, "b2ca5f");
}
function car(x, y, c) {
  shadow(x, y, 10, 19, 2);
  box(x, y, 10, 19, ink);
  box(x + 1, y + 1, 8, 17, c);
  for (let j of [4, 13]) box(x + 1, y + j, 8, 3, "274457");
  box(x + 2, y + 4, 5, 1, "94bac5");
  box(x + 1, y + 1, 2, 1, white);
  box(x + 7, y + 1, 2, 1, white);
}
const steel = "536c7a",
  light = "c6d3d3",
  rust = "a64a32",
  yellow = "f8b635",
  aqua = "60dace";
function yard() {
  const base = ["898985", "8c9289", "a4af92", "786e62", "797e80", "86af66"][
    row
  ];
  box(0, 0, S, S, base);
  for (let j = 0; j < 350; j++)
    box(rand(190), rand(192), 2 + rand(3), 1, rand(2) ? "969992" : "797f75");
  if (row === 5) {
    box(20, 14, 152, 144, stone);
    for (let x of [10, 180]) for (let y = 13; y < 185; y += 24) tree(x, y, 7);
  } else {
    rim(3, 3, 186, 185, light, "484f4d", 2);
    for (let j = 8; j < 190; j += 14) {
      box(j, 2, 2, 5, ink);
      box(2, j, 5, 2, ink);
      box(185, j, 5, 2, ink);
    }
  }
  box(5, 145, 182, 40, "616970");

  // Family-specific foregrounds leave the central gate clear.
  if (row === 0) {
    for (let u of [8, 122])
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++)
          container(
            u + i * 31,
            152 + 15 * j,
            [blue, rust, "428077", gold][(i + j + column + u) % 4],
          );
  } else if (row === 3) {
    for (let x of [13, 125]) {
      box(x, 151, 54, 30, "4c4441");
      for (let j = 0; j < 5; j++) {
        const y = 154 + j * 5;
        box(x + 3, y, 47, 4, ink);
        box(x + 3, y, 47, 2, j % 2 ? "a56846" : "927866");
      }
      for (let u of [x + 11, x + 38]) box(u, 153, 3, 25, "c09463");
    }
  } else if (row === 4) {
    for (let x of [12, 124]) {
      box(x, 150, 54, 32, "495459");
      rim(x, 150, 54, 32, yellow, "d48639", 2);
      for (let i = 0; i < 3; i++) {
        tank(x + 10 + i * 16, 161, 7, 8, "9ba8af", stone, red);
      }
    }
  } else if (row === 2) {
    for (let x of [13, 123]) {
      box(x, 153, 56, 28, "50764a");
      for (let j = 0; j < 3; j++) tree(x + 9 + j * 18, 166, 7);
    }
  } else if (row === 1) {
    for (let x of [13, 123]) {
      for (let i = 0; i < 5; i++) box(x + i * 14, 158, 1, 24, "c4bca0");
      for (let i = 0; i < 4; i++)
        if (rand(3))
          car(x + 2 + i * 14, 160, [red, light, blue, white][rand(4)]);
    }
  } else box(4, 147, 184, 44, "83ae67");
  box(79, 150, 35, 42, row === 5 ? stone : "616970");
  for (let x of [75, 115]) box(x, 158, 2, 26, yellow);
  for (let y = 159; y < 192; y += 10) box(95, y, 2, 6, sun);
}
function fan(x, y) {
  shadow(x - 8, y - 8, 17, 17, 3);
  box(x - 8, y - 8, 17, 17, light);
  rim(x - 8, y - 8, 17, 17, white, ink);
  disc(x, y, 7, ink);
  disc(x, y, 5, steel);
  box(x - 5, y - 1, 11, 3, ink);
  box(x - 1, y - 5, 3, 11, ink);
  disc(x, y, 2, stone);
}
function hall(x, y, w, h, colour, roof, depth = 20) {
  shadow(x, y, w, h + depth, 7);
  box(x, y, w, h + depth, ink);
  box(x + 1, y + h, w - 2, depth - 2, colour);
  for (let u = x + 4; u < x + w - 10; u += 11) {
    box(u, y + h + 3, 9, depth - 8, ink);
    box(u + 1, y + h + 4, 7, depth - 11, "6393a0");
    box(u + 1, y + h + 4, 6, 2, "abd2cd");
    box(u + 4, y + h + 4, 1, depth - 11, ink);
  }
  box(x, y, w, h, roof);
  for (let i = 5; i < w - 3; i += 6) box(x + i, y + 2, 1, h - 4, "shade");
  rim(x, y, w, h, white, ink, 2);
  box(x, y + h, w, 3, "shade");
}
function container(x, y, c) {
  shadow(x, y, 29, 12, 3);
  box(x, y, 29, 12, c);
  rim(x, y, 29, 12, "c9b8a2", ink);
  for (let i = 3; i < 28; i += 4) box(x + i, y + 2, 1, 8, "shade");
  box(x + 23, y + 3, 4, 2, white);
}
function lorry(x, y, c) {
  shadow(x, y, 15, 40, 4);
  box(x, y, 15, 40, ink);
  box(x + 1, y + 1, 13, 28, light);
  rim(x + 1, y + 1, 13, 28, white, steel, 2);
  box(x + 2, y + 31, 11, 8, c);
  box(x + 3, y + 35, 9, 3, ink);
  box(x + 3, y + 38, 2, 1, sun);
  box(x + 10, y + 38, 2, 1, sun);
}
function shed(x, y, w, h) {
  hall(x, y, w, h, "315a81", "a9bbc6");
  for (let i = 7; i < w - 14; i += 22) {
    box(x + i, y + 7, 10, h - 15, steel);
    box(x + i + 1, y + 8, 7, h - 18, "d8eeed");
    box(x + i - 2, y + h + 4, 16, 16, yellow);
    box(x + i, y + h + 4, 12, 16, ink);
    box(x + i, y + h + 5, 12, 4, "8a9495");
  }
  box(x, y + h - 3, w, 5, "205782");
}
function depot(s, v) {
  const colours = [rust, blue, yellow, "366b61", "b64834"];
  if (v) {
    shed(14, 16, 70, 46 + s * 15);
    shed(95, 16, 45 + s * 18, 30 + s * 14);
    lorry(20, 78 + s * 15, red);
    lorry(103, 62 + s * 14, blue);
    for (let j = 0; j <= s; j++)
      for (let k = 0; k < 2; k++)
        container(47 + 31 * k, 119 + j * 14, colours[(j + k * 2) % 5]);
    if (s > 0) lorry(147, 98, red);
  } else {
    const width = 85 + s * 15,
      y = 36 - s * 10,
      h = 38 + s * 16;
    shed(17, y, width, h);
    for (let i = 0; i <= s; i++)
      lorry(23 + i * 22, y + h + 15, i % 2 ? blue : red);
    for (let i = 0; i < 3 + s * 2; i++)
      container(135, 102 + i * 15 - 30 * s, colours[i % 5]);
    if (s === 2)
      for (let i = 0; i < 3; i++) container(103, 108 + i * 14, colours[i]);
  }
}
function saw(x, y, w, n) {
  const depth = n * 15,
    eaves = y + depth,
    bays = Math.max(2, Math.round(w / 32));
  // The teeth run north–south. Their stepped ends continue into the brick wall.
  shadow(x, y, w, depth + 25, 9);
  box(x, eaves, w, 25, "8b442c");
  box(x, eaves + 21, w, 4, ink);
  for (let i = 0; i < bays; i++) {
    const left = x + Math.floor((w * i) / bays),
      span = x + Math.floor((w * (i + 1)) / bays) - left;
    const peak = span - 8;
    for (let j = 0; j < span; j++) {
      const lift = Math.round(14 * (j < peak ? j / peak : (span - j) / 8));
      const top = y - lift;
      box(
        left + j,
        top,
        1,
        depth,
        j >= peak
          ? "234153"
          : j < 4
            ? "9b4b32"
            : j % 5 === 0
              ? "bd5931"
              : "de7541",
      );
      box(left + j, top, 1, 2, j < peak ? "ffbd76" : ink);
      if (j >= peak + 1 && j < span - 2) {
        for (let v = 4; v < depth - 7; v += 11)
          box(left + j, top + v, 1, 8, "94cfda");
      }
      box(left + j, eaves - lift, 1, lift + 2, "75321f");
      box(left + j, eaves - lift + 2, 1, lift, "b9542d");
      box(left + j, eaves - lift - 2, 1, 2, "ffc581");
    }
    box(left + peak - 2, y - 14, 2, depth, "ffb16b");
    box(left, eaves, 3, 22, "e48751");
    // Recessed shutter or tall mullioned factory windows under each gable.
    const u = left + 5;
    box(u, eaves + 3, span - 9, 19, ink);
    if (i === 0) {
      for (let k = 0; k < 6; k++)
        box(u + 2, eaves + 5 + k * 2, span - 13, 1, "98a2a5");
      box(u - 1, eaves + 2, span - 7, 2, yellow);
    } else {
      for (let k = 2; k < span - 12; k += 5)
        box(u + k, eaves + 5, 3, 13, "81b8c0");
      box(u, eaves + 10, span - 9, 2, ink);
    }
  }
}
function workshop(s, v) {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      const x = 111 + i * 18,
        y = 11 + j * 11;
      box(x, y, 16, 10, "8f5f33");
      rim(x, y, 16, 10, "d6ad79", ink);
      for (let k = 3; k < 15; k += 4) box(x + k, y + 1, 2, 8, "bb8247");
    }

  if (v) {
    saw(17, 19, 61 + s * 9, s + 3);
    saw(107, 50 - s * 12, 52 + s * 7, s + 2);
    hall(65, 110, 67, 19, rust, steel, 15);
    for (let i = 0; i <= s; i++) fan(77 + i * 20, 119);
  } else {
    saw(22, 46 - s * 14, 97 + s * 20, s + 2);
    hall(32, 113, 55 + s * 16, 17, rust, steel, 15);
    for (let i = 0; i <= s; i++) fan(43 + i * 23, 121);
    for (let j = 0; j < 3; j++) container(139, 104 + j * 15, "427779");
  }
  for (let i = 0; i < 3; i++) {
    box(9 + i * 5, 105, 4, 32, "514c48");
    box(10 + i * 5, 105, 1, 32, "e1a961");
  }
}
function tank(x, y, r, height, paint, cap, ring) {
  disc(x + 5, y + height + 6, r, "shade");
  box(x - r + 5, y + 5, 2 * r, height, "shade");
  disc(x, y + height, r, ink);
  disc(x, y + height - 2, r - 1, paint);
  box(x - r, y, 2 * r + 1, height, ink);
  box(x - r + 1, y, 2 * r - 1, height, paint);
  box(x - r + 4, y, 3, height, white);
  box(x + r - 6, y, 5, height, "shade");
  for (let i = -r + 1; i < r; i++) {
    const a = Math.floor(Math.sqrt(r * r - i * i));
    box(x + i, y + a + (height >> 1), 1, 3, ring);
  }
  disc(x, y, r, ink);
  disc(x, y, r - 1, white);
  disc(x, y, r - 3, cap);
  box(x - 3, y - 3, 7, 7, steel);
  box(x - 2, y - 2, 4, 3, light);
}
function pipe(x, y, u, v, c) {
  for (let [off, w, col] of [
    [-3, 8, ink],
    [-2, 6, c],
    [-1, 2, white],
  ]) {
    box(Math.min(x, u) + off, y + off, Math.abs(x - u) + w, w, col);
    box(u + off, Math.min(y, v) + off, w, Math.abs(y - v) + w, col);
  }
}
function food(s, v) {
  for (let x of [11, 178]) for (let y of [15, 49, 81, 112, 138]) tree(x, y, 6);
  const x = v ? 23 : 74,
    w = 68 + s * 12;
  hall(x, 36 - s * 8, w, 46 + s * 11, "3b805d", "e4d6a9");
  for (let i = 0; i < w - 12; i += 15)
    box(x + 6 + i, 41 - s * 8, 7, 34 + s * 11, "b39d65");
  hall(57, 108, 80 + s * 12, 20, "558e51", "b7c981", 16);
  for (let i = 0; i <= s; i++) fan(71 + i * 21, 118);
  const side = v ? 150 : 38;
  pipe(side, 52, v ? x + w : x, 85, "739193");
  for (let i = 0; i < s + 2; i++) {
    const u = side + (i % 2 ? 14 : -14);
    tank(
      u,
      30 + (i >> 1) * 57 + (i % 2) * 10,
      13,
      31,
      "cdb989",
      "f9e7b9",
      "608548",
    );
  }
  if (s === 2)
    for (let j = 0; j < 2; j++)
      tank(24 + j * 28, 122, 12, 10, "cecaa2", "e4dab5", "4a8659");
  else lorry(v ? 145 : 23, 102, "508f42");
}
function stack(x, y, h, r, c) {
  shadow(x - r, y, 2 * r, h, 9);
  box(x - r, y, 2 * r, h, ink);
  box(x - r + 1, y, 2 * r - 2, h - 2, c);
  for (let i = 12; i < h - 5; i += 19)
    box(x - r + 1, y + i, 2 * r - 2, 6, stone);
  box(x - r + 2, y, 2, h - 2, "f8b36f");
  box(x + r - 5, y, 4, h, "shade");
  disc(x, y, r, ink);
  disc(x, y, r - 2, "d17b50");
  disc(x, y, r - 4, "332829");
}
function forge(s, v) {
  const x = v ? 74 : 18;
  hall(x, 52 - s * 13, 72 + s * 12, 49 + s * 9, "884330", "514d50", 27);
  for (let i = 0; i < 3 + s; i++) {
    box(x + 6 + i * 17, 62 - s * 13, 10, 29 + s * 9, "302f35");
    box(x + 8 + i * 17, 63 - s * 13, 5, 27 + s * 9, "865448");
  }
  for (let u of [x + 8, x + 40]) {
    box(u, 111, 24, 20, ink);
    box(u + 3, 115, 18, 14, "b33417");
    box(u + 4, 120, 16, 9, "f8781b");
    box(u + 6, 125, 12, 4, sun);
  }
  if (v) {
    for (let i = 0; i < s + 1; i++) {
      const u = 85 + i * 27;
      box(u, 14, 21, 12, ink);
      box(u + 1, 15, 18, 8, "755955");
      box(u + 2, 16, 16, 3, "d58049");
    }
  }
  const side = v ? 39 : 148;
  tank(side, 71, 23, 37, "874237", "714138", "f19936");
  pipe(x + 30, 87, side, 103, "ae6745");
  if (s === 2) {
    const u = v ? 90 : 36;
    for (let j = 0; j < 2; j++) {
      box(u + j * 33, 45, 24, 11, ink);
      box(u + j * 33 + 1, 46, 22, 8, rust);
      box(u + j * 33 + 3, 48, 18, 4, yellow);
    }
  }
  for (let i = 0; i <= s; i++)
    stack(
      (v ? 23 : 155) + (v ? 1 : -1) * i * 21,
      18 + (i % 2) * 9,
      57,
      9,
      "ad432d",
    );
  // Overhead travelling crane.
  const top = v ? 104 : 133;
  for (let u of [20, 160]) {
    box(u, top, 8, 21, ink);
    box(u + 2, top, 4, 19, yellow);
  }
  box(14, top, 161, 10, ink);
  box(14, top, 161, 2, sun);
  box(14, top + 8, 161, 2, yellow);
  for (let i = 0; i < 150; i += 10)
    for (let k = 0; k < 6; k++) box(16 + i + k, top + 2 + k, 3, 1, gold);
  box(v ? 58 : 117, top - 2, 15, 13, yellow);
}
function chemical(s, v) {
  for (const y of [43, 83, 123])
    pipe(15, y, 174, 136, y === 83 ? yellow : "78aca7");
  for (const x of [46, 102, 152]) pipe(x, 19, x, 140, "9aacae");
  const side = v ? 151 : 36;
  for (let i = 0; i <= s; i++)
    tank(side + (v ? -1 : 1) * i * 39, 30, 17, 10, steel, "cbd9d6", "bf4e30");
  if (v)
    for (let i = 0; i <= s; i++)
      tank(146 - i * 33, 78, 14, 12, steel, "b6cac9", red);
  for (let i = 0; i < s + 1; i++)
    tank(
      v ? 147 - i * 34 : 42 + i * 34,
      116,
      15,
      10,
      "a1aead",
      "e3e4d2",
      "237a80",
    );
  const towerX = v ? 23 : 167;
  for (let i = 0; i <= s; i++) {
    const x = towerX + (v ? 1 : -1) * i * 26,
      y = 32 + 13 * i;
    tank(x, y, 10, 77 - i * 17, "659597", "b5ddce", yellow);
    for (let j = 0; j < (i === 2 ? 2 : 3); j++) {
      box(x - 13, y + 14 + j * 19, 27, 5, ink);
      box(x - 13, y + 14 + j * 19, 27, 2, yellow);
    }
    box(x + 6, y - 4, 2, 82 - i * 17, stone);
  }
  if (s > 0) pipe(20, 141, 172, 117, yellow);
}
function solar(x, y, w) {
  // Two pitched panel banks with exposed feet, aluminium rails and cast shadows.
  shadow(x, y, w, 12, 4);
  for (const u of [x + 3, x + w - 6]) box(u, y + 10, 3, 5, steel);
  box(x, y, w, 12, ink);
  box(x + 1, y + 1, w - 2, 9, "252864");
  for (let j = 2; j < w - 2; j += 7) {
    box(x + j, y + 1, 1, 9, "646aa5");
  }
  box(x + 1, y + 5, w - 2, 1, "55578c");
  box(x, y, w, 1, "9aa9d8");
  box(x, y + 11, w, 2, steel);
}
function lab(x, y, w, h) {
  const front = y + h;
  shadow(x, y, w, h + 24, 10);
  box(x, front, w, 24, ink);
  // Continuous cyan curtain wall below a bright, projecting parapet.
  box(x + 2, front + 3, w - 4, 17, "126377");
  for (let u = 4; u < w - 10; u += 12) {
    box(x + u, front + 6, 10, 13, "38afba");
    box(x + u, front + 7, 4, 11, "82e0df");
  }
  box(x, front + 19, w, 3, white);
  for (let u of [x, x + w - 5]) box(u, front, 5, 22, light);
  const mid = x + (w >> 1);
  box(mid - 8, front + 8, 16, 16, ink);
  box(mid - 6, front + 11, 12, 12, blue);
  box(mid, front + 11, 1, 12, light);
  shadow(mid - 12, front + 5, 24, 5, 3);
  box(mid - 12, front + 5, 24, 5, white);
  box(mid - 12, front + 8, 24, 2, aqua);
  box(x, y, w, h, "b5c9ce");
  rim(x, y, w, h, white, steel, 3);
  rim(x + 3, y + 3, w - 6, h - 6, "849ba5", "eaf4ed", 2);
  box(x, front - 4, w, 4, white);
  box(x, front, w, 3, "shade");
  if (h < 30) {
    // Smaller connector wings have a plain service roof with a raised duct.
    shadow(x + 9, y + 6, w - 18, 7, 3);
    box(x + 9, y + 6, w - 18, 7, white);
    box(x + 9, y + 10, w - 18, 3, steel);
    return;
  }
  const rackWidth = w > 80 ? Math.floor((w - 49) / 2) : w - 19;
  for (let j = 0; j < (h >= 50 ? 2 : 1); j++) {
    const t = y + 8 + 19 * j;
    solar(x + 8, t, rackWidth);
    if (w > 80) solar(x + w - rackWidth - 9, t, rackWidth);
  }
  if (w > 80) {
    shadow(mid - 11, y + 4, 22, h - 13, 4);
    box(mid - 11, y + 4, 22, h - 13, white);
    fan(mid, y + 15);
    if (h > 49) fan(mid, y + 34);
  }
}
function campus(s, v) {
  for (let x of [30, 126]) {
    box(x, 156, 39, 27, "346951");
    for (let i = 0; i < 3; i++) tree(x + 5 + i * 11, 169, 5);
  }
  if (v) {
    lab(27, 26 - s * 4, 55, 40 + s * 14);
    lab(106, 26 - s * 4, 55, 40 + s * 14);
    shadow(82, 46, 24, 16, 6);
    box(82, 46, 24, 16, white);
    box(82, 49, 24, 10, blue);
    if (s) lab(45, 108, 100, 22);
  } else {
    lab(37 - s * 5, 45 - s * 14, 116 + s * 10, 37 + s * 14);
    if (s) lab(56, 98, 80, 26);
    else for (let x of [45, 147]) tree(x, 124, 10);
  }
  if (s === 2) {
    if (v) {
      box(85, 10, 21, 38, ink);
      box(87, 11, 17, 35, white);
      fan(95, 21);
      fan(95, 38);
    }
    // A raised pair of cooling units occupies the clear strip below each rack.
    for (let x of v ? [53, 133] : [56, 133]) {
      const t = v ? 60 : 59;
      shadow(x - 20, t, 40, 17, 4);
      box(x - 20, t, 40, 17, white);
      fan(x - 10, t + 8);
      fan(x + 9, t + 8);
    }
  }
  for (let x of [26, 152]) {
    box(x, 119, 13, 25, "25898e");
    box(x + 2, 121, 9, 21, "6ed9d5");
  }
}
for (row = 0; row < 6; row++)
  for (column = 0; column < 6; column++) {
    seed = 512 + row * 29 + column * 521;
    yard();
    [depot, workshop, food, forge, chemical, campus][row](
      column >> 1,
      column % 2,
    );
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
  "public/industrial.png",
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
