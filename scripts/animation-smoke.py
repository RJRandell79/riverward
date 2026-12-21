"""Run against a clean production preview using Python Playwright."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=3,
                            is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "animation.html")
    page.wait_for_selector("#play")
    assert page.evaluate("indexedDB.databases().then(d => d.length)") == 0
    assert page.inner_text("#play") == "Play"
    assert page.input_value("#motion") == "Reduced"
    page.select_option("#motion", "Full")
    page.tap("#play")
    overlay = page.locator("#stage canvas").last
    def pixels():
        return overlay.evaluate("c=>c.toDataURL()")
    moving = pixels()
    page.wait_for_timeout(250)
    assert moving != pixels()
    page.tap("#play")
    frozen = pixels()
    page.wait_for_timeout(250)
    assert frozen == pixels()
    page.select_option("#speed", "4")
    page.tap("#grid")
    for scene in ["road", "coal", "water", "plant"]:
        page.select_option("#scene", scene)
        for scale in ["10", "19", "26", "64", "80"]:
            page.select_option("#scale", scale)
            assert overlay.evaluate("c=>c.width") == int(scale)*7*3
            assert page.evaluate("document.body.scrollWidth<=innerWidth")
    both = pixels()
    page.tap("#steam")
    chimney = pixels()
    page.tap("#smoke")
    empty = pixels()
    assert "0 visible" in page.inner_text("#stats")
    page.tap("#steam")
    assert len({both, chimney, empty, pixels()}) == 4
    page.tap("#smoke")
    assert pixels() == both
    page.tap("#play")
    page.wait_for_timeout(350)
    assert pixels() != both
    page.select_option("#motion", "Off")
    assert pixels() == empty
    assert page.is_disabled("#play")
    assert "0 visible" in page.inner_text("#stats")
    assert page.evaluate("localStorage.length") == 0
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.tap("#menu")
    assert page.input_value("#motion") == "Reduced"
    page.select_option("#motion", "Off")
    page.context.set_offline(True)
    page.goto(url + "animation.html")
    page.wait_for_selector("#play")
    assert page.input_value("#motion") == "Reduced"
    page.tap("a[href*=coal]")
    page.wait_for_selector("#steam")
    assert page.input_value("#scene") == "plant"
    assert page.inner_text("#play") == "Play"
    page.tap(".fleet-link")
    page.wait_for_selector("#district")
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    assert page.locator("#catalogue").bounding_box()["width"] <= 390
    for scale in ["10", "19", "26", "64", "80"]:
        page.select_option("#scale", scale)
        assert page.locator("#curve").evaluate("c=>c.width") == 7*3*int(scale)
    def district():
        return page.locator("#district").evaluate("c=>c.toDataURL()")
    queued = district()
    page.tap("#queue")
    assert queued != district()
    page.goto(url)
    page.tap("#menu")
    assert page.input_value("#motion") == "Off"
    page.context.set_offline(False)
    page.goto(url + "Riverward.html?animation")
    page.wait_for_selector("#play")
    page.tap("a[href*=coal]")
    page.wait_for_selector("#steam")
    assert page.input_value("#scene") == "plant"
    assert page.inner_text("#play") == "Play"
    page.tap(".fleet-link")
    page.wait_for_selector("#district")
    assert district() == queued
    assert not errors, errors
    print("Animation gallery, motion, storage isolation, offline and portable checks passed")
