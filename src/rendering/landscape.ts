import { TILE, type Sprite } from "./atlas";
import { terrainVariant } from "./connectivity";

// Review-only. The game atlas registry does not import this collection.
export const sheet = {url:"./landscape.png?v=bfd67a5b",width:8*TILE,height:3*TILE};
export const studies = {
  Grass:["Meadow","Light","Shade","Tufts","Dry earth","Seed heads","Mixed","Thin turf"],
  Forest:["Open oak","Broadleaf","Open pine","Conifers","Mixed","Mature","Clearing","Edge"],
  Rock:["Ledge","Boulders","Outcrop","Ridge","Slabs","Scree"]
};
type Kind = keyof typeof studies;
export const kinds = Object.keys(studies) as Kind[];
export const landscape = kinds.flatMap((environment,row)=>
  studies[environment].map((label,variant): Sprite & {label:string} => ({
    id:environment+"-"+variant,label,category:environment,environment,
    layer:environment==="Grass"?"terrain":"detail",atlas:"landscape",
    x:variant*TILE,y:row*TILE,width:TILE,height:TILE,columns:1,rows:1,
    anchor:[0,0],stage:0,variant
  }))
);
export function sample(seed:string,id:number,kind:Kind){
  return kind+"-"+terrainVariant(seed,id,kind,studies[kind].length);
}
