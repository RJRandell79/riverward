"""Check the isolated review on a local preview after npm run portable."""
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
    page.set_default_timeout(5000)
    page.goto(url+"terrain.html")
    page.wait_for_selector("figure")
    assert "Landscape loaded" in page.inner_text("[role=status]")
    assert page.locator("#menu").count() == 0
    scene = page.locator("figure").filter(has_text="River valley").locator("canvas")
    pixels = lambda: scene.evaluate("c=>c.toDataURL()")
    for z in [19,64,80,26]:
        page.select_option("#terrain-scale",str(z))
        assert scene.evaluate("c=>c.width") == 12*z*2
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    reference = pixels()
    page.tap("#terrain-grid")
    assert pixels() != reference
    page.tap("#terrain-labels")
    assert not page.locator("figcaption").first.is_visible()
    page.goto(Path("dist/Riverward.html").resolve().as_uri()+"?terrain")
    page.wait_for_selector("figure")
    assert pixels() == reference
    assert not errors, errors
    print("Water gallery controls, mobile scales and standalone pixels passed")
