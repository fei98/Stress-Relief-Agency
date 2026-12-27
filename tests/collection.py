"""Upgrade an isolated v0.3 player and finish each new order at its minimum."""
import argparse
import json
import sys
from copy import deepcopy
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.dont_write_bytecode = True
from replay_rain_ice import rain_min, ice_min
from replay_soap_wax import soap_min, wax_min, soap, wax
from replay_yarn_clay import yarn_min, clay_min

ROOT = Path(__file__).resolve().parents[1]
URL = "https://collection.invalid/index.html"
KEY = "sra.logbook.v3"


def profile():
    """An existing v4 workshop slot with all three originals and a partial fourth parcel."""
    entries = {str(n): {"done": True, "plays": n, "lastTime": n * 45.25, "stars": [True] * 5}
               for n in (1, 2, 3)}
    entries["2"]["art"] = {
        "served": True, "ink": 1, "rim": [18, 17, 21] * 20,
        "art": [{"ink": n, "points": [[x, 360 + n * 23, 10] for x in (340, 351, 362)]} for n in (0, 1)]}
    entries["2"]["work"] = {
        "jam": {"style": 0, "ink": 2, "closed": 7, "fill": [[47, 5, 10]] * 6},
        "jelly": {"style": 1, "loose": [7, 15, 31], "plates": [1, 0, 2]}}
    entries["3"]["art"] = {
        "card": 1, "mask": [7, 7], "rounds": [1, 1], "tries": [3, 3], "pan": 316, "delivered": True}
    entries["3"]["work"] = {
        "contacts": {"polish": 3, "thread": 100, "checked": 3}, "buttons": {"phase": [5, 5]}}
    stock = [None] * 6
    for i, count in ((0, 5), (2, 4), (5, 5)):
        stock[i] = {"v": 3, "crate": i, "variation": 0, "cleared": True, "strokes": count,
                    "tapes": [[1, 1] for _ in range(count)]}
    stock[1] = {"v": 3, "crate": 1, "variation": 0, "cleared": False, "strokes": 1,
                "tapes": [[0, 0], [.3, .34], [0, 0]]}
    return {"v": 4, "keys": ["unpack", "lemon-tart", "handheld"], "last": 3, "chapter": 0,
            "sound": False, "stock": stock, "entries": entries, "drafts": {}, "sync": None,
            "generation": "1234abcd1234abcd", "savedAt": 1798000000000,
            "profile": {"name": "海风小铺", "avatar": 3, "id": "0123456789abcdef"}}


