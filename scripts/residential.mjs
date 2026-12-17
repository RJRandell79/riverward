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
  rect(0, 0, size, size, ["98ac69", "94b667", "86ad60", "75a660"][b]);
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
function home(b, v) {
  lawn(b);
  const w = 26 + 4 * b,
    h = 16 + 2 * b,
    x = 32 - (w >> 1) + (v % 2 ? 2 : -2),
    y = 16 - b;
  rect(0, 0, 64, 2, "546b43");
  rect(0, 1, 1, 63, "6a874d");
  rect(29, 36, 6, 28, pave);
  if (b) {
    rect(3, 29, 9, 35, "bbbaa7");
    rect(7, 36, 1, 28, "99a481");
  }
  if (b > 1) {
    rect(1, 57, 24, 4, "466d37");
    rect(39, 57, 24, 4, "466d37");
    rect(2, 57, 22, 1, "a8c449");
  }
  if (b === 3) {
    rect(40, 3, 19, 9, cream);
    rect(41, 4, 17, 7, "57bcb3");
    rect(42, 5, 15, 2, "389399");
  }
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
  pitched(x, y, w, h, (b + v) % 4);
  if (v > 1 || b === 3)
    pitched(x + (v === 3 ? w - 13 : 0), y + 6, 14, h + 1, (b + v) % 4);
  rect(x + w - 9, y + 2, 4, 6, "713b31");
  rect(x + w - 10, y + 1, 5, 3, cream);
  rect(x + w - 9, y + 2, 3, 1, ink);
  bush(8, 9, 7);
  bush(54, 48, 6 + b, b === 3);
  if (b) {
    bush(20, 49, 4, b > 1);
    bush(43, 48, 3, true);
  }
  if (b > 1) bush(8, 21, 6);
}
function garden(b) {
  lawn(b);
  rim(1, 1, 190, 190, "69834f", "4b7445", 3);
  rect(88, 133, 16, 59, pave);
  rect(15, 154, 162, 9, pave);
  for (let x = 18; x < 180; x += 9) rect(x, 154, 1, 9, "baa990");
  if (b > 1) {
    rect(161, 44, 16, 99, pave);
    rect(17, 42, 10, 102, pave);
    rect(22, 168, 49, 16, cream);
    rect(24, 170, 45, 12, b === 3 ? "49b4b2" : "487b40");
    for (let j = 0; j < 14; j++)
      rect(25 + rnd(39), 171 + rnd(10), 4, 1, b === 3 ? "98ded1" : "a1bb56");
  }
  for (let i = 0; i < 2 + b * 2; i++) {
    let x = 9 + i * 23;
    bush(11, x, 6 + rnd(4));
    bush(181, x, 6 + rnd(4));
    bush(x, 10, 6 + rnd(4));
  }
  for (let x of [12, 79, 113, 174]) bush(x, 173, 8 + rnd(4));
  for (let x of [55, 128]) {
    rect(x, 149, 13, 5, ink);
    rect(x, 149, 13, 3, "c17b49");
  }
  if (b) for (let x of [34, 72, 117, 153]) bush(x, 145, 5, b > 1);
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
  rect(x, y, w, h, b === 3 ? "405b65" : slate);
  rim(x, y, w, h, cream, ink, 2);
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
  if (b === 3) {
    rect(x + 6, y + 6, w - 12, 34, "62945a");
    rect(x + 9, y + 30, w - 18, 10, cream);
    rect(x + 11, y + 31, w - 22, 7, "48b9c0");
    rect(x + 12, y + 32, w - 25, 1, "84ebdf");
  }
  if (b >= 2)
    for (let j of [10, w - 11])
      for (let k of [11, 32]) bush(x + j, y + k, 5, b === 3);
  let left = x + (w >> 1) - 18;
  shade(left, y + 6, 36, 24, 7);
  deck(left, y + 6, 36, 24, b);
  vent(left + 9, y + 11);
  if (b === 3) {
    rect(left + 25, y + 1, 2, 16, ink);
    rect(left + 25, y + 1, 2, 2, "ff9470");
  }
}
function block(b, v, dense) {
  garden(b);
  if (dense) {
    shade(24, 49, 140, 91, 12);
    deck(24, 49, 140, 80, b);
    front(24, 128, 140, 1, b);
    if (!v) tower(39, 19, 110, b, 6);
    else {
      tower(88, 18, 67, b, 5);
      tower(26, 34, 64, b, 5);
    }
    if (b === 3) for (let y of [61, 77, 93, 109]) bush(157, y, 5, true);
  } else {
    const building = (x, y, w) => {
      shade(x, y, w, 53, 7);
      front(x, y + 29, w, 2, b);
      if (b < 2 || v) {
        pitched(x, y, w, 30, (b + v) % 4);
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
        if (b === 3) {
          rect(x + 32, y + 6, w - 64, 18, "71954b");
          for (let i = 39; i < w - 32; i += 16) bush(x + i, y + 13, 6, true);
        }
      }
    };
    rect(32, 70, 127, 14, pave);
    if (!v) {
      building(26, 19, 135);
      building(26, 87, 135);
    } else {
      rect(46, 60, 9, 99, pave);
      rect(134, 60, 9, 99, pave);
      building(25, 20, 140);
      building(22, 84, 60);
      building(109, 84, 60);
    }
    for (let x of [28, 67, 125, 158]) bush(x, 77, 5, b > 1);
  }
}
for (let b = 0; b < 4; b++) {
  for (let v = 0; v < 4; v++) {
    start(((b % 2) * 4 + v) * 64, (b >> 1) * 64, 64);
    home(b, v);
  }
  for (let row = 0; row < 4; row++) {
    start(b * 192, 128 + row * 192, 192);
    block(b, row % 2, row >= 2);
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
