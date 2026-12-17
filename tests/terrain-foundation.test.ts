import { expect, test } from "vitest";
import { city, type City } from "../src/core/world";
import { index, N } from "../src/core/grid";
import { commit, preview, ConstructionHistory, type Tool } from "../src/core/commands";
import { ConnectivityCache, infrastructureMasks, shorelineMasks } from "../src/rendering/connectivity";
import { encode, decode } from "../src/core/save";
const map=Array<string>(N*N).fill("Grass");
const cmd=(tool:Tool,x:number,y:number,u=x,v=y)=>({tool,a:{x,y},b:{x:u,y:v}});
const center=index({x:34,y:32});
function road(){return commit(city(),map,cmd("Road",32,32,36,32));}
test("perpendicular crossings are atomic in either construction order",()=>{
  const c=road();
  const next=commit(c,map,cmd("Line",34,30,34,34));
  expect(next.lots[center].kind).toBe("Crossing");
  expect(infrastructureMasks(next,center)).toEqual({road:10,wire:5});
  const line=commit(city(),map,cmd("Line",34,30,34,34));
  expect(commit(line,map,cmd("Road",32,32,36,32)).lots[center].kind).toBe("Crossing");
  for(const invalid of [cmd("Line",32,32,36,32),cmd("Line",34,30,34,32),cmd("Line",32,30,34,32)]){
    expect(preview(c,map,invalid).error).toMatch(/90/);
    expect(commit(c,map,invalid)).toBe(c);
  }
  expect(commit(next,map,cmd("Road",34,31))).toBe(next);
  expect(commit(next,map,cmd("Line",33,32))).toBe(next);
});
test("existing crossings are preserved and unrelated construction remains possible",()=>{
  const c=road();
  const legacy:City={...c,lots:{...c.lots,[center]:{kind:"Crossing",level:0,progress:0}}};
  expect(decode(encode(legacy))).toEqual(legacy);
  expect(commit(legacy,map,cmd("Road",30,30))).not.toBe(legacy);
  expect(commit(legacy,map,cmd("Clear",34,32)).lots[center]).toBeUndefined();
});
test("cache follows construction, demolition, undo, load and terrain replacement",()=>{
  const h=new ConstructionHistory(), c=road(), cache=new ConnectivityCache();
  const check=(state:City,terrain:string[])=>{
    cache.sync(state,terrain);
    for(let i=0;i<N*N;i++){
      const m=infrastructureMasks(state,i),s=shorelineMasks(terrain,i);
      expect(cache.road[i]).toBe(m.road);expect(cache.wire[i]).toBe(m.wire);
      expect(cache.cardinal[i]).toBe(s.cardinal);expect(cache.diagonal[i]).toBe(s.diagonal);
    }
  };
  check(c,map);
  const next=h.apply(c,map,cmd("Line",34,30,34,34));check(next,map);
  const cleared=h.apply(next,map,cmd("Clear",34,31));check(cleared,map);
  check(h.undo(cleared),map);check(h.undo(next),map);
  const altered=map.slice();altered[0]="Water";check(decode(encode(next)),altered);
});
