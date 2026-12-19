"""Verify the live activity layer with Chromium touch emulation."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport=dict(width=390,height=844), device_scale_factor=3,
                            has_touch=True, is_mobile=True)
    page.set_default_timeout(7000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("""{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.frames=[]; window.puffs=0;
      CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
        if(this.canvas.id==='activity' && img.width===96) frames.push(performance.now());
        if(this.canvas.id==='activity' && img.width===32 && img.height===26) puffs++;
        return draw.call(this,img,...a);
      };
    }""")
    tap=page.tap
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    assert not page.locator("#activity").count()
    def moving():
        page.evaluate("frames.length=0")
        page.wait_for_function("frames.length>4")
    def frozen():
        page.wait_for_timeout(100)
        n=page.evaluate("frames.length")
        page.wait_for_timeout(300)
        assert n==page.evaluate("frames.length")
    tap("#pause")
    moving()
    assert page.locator("#activity").evaluate("c=>getComputedStyle(c).pointerEvents==='none'")
    tap("#pause")
    frozen()
    tap("#pause")
    moving()
    page.touchscreen.tap(195,414)
    assert page.is_visible("#plan")
    tap("#cancel")
    tap("#Road")
    page.wait_for_selector("#activity",state="hidden")
    page.wait_for_selector("#plus:disabled")
    frozen()
    tap("#cancel")
    moving()
    for i in range(1,6):
        tap("#layers")
        tap("#l"+str(i))
        page.wait_for_selector("#activity",state="hidden")
        tap("#normal")
    moving()
    tap("#menu")
    frozen()
    page.select_option("#motion","Off")
    tap("#close")
    page.wait_for_selector("#activity",state="hidden")
    tap("#menu")
    page.select_option("#motion","Full")
    tap("#close")
    moving()
    page.context.set_offline(True)
    page.reload()
    tap("#pause")
    moving()
    page.context.set_offline(False)
    page.goto(url+"Riverward.html")
    tap("#pause")
    moving()
    tap("#menu")
    tap("#new")
    tap("form button")
    assert not page.locator("#activity").count()
    # The plant must animate independently of the road graph.
    tap("#Coal")
    page.wait_for_selector("#plus:disabled")
    page.touchscreen.tap(195,360)
    tap("#confirm")
    page.evaluate("puffs=0")
    tap("#pause")
    page.wait_for_function("puffs>45")
    tap("#pause")
    page.wait_for_timeout(100)
    n=page.evaluate("puffs")
    page.wait_for_timeout(300)
    assert n==page.evaluate("puffs")
    tap("#undo")
    if page.is_visible("#restore"):
        tap("#restore")
    page.wait_for_function("document.querySelector('#cash').textContent==='£12,000'")
    page.evaluate("puffs=0")
    tap("#pause")
    page.wait_for_timeout(350)
    assert page.evaluate("puffs===0")
    assert not errors, errors
    print("Live traffic, touch, pause, layers, Off, offline, portable city reset, standalone coal and undo passed")
