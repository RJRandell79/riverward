import { test, expect } from "vitest";
import { atlases, manifest, validate, sprite } from "../src/rendering/atlas";
import { kinds, landscape, sample, sheet } from "../src/rendering/landscape";

test("landscape review is isolated and contains distinct aligned cells",()=>{
  validate([...manifest,...landscape],{...atlases,landscape:sheet});
  expect(()=>validate(landscape)).toThrow();
  expect(new Set(landscape.map(s=>[s.x,s.y].join())).size).toBe(22);
  expect(kinds.map(k=>landscape.filter(s=>s.environment===k).length)).toEqual([8,8,6]);
  for(const s of landscape){
    expect([s.x%64,s.y%64,s.width,s.height]).toEqual([0,0,64,64]);
    expect(s.layer).toBe(s.environment==="Grass"?"terrain":"detail");
    expect(sprite({} as CanvasRenderingContext2D,s.id,0,0,Number,Number)).toBe(false);
  }
});
test("review scenes select reproducible variants across all three rows",()=>{
  for(const kind of kinds){
    const picks=()=>Array.from({length:512},(_,i)=>sample("Alder Glen",i,kind));
    expect(picks()).toEqual(picks());
    expect(new Set(picks())).toEqual(new Set(landscape.filter(s=>s.environment===kind).map(s=>s.id)));
  }
});
