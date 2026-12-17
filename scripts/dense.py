"""Optional local rendering benchmark. Serve npm run dev on 127.0.0.1:5173."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width":390, "height":844}, device_scale_factor=3)
    page.goto("http://127.0.0.1:5173/?sprites")
    page.wait_for_selector("figure")
    print(page.evaluate("""async () => {
      const {render}=await import('/src/render.ts'),
        {Camera}=await import('/src/camera.ts'),
        {analyse}=await import('/src/core/simulation.ts'),
        {city}=await import('/src/core/world.ts'),
        {preload}=await import('/src/rendering/atlas.ts')
      if(!await preload())throw Error('Atlas unavailable')
      const c=city(),map=Array(4096).fill('Grass')
      for(let y=1;y<63;y+=3)for(let x=1;x<63;x+=3)
        c.lots[x+y*64]={kind:'Homes',level:1+((x+y)/3|0)%3,progress:0,appearance:x%4}
      const s=analyse(c),cam=new Camera(),canvas=document.createElement('canvas')
      cam.w=390;cam.h=591;cam.z=390/21
      canvas.width=1170;canvas.height=1773
      document.body.replaceChildren(canvas)
      const submit=[],intervals=[]
      let prev
      for(let i=0;i<140;i++){
        const now=await new Promise(requestAnimationFrame)
        cam.x=32+Math.sin(i/30)*6
        const start=performance.now()
        render(canvas,cam,c,map,s,'Map')
        if(i>=20){submit.push(performance.now()-start);intervals.push(now-prev)}
        prev=now
      }
      function stats(a){a.sort((x,y)=>x-y);return [a[60],a[114]]}
      return {lots:s.zones.length,renderMs:stats(submit),frameMs:stats(intervals)}
    }"""))
