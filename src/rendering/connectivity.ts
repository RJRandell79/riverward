import { index, point, N } from "../core/grid";
import type { City } from "../core/world";
import { CARDINAL, DIAGONAL, neighbourMask, infrastructureMasks } from "../core/connectivity";
export { CARDINAL, DIAGONAL, neighbourMask, infrastructureMasks, perpendicularCrossing } from "../core/connectivity";
// Out-of-map cells are not treated as a different terrain.
export function shorelineMasks(map: readonly string[], id: number) {
  const wet = map[id] === "Water";
  const opposite = (j: number) => (map[j] === "Water") !== wet;
  return { cardinal: neighbourMask(id, opposite), diagonal: neighbourMask(id, opposite, DIAGONAL) };
}

// Independent of simulation RNG and stable across reloads.
export function terrainVariant(seed: string, id: number, category: string, count: number, mask = 0) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError("Invalid variant count");
  let hash = 2166136261;
  for (const ch of JSON.stringify([seed,id,category,mask])) {
    hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % count;
}

/** One cache per renderer. Terrain maps and lot dictionaries are immutable snapshots. */
export class ConnectivityCache {
  readonly cardinal = new Uint8Array(N*N);
  readonly diagonal = new Uint8Array(N*N);
  readonly road = new Uint8Array(N*N);
  readonly wire = new Uint8Array(N*N);
  private map?: readonly string[];
  private lots?: City["lots"];
  sync(c: City, map: readonly string[]) {
    if (this.map !== map) {
      for (let id=0; id<N*N; id++) {
        const m = shorelineMasks(map,id);
        this.cardinal[id]=m.cardinal;
        this.diagonal[id]=m.diagonal;
      }
      this.map=map;
    }
    if (this.lots === c.lots) return;
    const before=this.lots;
    const affected=new Set<number>();
    const mark=(id:number)=>{
      affected.add(id);
      const {x,y}=point(id);
      for(const [dx,dy] of CARDINAL){
        const j=index({x:x+dx,y:y+dy});
        if(j>=0) affected.add(j);
      }
    };
    const type=(kind: string | undefined)=>kind==="Road" || kind==="Line" || kind==="Crossing" ? kind : undefined;
    if(before) {
      for(const key of Object.keys(before)) {
        const id=Number(key);
        if(type(before[id]?.kind)!==type(c.lots[id]?.kind)) mark(id);
      }
    }
    for(const key of Object.keys(c.lots)) {
      const id=Number(key);
      if(type(before?.[id]?.kind)!==type(c.lots[id]?.kind)) mark(id);
    }
    for(const id of affected) {
      const m=infrastructureMasks(c,id);
      this.road[id]=m.road;
      this.wire[id]=m.wire;
    }
    this.lots=c.lots;
  }
}
