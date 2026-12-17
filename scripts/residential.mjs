// Riverward pixel artwork. Regenerate with node scripts/residential.mjs (Node 22+).
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W = 768,
  H = 896,
  pixels = Buffer.alloc(W * H * 4);
let ox, oy, size, seed;
function start(x, y, n) {
  ox = x;
  oy = y;
  size = n;
  seed = 12345 + x + y * 97;
}
function rnd(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function rect(x, y, w, h, c) {
  const colour = parseInt(c, 16) * 256 + 255;
  for (let j = Math.max(y, 0); j < Math.min(y + h, size); j++)
    for (let i = Math.max(x, 0); i < Math.min(x + w, size); i++) {
      if (silhouette) {
        if (c !== "shade") silhouette[j * size + i] = 1;
        continue;
      }
      let k = ((oy + j) * W + ox + i) * 4;
      if (c === "shade") {
        for (let t = 0; t < 3; t++)
          pixels[k + t] = pixels[k + t] * 0.59 + [6, 10, 20][t];
      } else pixels.writeUInt32BE(colour, k);
    }
}
const ink = "263842",
  cream = "fff1cb",
  pave = "d7c7ac",
  slate = "536679",
  dark = "33495b",
  glass = "6595a4";
function shade(x, y, w, h, d) {
  for (let j = 1; j <= d; j++) {
    rect(x + w + j - 1, y + j, 1, h, "shade");
    rect(x + j - 1, y + h + j - 1, w, 1, "shade");
  }
}
function rim(x, y, w, h, top, bottom, n = 1) {
  rect(x, y, w, n, top);
  rect(x, y, n, h, top);
  rect(x, y + h - n, w, n, bottom);
  rect(x + w - n, y, n, h, bottom);
}
function lawn(b) {
  rect(0, 0, size, size, ["889163", "a2b967", "76ac56", "479364"][b]);
  for (let i = 0; i < size * 3; i++)
    rect(rnd(size), rnd(size), rnd(4) + 1, 1, rnd(2) ? "a7c76b" : "739756");
}
function bush(x, y, r, flower = false) {
  const colours = rnd(2)
    ? ["204736", "357052", "59954b", "91ba4c", "ccd765"]
    : ["244e43", "377759", "5a9b56", "81b85b", "b6d76c"];
  for (let j = -r; j <= r; j++) {
    let w = Math.floor(Math.sqrt(r * r - j * j));
    rect(x - w + 3, y + j + 4, 2 * w + 1, 1, "shade");
  }
  for (let j = -r; j <= r; j++) {
    let w = Math.floor(Math.sqrt(r * r - j * j));
    for (let i = -w; i <= w; i += 2) {
      let brightness =
        2 -
        (i + j) / r -
        Math.pow((i * i + j * j) / (r * r), 2) * 1.7 +
        rnd(3) * 0.55;
      rect(
        x + i,
        y + j,
        2,
        1,
        colours[Math.max(0, Math.min(4, Math.floor(brightness)))],
      );
    }
  }
  for (let i = 0; i < r; i++)
    rect(
      x + rnd(r) - Math.floor(r * 0.7),
      y + rnd(r) - Math.floor(r * 0.8),
      2,
      2,
      flower ? (i % 2 ? "ed9471" : cream) : colours[3 + rnd(2)],
    );
}
const roofs = [
  ["f4a565", "c46642", "943f30", "713733"],
  ["a7b6ba", "6d8393", "4a5a6b", "334253"],
  ["df7760", "a74936", "803334", "542e35"],
  ["a0b7aa", "598484", "3d676c", "2d4751"],
];
function pitched(x, y, w, h, v) {
  const [light, mid, low, edge] = roofs[v];
  rect(x - 1, y - 1, w + 2, h + 3, ink);
  for (let j = 0; j < h; j++) {
    const a = Math.min(j, h - j - 1);
    rect(x, y + j, w, 1, j < h / 2 ? mid : low);
    rect(x, y + j, a, 1, light);
    rect(x + w - a, y + j, a, 1, edge);
    if (j % 3 === 1)
      for (let i = a + 2; i < w - a - 2; i += 5)
        rect(x + i, y + j, 2, 1, j < h / 2 ? light : mid);
  }
  rect(x, y, w, 1, light);
  rect(x + (h >> 1), y + (h >> 1), w - h, 2, edge);
  rect(x + (h >> 1), y + (h >> 1), w - h, 1, light);
}
// Survey the visible building silhouette before allocating the underlying ground.
// Shadows, canopies of trees, furnishings and decorative pools are surface details.
let silhouette;
const hardstanding = [85, 55, 30, 15];
function develop(b, draw) {
  const initial = seed;
  silhouette = new Uint8Array(size * size);
  draw();
  const exposed = [];
  const small = size === 64;
  for (let i = 0; i < silhouette.length; i++)
    if (!silhouette[i]) {
      const x = i % size,
        y = Math.floor(i / size),
        dx = Math.abs(x - size / 2);
      // Rank contiguous paving around the entrance, driveways and cross paths.
      const drive = small
        ? Math.abs(x - 9) + Math.max(0, 31 - y)
        : Math.abs(y - 158) + Math.max(0, dx - 76);
      const path = dx + Math.max(0, size * 0.5 - y);
      const yard = small
        ? Math.abs(y - 29)
        : Math.min(Math.abs(x - 31), Math.abs(x - 161), Math.abs(y - 78));
      const rank =
        b === 0 && !small && y >= 146 && y <= 170
          ? 0
          : Math.min(path, drive * (b === 3 ? 3 : 1.35), yard * 2.2 + 4);
      exposed.push({ x, y, rank });
    }
  silhouette = undefined;
  exposed.sort((a, c) => a.rank - c.rank);
  lawn(b);
  const count = Math.round((exposed.length * hardstanding[b]) / 100);
  const road = ["777e81", "b4ada1", "dccaa9", "f4e5c9"][b];
  for (const { x, y } of exposed.slice(0, count)) {
    const join =
      b === 0 ? (x + 3 * y) % 107 === 0 : x % 12 === 0 || y % 12 === 0;
    rect(x, y, 1, 1, join ? ["686f73", "9e988c", "c4b395", "d3c4a6"][b] : road);
  }
  if (Math.abs((count * 100) / exposed.length - hardstanding[b]) > 0.1)
    throw Error("Ground target outside tolerance");
  seed = initial;
  draw();
}
function pool(x, y, w, h) {
  rect(x, y, w, h, cream);
  rect(x + 2, y + 2, w - 4, h - 4, "1eb7bc");
  rim(x + 2, y + 2, w - 4, h - 4, "167a92", "89e5dc");
  for (let i = 0; i < w / 4; i++)
    rect(x + 3 + rnd(w - 9), y + 3 + rnd(h - 6), 4, 1, "92f2e5");
}
function hedge(x, y, w, h) {
  rect(x, y, w, h, "184838");
  rim(x, y, w, h, "8ebf57", "133f39", 2);
  for (let i = 3; i < w - 2; i += 5) rect(x + i, y + 2, 2, h - 4, "528c43");
}
function car(x, y, colour) {
  shade(x, y, 9, 17, 2);
  rect(x, y, 9, 17, ink);
  rect(x + 1, y + 1, 7, 15, colour);
  rect(x + 1, y + 4, 7, 3, dark);
  rect(x + 1, y + 11, 7, 2, dark);
  rect(x + 2, y + 4, 4, 1, glass);
  rect(x + 1, y + 1, 2, 1, cream);
  rect(x + 6, y + 1, 2, 1, cream);
}
function houseGround(b) {
  if (!b) {
    rect(0, 0, 64, 2, "595e5d");
    rect(0, 0, 2, 64, "585853");
    rect(4, 8, 10, 8, "909792");
    rect(4, 9, 10, 2, "babcb0");
    for (const x of [43, 49]) {
      rect(x, 48, 5, 7, "274844");
      rect(x, 48, 5, 2, "65916c");
    }
    bush(9, 52, 5);
  } else if (b === 1) {
    rect(0, 0, 64, 2, "916346");
    rect(1, 0, 1, 64, "72563e");
    bush(52, 9, 6);
    bush(21, 51, 4, true);
  } else {
    hedge(1, 56, 23, 6);
    hedge(39, 56, 24, 6);
    bush(8, 10, 7);
    bush(54, 46, 7, true);
    if (b === 3) {
      pool(29, 1, 29, 12);
      for (const x of [23, 38]) {
        rect(x, 55, 4, 7, "af8a56");
        rect(x - 1, 54, 6, 3, cream);
        bush(x, 50, 3, true);
      }
    } else bush(7, 44, 6);
  }
}
function garden(b) {
  if (b === 0) {
    for (let x of [6, 124]) {
      for (let j = 0; j < 5; j++) rect(x + j * 15, 149, 1, 20, "ded9bd");
      rect(x, 148, 61, 1, "ded9bd");
      car(x + 3, 150, "b25041");
      car(x + 33, 150, cream);
    }
    for (let x of [9, 181]) {
      bush(x, 28, 6);
      bush(x, 118, 7);
    }
    for (let x of [32, 46, 60]) {
      rect(x, 6, 10, 8, "365758");
      rect(x, 6, 10, 2, "699687");
    }
    return;
  }
  if (b === 1) {
    for (let x of [10, 181]) for (let y of [18, 87, 171]) bush(x, y, 8);
    for (let x of [40, 135]) {
      rect(x, 145, 16, 6, ink);
      rect(x, 145, 16, 4, "ad6642");
      rect(x - 9, 167, 37, 12, "6f924b");
      bush(x, 171, 5, true);
      bush(x + 12, 171, 5, true);
    }
    return;
  }
  for (let x of [10, 181])
    for (let y = 11; y < 190; y += 24) bush(x, y, 8 + rnd(3));
  for (let x = 31; x < 170; x += 25) bush(x, 9, 7);
  if (b === 2) {
    for (let x of [23, 114]) {
      hedge(x, 166, 56, 15);
      for (let j = 0; j < 4; j++) bush(x + 7 + j * 14, 172, 5, true);
      rect(x + 15, 150, 24, 5, "6f4532");
      rect(x + 15, 150, 24, 3, "d48c55");
    }
  } else {
    for (let x of [24, 113]) {
      hedge(x - 3, 146, 61, 9);
      hedge(x - 3, 181, 61, 8);
      pool(x, 160, 55, 17);
      // Three little jets in each formal reflecting basin.
      for (let u of [x + 12, x + 27, x + 42]) {
        rect(u - 4, 168, 9, 2, "bdf5ee");
        rect(u - 2, 166, 5, 3, "eafbfa");
        rect(u, 161, 1, 8, "ffffff");
        rect(u - 2, 163, 5, 1, "ecffff");
      }
      for (let i = 0; i < 4; i++) bush(x + 6 + i * 14, 150, 5, true);
    }
    for (let x of [82, 105]) {
      rect(x, 173, 6, 13, "ba935d");
      rect(x - 1, 172, 8, 6, cream);
      bush(x + 2, 152, 5, true);
    }
  }
}
function home(b, v) {
  const w = [25, 30, 36, 42][b],
    h = [15, 18, 21, 22][b],
    x = 32 - (w >> 1) + (v % 2 ? 2 : -2),
    y = 16 - b;
  shade(x, y, w, h + 11, 4);
  rect(x, y, w, h + 11, b > 1 ? "f3ddad" : "ce9673");
  rect(x, y + h, w, 4, "986443");
  for (let i = x + 3; i < x + w - 3; i += 8) {
    rect(i, y + h + 4, 5, 6, cream);
    rect(i, y + h + 4, 5, 5, ink);
    rect(i + 1, y + h + 6, 3, 3, glass);
  }
  rect(29, y + h + 3, 6, 9, ink);
  rect(30, y + h + 5, 4, 7, v % 2 ? "a94931" : "317574");
  if (b === 0 && v % 2) {
    rect(x - 7, y + 10, 8, 15, "785849");
    rect(x - 8, y + 9, 10, 9, dark);
    rect(x - 8, y + 9, 10, 2, "98a5aa");
    rect(x - 6, y + 19, 5, 5, ink);
  }
  if (b === 3) {
    // Limestone villas, alternating copper wings and glazed roof lanterns.
    rect(x - 1, y - 1, w + 2, h + 2, ink);
    rect(x, y, w, h, cream);
    rect(x + 3, y + 3, w - 6, h - 6, "b29568");
    rect(x + 6, y + 4, w - 12, 12, "245461");
    for (let i = 0; i < 5; i++) rect(x + 7 + i * 6, y + 5, 4, 9, "74c0c1");
    for (let u of [x - 2, x + w - 12]) {
      if (v === 0 || v === 3 || (v === 1) === u < x)
        pitched(u, y + (v === 3 ? 4 : 0), 14, 23, v === 3 ? 1 : 3);
    }
    rect(23, 35, 18, 4, cream);
    rect(23, 38, 18, 1, "ad7538");
    for (let u of [24, 38]) rect(u, 39, 2, 7, cream);
  } else {
    const style = b === 0 ? 1 : b === 1 ? (v % 2 ? 0 : 2) : v % 2 ? 3 : 1;
    pitched(x, y, w, h, style);
    if (b === 2 || v > 1)
      pitched(x + (v % 2 ? w - 13 : 0), y + 6, 14, h + 1, style);
    if (b === 2) {
      rect(27, 25, 10, 7, cream);
      rect(28, 26, 8, 5, dark);
      rect(31, 26, 1, 5, glass);
    }
    rect(x + w - 9, y + 2, 4, 6, "713b31");
    rect(x + w - 10, y + 1, 5, 3, cream);
    rect(x + w - 9, y + 2, 3, 1, ink);
  }
}
function front(x, y, w, floors, b) {
  let wall = ["b3aa96", "c57a54", "ebcea2", "f5e4c6"][b];
  rect(x, y, w, floors * 10 + 2, ink);
  let bays = Math.floor(w / 16);
  for (let j = 0; j < floors; j++) {
    const t = y + j * 10;
    rect(x + 1, t, w - 2, 9, wall);
    for (let i = 0; i < bays; i++) {
      let u = x + 3 + Math.floor((i * (w - 3)) / bays),
        bw = Math.floor((w - 3) / bays) - 3;
      rect(u, t, bw, 8, ink);
      rect(
        u + 1,
        t + 2,
        bw - 2,
        5,
        rnd(5) ? (b > 1 ? "417481" : slate) : "d9aa68",
      );
      rect(u + 3, t + 2, 1, 5, ink);
      rect(u + 4, t + 2, 3, 2, "9cb8ba");
      if (b > 0) {
        rect(u - 1, t + 6, bw + 2, 2, dark);
        rect(u - 1, t + 6, bw + 2, 1, "92a7a5");
      }
      if (b > 1 && rnd(3) === 1) {
        rect(u, t + 5, 7, 3, "447640");
        rect(u + 1, t + 4, 4, 2, "98ba53");
      }
    }
    rect(x, t + 8, w, 1, b > 1 ? cream : wall);
  }
  let mid = x + (w >> 1);
  rect(mid - 8, y + floors * 10 - 9, 16, 11, ink);
  rect(mid - 6, y + floors * 10 - 8, 12, 9, glass);
  rect(mid - 10, y + floors * 10 - 11, 20, 4, b > 1 ? "ba5939" : dark);
  rect(mid - 10, y + floors * 10 - 11, 20, 1, cream);
}
function deck(x, y, w, h, b) {
  rect(x, y, w, h, ["626b73", "94533c", "405565", "28565d"][b]);
  rim(x, y, w, h, b === 0 ? "9fabae" : cream, ink, 2);
  rim(x + 2, y + 2, w - 4, h - 4, pave, "ae997e", 3);
  rim(x + 5, y + 5, w - 10, h - 10, dark, "789095", 2);
  for (let i = 10; i < w - 9; i += 13) rect(x + i, y + 7, 1, h - 14, "455c69");
}
function vent(x, y) {
  shade(x, y, 16, 10, 4);
  rect(x, y, 16, 10, "9cacae");
  rim(x, y, 16, 10, cream, ink);
  for (let i = 2; i < 14; i += 3) rect(x + i, y + 2, 2, 6, slate);
}
function tower(x, y, w, b, f) {
  shade(x, y, w, f * 10 + 48, 14);
  front(x, y + 46, w, f, b);
  deck(x, y, w, 47, b);
  if (b === 0) {
    for (let i = 6; i < w - 19; i += 23) vent(x + i, y + 29);
    for (let i = 8; i < w - 8; i += 31)
      rect(x + i, y + 47, 4, f * 10 - 1, "8c8e87");
  }
  if (b === 3) {
    rect(x + 6, y + 6, w - 12, 34, "62945a");
  }
  if (b >= 2)
    for (let j of [10, w - 11])
      for (let k of [11, 32]) bush(x + j, y + k, 5, b === 3);
  let left = x + (w >> 1) - 18;
  shade(left, y + 6, 36, 24, 7);
  deck(left, y + 6, 36, 24, b);
  vent(left + 9, y + 11);
  if (b === 3) {
    // Set-back glass crown, champagne pilasters and a projecting porte-cochère.
    pool(x + 8, y + 26, w - 16, 16);
    rect(left - 2, y + 3, 40, 20, cream);
    rect(left, y + 5, 36, 16, "22616c");
    for (let i = 0; i < 5; i++) rect(left + 2 + i * 7, y + 6, 5, 13, "76c9c6");
    for (let u of [x - 2, x + w - 8]) {
      rect(u, y + 10, 10, 38 + f * 10, cream);
      rect(u + 2, y + 10, 5, 38 + f * 10, "bb9056");
      rect(u + 3, y + 10, 2, 38 + f * 10, "f1d394");
      pitched(u - 2, y + 3, 14, 14, 3);
    }
    rect(left, y + 43 + f * 10, 36, 6, cream);
    rect(left, y + 47 + f * 10, 36, 2, "c68a44");
    rect(left + 25, y + 1, 2, 16, ink);
    rect(left + 25, y + 1, 2, 2, "ff9470");
  }
}
function block(b, v, dense) {
  if (dense) {
    shade(24, 49, 140, 91, 12);
    deck(24, 49, 140, 80, b);
    front(24, 128, 140, 1, b);
    if (!v && b === 3) {
      for (let x of [24, 133]) {
        front(x, 81, 35, 4, b);
        pitched(x, 49, 35, 32, 3);
      }
      tower(51, 10, 90, b, 7);
    } else if (!v) tower(39, 19, 110, b, 6);
    else {
      tower(88, 18, 67, b, 5);
      tower(26, 34, 64, b, 5);
    }
    if (b === 3 && v) for (let y of [61, 77, 93, 109]) bush(157, y, 5, true);
  } else {
    const building = (x, y, w) => {
      shade(x, y, w, 53, 7);
      front(x, y + 29, w, 2, b);
      if (b === 0) {
        rect(x, y, w, 30, "626b73");
        rim(x, y, w, 30, "b7bab1", ink, 2);
        for (let i = 5; i < w - 18; i += 31) {
          vent(x + i, y + 6);
          rect(x + i, y + 19, 19, 3, "434c58");
        }
      } else if (b === 3) {
        deck(x, y, w, 30, b);
        for (let u of [x - 3, x + w - 23]) {
          pitched(u, y - 2, 26, 31, 3);
          rect(u + 4, y + 27, 18, 3, cream);
        }
        if (w > 90) {
          pool(x + 28, y + 5, w - 56, 19);
          for (let i = 0; i < 3; i++) bush(x + 31 + 31 * i, y + 24, 4, true);
        } else rect(x + 24, y + 4, w - 48, 21, "6fc6c4");
        for (let u of [x + 2, x + w - 8]) rect(u, y + 29, 6, 22, cream);
      } else if (b === 1 || v) {
        pitched(x, y, w, 30, b === 1 ? 0 : 3);
        for (let i = x + 15; i < x + w - 9; i += 23) {
          rect(i, y + 4, 5, 9, "743e32");
          rect(i, y + 3, 5, 3, pave);
          rect(i - 2, y + 19, 9, 6, cream);
          rect(i - 1, y + 20, 7, 4, dark);
        }
      } else {
        deck(x, y, w, 30, b);
        vent(x + 10, y + 9);
        vent(x + w - 29, y + 9);
        for (let i = 36; i < w - 32; i += 17) {
          rect(x + i, y + 7, 13, 15, cream);
          rect(x + i + 1, y + 8, 11, 13, "568da0");
        }
      }
    };

    if (!v) {
      building(26, 19, 135);
      building(26, 87, 135);
    } else {
      building(25, 20, 140);
      building(22, 84, 60);
      building(109, 84, 60);
    }
  }
}
for (let b = 0; b < 4; b++) {
  for (let v = 0; v < 4; v++) {
    start(((b % 2) * 4 + v) * 64, (b >> 1) * 64, 64);
    develop(b, () => home(b, v));
    houseGround(b);
  }
  for (let row = 0; row < 4; row++) {
    start(b * 192, 128 + row * 192, 192);
    develop(b, () => block(b, row % 2, row >= 2));
    garden(b);
  }
}
start(512, 0, 64);
rect(0, 0, 64, 64, "6bc884");
rim(0, 0, 64, 64, "9dda8b", "50a765", 2);
for (let j = 0; j < 20; j++) rect(6 + rnd(50), 6 + rnd(50), 3, 2, "7ed58a");
start(576, 0, 64);
["11110", "10001", "10001", "11110", "10100", "10010", "10001"].forEach(
  (row, j) =>
    [...row].forEach((p, i) => {
      if (p === "1") rect(17 + i * 6, 11 + j * 6, 6, 6, ink);
    }),
);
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
  "src/rendering/residential.png",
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
