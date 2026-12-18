"""Run after npm run portable against a local production preview."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    errors = []

    def page():
        p = browser.new_page(viewport={"width":390,"height":844},
                             device_scale_factor=2, is_mobile=True, has_touch=True)
        p.set_default_timeout(6000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.add_init_script("""{
          const draw=CanvasRenderingContext2D.prototype.drawImage;
          window.rows=new Set();
          window.waterRows=new Set();
          CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
            if(this.canvas.closest('main') && img.naturalWidth===512 && img.naturalHeight===192)
              window.rows.add(args[1]);
            if(this.canvas.closest('main') && img.naturalWidth===512 && img.naturalHeight===256)
              window.waterRows.add(args[1]);
            return draw.call(this,img,...args);
          }
        }""")
        return p

    def landscape(p, water=True):
        p.wait_for_selector("#minus")
        for _ in range(3):
            p.tap("#minus")
        p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
        p.wait_for_function("[0,64,128].every(y=>window.rows.has(y))")
        if water:
            p.wait_for_function("[0,64,128,192].every(y=>window.waterRows.has(y))")
        return p.locator("main canvas").evaluate("c=>c.toDataURL()")

    p = page()
    p.goto(url)
    first = landscape(p)
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.context.set_offline(True)
    p.reload()
    assert landscape(p) == first
    p.goto(url+"?terrain")
    p.wait_for_selector("figure")
    assert "Landscape loaded" in p.inner_text("[role=status]")

    portable = page()
    requests = []
    portable.on("request", lambda r: requests.append(r.url))
    portable.goto(Path("dist/Riverward.html").resolve().as_uri())
    assert landscape(portable) == first
    assert not any(r.startswith(("http:", "https:")) for r in requests)

    fallback = page()
    fallback.route("**/landscape.png",lambda r:r.abort())
    fallback.goto(url)
    fallback.wait_for_selector("#minus")
    for _ in range(3):
        fallback.tap("#minus")
    assert fallback.evaluate("window.rows.size") == 0
    assert fallback.locator("main canvas").evaluate("c=>c.toDataURL()") != first
    dry = page()
    dry.route("**/water.png",lambda r:r.abort())
    dry.goto(url)
    assert landscape(dry, water=False) != first
    assert dry.evaluate("window.waterRows.size") == 0
    assert not errors, errors
    print("Landscape, offline, portable and fallback checks passed")
