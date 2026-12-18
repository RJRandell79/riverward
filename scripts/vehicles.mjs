// Riverward vehicle masters. One character per pixel, nose north.
// Transparent padding separates the 16 x 38 cells for filtered downsizing.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W = 96,
  H = 266,
  pixels = Buffer.alloc(W * H * 4);
const paints = {
  ivory: ["fff9df", "e3decd", "a5aaa6"],
  blue: ["8dbfda", "477fa4", "2c516f"],
  red: ["ef9378", "c24c41", "84353b"],
  green: ["8bbda1", "407c6d", "2c524e"],
  silver: ["ebf1ea", "aabcc5", "728697"],
  plum: ["c48591", "88465b", "573448"],
  gold: ["ffe19a", "dfa245", "966038"],
  navy: ["8094ae", "455674", "2b364d"],
};
const bodies = [
  [
    ["red", "ivory", "blue", "green", "silver", "gold"],
    `
..#####..
.#LLbLL#.
#HhhhhhS#
#Hbbbbbs#
#s#####s#
##ggvaa##
#avvvvaS#
#aHHHHba#
#aHbbbba#
#sHbbbbs#
#aHbbbba#
#aHbbbba#
#s####as#
#bavvaaS#
#RssssSR#
#RRbbbRR#
.#######.`,
  ],
  [
    ["blue", "silver", "ivory", "plum", "green", "navy"],
    `
..######..
.#LL##LL#.
#Hhhhhhhb#
#Hbbbbbbs#
#Hbbbbbbs#
#s######s#
##ggvvaa##
#avvvvaaa#
#aHHHHHba#
#aHbbbbsa#
#sHbbbbss#
#aHbbbbsa#
#aHbbbbsa#
#aHbbbbsa#
#sa####as#
#bavvvaaS#
#bssssssS#
#RbbbbbbR#
#RRs##sRR#
.########.`,
  ],
  [
    ["green", "navy", "silver", "red", "ivory"],
    `
..######..
.#LL##LL#.
#Hhhhhhhb#
#Hbbbbbbs#
#Hbbbbbbs#
#s######s#
##ggvvaa##
#avvvvaaa#
#aHHHHHba#
#aHbbbbsa#
#aHbbbbsa#
#sHbbbbss#
#aHbbbbsa#
#aHbbbbsa#
#sHbbbbss#
#aHbbbbsa#
#aHbbbbsa#
#sHHHHHss#
#RavvvaaR#
#RaaaaaaR#
#Rsb##bsR#
.########.`,
  ],
  [
    ["gold", "red", "navy", "ivory"],
    `
...####...
..#bbbb#..
.#LhbbhL#.
.#LbbbbL#.
#HbSbbSbs#
#HbbbbbbS#
#bb####bb#
#agvvvvaa#
#avvaaaaa#
#aahhhbaa#
#aHbbbbsa#
#aHbbbbsa#
#bavvvaab#
#baaaaaab#
#HbSbbSbs#
#HbbbbbbS#
#ssssssss#
#RRb##bRR#
.########.`,
  ],
  [
    ["ivory", "blue", "silver", "red"],
    `
.#########.
#LLh###hLL#
#Hhhhhhhhb#
#s#######s#
##ggvvvaa##
#avvvaaaaa#
#aHHHHHHba#
#aHbbbbbsS#
#sHhhhhhss#
#HHHHHHHbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#HbHbbbSbs#
#Hbbbbbbbs#
#Rsss#sssR#
#Rbbb#bbbR#
.#########.`,
  ],
  [
    ["blue", "gold", "red", "green"],
    `
.#########.
#LLb###bLL#
#Hhhhhhhhb#
#s#######s#
##ggvvvaa##
#avvvaaaaa#
#aHHHHHHba#
#sbbbbbbss#
.#########.
#WWWWWWWWD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#Hhhhhhhbs#
#Hbbbbbbbs#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#WCCCCCCCD#
#DDDDDDDDD#
#RooD#DooR#
###########`,
  ],
  [
    ["red", "navy", "gold"],
    `
.##########.
#LLbb##bbLL#
#Hhhhhhhhhb#
#sb######bs#
##gggvvvaa##
#avvvvvvaaa#
#aHHHHHHHba#
#bHbbbbbbbs#
#Hbbbbbbbbs#
#ssssssssss#
.##########.
############
#WWWWWWWWWD#
#WCCCCCCCCD#
#WDDDDDDDDD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WDDDDDDDDD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WDDDDDDDDD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WDDDDDDDDD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WCCCCCCCCD#
#WDDDDDDDDD#
#WCCCCCCCCD#
#RRoD##DoRR#
############`,
  ],
];
const metadata = bodies.map(([colors, art], row) => {
  const rows = art.trim().split("\n"),
    width = rows[0].length,
    length = rows.length;
  if (rows.some((line) => line.length !== width) || width > 12 || length > 34)
    throw Error("Invalid vehicle " + row);
  colors.forEach((name, col) => {
    const [h, b, s] = paints[name];
    const palette = {
      "#": "172a36",
      L: "fff2b8",
      R: "ff5b42",
      o: "e8b253",
      a: "233d50",
      g: "96d4e1",
      v: "44778d",
      H: h,
      h,
      b,
      s,
      S: s,
      W: "fff3d8",
      C: row === 6 ? "afbfca" : "e1dfd3",
      D: row === 6 ? "8499ab" : "9eaaa9",
    };
    rows.forEach((line, y) =>
      [...line].forEach((ch, x) => {
        if (ch === ".") return;
        if (!palette[ch]) throw Error("Unknown pixel " + ch);
        const i = (row * 38 + y + 2) * W + col * 16 + x + 2;
        pixels.writeUInt32BE(parseInt(palette[ch], 16) * 256 + 255, i * 4);
      }),
    );
  });
  return { width, length, colors };
});
writeFileSync(
  "src/rendering/vehicle-sizes.json",
  JSON.stringify(metadata, null, 2) + "\n",
);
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
  "public/vehicles.png",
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
