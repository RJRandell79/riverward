import { manifest, atlases, createRenderer, type Sprite } from "./atlas";
import { CARDINAL, DIAGONAL, shorelineMasks, infrastructureMasks } from "./connectivity";
import { N, index } from "../core/grid";
import { city } from "../core/world";

import { sheet, landscape, sample, kinds } from "./landscape";

export async function terrainGallery() {
  const {preload, sprite}=createRenderer({...atlases,landscape:sheet},[...manifest,...landscape]);
  document.title="Riverward · Terrain and infrastructure";
  document.body.className="gallery";
  document.body.innerHTML=`<div class="study"><a href="./">← Riverward</a><h1>Terrain and infrastructure</h1><p>Isolated review · v${import.meta.env.VITE_VERSION} · ${import.meta.env.VITE_BUILD}</p><p>Landscape · Collection 1 of 4 · Awaiting review</p><p><a href="${sheet.url}">Open original PNG sheet</a> · 22 tiles at 64 px. Swipe across larger scenes.</p><label>Tile scale <select id="terrain-scale"><option>19</option><option selected>26</option><option>64</option><option>80</option></select></label><label><input id="terrain-grid" type="checkbox"> Tile grid</label><label><input id="terrain-labels" type="checkbox" checked> Labels</label><p role="status">Loading atlases…</p><div id="terrain-samples"></div></div>`;
  const select=document.querySelector<HTMLSelectElement>("#terrain-scale")!,
    grid=document.querySelector<HTMLInputElement>("#terrain-grid")!,
    labels=document.querySelector<HTMLInputElement>("#terrain-labels")!,
    root=document.querySelector<HTMLElement>("#terrain-samples")!,
    status=document.querySelector<HTMLElement>("[role=status]")!;
  const loaded=await preload();
  status.textContent=loaded ? "Review sheet loaded. The live map is unchanged." : "One or more atlases unavailable; missing sprites are labelled.";
  function draw(){
    root.replaceChildren();
    const z=Number(select.value), edge=(n:number)=>Math.round(n*z*devicePixelRatio);
    function group(name:string) {
      const title=document.createElement("h2"), row=document.createElement("div");
      title.textContent=name; row.className="examples"; row.style.cssText="display:flex;flex-wrap:wrap;gap:12px;align-items:start";
      root.append(title,row);
      return (label:string,w=1,h=w)=>{
        const figure=document.createElement("figure"), c=document.createElement("canvas"), cap=document.createElement("figcaption");
        figure.style.cssText="margin:0;max-width:100%;overflow:auto";
        c.width=edge(w); c.height=edge(h); c.style.cssText="position:static;touch-action:auto;width:"+w*z+"px;height:"+h*z+"px";
        cap.textContent=label; cap.hidden=!labels.checked; figure.append(c,cap); row.append(figure);
        return c.getContext("2d")!;
      };
    }
    function rect(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
      g.fillStyle=color;g.fillRect(edge(x),edge(y),edge(x+w)-edge(x),edge(y+h)-edge(y));
    }
    function outline(g:CanvasRenderingContext2D,x:number,y:number){
      if(!grid.checked)return;
      g.strokeStyle="#ffffff99";g.lineWidth=1;g.strokeRect(edge(x)+.5,edge(y)+.5,edge(x+1)-edge(x)-1,edge(y+1)-edge(y)-1);
    }
    function network(g:CanvasRenderingContext2D,x:number,y:number,mask:number,color:string,width:number){
      g.strokeStyle=color;g.lineWidth=Math.max(1,edge(width));g.beginPath();
      for(const [dx,dy,bit] of CARDINAL)if(mask&bit){g.moveTo(edge(x+.5),edge(y+.5));g.lineTo(edge(x+.5+dx*.5),edge(y+.5+dy*.5));}
      g.stroke();rect(g,x+.5-width/2,y+.5-width/2,width,width,color);
    }
    function diagnostic(g:CanvasRenderingContext2D,x:number,y:number,road:number,wire:number,shore?:{cardinal:number;diagonal:number},wet=false){
      rect(g,x,y,1,1,wet?"#739ca6":"#71865c");
      if(shore){
        const color=wet?"#71865c":"#739ca6";
        for(const [dx,dy,bit] of CARDINAL)if(shore.cardinal&bit)rect(g,x+(dx>0?.8:0),y+(dy>0?.8:0),dx?.2:1,dy?.2:1,color);
        for(const [dx,dy,bit] of DIAGONAL)if(shore.diagonal&bit)rect(g,x+(dx>0?.8:0),y+(dy>0?.8:0),.2,.2,color);
      }else{
        if(road>=0)network(g,x,y,road,"#444e57",.42);
        if(wire>=0)network(g,x,y,wire,"#f3d69e",.06);
      }
      outline(g,x,y);
    }
    const categories=["Water","Shoreline","Road","Line","Crossing"] as const;
    function artwork(g:CanvasRenderingContext2D,s:Sprite,x=0,y=0) {
      const ok=sprite(g,s.id,x+s.anchor[0],y+s.anchor[1],edge,edge);
      if(!ok){rect(g,x,y,s.columns,s.rows,"#7d3e46");}
      for(let j=0;j<s.rows;j++)for(let i=0;i<s.columns;i++)outline(g,x+i,y+j);
      return ok;
    }
    const seed="Alder Glen";
    const scenes=group("In context");
    function scene(title:string,rows:string[],homes=false){
      const g=scenes(title,rows[0].length,rows.length);
      rows.forEach((row,y)=>Array.from(row).forEach((cell,x)=>{
        const id=index({x,y});
        const paint=(name:string)=>{
          if(!sprite(g,name,x,y,edge,edge)) rect(g,x,y,1,1,"#7d3e46");
        };
        paint(sample(seed,id,"Grass"));
        if(cell==="f"||cell==="r") paint(sample(seed,id,cell==="f"?"Forest":"Rock"));
      }));
      if(homes){
        sprite(g,"home-2-2-0",3,3,edge,edge);
        for(let x=2;x<=4;x++)sprite(g,"home-1-2-"+(x-2),x,5,edge,edge);
      }
      rows.forEach((row,y)=>Array.from(row).forEach((_,x)=>outline(g,x,y)));
    }
    scene("Upland meadow",["ffff...rrrff","fffff.rrr.ff","fff...rr...f","ff.....r....","..f.........",".....f....ff","...fff..ffff","..fffffffff."]);
    scene("Woodland edge · approved homes",["ffffff..","fff....f","ff.....f","f.....ff","ff.....f","f.......","......rr"]);
    scene("Open grass · repetition check",Array(5).fill("............"));
    for(const kind of kinds){
      const show=group(kind);
      for(const s of landscape.filter(s=>s.environment===kind)){
        const g=show(s.label);
        if(kind!=="Grass")sprite(g,"Grass-0",0,0,edge,edge);
        artwork(g,s);
      }
    }
    for(const category of categories){
      const entries=manifest.filter(s=>s.environment===category);
      if(!entries.length)continue;
      const sample=group(category+" · registered artwork");
      for(const s of entries)artwork(sample(s.id,s.columns,s.rows),s);
    }
    const reference=group("Approved building artwork · renderer reference");
    for(const id of ["home-1-2-0","commercial-2-2-0","industrial-2-0-0","coal"]){
      const s=manifest.find(s=>s.id===id);
      if(s)artwork(reference(s.id,s.columns,s.rows),s);
    }
    const shores=group("Shoreline diagnostics · cardinal / diagonal");
    for(let m=0;m<16;m++)diagnostic(shores(m+"/0"),0,0,-1,-1,{cardinal:m,diagonal:0});
    for(let m=1;m<16;m++)diagnostic(shores("0/"+m),0,0,-1,-1,{cardinal:0,diagonal:m});
    const roads=group("Road diagnostics"), wires=group("Electricity diagnostics");
    for(let m=0;m<16;m++){diagnostic(roads(String(m)),0,0,m,-1);diagnostic(wires(String(m)),0,0,-1,m);}
    const crossings=group("Perpendicular crossing diagnostics");
    for(const [r,w] of [[5,10],[10,5]])diagnostic(crossings(r+"/"+w),0,0,r,w);
    const fixture=["...~~.....","...~~.....","....~~....",".....~~...","..~..~~...",".....~~~..","......~~.."];
    const map=Array<string>(N*N).fill("Grass");
    fixture.forEach((row,y)=>Array.from(row).forEach((v,x)=>{if(v==="~")map[index({x,y})]="Water";}));
    const river=group("Assembled river diagnostic")("River, pond and bends",fixture[0].length,fixture.length);
    fixture.forEach((row,y)=>Array.from(row).forEach((v,x)=>diagnostic(river,x,y,-1,-1,shorelineMasks(map,index({x,y})),v==="~")));
    const c=city(), layout=group("Assembled network diagnostic")("Straight road and perpendicular power line",7,7);
    for(let i=0;i<7;i++){
      c.lots[index({x:i,y:3})]={kind:"Road",level:0,progress:0};
      c.lots[index({x:3,y:i})]={kind:"Line",level:0,progress:0};
    }
    c.lots[index({x:3,y:3})]={kind:"Crossing",level:0,progress:0};
    for(let y=0;y<7;y++)for(let x=0;x<7;x++){
      const id=index({x,y}),kind=c.lots[id]?.kind,m=infrastructureMasks(c,id);
      diagnostic(layout,x,y,kind==="Road"||kind==="Crossing"?m.road:-1,kind==="Line"||kind==="Crossing"?m.wire:-1);
    }
  }
  select.onchange=grid.onchange=labels.onchange=draw;
  draw();
}
