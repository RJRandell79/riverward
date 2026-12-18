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
    def live():
        page.wait_for_function("window.slots.has(16) && window.slots.has(17) && window.slots.has(10)")
        return page.locator("main canvas").evaluate("c=>c.toDataURL()")
    initial=live()
    page.context.set_offline(True)
    page.reload()
    assert live()==initial
    page.context.set_offline(False)
    page.goto(Path("dist/Riverward.html").resolve().as_uri())
    assert live()==initial
    page.tap("#menu")
    page.tap("#new")
    page.tap("form button")
    session=page.context.new_cdp_session(page)
    def build(tool,start,end,cost):
        page.tap("#"+tool)
        page.wait_for_selector("#plus:disabled")
        # Sample a real drag rather than an instantaneous synthetic fling.
        moves=[("Move",tuple(a+(b-a)*t/8 for a,b in zip(start,end))) for t in range(1,9)]
        for kind,(x,y) in [("Start",start),*moves,("End",end)]:
            page.wait_for_timeout(45)
            session.send("Input.dispatchTouchEvent",dict(type="touch"+kind,
                touchPoints=[] if kind=="End" else [dict(x=x,y=y,id=0)]))
        assert page.inner_text("#confirm")==f"Build £{cost}",page.inner_text("#text")
        page.wait_for_timeout(400)
        page.tap("#confirm")
    page.evaluate("window.slots.clear()")
    build("Road",(35,360),(355,360),60)
    build("Line",(195,200),(195,520),30)
    page.wait_for_function("window.slots.has(16)")
    assert page.inner_text("#cash")=="£11,910"
    page.tap("#Clear")
    page.touchscreen.tap(195,360)
    page.tap("#confirm")
    assert page.inner_text("#cash")=="£11,905"
    page.evaluate("window.slots.clear()")
    page.tap("#undo")
    page.wait_for_function("window.slots.has(16)")
    assert page.inner_text("#cash")=="£11,910"
    fallback=browser.new_page(viewport={"width":390,"height":844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True)
    fallback.route("**/electricity.png",lambda r:r.abort())
    with fallback.expect_console_message(predicate=lambda msg:"fallback for electricity" in msg.text):
        fallback.goto(url)
    fallback.wait_for_selector("#menu")
    assert fallback.locator("main canvas").evaluate("c=>c.toDataURL()")!=initial
    fallback.close()
    page.goto(url+"terrain.html")
    page.wait_for_selector("figure")
    assert not page.locator("#menu").count()
    def scenes():
        return page.locator("figure canvas").evaluate_all("cs=>cs.slice(0,4).map(c=>c.toDataURL())")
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
