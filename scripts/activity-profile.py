"""Compare two local Vite dev roots, main first and feature second."""
import os
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    print(browser.version, flush=True)
    for i, url in enumerate(sys.argv[1:]):
        page = browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=3,
                                is_mobile=True, has_touch=True)
        page.goto(url.rstrip("/")+"/?sprites")
        page.wait_for_selector("figure")
        print(url, flush=True)
        page.on("console", lambda msg: print(msg.text, flush=True))
        page.evaluate("""async feature=>{
          const {render}=await import('/src/render.ts'),
            {Camera}=await import('/src/camera.ts'),
            {analyse}=await import('/src/core/simulation.ts'),
            {city,terrain}=await import('/src/core/world.ts'),
            {preload}=await import('/src/rendering/atlas.ts');
          const Activity=feature && (await import('/src/rendering/city-activity.ts')).CityActivity;
          if(!await preload())throw Error('Missing atlas');
          const canvas=document.createElement('canvas');
          canvas.width=1170; canvas.height=1773;
          document.body.replaceChildren(canvas);
          const style=document.createElement('style');
          style.textContent='canvas{position:absolute!important;inset:0;width:390px!important;height:591px!important}';
          document.head.append(style);
          const state={motion:"Full",playing:true,speed:1,hidden:false,blocked:false};
          for(const [name,rows,cols,level] of [
            ['land',0,0,0],['small',1,4,1],['medium',5,7,2],
            ['dense',13,13,3],['industry',7,9,3],['water',0,0,0]]){
            const c=city(),map=rows?Array(4096).fill("Grass"):terrain(c.seed);
            if(name==='water')for(let j=0;j<4096;j++)
              if(j%64>23 && j%64<41 && j%19!==0)map[j]='Water';
            function add(x,y,kind,l=0){c.lots[x+64*y]={kind,level:l,progress:0}}
            const x0=32-Math.floor(cols*1.5),y0=32-2*rows;
            for(let r=0;r<rows;r++){
              const y=y0+r*4;
              for(let x=x0-1;x<=x0+cols*3;x++)add(x,y,'Road');
              for(let k=1;k<4;k++)add(x0-1,y+k,'Road');
              for(let j=0;j<cols;j++){
                const kind=j===0||j===12?'Coal':name==='industry'?'Industry':
                  ['Shops','Homes','Homes','Industry'][(j+r)%4];
                add(x0+1+3*j,y+2,kind,kind==='Coal'?0:level);
              }
            }
            const s=analyse(c),cam=new Camera(),activity=feature?new Activity(canvas):null;
            if(activity)await activity.load();
            cam.w=390;cam.h=591;cam.z=390/21;
            const result={name,zones:s.zones.length};
            for(const pan of [false,true]){
              const costs=[],intervals=[];
              let prev;
              for(let f=0;f<150;f++){
                const now=await new Promise(requestAnimationFrame);
                const dirty=pan||!f;
                cam.x=32+(pan?Math.sin(f/30)*5:0);
                const start=performance.now();
                if(dirty)render(canvas,cam,c,map,s,'Map',undefined,undefined,false,
                  activity?.prepare(c,s,cam,state,true));
                activity?.frame(now,state,dirty);
                if(f>=30){costs.push(performance.now()-start);intervals.push(now-prev)}
                prev=now;
              }
              const pct=a=>a.sort((x,y)=>x-y)[113].toFixed(2);
              result[pan?'pan':'still']={fps:(120000/intervals.reduce((a,b)=>a+b)).toFixed(1),
                  submit95:pct(costs),interval95:pct(intervals)};
            }
            result.cars=activity?.world.cars.length;
            console.log(JSON.stringify(result));
            activity?.reset();
          }
        }""", bool(i))
        page.close()