class Replay:
    def __init__(self, page, opts, book):
        self.page, self.opts, self.book = page, opts, book
        self.peer = page.context.new_cdp_session(page)
        self.errors = []
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.set_default_timeout(15000)

    def saved(self):
        return self.page.evaluate("k=>JSON.parse(localStorage.getItem(k))", KEY)

    def draft(self, n):
        return self.saved()["drafts"].get(str(n))

    def shot(self, name):
        if self.opts.output:
            self.opts.output.mkdir(parents=True, exist_ok=True)
            self.page.screenshot(path=str(self.opts.output / (name + ".png")), scale="css")

    def wait(self, predicate, arg=None, ms=15000):
        self.page.wait_for_function(predicate, arg=arg, timeout=ms)

    def click(self, selector):
        self.page.locator(selector).click()

    def tap(self, x, y):
        self.trail([(x, y)])

    def drag(self, a, b):
        self.trail([a, b])

    def trail(self, points, steps=8):
        box = self.page.locator("#board").bounding_box()
        path = [points[0]]
        for a, b in zip(points, points[1:]):
            for k in range(1, steps + 1):
                path.append([u + (v - u) * k / steps for u, v in zip(a, b)])
        for k, (u, v) in enumerate(path):
            finger = {"x": box["x"] + u * box["width"] / 720, "y": box["y"] + v * box["height"] / 810,
                      "radiusX": 4, "radiusY": 4, "id": 0}
            if self.opts.point:
                self.page.mouse.move(finger["x"], finger["y"])
                if not k:
                    self.page.mouse.down()
            else:
                self.peer.send("Input.dispatchTouchEvent", {"type": "touchMove" if k else "touchStart",
                                                           "touchPoints": [finger]})
        if self.opts.point:
            self.page.mouse.up()
        else:
            self.peer.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        self.page.wait_for_timeout(50)

    def gates(self, done, album=False):
        assert len(self.saved()["entries"]) == done
        self.click("#album" if album else "#all")
        disabled = self.page.locator(".shelf [data-order]").evaluate_all("a=>a.map(b=>b.disabled)")
        assert disabled == [n > done + 1 for n in range(1, len(self.book) + 1)], (done, disabled)
        if done + 2 <= len(self.book):
            self.page.locator(f'.shelf [data-order="{done + 2}"]').dispatch_event("click")
            assert self.page.locator(".shelf").is_visible()
        self.click("#sheet .dHead [data-action=close]")

    def open(self, n, action="start"):
        self.click("#all")
        self.click(f'#sheet [data-order="{n}"]')
        if str(n) not in self.saved()["entries"]:
            assert not self.page.locator("#sheet [data-action=extend]").count()
        self.click(f"#sheet [data-action={action}]")
        self.page.locator("#board").wait_for()
        assert self.draft(n)["k"] == 0
        assert self.page.locator("#levelName").inner_text() == self.book[n - 1]["name"]

    def check_count(self, n, count):
        expected = self.book[n - 1]["batch"]
        assert self.page.locator("#batchSlots i").count() == expected["total"]
        assert self.page.locator("#batchSlots .full").count() == count, (n, self.draft(n)["s"])
        assert self.page.locator("#deliver").is_visible() == (count >= expected["need"])

    def submit(self, n):
        art = self.draft(n)["s"]
        self.click("#deliver")
        self.page.locator("#sheet [data-action=home]").wait_for()
        assert not self.draft(n)
        entry = self.saved()["entries"][str(n)]
        assert entry["done"] and entry["art"] == art
        assert self.page.locator(f'#sheet canvas[data-art="{n}"]').is_visible()
        assert self.page.locator("#sheet [data-action=next]").count() == int(n < len(self.book))
        return entry

    def complete(self, n, route):
        self.gates(n - 1)
        self.open(n)
        self.check_count(n, 0)
        self.page.locator("#deliver").evaluate("b=>b.click()")
        assert not self.draft(n)["solved"]
        route(self)
        batch = self.book[n - 1]["batch"]
        self.check_count(n, batch["need"])
        ready = self.draft(n)["s"]
        assert len(json.dumps(ready, ensure_ascii=False).encode()) <= 45 * 1024
        assert not self.draft(n)["solved"]
        # Meeting the quota does not deliver, even after leaving and restarting.
        self.click("#back")
        self.page.reload()
        self.gates(n - 1)
        self.open(n)
        assert self.draft(n)["s"] == ready
        self.check_count(n, batch["need"])
        first = self.submit(n)
        assert first["plays"] == 1 and self.page.locator("#sheet [data-action=more]").count() == 1
        self.shot(f"partial-{n:02}")
        if n in (5, 8):
            if n == 5:
                self.click("#sheet [data-action=more]")
            else:
                self.click("#sheet [data-action=home]")
                self.gates(n)
                self.open(n, "extend")
            assert self.draft(n)["s"] == first["art"]
            self.check_count(n, batch["need"])
            (soap if n == 5 else wax)(self)
            self.check_count(n, batch["total"])
            repeated = self.submit(n)
            assert repeated["plays"] == 2
            assert repeated["art"]["jobs"][:2] == first["art"]["jobs"][:2]
            assert all(not a or b for a, b in zip(first["stars"], repeated["stars"]))
            assert not self.page.locator("#sheet [data-action=more]").count()
        self.click("#sheet [data-action=home]")
        self.gates(n)
        assert not self.errors, self.errors
        print(f"PASS {n:02} manual delivery of {batch['need']}/{batch['total']}, resume, artwork and unlock", flush=True)

    def files(self):
        self.click("#profile")
        self.click("[data-center=files]")

    def export(self):
        self.files()
        with self.page.expect_download() as event:
            self.click("[data-center=export]")
        download = event.value
        raw = download.path().read_bytes()
        download.delete()
        self.click("[data-center=profile]")
        self.click("#sheet .dHead [data-action=close]")
        return json.loads(raw)

    def choose(self, packet):
        with self.page.expect_file_chooser() as chooser:
            self.click("[data-center=import]")
        chooser.value.set_files({"name": "workshop.json", "mimeType": "application/json",
                                 "buffer": json.dumps(packet).encode()})

    def restore(self, prior):
        final = self.saved()
        full = self.export()
        assert full["progress"]["entries"] == final["entries"]
        malformed = deepcopy(full)
        del malformed["progress"]["entries"]["4"]
        self.files()
        self.choose(malformed)
        self.wait("()=>document.querySelector('#fileStatus').textContent.includes('保留')")
        assert not self.page.locator("[data-center=apply]").count()
        assert self.saved() == final
        self.choose(prior)
        self.page.locator("[data-center=apply]").wait_for()
        assert self.saved() == final
        self.click("[data-center=apply]")
        assert self.saved()["entries"] == prior["progress"]["entries"]
        self.page.reload()
        self.gates(len(prior["progress"]["entries"]))
        self.files()
        self.click("[data-center=rollback]")
        self.click("[data-center=apply]")
        self.page.reload()
        for key in ("entries", "drafts", "stock", "profile", "keys", "sound"):
            assert self.saved()[key] == final[key], key
        self.gates(self.opts.through, True)
        print("PASS exported file, gap rejection, prior save restore, rollback and album")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    parser.add_argument("--through", type=int, default=10, choices=range(4, 11))
    parser.add_argument("--point", action="store_true")
    parser.add_argument("--width", type=int, default=393)
    parser.add_argument("--height", type=int, default=844)
    opts = parser.parse_args()
    routes = [rain_min, soap_min, ice_min, yarn_min, wax_min, clay_min]
    if opts.through >= 10:
        from replay_glass import glass_min
        routes.append(glass_min)
    html = (ROOT / "index.html").read_text(encoding="utf8")
    catalog, _ = json.JSONDecoder().raw_decode(html.split("\nconst BOOK=", 1)[1])
    book = catalog["levels"]
    assert len(book) >= 10, "Rebuild the ten-order game before running this replay"
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=p.chromium.executable_path)
        page = browser.new_page(viewport={"width": opts.width, "height": opts.height}, has_touch=not opts.point,
                                is_mobile=not opts.point, reduced_motion="reduce", accept_downloads=True)
        replay = Replay(page, opts, book)
        page.route("**/*", lambda r: r.fulfill(content_type="text/html", body=html.encode())
                   if r.request.url == URL else r.abort())
        old = profile()
        page.add_init_script("if(window===window.top && !localStorage.getItem('" + KEY + "'))"
                             "localStorage.setItem('" + KEY + "', " + json.dumps(json.dumps(old)) + ");")
        n = 3
        try:
            page.goto(URL)
            assert replay.saved()["keys"] == [level["key"] for level in book]
            for field in ("entries", "profile", "stock", "sound", "generation"):
                assert replay.saved()[field] == old[field], field
            assert page.locator('#orders [data-order="4"]').is_visible()
            assert "04" in page.locator("#resume").inner_text()
            replay.gates(3, True)
            print("PASS v0.3 profile, prior artwork, id, inventory, stars and first new order", flush=True)
            prior = replay.export()
            for n in range(4, opts.through + 1):
                replay.complete(n, routes[n - 4])
                if n == 5 and opts.through > 5:
                    prior = replay.export()
            final = replay.saved()
            assert all(final["entries"][k] == v for k, v in old["entries"].items())
            assert final["stock"] == old["stock"]
            assert int(page.locator("#starCount").inner_text()) == sum(sum(e["stars"]) for e in final["entries"].values())
            replay.restore(prior)
            assert not replay.errors, replay.errors
        except Exception:
            replay.shot(f"failure-{n:02}")
            print("FAILED order", n, replay.errors, page.locator("body").inner_text()[:450], flush=True)
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
