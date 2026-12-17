// Review sheet only. Run node scripts/commercial.mjs from the repository root.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const S = 192,
  W = 4 * S,
  H = 6 * S,
  pixels = Buffer.alloc(W * H * 4);
const ink = "192e3b",
  gold = "d59d49",
  sun = "ffe9a1",
  white = "fff5d9",
  blue = "347c95",
  red = "c34535",
  stone = "c5c1b2";
let band, row, seed;
function rand(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function box(x, y, w, h, c) {
  const colour = parseInt(c, 16) * 256 + 255;
  for (let j = Math.max(y, 0); j < Math.min(S, y + h); j++)
    for (let i = Math.max(x, 0); i < Math.min(S, x + w); i++) {
      const k = ((row * S + j) * W + band * S + i) * 4;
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
function flag(x, y, c) {
  box(x, y, 2, 30, ink);
  box(x, y, 1, 29, white);
  box(x - 1, y - 1, 4, 3, sun);
  for (let i = 0; i < 16; i++) {
    const dy = y + 2 + Math.round(Math.sin(i * 0.38) * 1.5);
    box(x + 2 + i, dy, 1, 10, c);
    if (i > 8 && i < 13) box(x + 2 + i, dy, 1, 10, "shade");
    box(x + 2 + i, dy + 4, 1, 2, white);
  }
}
function crate(x, y) {
  shadow(x, y, 10, 9, 2);
  box(x, y, 10, 9, "8a603e");
  rim(x, y, 10, 9, "d6ac69", "5c432f");
  for (let j = 2; j < 9; j += 3) box(x + j, y + 1, 1, 6, "b98849");
}
function yard() {
  for (let i = 0; i < 6; i++) {
    let x = 6 + i * 28;
    box(x, 6, 20, 13, "384f4f");
    box(x + 1, 7, 18, 8, i % 2 ? "627d63" : "50747b");
    for (let j = 0; j < 3; j++) box(x + 3 + j * 5, 7, 1, 8, "303e40");
  }
  for (let i = 0; i < 9; i++) {
    crate(3 + rand(9), 27 + i * 12);
    if (i % 3) crate(171 + rand(8), 33 + i * 13);
  }
  for (let i = 0; i < 4; i++) box(88 + i * 5, 151, 2, 19, "d7b055");
  for (let i = 0; i < 5; i++) {
    box(26 + i * 28, 182, 15, 2, "cdbf93");
  }
}
function plaza() {
  box(0, 0, S, S, ["767777", "a99c86", "80a461", "447965"][band]);
  if (band < 2) {
    for (let i = 0; i < 320; i++)
      box(rand(192), rand(192), rand(6) + 1, 1, band ? "bdaf97" : "656c6d");
    box(0, 143, 192, 49, band ? "74777a" : "636869");
    for (let i = 0; i < 12; i++) box(6 + 16 * i, 149, 1, 24, stone);
    for (let i of [0, 2, 4, 7, 9, 10])
      if (band || i !== 4)
        car(9 + 16 * i, 151, [red, blue, white, "54748b", "d99d49"][rand(5)]);
    if (!band) yard();
    else for (let x of [10, 180]) for (let y of [12, 58, 121, 182]) tree(x, y);
  } else {
    box(16, 9, 160, 183, band === 3 ? "e0cfab" : "c3bbae");
    for (let i = 17; i < 176; i += 12) box(i, 10, 1, 182, "a99a86");
    for (let y = 9; y < 192; y += 12) box(16, y, 160, 1, "b4aa93");
    for (let x of [9, 181]) for (let y = 12; y < 190; y += 23) tree(x, y, 8);
    for (let x of [22, 119]) {
      box(x, 151, 51, 28, "2a664c");
      rim(x, 151, 51, 28, "98c964", "2d5446", 2);
      if (row === 1 || row === 2) {
        for (let i = 0; i < 4; i++) tree(x + 7 + i * 12, 161, 5);
        box(x + 6, 171, 38, 4, "a8643d");
        box(x + 6, 171, 38, 1, sun);
      } else if (band === 3) {
        box(x + 4, 155, 43, 20, white);
        box(x + 6, 157, 39, 16, "35afbd");
        for (let i = 0; i < 3; i++) {
          disc(x + 12 + i * 13, 165, 4, "90e7dd");
          disc(x + 12 + i * 13, 164, 2, white);
        }
      } else {
        for (let i = 0; i < 3; i++) tree(x + 8 + i * 16, 163);
        box(x + 6, 174, 37, 3, "ab6239");
      }
    }
    if (band === 3 && row !== 1) {
      box(82, 135, 28, 57, "993743");
      for (let x of [84, 106]) box(x, 136, 2, 56, gold);
    }
  }
}
function plant(x, y) {
  shadow(x, y, 16, 13, 3);
  box(x, y, 16, 13, "9faaa9");
  rim(x, y, 16, 13, white, ink);
  disc(x + 6, y + 6, 5, "42505c");
  disc(x + 6, y + 6, 3, "7a8e91");
  disc(x + 6, y + 6, 1, ink);
  for (let i = 0; i < 3; i++) box(x + 12, y + 3 + i * 3, 3, 1, ink);
}
function roof(x, y, w, h) {
  const colour = ["666a6e", "826451", "365365", "214754"][band];
  box(x, y, w, h, colour);
  rim(x, y, w, h, band === 3 ? sun : stone, ink, 3);
  rim(x + 3, y + 3, w - 6, h - 6, ink, "a0a8a3", 2);
  for (let u = 9; u < w - 5; u += 10) box(x + u, y + 5, 1, h - 10, "shade");
}
function skylight(x, y, w, h) {
  shadow(x, y, w, h, 3);
  box(x, y, w, h, "22566e");
  rim(x, y, w, h, white, ink, 2);
  for (let i = 3; i < w - 6; i += 7) {
    box(x + i, y + 2, 5, h - 4, "60a5b5");
    box(x + i, y + 3, 5, 3, "a6d6d5");
    box(x + i, y + (h >> 1), 5, 1, "357088");
  }
}
function doors(x, y, w, n, awning) {
  const step = Math.floor(w / n);
  for (let i = 0; i < n; i++) {
    let u = x + i * step,
      c = [red, "207869", "c48736", "355c83"][(i + row) % 4];
    box(u, y, step, 23, ink);
    box(u + 2, y + 6, step - 4, 15, "316482");
    for (let j = 4; j < step - 5; j += 7) {
      box(u + j, y + 8, 5, 9, rand(4) ? "78adbb" : "f8cf82");
      box(u + j, y + 8, 5, 2, "afd4cf");
    }
    box(u + (step >> 1) - 3, y + 10, 7, 13, ink);
    box(u, y, step - 1, 6, band === 3 ? ink : c);
    box(u + 5, y + 2, step - 11, 2, band === 3 ? sun : white);
    if (awning) {
      box(u, y + 6, step - 1, 5, band === 3 ? "a73140" : c);
      for (let j = 1; j < step - 3; j += 6)
        box(u + j, y + 6, 3, 5, band === 3 ? gold : white);
      box(u, y + 11, step, 2, "shade");
    }
  }
}
function shop(x, y, w, d, n) {
  shadow(x, y, w, d + 23, 7);
  roof(x, y, w, d);
  doors(x, y + d, w, n, true);
  if (band < 2) {
    for (let i = 7; i < w - 19; i += 27) {
      plant(x + i, y + 7);
      box(x + i + 8, y + 20, 4, d - 24, "959a94");
    }
    if (!band)
      for (let i = 0; i < 6; i++)
        box(x + 6 + rand(w - 22), y + rand(d - 20) + 8, 12, 5, "535a60");
    else box(x + 4, y + d - 6, w - 8, 4, "bc6038");
  } else {
    skylight(x + 9, y + 9, w - 18, d - 19);
    if (band === 3)
      for (let u of [x - 1, x + w - 6]) {
        box(u, y, 7, d + 23, gold);
        box(u + 1, y, 3, d + 23, sun);
      }
  }
}
function retail(v) {
  if (!v) {
    shop(24, band ? 40 : 46, 144, 54, 4);
    if (band === 0) {
      for (let i = 0; i < 6; i++) crate(26 + 11 * i, 27);
    } else for (let x of [33, 79, 124]) tree(x, 24, 8);
  } else {
    shop(24, band ? 21 : 27, 88, 41, 2);
    shop(99, 58, 68, 54, 2);
    if (!band) {
      for (let i = 0; i < 5; i++) crate(119 + 11 * i, 32);
    } else {
      for (let x of [39, 74]) {
        disc(x + 2, 116, 11, "shade");
        disc(x, 114, 10, band === 3 ? red : "d27834");
        box(x - 1, 104, 3, 20, white);
        box(x - 10, 113, 20, 3, white);
        disc(x, 114, 3, sun);
      }
    }
  }
  if (band >= 2) flag(24, 56, band === 3 ? red : blue);
}
function facade(x, y, w, h) {
  box(x, y, w, h, ink);
  const panel = ["6d848e", "547890", "367da6", "167584"][band],
    trim = ["a8a49a", "ba7350", "bed1cd", "e9bd69"][band];
  for (let i = 3; i < w - 6; i += 8) {
    const light = i / (w - 6);
    box(
      x + i,
      y,
      7,
      h - 3,
      (light > 0.2 && light < 0.36) || (light > 0.67 && light < 0.78)
        ? "82bbcd"
        : panel,
    );
    box(x + i, y, 1, h - 3, band === 3 ? "95e0de" : trim);
    for (let j = 3; j < h - 5; j += 9) {
      box(x + i, y + j, 7, 2, ink);
      if (!rand(8)) box(x + i + 1, y + j + 3, 5, 3, "f9cd7c");
    }
  }
  for (let i of [0, w - 4]) box(x + i, y, 4, h, trim);
  for (let j = 4; j < h - 6; j += band > 1 ? 27 : 9)
    box(x, y + j, w, band > 1 ? 1 : 3, trim);
}
function helipad(x, y) {
  shadow(x - 21, y - 21, 43, 43, 4);
  box(x - 21, y - 21, 43, 43, "244e50");
  rim(x - 21, y - 21, 43, 43, sun, ink, 2);
  disc(x, y, 18, white);
  disc(x, y, 16, "28685d");
  for (let u of [-9, 5]) box(x + u, y - 10, 5, 21, sun);
  box(x - 5, y - 2, 12, 5, sun);
  for (let u of [-18, 17])
    for (let v of [-18, 17]) box(x + u, y + v, 3, 3, "fc553d");
}
function office(x, y, w, d, h, pad = false) {
  shadow(x, y, w, d + h, Math.min(15, 5 + (h >> 3)));
  facade(x, y + d, w, h);
  roof(x, y, w, d);
  if (pad) helipad(x + (w >> 1), y + (d >> 1));
  else if (band < 2) {
    for (let i = 8; i < w - 19; i += 26) plant(x + i, y + 8);
    if (d >= 36) box(x + 7, y + d - 10, w - 14, 4, "acb1af");
  } else {
    skylight(x + 8, y + 6, w - 16, d - 13);
    if (band === 3) for (let u of [x + 2, x + w - 5]) box(u, y, 3, d + h, gold);
  }
}
function lobby(x, y, w) {
  box(x, y, w, 14, ink);
  for (let i = 3; i < w - 4; i += 7) box(x + i, y + 3, 5, 11, "5191a5");
  box(x - 4, y - 3, w + 8, 6, band === 3 ? gold : darkBlue);
  box(x - 4, y - 3, w + 8, 2, band === 3 ? sun : white);
}
const darkBlue = "30465b";
function business(v) {
  if (v) {
    office(23, band ? 18 : 25, 143, 35, 35);
    office(23, 68, 46, 26, 39);
    office(120, 68, 46, 26, 39);
    lobby(79, 73, 31);
    if (band > 1) {
      tree(84, 111);
      tree(106, 111);
    }
  } else {
    office(24, 50, 143, 45, 35);
    doors(25, 111, 140, 5, false);
    office(49, band ? 18 : 25, 92, 30, 45);
    lobby(79, 121, 33);
  }
  if (band >= 2) for (let x of [40, 134]) flag(x, 112, band === 3 ? red : blue);
}
function skyline(v) {
  office(24, 74, 142, 31, 35);
  if (v) {
    office(
      88,
      band ? 12 : 23,
      66,
      band === 3 ? 49 : 36,
      band === 3 ? 60 : 65,
      band === 3,
    );
    office(33, band ? 26 : 34, 61, 34, 60);
    if (band > 1) {
      skylight(82, 76, 24, 13);
      flag(39, 12, red);
    }
  } else {
    office(39, 44, 111, 31, 51);
    office(58, band ? 17 : 23, 74, 29, 80);
    if (band === 3) {
      office(72, 10, 46, 18, 19);
      box(88, 4, 14, 22, gold);
      box(91, 4, 4, 22, sun);
      box(94, 0, 2, 16, white);
      box(94, 0, 2, 2, red);
      for (let x of [59, 125]) {
        box(x, 26, 6, 99, gold);
        box(x, 26, 2, 99, sun);
      }
    }
    if (band === 2)
      for (let x of [56, 126]) {
        box(x, 1, 2, 21, white);
        box(x, 1, 2, 2, red);
      }
  }
  lobby(75, 127, 42);
  if (band >= 2) for (let u of [33, 137]) flag(u, 112, band === 3 ? red : blue);
}
for (row = 0; row < 6; row++)
  for (band = 0; band < 4; band++) {
    seed = 725 + row * 314 + band * 419;
    plaza();
    [retail, business, skyline][row >> 1](row % 2);
  }
// RGBA PNG, Sub filter for the long repeated balcony edges.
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
  "public/commercial.png",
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
