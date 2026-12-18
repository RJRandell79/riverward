"""Run against a production preview after npm run portable."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width":390,"height":844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.add_init_script("""{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.slots=new Set();
      CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
        if(img.naturalWidth===384 && img.naturalHeight===192)
          window.slots.add(a[0]/64+6*a[1]/64);
        return draw.call(this,img,...a)
      }
    }""")
    page.goto(url)
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    assert page.evaluate("window.slots.size")==0
    page.goto(url+"terrain.html")
    page.wait_for_selector("figure")
    assert not page.locator("#menu").count()
    def scenes():
        return page.locator("figure canvas").evaluate_all("cs=>cs.slice(0,3).map(c=>c.toDataURL())")
    for z in [19,64,80,26]:
        page.evaluate("window.slots.clear()")
        page.select_option("#terrain-scale",str(z))
        assert page.evaluate("[...window.slots].sort((a,b)=>a-b)")==list(range(18))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    reference=scenes()
    page.context.set_offline(True)
    page.reload()
    page.wait_for_selector("figure")
    assert scenes()==reference
    page.goto(Path("dist/Riverward.html").resolve().as_uri()+"?terrain")
    page.wait_for_selector("figure")
    assert scenes()==reference
    assert not errors, errors
    print("Electricity masks, crossings, isolation, offline and portable scenes passed")
