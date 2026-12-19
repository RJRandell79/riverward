"""Traffic gallery checks against a local production preview."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=3,
                            has_touch=True, is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url + "?animation")
    page.tap("a[href*=traffic]")
    page.wait_for_selector("#traffic")
    assert page.inner_text("#play") == "Play"
    assert page.input_value("#motion") == "Reduced"
    assert page.evaluate("indexedDB.databases().then(d => d.length)") == 0
    canvas = page.locator("#stage canvas")
    def pixels(layer):
        return layer.evaluate("c=>c.toDataURL()")
    initial = pixels(canvas.last)
    page.tap("#play")
    page.wait_for_timeout(500)
    assert initial != pixels(canvas.last)
    page.tap("#play")
    paused = pixels(canvas.last)
    page.wait_for_timeout(350)
    assert paused == pixels(canvas.last)
    page.select_option("#motion", "Full")
    page.select_option("#speed", "4")
    page.select_option("#density", "1")
    page.select_option("#density", "3")
    page.tap("#play")
    before = pixels(canvas.first)
    page.tap("#closure")
    assert before != pixels(canvas.first)
    page.tap("#closure")
    assert before == pixels(canvas.first)
    for z in (10, 19, 26, 32, 48, 64, 80):
        page.select_option("#scale", str(z))
        assert canvas.last.evaluate("c=>c.width") == 11*z*3
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.select_option("#motion", "Off")
    assert page.is_disabled("#play")
    assert page.inner_text("#stats").startswith("0 vehicles")
    assert page.evaluate("localStorage.length") == 0
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.context.set_offline(True)
    page.goto(url + "?animation&traffic")
    page.wait_for_selector("#traffic")
    assert initial == pixels(canvas.last)
    page.context.set_offline(False)
    page.goto(url + "Riverward.html?animation&traffic")
    page.wait_for_selector("#traffic")
    assert initial == pixels(canvas.last)
    page.goto(url + "?animation&traffic&closed")
    page.wait_for_selector("#traffic")
    assert page.is_checked("#closure") and page.input_value("#scale") == "80"
    page.tap("#play")
    page.wait_for_timeout(500)
    page.tap("#closure")
    assert not page.is_checked("#closure")
    assert not errors, errors
    print("Traffic controls, road edits, offline and portable checks passed")
