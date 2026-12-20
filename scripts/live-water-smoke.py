"""Exercise real river tiles in a new city and in the offline portable app."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=2,
                            has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.add_init_script("""{
      const fill=CanvasRenderingContext2D.prototype.fillRect;
      window.glints=0;
      CanvasRenderingContext2D.prototype.fillRect=function(...args){
        if(this.canvas.id==='activity' && this.fillStyle==='#97c5c1')glints++;
        return fill.apply(this,args);
      };
    }""")
    for target in [url, Path("dist/Riverward.html").resolve().as_uri()]:
        page.goto(target)
        page.tap("#menu")
        page.tap("#new")
        page.fill("input[name=seed]", "Alder")
        page.tap("form button")
        page.wait_for_function("document.querySelector('#name').textContent==='Rivermere'")
        for _ in range(3):
            page.tap("#minus")
        page.tap("#pause")
        page.wait_for_function("glints>20")
        page.tap("#pause")
        page.wait_for_timeout(150)
        n = page.evaluate("glints")
        page.wait_for_timeout(300)
        assert n == page.evaluate("glints")
        page.tap("#menu")
        page.select_option("#motion", "Off")
        page.tap("#close")
        page.tap("#pause")
        page.wait_for_selector("#activity", state="hidden")
        page.wait_for_timeout(300)
        assert n == page.evaluate("glints")
        page.context.set_offline(True)
    assert not errors, errors
    print("Live river in an undeveloped city, pause, Off and offline portable passed")
