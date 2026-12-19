"""Browser checks for the three illustrated essays. See README for setup."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1] / "holding"
DAWNS = "progressive-revelation"
BIRTHS = "life-after-death"
JUSTICE = "evolving-justice"
PHONE = {"width": 390, "height": 844}
DESKTOP = {"width": 1440, "height": 900}


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def settle(page):
    page.evaluate("() => document.fonts.ready")
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")


def check_walk(page, route):
    ids = page.locator(".scene").evaluate_all("nodes => nodes.map(n => n.id)")
    assert len(ids) == (9 if route == DAWNS else 11)

    def selected(i):
        expect(page.locator(".scene.selected")).to_have_id(ids[i])
        expect(page.locator(".scene:not([inert])")).to_have_count(1)
        expect(page.locator(".steps .passed")).to_have_count(i + 1)
        expect(page.locator(".steps [aria-current]")).to_have_attribute("aria-controls", ids[i])
        expect(page.locator(".current-number")).to_have_text(f"{i + 1:02d}")
        expect(page.locator(".walk-bottom")).to_be_in_viewport(ratio=0.95)
        if route == DAWNS:
            expect(page.locator(".steps small:visible")).to_have_count(i + 1)

    page.locator(".walk").evaluate("e => e.scrollIntoView()")
    settle(page)
    top = page.evaluate("scrollY")
    travel = page.locator(".walk").evaluate("e => parseFloat(e.style.getPropertyValue('--travel'))")
    for i in range(len(ids)):
        page.evaluate("y => scrollTo(0, y)", top + travel * i / (len(ids) - 1))
        selected(i)
    expect(page.locator(".forward")).to_be_disabled()
    page.locator(".steps button").nth(4).click()
    page.keyboard.press("ArrowRight")
    selected(5)
    page.locator(".all-scenes").click()
    expect(page.locator(".scene:visible:not([inert])")).to_have_count(len(ids))
    page.locator(".all-scenes").click()
    selected(5)
    if page.viewport_size == PHONE:
        for size in [{"width": 844, "height": 390}, PHONE]:
            page.set_viewport_size(size)
            settle(page)
            selected(5)
    # A quick swipe through the end and back must leave a usable deep link.
    page.evaluate("y => scrollTo(0, y)", top + travel + 120)
    settle(page)
    page.evaluate("y => scrollTo(0, y)", top + travel * 3 / (len(ids) - 1))
    selected(3)
    assert page.url.endswith("#" + ids[3]), page.url
    page.reload()
    settle(page)
    selected(3)
    if route == DAWNS:
        page.locator(".walk-tools a").click()
        for group in ["kindness", "differences"]:
            page.locator(f'button[aria-controls="{group}"]').click()
            expect(page.locator("tbody:visible")).to_have_count(1)
            expect(page.locator(f"#{group} th[scope=row]")).to_have_count(9)
        page.locator('#differences [href="#light-8"]').click()
        selected(7)
    else:
        page.locator(".steps button").last.click()
        page.locator("#cite-4").click()
        expect(page.locator("#note-4")).to_be_in_viewport()
        page.locator("#note-4 .back").click()
        selected(len(ids) - 1)


def check_essays(browser, base):
    issues = []
    for size in [PHONE, DESKTOP]:
        page = browser.new_page(viewport=size, reduced_motion="reduce")
        page.on("pageerror", lambda error: issues.append(str(error)))
        page.on("response", lambda r: issues.append(r.url) if r.status >= 400 else None)
        for route in [DAWNS, BIRTHS, JUSTICE]:
            page.goto(f"{base}/{route}/")
            settle(page)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator('a[href^="#"]').evaluate_all(
                "links => links.every(a => document.getElementById(a.hash.slice(1)))"
            )
            if route == JUSTICE:
                expect(page.locator(".spark")).to_have_count(77)
                page.locator('button[aria-controls="forgiveness"]').click()
                expect(page.locator("#forgiveness")).to_be_visible()
            else:
                check_walk(page, route)
            page.locator("#cite-1").click()
            expect(page.locator("#note-1")).to_be_in_viewport()
            page.locator("#note-1 .back").click()
            expect(page.locator("#cite-1")).to_be_in_viewport()
            print(route, size["width"], "passed")
        page.close()
    assert not issues, issues


if __name__ == "__main__":
    handler = partial(StaticFiles, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch()
        try:
            check_essays(browser, f"http://127.0.0.1:{server.server_port}")
        finally:
            browser.close()
            server.shutdown()
