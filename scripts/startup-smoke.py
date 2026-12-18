"""Run against a local production preview. Only edits a temporary browser profile."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    phone = dict(viewport={"width": 393, "height": 852}, device_scale_factor=3,
                 is_mobile=True, has_touch=True)
    p = browser.new_page(**phone)
    p.set_default_timeout(12000)
    p.goto(url)
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    p.tap("#menu")
    p.tap("#new")
    p.tap("form button")
    restored = "document.querySelector('#name')?.textContent === 'Rivermere'"
    p.wait_for_function(restored)

    # An older cached document points to a bundle that no longer exists.
    p.evaluate(r"""async () => {
      const cache = await caches.open((await caches.keys()).find(k=>k.startsWith("riverward-")));
      const html = await (await cache.match('./index.html')).text();
      const stale = html.replace(/index-[\w-]+\.js/, "index-removed.js");
      if (stale === html) throw Error("Could not create stale page");
      await cache.put('./index.html', new Response(stale, {headers:{"Content-Type":"text/html"}}));
    }""")
    p.reload()
    p.wait_for_function(restored)
    p.goto(url + "Riverward.html")
    p.wait_for_function(restored)
    assert p.locator("#startup").count() == 0

    # A blocked module on first load must leave a way into the same game.
    fresh = browser.new_page(**phone)
    fresh.route("**/assets/*.js", lambda r: r.abort())
    fresh.goto(url)
    fresh.tap("#startup a", timeout=12000)
    fresh.wait_for_selector("#menu")
    assert fresh.url == url + "Riverward.html"
    print("Stale page, single-file save access and missing module recovery passed")
