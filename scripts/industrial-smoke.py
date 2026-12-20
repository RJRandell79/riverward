"""Run against the preview root with Python Playwright and CHROMIUM set."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors,requests = [],[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("request",lambda r: requests.append(r.url))
    p.add_init_script("""{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.industrialCells=new Set();
      window.heat=0;
      const fill=CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect=function(...args){
        if(this.canvas.id==="activity" && this.fillStyle==="#ffdd72") heat++;
        return fill.apply(this,args);
      };
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.canvas.closest('main') && image.naturalWidth===1152 &&
           image.naturalHeight===1152 && args[2]===192 && args[3]===192)
          window.industrialCells.add(args[0]+","+args[1])
        return draw.call(this,image,...args)
      }
    }""")
    p.goto(url)
    p.wait_for_function("window.industrialCells.size===3")
    if os.getenv("SHOTS"):
        p.screenshot(path=os.environ["SHOTS"]+"/industrial-map.png")
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.context.set_offline(True)
    p.reload()
    p.wait_for_function("window.industrialCells.size===3")
    p.context.set_offline(False)
    p.wait_for_selector("#menu")
    assert any("industrial.png" in r for r in requests)
    # Alderwick has a powered forge at (35,36). Zoom to show furnace doors.
    for _ in range(2):
        p.tap("#plus")
    p.tap("#pause")
    p.wait_for_function("heat>6", timeout=5000)
    p.tap("#pause")
    p.wait_for_timeout(120)
    frozen=p.evaluate("heat")
    p.wait_for_timeout(250)
    assert p.evaluate("heat")==frozen
    p.tap("#Road")
    p.wait_for_selector("#activity", state="hidden")
    p.goto(url+"commercial.html")
    p.tap("a[href='./industrial.html']")
    p.wait_for_selector("canvas")
    names = p.locator("h2").all_text_contents()
    assert len(set(names)) == 6
    assert p.locator("canvas").count()==36
    if os.getenv("SHOTS"):
        p.screenshot(path=os.environ["SHOTS"]+"/industrial-phone.png",full_page=True)
    for scale in [19,26,64,80]:
        p.select_option("select",str(scale))
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.evaluate("""size=>new Set(Array.from(document.querySelectorAll('canvas'),c=>{
            if(c.clientWidth!==size)throw Error('Incorrect footprint')
            return c.toDataURL()
        })).size===36""",scale*3)
    p.check("input")
    assert p.locator("h2").first.inner_text()=="Site 1"
    p.tap("button")
    assert sorted(h.split(" · ")[1] for h in p.locator("h2").all_text_contents())==sorted(names)
    if os.getenv("PORTABLE"):
        from pathlib import Path
        p.context.set_offline(True)
        p.goto(Path(os.environ["PORTABLE"]).absolute().as_uri())
        p.wait_for_function("window.industrialCells.size===3")
    assert not errors,errors
    print("36 distinct sprites, four scales, six families, reveal, map rendering and offline reload passed.")
