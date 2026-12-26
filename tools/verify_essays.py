"""Local checks for the three static illustrated essays. See README for setup."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1] / "holding"
DAWNS = "progressive-revelation"
BIRTHS = "life-after-death"
JUSTICE = "evolving-justice"
ROUTES = {
    BIRTHS: ["worlds", "limbs", "senses", "threshold", "beyond"],
    JUSTICE: ["retaliation", "proportion", "reconciliation", "active-service"],
    DAWNS: [f"light-{n}" for n in range(1, 10)],
}
PHONE = {"width": 390, "height": 844}
LAPTOP = {"width": 1280, "height": 720}
DESKTOP = {"width": 1440, "height": 900}


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def settle(page):
    page.evaluate("() => document.fonts.ready")
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")


def visit(page, url):
    page.goto(url)
    settle(page)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), url


def check_opening(page):
    replies = page.locator(".reply")
    expect(replies).to_have_count(3)
    ending = page.locator(".reprise")
    original = ending.inner_text()
    seen = set()
    for i in range(3):
        choice = replies.nth(i)
        summary = choice.locator("summary")
        summary.press("Enter") if i == 0 else summary.click()
        settle(page)
        expect(page.locator(".reply[open]")).to_have_count(1)
        expect(choice.locator("h2")).to_be_visible()
        expect(choice.locator("a")).to_be_in_viewport()
        expect(ending).to_have_text(choice.get_attribute("data-return"))
        assert page.evaluate("scrollY < 5"), "Choice moved the top of the painting"
        seen.add(choice.locator("h2").inner_text())
        summary.press("Space") if i == 0 else summary.click()
        expect(ending).to_have_text(original)
        expect(page.locator(".reply:visible")).to_have_count(3)
    assert len(seen) == 3
    replies.last.locator("summary").click()
    replies.last.locator("a").click()
    expect(page.locator("#preface h2")).to_be_in_viewport()
    page.locator("#contents summary").click()
    expect(page.locator(".contents-list")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator(".contents-list")).to_be_hidden()
    expect(page.locator("#contents summary")).to_be_focused()
    page.locator(".revisit").click()
    expect(page.locator(".cover h1")).to_be_in_viewport()
    expect(page.locator(".reply:visible")).to_have_count(3)
    expect(page.locator(".reply[open]")).to_have_count(0)
    expect(ending).to_have_text(original)


def check_rule(page):
    page.locator("#contents summary").click()
    page.locator('#contents a[href="#rule"]').click()
    expect(page.locator("#rule-title")).to_be_in_viewport()
    expect(page.locator("#service-title")).not_to_be_in_viewport()
    page.locator('#rule a[href="#service"]').click()
    expect(page.locator("#service-title")).to_be_in_viewport()


def check_layers(page, i):
    # The moving and printed views show exactly the same layers in paint order.
    still = page.locator(f"#view-{i + 1} > use")
    visible = page.locator(".valley svg > use")
    layers = still.evaluate_all("nodes => nodes.map(n => n.getAttribute('href'))")
    assert visible.evaluate_all(
        """nodes => nodes.filter(n => getComputedStyle(n).opacity === '1')
                         .map(n => n.getAttribute('href'))"""
    ) == layers
    assert ["#isolation", "#market", "#span", "#train"][i] in layers
    assert visible.first.evaluate("n => n.getBBox().width") > 1000


def check_walk(page, route):
    ids = ROUTES[route]
    assert page.locator(".scene").evaluate_all("nodes => nodes.map(n => n.id)") == ids

    def selected(i):
        expect(page.locator(".scene.selected")).to_have_id(ids[i])
        expect(page.locator(".scene:not([inert])")).to_have_count(1)
        expect(page.locator(".steps .passed")).to_have_count(i + 1)
        expect(page.locator(".steps [aria-current]")).to_have_attribute("aria-controls", ids[i])
        expect(page.locator(".current-number")).to_have_text(f"{i + 1:02d}")
        expect(page.locator(".scene.selected h3")).to_be_visible()
        if page.viewport_size["height"] >= 720:
            expect(page.locator(".walk-bottom")).to_be_in_viewport(ratio=0.95)
        if route == DAWNS:
            name = page.locator(".steps [aria-current]").inner_text()
            assert name in page.locator(".selected .messenger").inner_text()
            assert page.locator(".day-sky canvas").evaluate("n => n.width > 300 && n.height > 100")
        if route == BIRTHS:
            expect(page.locator(".selected .medallion:visible")).to_have_count(2)
        if route == JUSTICE:
            check_layers(page, i)

    page.locator("#contents summary").click()
    page.locator('#contents a[href="#' + page.locator(".walk").get_attribute("id") + '"]').click()
    settle(page)
    selected(0)
    expect(page.locator(".previous")).to_be_disabled()
    for i in range(1, len(ids)):
        page.locator(".forward").click()
        selected(i)
        assert page.url.endswith("#" + ids[i]), page.url
    expect(page.locator(".onward")).to_be_visible()
    page.locator(".previous").click()
    selected(len(ids) - 2)
    for i in range(len(ids)):
        button = page.locator(f'.steps [aria-controls="{ids[i]}"]')
        assert button.inner_text() in button.get_attribute("aria-label")
        button.click()
        selected(i)
    page.keyboard.press("Home")
    selected(0)
    page.keyboard.press("ArrowRight")
    selected(1)
    page.keyboard.press("ArrowLeft")
    selected(0)
    page.keyboard.press("End")
    selected(len(ids) - 1)

    page.locator(".all-scenes").click()
    expect(page.locator(".scene:visible:not([inert])")).to_have_count(len(ids))
    if route == JUSTICE:
        expect(page.locator(".valley-still:visible")).to_have_count(4)
        expect(page.locator(".valley")).to_be_hidden()
    page.locator(".all-scenes").click()
    settle(page)
    selected(len(ids) - 1)
    if page.viewport_size == PHONE:
        for size in [{"width": 844, "height": 390}, PHONE]:
            page.set_viewport_size(size)
            settle(page)
            expect(page.locator(".selected")).to_have_id(ids[-1])
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Scrolling past the gallery must never select a different scene.
    page.locator(".steps button").nth(2).click()
    page.reload()
    settle(page)
    selected(2)
    page.mouse.wheel(0, 1500)
    settle(page)
    assert page.url.endswith("#" + ids[2])
    expect(page.locator(".scene.selected")).to_have_id(ids[2])
    # A pasted deep link starts at the scene even if the author scrolled away.
    permalink = page.url
    page.goto("about:blank")
    visit(page, permalink)
    selected(2)
    if route == DAWNS:
        page.locator(".steps button").last.click()
        page.locator(".onward").click()
        expect(page.locator("#compare[open]")).to_be_visible()
        for group in ["kindness", "differences"]:
            page.locator(f'button[aria-controls="{group}"]').click()
            expect(page.locator("tbody:visible")).to_have_count(1)
            expect(page.locator(f"#{group} th[scope=row]")).to_have_count(9)
            assert page.url.endswith("#" + group)
        page.locator('#differences [href="#light-8"]').click()
        selected(7)
    elif route == BIRTHS:
        page.locator(".steps button").last.click()
        check_note(page, 4)
        selected(4)
        check_kingdoms(page)
    else:
        check_note(page, 4)
        selected(2)


def check_note(page, n):
    page.locator(f"#cite-{n}").click()
    expect(page.locator(f"#note-{n}")).to_be_in_viewport()
    page.locator(f"#note-{n} .back").click()
    expect(page.locator(f"#cite-{n}")).to_be_in_viewport()


def check_kingdoms(page):
    page.locator(".realm-link").click()
    expect(page.locator("#nasut[open] summary")).to_be_in_viewport()
    page.locator('#nasut a[href="#human"]').click()
    expect(page.locator("#human[open] summary")).to_be_in_viewport()
    expect(page.locator('.pins button[aria-controls="human"]')).to_have_attribute("aria-pressed", "true")
    for realm in ["hahut", "lahut", "jabarut", "malakut", "nasut"]:
        entry = page.locator("#" + realm)
        if not entry.evaluate("e => e.open"):
            entry.locator("summary").click()
        expect(page.locator(".realms details[open]")).to_have_count(1)
        expect(page.locator(".inscription")).to_have_text(entry.locator("small").inner_text())
        expect(entry.locator("dl")).to_be_visible()
    page.locator(".hillside").click()
    expect(page.locator("#earth-title")).to_be_in_viewport()


def check_plain(browser, base):
    page = browser.new_page(viewport=PHONE, java_script_enabled=False)
    for route, ids in ROUTES.items():
        page.goto(f"{base}/{route}/")
        expect(page.locator(".scene:visible")).to_have_count(len(ids))
        page.locator(".reply summary").first.click()
        expect(page.locator(".follow-up:visible")).to_have_count(1)
        page.locator(".bibliography summary").click()
        expect(page.locator("#note-1")).to_be_visible()
        if route == JUSTICE:
            assert page.locator(".valley-still use").evaluate_all(
                "nodes => nodes.every(n => n.getBBox().width > 1000)"
            )
            expect(page.locator(".reading:visible")).to_have_count(2)
        elif route == BIRTHS:
            page.locator("#cosmology > summary").click()
            page.locator("#nasut summary").click()
            expect(page.locator("#nasut .meaning")).to_be_visible()
        else:
            page.locator("#compare summary").click()
            expect(page.locator("tbody:visible")).to_have_count(2)
    page.close()


def check_essays(browser, base):
    issues = []
    for size in [PHONE, LAPTOP, DESKTOP]:
        page = browser.new_page(viewport=size, reduced_motion="reduce")
        page.set_default_timeout(4500)
        page.on("pageerror", lambda error: issues.append(str(error)))
        page.on("response", lambda r: issues.append(r.url) if r.status >= 400 else None)
        for route in ROUTES:
            url = f"{base}/{route}/"
            print(browser.browser_type.name, size["width"], route, flush=True)
            visit(page, url)
            assert page.locator('a[href^="#"]').evaluate_all(
                "links => links.every(a => document.getElementById(a.hash.slice(1)))"
            )
            assert page.locator("[id]").evaluate_all(
                "nodes => new Set(nodes.map(n => n.id)).size === nodes.length"
            )
            check_opening(page)
            if route == JUSTICE:
                check_rule(page)
                expect(page.locator(".spark")).to_have_count(77)
                expect(page.locator(".reading:visible")).to_have_count(2)
            check_walk(page, route)
            visit(page, url + "#note-1")
            page.locator("#note-1 .back").click()
            expect(page.locator("#cite-1")).to_be_in_viewport()
            if size == LAPTOP:
                total = {BIRTHS: 19, JUSTICE: 10, DAWNS: 13}[route]
                expect(page.locator(".bibliography li")).to_have_count(total)
                for n in range(1, total + 1):
                    # Start at each note, including those in collapsed studies.
                    visit(page, url + f"#note-{n}")
                    page.locator(f"#note-{n} .back").click()
                    expect(page.locator(f"#cite-{n}")).to_be_in_viewport()
                    check_note(page, n)
            else:
                check_note(page, 1)
            if route == DAWNS:
                visit(page, url + "#kindness")
                expect(page.locator("#kindness")).to_be_visible()
                expect(page.locator("#differences")).to_be_hidden()
            if route == BIRTHS:
                visit(page, url + "#nasut")
                expect(page.locator("#nasut[open] summary")).to_be_in_viewport()
            assert not issues, issues
        page.close()
    check_plain(browser, base)
    print(browser.browser_type.name, "passed", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser", choices=["chromium", "webkit", "both"], default="chromium")
    args = parser.parse_args()
    handler = partial(StaticFiles, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            engines = [playwright.chromium, playwright.webkit] if args.browser == "both" else [
                getattr(playwright, args.browser)
            ]
            for engine in engines:
                browser = engine.launch()
                try:
                    check_essays(browser, f"http://127.0.0.1:{server.server_port}")
                finally:
                    browser.close()
        finally:
            server.shutdown()
