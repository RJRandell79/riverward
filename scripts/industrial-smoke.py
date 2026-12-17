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
    p.goto(url)
    p.wait_for_selector("#menu")
    assert not any("industrial.png" in r for r in requests)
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
    assert not errors,errors
    print("36 distinct sprites, four scales, six families, reveal and map isolation passed.")
