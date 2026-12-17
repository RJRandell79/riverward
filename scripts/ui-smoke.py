"""Optional Chromium touch checks. Run against a clean local production preview."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(has_touch=True, is_mobile=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.goto(url)
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    loc = page.locator
    tap = page.tap
    text = page.inner_text
    for w, h in [(320,568),(375,667),(390,844),(430,932),(844,390),(768,1024),(1440,900)]:
        page.set_viewport_size(dict(width=w, height=h))
        box = loc("canvas").bounding_box()
        print(w,h,round(box["height"]/h*100,1))
        if w == 390:
            assert box["height"] >= h*.65
        for tool in ("Homes","Shops","Industry","Road","Line","Coal","Clear","Inspect"):
            tap("#"+tool)
            assert loc("#"+tool).get_attribute("aria-pressed") == "true"
            assert page.evaluate("""Array.from(document.querySelectorAll('#tools button, #plan button, header button'))
                .every(b=>{const r=b.getBoundingClientRect();return !r.width ||
                (r.width>=44 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight && r.right<=innerWidth && r.left>=0)})""")
            assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.set_viewport_size(dict(width=390,height=844))
    assert loc("#pause").evaluate("e=>getComputedStyle(e).transitionDuration")=="0s"
    assert loc("#rci i").evaluate_all("es=>es.map(e=>e.style.height)")==["64%","100%","100%"]
    tap("#rci")
    assert "64" in text("#demand")
    page.keyboard.press("Escape")
    for i in range(1,5):
        tap("#layers")
        tap("#l"+str(i))
        assert loc("#legend").is_visible()
        tap("#normal")
        assert not loc("#legend").is_visible()
    page.touchscreen.tap(195,414)
    assert "Homes" in text("#text")
    tap("#cancel")
    tap("#Road")
    page.touchscreen.tap(195,360)
    assert loc("#confirm").is_disabled()
    tap("#cancel")
    tap("#menu")
    tap("#new")
    tap("form button")
    assert text("#cash")=="£12,000"
    for key,price in [("Homes",120),("Shops",150),("Industry",180),("Coal",1800)]:
        tap("#"+key)
        page.wait_for_selector("#plus:disabled")
        assert text("#state")=="Build pause"
        page.touchscreen.tap(195,360)
        assert text("#confirm")==f"Build £{price:,}"
        assert f"After £{12000-price:,}" in text("#text")
        assert text("#cash")=="£12,000"
        tap("#confirm")
        assert text("#cash")==f"£{12000-price:,}"
        tap("#undo")
        assert text("#cash")=="£12,000"
    session=page.context.new_cdp_session(page)
    def touch(kind,*points):
        session.send("Input.dispatchTouchEvent",dict(type="touch"+kind,
            touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
    for tool,price in [("Road",60),("Line",30)]:
        tap("#"+tool)
        initial=loc("canvas").bounding_box()
        touch("Start",(30,360))
        touch("Move",(360,360))
        assert loc("canvas").bounding_box()==initial
        touch("End")
        assert text("#confirm")==f"Build £{price}"
        if os.getenv("SHOTS") and tool=="Road":
            page.wait_for_function("!document.querySelector('#notice').textContent")
            page.screenshot(path=os.environ["SHOTS"]+"/purchase.png")
        tap("#cancel")
        assert text("#cash")=="£12,000"
    tap("#Road")
    touch("Start",(100,360))
    touch("Move",(200,360))
    touch("Cancel")
    assert not loc("#confirm").is_visible()
    touch("Start",(100,360))
    touch("Start",(100,360),(300,360))
    touch("Move",(150,320),(250,320))
    touch("End")
    assert not loc("#confirm").is_visible()
    page.wait_for_selector("#plus:enabled")
    tap("#minus")
    tap("#Line")
    page.wait_for_selector("#plus:enabled")
    tap("#cancel")
    touch("Start",(120,320))
    touch("Move",(200,320))
    touch("End")
    assert not loc("#plan").is_visible()
    tap("#speed")
    tap("#pause")
    page.wait_for_function("document.querySelector('#date').textContent !== 'Jan 2000'")
    tap("#pause")
    assert text("#state")=="Paused"
    tap("#menu")
    tap("#autoZoom")
    tap("#slots section:nth-child(2) button")
    page.wait_for_selector("#saved:not(:empty)")
    with page.expect_download() as export:
        tap("#export")
    page.once("dialog",lambda d:d.accept())
    page.set_input_files("#import",dict(name="city.json",mimeType="application/json",buffer=export.value.path().read_bytes()))
    page.wait_for_selector("dialog",state="hidden")
    assert text("#name")=="Rivermere"
    tap("#menu")
    tap("#slots section:nth-child(2) button:first-of-type")
    page.context.set_offline(True)
    page.reload()
    page.wait_for_function("document.querySelector('#name')?.textContent==='Rivermere'")
    page.click("#menu")
    assert not loc("#autoZoom").is_checked()
    assert "v0.1.2" in text("#build")
    assert not errors,errors
    print("Smoke checks passed")
