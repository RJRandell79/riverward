"""Add Stresswick using the touch menu in isolated production preview contexts."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for portable in [False, True]:
        ctx = browser.new_context(viewport=dict(width=390, height=844),
                                  has_touch=True, is_mobile=True)
        p = ctx.new_page()
        p.set_default_timeout(8000)
        errors = []
        p.on("pageerror", lambda error: errors.append(str(error)))
        if portable:
            ctx.set_offline(True)
            p.add_init_script("Object.defineProperty(window,'indexedDB',{value:undefined})")
        p.goto(Path("dist/Riverward.html").resolve().as_uri() if portable else url)
        p.tap("#menu")
        p.tap("#new")
        p.tap("form button")
        p.tap("#menu")
        def row(n):
            return p.locator("#slots section").nth(n)
        def save(n):
            row(n).get_by_text("Save", exact=True).tap()
            p.wait_for_function("n=>document.querySelector('#saved').textContent.endsWith('slot '+n)",arg=n)
        if not portable:
            # Another tab fills the offered slot after the menu is drawn.
            second = ctx.new_page()
            second.goto(url)
            second.tap("#menu")
            second.tap("#slots section:nth-child(2) button")
            second.wait_for_selector("#saved:not(:empty)")
            second.close()
            p.tap("#stress")
            p.wait_for_function("document.querySelector('#stress').textContent.endsWith('slot 2')")
            assert "Rivermere" in row(1).inner_text()
        else:
            save(1)
        save(3)
        assert p.inner_text("#stress") == "Add Stresswick to slot 2"
        before = [row(n).inner_text() for n in [0,1,3]]
        p.tap("#stress")
        row(2).get_by_text("Load").wait_for()
        assert p.is_disabled("#stress")
        assert p.inner_text("#name") == "Rivermere"
        assert before == [row(n).inner_text() for n in [0,1,3]]
        assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
        p.reload()
        p.wait_for_function("document.querySelector('#name')?.textContent==='Rivermere'")
        p.tap("#menu")
        p.once("dialog", lambda d: d.dismiss())
        row(2).get_by_text("Load").tap()
        assert p.inner_text("#name") == "Rivermere"
        p.once("dialog", lambda d: d.accept())
        row(2).get_by_text("Load").tap()
        assert p.inner_text("#name") == "Stresswick"
        assert p.inner_text("#pop") == "12,000"
        p.tap("#pause")
        p.wait_for_selector("#activity")
        p.wait_for_function("document.querySelector('#date').textContent!=='Jan 2000'")
        p.tap("#pause")
        p.tap("#menu")
        row(1).get_by_text("Load").tap()
        p.tap("#menu")
        p.once("dialog", lambda d: d.accept())
        save(2)
        assert p.is_disabled("#stress") and p.inner_text("#stress") == "No empty slots"
        assert not errors, errors
        ctx.close()
    print("Stresswick slot selection, persistence, cancel, play, restore, full slots and portable fallback passed")
