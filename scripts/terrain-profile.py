"""Pass one or more local Vite dev server roots, e.g. baseline then feature."""
import os
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    print(browser.version, flush=True)
    for url in sys.argv[1:]:
        page = browser.new_page(viewport={"width":390, "height":844}, device_scale_factor=3)
        page.goto(url.rstrip("/")+"/?sprites")
        page.wait_for_selector("figure")
        print(url, page.evaluate("""async () => {
          const {render}=await import('/src/render.ts'),
            {Camera}=await import('/src/camera.ts'),
            {analyse}=await import('/src/core/simulation.ts'),
            {city,terrain}=await import('/src/core/world.ts'),
            {starter}=await import('/src/core/starter.ts'),
            {preload}=await import('/src/rendering/atlas.ts')
          if(!await preload())throw Error('Atlas unavailable')
          const canvas=document.createElement('canvas'),results={}
          canvas.width=1170;canvas.height=1773
          document.body.replaceChildren(canvas)
          for(const scene of ['dense','river','mixed']){
            const c=scene==='mixed'?starter():city()
            const map=scene==='dense'?Array(4096).fill('Grass'):terrain(c.seed)
            if(scene==='dense')for(let y=1;y<63;y+=3)for(let x=1;x<63;x+=3)
              c.lots[x+y*64]={kind:'Homes',level:1+((x+y)/3|0)%3,progress:0,appearance:x%4}
            const s=analyse(c),cam=new Camera()
            cam.w=390;cam.h=591;cam.z=390/21
            const submit=[],intervals=[]
            let prev
            for(let i=0;i<140;i++){
              const now=await new Promise(requestAnimationFrame)
              cam.x=(scene==='river'?19:32)+Math.sin(i/30)*6
              const start=performance.now()
              render(canvas,cam,c,map,s,'Map')
              if(i>=20){submit.push(performance.now()-start);intervals.push(now-prev)}
              prev=now
            }
            function stats(a){a.sort((x,y)=>x-y);return [a[60],a[114]].map(v=>+v.toFixed(2))}
            results[scene]={lots:s.zones.length,renderMs:stats(submit),frameMs:stats(intervals)}
          }
          return results
        }"""),flush=True)
        page.close()
