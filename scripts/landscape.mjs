// Original Riverward landscape studies. Run from the repo root with Node 22+.
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
const W=512, H=192, pixels=Buffer.alloc(W*H*4);
let ox,oy,seed;
function tile(column,row){
  ox=64*column; oy=64*row; seed=19377+column*517+row*7013;
}
function rnd(n){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(seed*n/4294967296);
}
function dot(x,y,c){
  if(x<0||x>=64||y<0||y>=64)return;
  pixels.writeUInt32BE(c>0xffffff?c:c*256+255,4*((oy+y)*W+ox+x));
}
function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++)
    if(i*i/(w*w)+j*j/(h*h)<=1.03)dot(x+i,y+j,c);
}
function grass(v){
  const turf=[0x829c60,0x8ca465,0x92aa6d,0x97ad70,0xa2b676];
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)dot(x,y,turf[2]);
  for(let i=0;i<44;i++){
    const x=rnd(64),y=rnd(64),tone=rnd(10)<[5,2,8,6,5,4,6,5][v]?1:3;
    for(let j=0;j<5;j++)oval(x+rnd(11)-5,y+rnd(7)-3,2+rnd(6),1+rnd(3),turf[tone]);
  }
  if(v===4||v===7)for(let i=0;i<20;i++){
    const x=(v===4?21:43)+rnd(17)-8,y=30+rnd(9)-4;
    oval(x,y,1+rnd(4),1,[0xa5ab6c,0xa6a16a,0xb6aa78][rnd(3)]);
  }
  for(let i=0;i<110;i++){
    const x=rnd(64),y=rnd(64),c=turf[rnd(5)];
    dot(x,y,c);dot(x+1,y,c);
  }
  for(let i=0;i<[3,3,4,12,5,8,6,3][v];i++){
    const x=rnd(60)+2,y=rnd(60)+2;
    oval(x,y,2,1,0x839d5f);
    dot(x-1,y-1,0x6b904f);dot(x+1,y-2,0x719354);
    dot(x,y-1,v===5?0xd4c78b:0xb3c87c);
  }
}
const leaves=[
  [0x284b39,0x36603b,0x4a7a42,0x649342,0x87ab50,0xb5c966],
  [0x294f40,0x376648,0x497f4b,0x639856,0x83b05e,0xadc970],
  [0x233f37,0x295445,0x316951,0x42805b,0x619767,0x8bb277]
];
function tree([x,y,r,pine]){
  const pal=leaves[pine?2:rnd(2)];
  oval(x+3,y+5,r,r-1,0x253e3e83);
  oval(x,y+r,2,2,0x524331);
  if(pine){
    // Three irregular whorls of branches taper towards the sunlit tip.
    for(let t=0;t<3;t++){
      const size=r-t*Math.floor(r*.3), cy=y+2-t*3;
      for(let j=-size;j<=size;j++)for(let i=-size;i<=size;i++){
        const a=Math.atan2(j,i), d=Math.hypot(i,j);
        const reach=size*(.84+.15*Math.cos(9*a+t))+.35*rnd(3);
        if(d>reach)continue;
        const light=2+t*.63-(i+j)/size-(d>reach-1.5?1:0)+rnd(2)*.6;
        dot(x+i,cy+j,pal[Math.max(0,Math.min(5,Math.floor(light)))]);
      }
    }
    return;
  }
  oval(x,y,r-1,r-1,pal[0]);
  for(let k=0;k<14;k++){
    const a=k*2.4,dist=k<9?r*.65:r*.26;
    const u=Math.round(Math.cos(a)*dist),v=Math.round(Math.sin(a)*dist);
    const size=Math.floor(r*.39)+rnd(2);
    const tone=Math.min(4,Math.round(2-(u+v)/r)+(k>=9?1:0));
    oval(x+u,y+v,size,size,pal[tone-1]);
    oval(x+u-1,y+v-1,size-1,size-1,pal[tone]);
    for(let j=0;j<size;j++){
      const dx=rnd(size)-size+1,dy=rnd(size)-size+1;
      oval(x+u+dx,y+v+dy,1,1,pal[tone+rnd(2)]);
    }
  }
}
const woods=[
  [[16,14,11],[45,23,12],[25,46,10],[9,39,6]],
  [[11,10,9],[33,13,12],[51,9,8],[17,28,13],[46,28,13],[30,34,10],[9,49,8],[48,48,11],[26,49,10]],
  [[39,11,10,1],[17,24,13,1],[46,41,12,1],[28,50,7,1]],
  [[11,11,10,1],[29,12,11,1],[50,12,10,1],[12,30,9,1],[35,29,14,1],[52,32,8,1],[22,45,13,1],[44,49,10,1],[7,51,6,1]],
  [[15,13,12],[35,8,7,1],[48,19,12,1],[26,28,13,1],[10,39,9],[43,41,14],[23,50,8,1]],
  [[19,18,16],[46,17,11],[43,42,16],[14,44,12]],
  [[10,13,8],[23,8,6],[52,12,8,1],[46,45,12],[30,51,7],[9,48,7,1]],
  [[14,13,11,1],[33,15,12],[53,23,7],[12,32,10],[26,34,8,1],[9,50,6]]
];
function stone(x,y,r){
  // Facets from a skewed crown, a stepped fracture and a cool south face.
  const lean=rnd(5)-2, h=Math.ceil(r*(.56+rnd(36)/100));
  const ridge=(rnd(9)-4)*.08, cut=rnd(4), tilt=rnd(6)*.09;
  oval(x+2,y+3,r,h,0x353c3d76);
  const pal=[0x555857,0x696c69,0x838583,0x989993,0xb3b2a5,0xd2cbb4];
  for(let j=-h;j<=h;j++)for(let i=-r;i<=r;i++){
    const u=(i+j*lean*.15)/r,v=j/h;
    const d=Math.max(Math.abs(u),Math.abs(v+u*tilt*.65),Math.abs(u+.78*v)*.72,Math.abs(u-v)*.67);
    if(d>1+rnd(3)*.023)continue;
    const split=.13+ridge-u*tilt+.13*Math.floor(2*u);
    let t=v>split?(u>.36?0:1):u>.46+ridge+v*.24?2:v+u*tilt*.65<-.67||u<-.73?5:4;
    if(v>split+.36)t--;
    if(cut&&r>6&&i===Math.floor((j+3)*(cut-2)*.63)+lean&&v<ridge)t-=2;
    if(rnd(11)===0)t--;
    if(d>.87&&u+v>0)t--;
    dot(x+i,y+j,pal[Math.max(0,t)]);
  }
}
const crags=[
  [[13,21,9],[29,22,13],[46,28,9],[25,39,9],[42,42,6]],
  [[37,14,9],[24,31,16],[44,35,11],[13,47,7],[37,49,5]],
  [[17,13,9],[40,22,18],[24,38,13],[45,45,10]],
  [[14,34,10],[33,29,16],[51,21,9],[47,41,8],[23,48,6]],
  [[23,18,14],[44,18,11],[13,33,7],[34,39,17],[53,49,5]],
  [[49,12,8],[34,22,12],[17,30,9],[42,39,14],[21,48,10]]
];
for(let v=0;v<8;v++){
  tile(v,0);grass(v);
  tile(v,1);woods[v].forEach(tree);
  if(v>=6)continue;
  tile(v,2);
  for(const [x,y,r] of crags[v]){
    oval(x,y,r+3,r,0x978861a0);
    for(let k=0;k<9;k++)stone(x+rnd(r*2+9)-r-4,y+rnd(r*2+7)-r-3,1+rnd(3));
  }
  for(const args of crags[v])stone(...args);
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
  "public/landscape.png",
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
