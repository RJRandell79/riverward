import { describe, expect, it } from "vitest";
import { CARDINAL, DIAGONAL, neighbourMask, infrastructureMasks, shorelineMasks, perpendicularCrossing, terrainVariant } from "../src/rendering/connectivity";
import { index, N } from "../src/core/grid";
import { city, type Kind } from "../src/core/world";
import { validate, manifest, sprite } from "../src/rendering/atlas";

const center = index({x: 20, y: 20});
const offsets = (mask: number, directions = CARDINAL as readonly (readonly [number, number, number])[]) =>
  directions.filter(([, , bit]) => mask & bit).map(([x,y]) => center + x + y*N);

describe("visual connectivity", () => {
  for (let mask = 0; mask < 16; mask++) {
    it("matches road and wire mask " + mask, () => {
      for (const kind of ["Road", "Line", "Crossing"] as Kind[]) {
        const c = city();
        for (const id of offsets(mask)) c.lots[id] = {kind, level:0, progress:0};
        expect(infrastructureMasks(c,center)).toEqual({
          road: kind === "Line" ? 0 : mask,
          wire: kind === "Road" ? 0 : mask,
        });
      }
    });
    it("matches shoreline mask " + mask + " with every diagonal", () => {
      for (let diagonal=0; diagonal<16; diagonal++) {
        const map = Array<string>(N*N).fill("Grass");
        for (const id of [...offsets(mask), ...offsets(diagonal,DIAGONAL)]) map[id]="Water";
        expect(shorelineMasks(map,center)).toEqual({cardinal:mask,diagonal});
        expect(shorelineMasks(map.map(t=>t==="Water"?"Rock":"Water"),center)).toEqual({cardinal:mask,diagonal});
      }
    });
  }
  it("does not wrap across map edges", () => {
    expect(neighbourMask(0,()=>true)).toBe(6);
    expect(neighbourMask(N-1,()=>true)).toBe(12);
    expect(neighbourMask(N*N-1,()=>true)).toBe(9);
    expect(neighbourMask(-1,()=>true)).toBe(0);
  });
  it("excludes buildings from visual cables", () => {
    const c=city();
    c.lots[center+1]={kind:"Coal",level:1,progress:0};
    expect(infrastructureMasks(c,center)).toEqual({road:0,wire:0});
  });
  it("classifies exactly two complete perpendicular crossings", () => {
    const valid=[];
    for(let r=0;r<16;r++) for(let w=0;w<16;w++)
      if(perpendicularCrossing(r,w)) valid.push([r,w]);
    expect(valid).toEqual([[5,10],[10,5]]);
  });
  it("reconstructs variants without random calls", () => {
    const c=city("Test");
    const saved=JSON.parse(JSON.stringify(c));
    for(let i=0;i<N*N;i++) {
      const v=terrainVariant(c.seed,i,"Grass",8);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(8);
      expect(v).toBe(terrainVariant(saved.seed,i,"Grass",8));
    }
    expect(()=>terrainVariant(c.seed,0,"Grass",0)).toThrow();
  });
});

describe("environment manifest validation", () => {
  const entry = {...manifest[0],id:"test-grass",environment:"Grass" as const,layer:"terrain" as const};
  it("preserves the existing 95 records",()=>expect(manifest).toHaveLength(95));
  it("validates a single tile",()=>expect(()=>validate([entry])).not.toThrow());
  it("rejects invalid masks, layers and sizes",()=>{
    expect(()=>validate([{...entry,connectivity:16}])).toThrow();
    expect(()=>validate([{...entry,transitionMask:{cardinal:1,diagonal:-1}}])).toThrow();
    expect(()=>validate([{...entry,layer:"road"}])).toThrow();
    expect(()=>validate([{...entry,width:63}])).toThrow();
    expect(()=>validate([entry,entry])).toThrow();
  });
  it("returns false for a missing sprite",()=>{
    expect(sprite({} as CanvasRenderingContext2D,"missing",0,0,x=>x,y=>y)).toBe(false);
  });
});
