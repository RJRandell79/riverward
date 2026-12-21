"""Exercise the isolated water study in a production preview and portable page."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=2,
                         has_touch=True, is_mobile=True, reduced_motion="reduce")
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.set_default_timeout(8000)
    p.goto(url + "?animation&water")
    p.wait_for_selector("#shore")
    assert p.input_value("#motion") == "Reduced"
    assert p.inner_text("#play") == "Play"
    base, overlay = p.locator("#stage canvas").all()

    def snapshot(layer):
        return layer.evaluate("c=>c.toDataURL()")

    original = snapshot(base)
    p.select_option("#motion", "Full")
    shapes = set()
    for shape in ["bend", "channel", "lake", "open", "island"]:
        p.select_option("#shore", shape)
        fixed = snapshot(base)
        shapes.add(fixed)
        first = snapshot(overlay)
        p.tap("#play")
        p.wait_for_function("old=>document.querySelector('#stage canvas:last-child').toDataURL()!==old", arg=first)
        p.tap("#play")
        frozen = snapshot(overlay)
        p.wait_for_timeout(200)
        assert snapshot(overlay) == frozen and snapshot(base) == fixed
        assert p.evaluate("document.body.scrollWidth<=innerWidth")
    assert len(shapes) == 5
    p.select_option("#motion", "Off")
    assert "0 visible" in p.inner_text("#stats")
    assert overlay.evaluate("c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)")
    assert p.evaluate("localStorage.length") == 0
    p.goto(url)
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    p.context.set_offline(True)
    p.goto(url + "?animation&water")
    p.wait_for_selector("#shore")
    assert snapshot(base) == original
    p.goto(Path("dist/Riverward.html").resolve().as_uri() + "?animation&water")
    p.wait_for_selector("#shore")
    assert snapshot(base) == original
    assert not errors, errors
    print("Five animated water scenes, static banks, pause, Off, offline and portable passed")
