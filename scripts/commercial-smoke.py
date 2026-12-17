"""Commercial map, offline and gallery checks. Pass the preview root with a trailing slash."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    p.set_default_timeout(9000)
    errors,requests = [],[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("request",lambda r: requests.append(r.url))
    p.add_init_script("""{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.commercialDraws=0;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.canvas.closest('main') && image.naturalHeight===1152 &&
           image.naturalWidth===768 && args[2]===192 && args[3]===192)
          window.commercialDraws++;
        return draw.call(this,image,...args)
      }
    }""")
    p.goto(url)
    p.wait_for_function("window.commercialDraws>=2")
    if os.getenv("SHOTS"):
        p.screenshot(path=os.environ["SHOTS"]+"/commercial-map.png")
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.context.set_offline(True)
    p.reload()
    p.wait_for_function("window.commercialDraws>=2")
    p.context.set_offline(False)
    p.wait_for_selector("#menu")
    assert not any("commercial.png" in req for req in requests)
    p.goto(url+"?sprites")
    p.click("a[href='./commercial.html']")
    p.wait_for_selector("canvas")
    assert p.locator("canvas").count()==24
    assert p.locator("figcaption:visible").count()==24
    if os.getenv("SHOTS"):
        p.screenshot(path=os.environ["SHOTS"]+"/commercial.png",full_page=True)
    for scale in [19,26,64,80]:
        p.select_option("select", str(scale))
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.evaluate("""size=>new Set(Array.from(document.querySelectorAll('canvas'),c=>{
            if(c.clientWidth!==size)throw Error('Incorrect footprint')
            return c.toDataURL()
        })).size===24""",scale*3)
    p.check("input")
    assert not p.locator("figcaption:visible").count()
    p.tap("button")
    assert p.locator("figcaption:visible").count()==24
    if os.getenv("PORTABLE"):
        from pathlib import Path
        p.context.set_offline(True)
        p.goto(Path(os.environ["PORTABLE"]).absolute().as_uri())
        p.wait_for_function("window.commercialDraws>=2")
    assert not errors,errors
    print("24 distinct commercial previews at all four scales. Gallery controls passed.")
