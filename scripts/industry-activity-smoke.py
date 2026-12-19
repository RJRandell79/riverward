"""Run against a local production preview with Python Playwright."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport=dict(width=320, height=660), has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.goto(url + "?animation&industry")
    page.wait_for_selector("#family")
    assert page.inner_text("#play") == "Play"
    assert page.input_value("#motion") == "Reduced"
    base, overlay = page.locator("#stage canvas").all()
    def pixels(canvas):
        return canvas.evaluate("c=>c.toDataURL()")
    page.select_option("#motion", "Full")
    masters = set()
    for family in range(6):
        page.select_option("#family", str(family))
        for stage in range(1, 4):
            page.select_option("#level", str(stage))
            for variant in range(2):
                page.select_option("#variant", str(variant))
                masters.add(pixels(base))
                assert page.evaluate("document.body.scrollWidth<=innerWidth")
        page.tap("#play")
        still = pixels(base)
        frame = pixels(overlay)
        page.wait_for_function("old=>document.querySelector('#stage canvas:last-child').toDataURL()!==old", arg=frame)
        page.tap("#play")
        frozen = pixels(overlay)
        page.wait_for_timeout(160)
        assert pixels(overlay) == frozen and pixels(base) == still
    assert len(masters) == 36
    for scale in ["10", "19", "26", "64", "80"]:
        page.select_option("#scale", scale)
        assert overlay.evaluate("c=>c.width") == 7*int(scale)
    page.select_option("#motion", "Off")
    assert "0 visible" in page.inner_text("#stats")
    assert page.evaluate("localStorage.length") == 0
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.context.set_offline(True)
    page.goto(url + "?animation&industry")
    page.wait_for_selector("#family")
    reference = pixels(base)
    page.context.set_offline(False)
    page.goto(url + "Riverward.html?animation&industry")
    page.wait_for_selector("#family")
    assert reference == pixels(base)
    assert not errors, errors
    print("36 industrial masters, six moving families, pause, scales, offline and portable passed")
