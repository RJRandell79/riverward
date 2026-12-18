"""Run against a clean local production preview after npm run portable."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width":940,"height":844},
                            device_scale_factor=2, is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.add_init_script("""{
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        window.cells=new Set();
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(img.naturalWidth===256 && img.naturalHeight===576)
            window.cells.add(args[0]/64+4*args[1]/64);
          return draw.call(this,img,...args)
        }
    }""")
    page.goto(url)
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    # Keep the non-crossing junction at (30, 34) visible at maximum zoom.
    def live_roads():
        page.wait_for_function("window.cells.has(15)")
        assert page.evaluate("[...window.cells].every(i=>i<16)")
        for _ in range(3):
            page.tap("#plus")
        page.wait_for_selector("#plus:disabled")
        page.wait_for_function("window.cells.has(22) && window.cells.has(34)")
        return page.locator("main canvas").evaluate("c=>c.toDataURL()")
    live=live_roads()
    page.context.set_offline(True)
    page.reload()
    assert live_roads()==live
    page.context.set_offline(False)
    portable=Path("dist/Riverward.html").resolve().as_uri()
    page.goto(portable)
    assert live_roads()==live
    page.set_viewport_size({"width":390,"height":844})
    page.goto(url+"terrain.html")
    page.wait_for_selector("figure")
    scene=page.locator("figure").filter(has_text="High Street").locator("canvas")
    def street():
        page.select_option("#terrain-scale","80")
        return scene.evaluate("c=>c.toDataURL()")
    for z in [19,26,64,80,26]:
        page.evaluate("window.cells.clear()")
        page.select_option("#terrain-scale",str(z))
        assert page.evaluate("[...window.cells].sort((a,b)=>a-b)") == (list(range(23))+[25,27,34] if z==80 else list(range(16)))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    reference=street()
    page.context.set_offline(True)
    page.reload()
    assert street()==reference
    page.goto(Path("dist/Riverward.html").resolve().as_uri()+"?terrain")
    assert street()==reference
    assert not errors,errors
    print("Live roads, gallery masks, zoom, offline and portable checks passed")
