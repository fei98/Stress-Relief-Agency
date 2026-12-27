"""Exercise a fourth commission in memory against the packaged game and an isolated save."""
import json
from copy import deepcopy
from pathlib import Path

from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf8")
ORIGIN = "https://workshop-test.invalid/"
KEY = "sra.logbook.v3"
TITLE = "织一条彩带"

# Independent test-only mechanic. A direct pass weaves a plain band. A detour
# through the dye above the loom changes its color and awards a souvenir.
PROBE = r"""
BOOK.chapters.push('染坊的来信');
BOOK.levels.push({
  id:4,key:'probe-shuttle',chapter:1,name:'织一条彩带',focus:'穿梭染色',icon:'花',
  tag:'送梭 · 染线',insight:'绕经染缸可以给丝线染色。',ask:'帮我织一条彩带。',reply:'彩带织好了。',
  steps:['probeloom'],actions:['织带'],
  goals:[
    {label:'一笔织完',step:0,moves:1}, {label:'两笔以内',step:0,moves:2},
    {label:'向右送梭',step:0,errors:0}, {label:'经染缸染色',step:0,chain:1},
    {label:'独立织带',unassisted:true}
  ],
  souvenir:{goal:3,name:'染色梭子',icon:'花',note:'丝线染上了花的颜色。'}
});
GAMES.probeloom={
  init:()=>({x:120,dyed:false}),
  guide:()=>['拖动梭子向右织带','经过染缸可以染色','注意上方的染缸','按住梭子经过染缸，再到右侧。'],
  validate(s,solved){
    if(!Number.isInteger(s.x)||s.x<120||s.x>600||typeof s.dyed!=='boolean'||solved!==(s.x===600))
      throw new Error('Invalid loom state');
    return {x:s.x,dyed:s.dyed};
  },
  draw(g,s,q){
    dot(g,360,245,75,CORAL);
    poly(g,[[120,405],[600,405]],INK,8);
    const at=q?.pos||[s.x,405];
    poly(g,[[120,405],at],q?.dyed||s.dyed?CORAL:GOLD,24);
    dot(g,...at,49,INK);
  },
  down(s,p){return dist(p,[s.x,405])<56?{dyed:s.dyed}:null},
  move(s,q,p){if(dist(p,[360,245])<75)q.dyed=true},
  up(s,q,p){
    const success=p[0]>s.x&&Math.abs(p[1]-405)<70;
    moveCount(success,success,q.dyed?1:0);
    if(!success)return;
    s.x=Math.min(600,Math.round(p[0]));s.dyed=q.dyed;
    if(s.x===600)solve();
  }
};
"""


def editions():
    # Use the real bundle. Keep this transition test runnable after future appends.
    prefix, marker, body = HTML.partition("\nconst BOOK=")
    assert marker and HTML.count(marker) == 1
    catalog, size = json.JSONDecoder().raw_decode(body)
    assert [v["key"] for v in catalog["levels"][:3]] == ["unpack", "lemon-tart", "handheld"]
    base = HTML
    if len(catalog["levels"]) > 3:
        catalog["levels"] = catalog["levels"][:3]
        catalog["chapters"] = catalog["chapters"][:1]
        base = prefix + marker + json.dumps(catalog, ensure_ascii=False) + body[size:]
    before = "\nconst Campaign ="
    after = "\nconst SaveCheck ="
    assert base.count(before) == base.count(after) == 1

    def extend(probe):
        return base.replace(before, probe + before).replace(after, "\nCampaign.checkBook(BOOK,GAMES);" + after)

    return {"three": base, "four": extend(PROBE), "blank": "<!doctype html><title>Fixture</title>",
            "same": extend(PROBE + "\nBOOK.chapters.pop();BOOK.levels[3].chapter=0;")}


def state(page):
    return page.evaluate("key=>JSON.parse(localStorage.getItem(key))", KEY)


def seed(page, data):
    # Seed only on a blank page so the outgoing app cannot merge a test fixture on pagehide.
    page.goto(ORIGIN + "blank")
    page.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))", [KEY, data])


def tap(page, selector):
    page.locator(selector).tap()


def close(page):
    tap(page, "#sheet .dHead [data-action=close]")


def verify_stats(page, total, done, stars, souvenirs):
    assert page.locator("#doneCount").inner_text() == f"完成 {done} / {total}"
    assert page.locator("#starLimit").inner_text() == str(total * 5)
    assert page.locator("#starCount").inner_text() == str(stars)
    tap(page, "#profile")
    assert page.locator(".totals b").all_inner_texts() == [
        f"{done} / {total}", f"{stars} / {total * 5}", str(souvenirs)]
    close(page)


def verify_lock(page, done):
    # Check the visible buttons and the independent guard in the route handlers.
    assert page.locator("#jump button").count() == 2
    assert page.locator("#orders .job").count() == 3
    tap(page, "#nextChapter")
    assert page.locator("#chapterName").inner_text() == "染坊的来信"
    assert page.locator("#orders .job").count() == 1
    button = page.locator('#orders [data-order="4"]')
    assert button.is_disabled()
    button.evaluate("el=>{el.disabled=false;el.click()}")
    assert not page.locator("#sheet").is_visible()
    tap(page, "#prevChapter")
    for menu in ("#all", "#album"):
        tap(page, menu)
        assert page.locator(".shelf button").count() == 4
        for n in range(1, 5):
            assert page.locator(f'.shelf [data-order="{n}"]').is_disabled() == (n > done + 1)
        page.locator('.shelf [data-order="4"]').evaluate("el=>{el.disabled=false;el.click()}")
        assert page.locator(".shelf").is_visible()
        close(page)
    tap(page, "#resume")
    assert f"第 0{done + 1} 号" in page.locator("#sheet").inner_text()
    assert not page.locator('#sheet [data-action="extra"], #sheet [data-action="warehouse"]').count()
    close(page)
    assert "4" not in state(page)["drafts"]


def stock(ready):
    items = [None] * 6
    for crate, size in ((0, 5), (2, 4), (5, 5)):
        items[crate] = {"v": 3, "crate": crate, "variation": 0, "cleared": True, "strokes": size,
                        "tapes": [[1, 1] for _ in range(size)]}
    if not ready:
        items[5].update(cleared=False, strokes=1, tapes=[[0, 0]] * 4 + [[.35, .36]])
    return items


def verify_warehouse(page):
    page.goto(ORIGIN + "three")
    blank = state(page)
    assert blank["v"] == 4 and blank["stock"] == [None] * 6
    for ready in (False, True):
        seed(page, {**blank, "stock": stock(ready)})
        page.goto(ORIGIN + "three")
        tap(page, "#resume")
        tap(page, "#sheet [data-action=start]")
        assert page.locator("#bins [data-bin]").count() == 6
        assert page.locator("#dispatch").is_visible() == ready
        if not ready:
            page.locator("#dispatch").evaluate("el=>el.click()")
            assert page.locator("#stockroom").is_visible()
        else:
            tap(page, "#dispatch")
            assert page.locator("#board").is_visible()
        assert state(page)["drafts"]["1"]["k"] == int(ready)
        page.reload()
        tap(page, "#resume")
        tap(page, "#sheet [data-action=start]")
        assert page.locator("#board" if ready else "#stockroom").is_visible()
        assert state(page)["stock"] == stock(ready)
    seed(page, blank)
    print("PASS two complete boxes plus a partial box stay locked, three different boxes open the kitchen")


def verify_side_visits(page, old):
    for level, start in ((1, None), (2, 2), (3, 1)):
        seed(page, old)
        page.goto(ORIGIN + "three")
        tap(page, f'#orders [data-order="{level}"]')
        if level == 1:
            tap(page, "#sheet [data-action=warehouse]")
            assert page.locator("#stockroom").is_visible()
            assert not state(page)["drafts"]
            tap(page, "#dispatch")
            assert page.locator("#home").is_visible()
        else:
            tap(page, "#sheet [data-action=extra]")
            page.reload()
            saved = state(page)["drafts"][str(level)]
            assert saved["extra"] and saved["k"] == start
            tap(page, f'#orders [data-order="{level}"]')
            assert not page.locator("#sheet [data-action=extra]").count()
            tap(page, "#sheet [data-action=start]")
            assert page.locator("#board").is_visible()
        assert state(page)["entries"] == old["entries"]
    print("PASS completed-order visits retain scores and the original tart when resumed")


def completed_save(page):
    page.goto(ORIGIN + "three")
    old = state(page)
    old.update(last=3, sound=False)
    old["profile"]["name"] = "海边小铺"
    old["entries"] = {str(i): {"done": True, "plays": i, "lastTime": i * 36.5,
                               "stars": [True] * 5} for i in range(1, 4)}
    old["entries"]["2"]["art"] = {
        "served": True, "rim": [19] * 60, "ink": 1,
        "art": [{"ink": ink, "points": [[x, 360 + ink * 24, 10] for x in (342, 354, 366)]}
                for ink in (0, 1)]}
    # Simulate a local v0.2 player who already has a pastry and an older archive.
    legacy = deepcopy(old)
    del legacy["stock"]
    legacy["v"] = 3
    seed(page, legacy)
    prior = page.evaluate("key=>localStorage.getItem(key)", KEY)
    archived = json.dumps({"v": 2, "chapter": 5, "last": 30, "sound": False, "entries": {}, "drafts": {}})
    page.evaluate("data=>localStorage.setItem('sra.logbook.v2',data)", archived)
    page.goto(ORIGIN + "three")
    verify_stats(page, 3, 3, 15, 3)
    assert state(page) == old
    assert page.evaluate("key=>localStorage.getItem(key+'.beforeWorkshop')", KEY) == prior
    assert page.evaluate("localStorage.getItem('sra.logbook.v2')") == archived
    verify_side_visits(page, old)
    old["stock"] = stock(True)
    old["entries"]["2"]["work"] = {
        "jam": {"style": 0, "ink": 2, "closed": 7, "fill": [[47, 5, 10]] * 6},
        "jelly": {"style": 1, "loose": [7, 15, 31], "plates": [1, 0, 2]}}
    old["entries"]["3"]["work"] = {
        "contacts": {"polish": 3, "thread": 100, "checked": 3}, "buttons": {"phase": [5, 5]}}
    old["entries"]["3"]["art"] = {
        "card": 1, "mask": [7, 7], "rounds": [1, 1], "tries": [3, 4], "pan": 316, "delivered": True}
    seed(page, old)
    page.goto(ORIGIN + "three")
    assert state(page) == old
    assert page.evaluate("key=>localStorage.getItem(key+'.beforeWorkshop')", KEY) == prior
    assert page.evaluate("localStorage.getItem('sra.logbook.v2')") == archived
    return old


def check_zero_stars(page, old):
    # Appending within an existing chapter still requires a new page when the first is full.
    zero = {**old, "entries": {k: {"done": True, "plays": 1, "stars": [False] * 5} for k in old["entries"]}}
    seed(page, zero)
    page.goto(ORIGIN + "same")
    verify_stats(page, 4, 3, 0, 0)
    assert page.locator('#orders [data-order="4"]').is_visible()
    tap(page, '#jump [data-chapter="0"]')
    tap(page, '#orders [data-order="2"]')
    assert not page.locator("#sheet [data-action=extra]").count()
    close(page)
    first_title = page.locator("#chapterName").inner_text()
    assert page.locator("#jump button").count() == 2
    tap(page, '#jump [data-chapter="1"]')
    assert page.locator("#chapterName").inner_text() == first_title
    assert page.locator("#orders .job").count() == 1
    assert page.locator('#orders [data-order="4"]').is_enabled()
    tap(page, "#all")
    tap(page, '.shelf [data-order="4"]')
    assert page.locator("#dialogTitle").inner_text() == TITLE
    close(page)


def drag(page, points):
    rect = page.locator("#board").bounding_box()
    session = page.context.new_cdp_session(page)
    # Interpolate a finger's travel instead of teleporting a contact across the screen.
    path = [points[0]]
    for a, b in zip(points, points[1:]):
        for step in range(1, 7):
            path.append([a[j] + (b[j] - a[j]) * step / 6 for j in (0, 1)])
    for i, (x, y) in enumerate(path):
        finger = {"x": rect["x"] + x * rect["width"] / 720, "y": rect["y"] + y * rect["height"] / 810}
        session.send("Input.dispatchTouchEvent", {"type": "touchMove" if i else "touchStart", "touchPoints": [finger]})
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()


def play_four(page, old):
    seed(page, old)
    page.goto(ORIGIN + "four")
    verify_stats(page, 4, 3, 15, 3)
    upgraded = state(page)
    assert upgraded["keys"] == old["keys"] + ["probe-shuttle"]
    for k in ("entries", "profile", "sound", "generation", "stock"):
        assert upgraded[k] == old[k], k
    tap(page, "#album")
    assert page.locator('[data-art="2"]').is_visible()
    assert page.locator('[data-art="3"]').is_visible()
    assert page.locator('.shelf [data-order="4"]').is_enabled()
    close(page)
    tap(page, "#resume")
    assert page.locator("#dialogTitle").inner_text() == TITLE
    tap(page, "#sheet [data-action=start]")
    assert page.locator("#levelName").inner_text() == TITLE
    drag(page, [(120, 405), (230, 405), (355, 405)])
    checkpoint = state(page)["drafts"]["4"]["s"]
    assert 350 <= checkpoint["x"] <= 360 and not checkpoint["dyed"]
    page.reload()
    assert state(page)["drafts"]["4"]["s"] == checkpoint
    assert page.locator("#orders .job").count() == 1
    tap(page, '#orders [data-order="4"]')
    tap(page, "#sheet [data-action=start]")
    drag(page, [(355, 405), (480, 405), (635, 405)])
    page.locator("#sheet [data-action=retry]").wait_for()
    assert state(page)["entries"]["4"]["stars"] == [False, True, True, False, True]
    assert not page.locator("#sheet [data-action=next]").count()
    tap(page, "#sheet [data-action=retry]")
    tap(page, "#hint")
    tap(page, "#sheet [data-action=answer]")
    close(page)
    drag(page, [(120, 405), (305, 255), (360, 245), (425, 270), (635, 405)])
    page.locator("#sheet [data-action=retry]").wait_for()
    assert page.locator(".goalLine.hit small").count() == 2
    assert state(page)["entries"]["4"]["stars"] == [True] * 5
    assert state(page)["entries"]["4"]["plays"] == 2
    tap(page, "#sheet [data-action=collection]")
    assert "染色梭子" in page.locator(".shelf").inner_text()
    close(page)
    verify_stats(page, 4, 4, 20, 4)
    tap(page, "#prevChapter")
    for n in (1, 2, 3):
        tap(page, f'#orders [data-order="{n}"]')
        assert page.locator("#sheet [data-action=start]").inner_text() == "再次挑战"
        close(page)
    final = state(page)
    assert all(final["entries"][k] == entry for k, entry in old["entries"].items())
    return final


def check_backup(page, old, final):
    # A previous edition's portable data must follow the same rules as local data.
    old = deepcopy(old)
    old["stock"][3] = {"v": 3, "crate": 3, "variation": 1, "cleared": True, "strokes": 3,
                       "tapes": [[1, 1], [1, 1], [1, 1]]}
    assert old["stock"] != final["stock"]
    packet = {"format": "sra-logbook", "version": 2, "profile": old["profile"], "savedAt": old["savedAt"],
              "progress": {k: old[k] for k in ("v", "keys", "chapter", "last", "sound", "drafts", "entries", "stock")}}
    tap(page, "#profile")
    tap(page, "[data-center=files]")
    with page.expect_file_chooser() as chooser:
        tap(page, "[data-center=import]")
    chooser.value.set_files({"name": "prior.json", "mimeType": "application/json",
                             "buffer": json.dumps(packet).encode()})
    page.locator("[data-center=apply]").wait_for()
    assert state(page) == final
    tap(page, "[data-center=apply]")
    restored = state(page)
    assert restored["entries"] == old["entries"] and restored["keys"] == final["keys"]
    assert restored["stock"] == old["stock"]
    tap(page, "[data-center=rollback]")
    tap(page, "[data-center=apply]")
    assert state(page)["entries"] == final["entries"]
    assert state(page)["stock"] == final["stock"]


def main():
    pages = editions()
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=p.chromium.executable_path)
        page = browser.new_page(viewport={"width": 393, "height": 844}, is_mobile=True,
                                has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.fulfill(content_type="text/html",
                   body=pages[route.request.url.removeprefix(ORIGIN)].encode())
                   if route.request.url.startswith(ORIGIN) else route.abort())
        page.goto(ORIGIN + "four")
        verify_stats(page, 4, 0, 0, 0)
        verify_lock(page, 0)
        page.goto(ORIGIN + "blank")
        page.evaluate("key=>localStorage.removeItem(key)", KEY)
        verify_warehouse(page)
        old = completed_save(page)
        partial = {**old, "last": 2, "entries": {"1": old["entries"]["1"], "2": old["entries"]["2"]}}
        seed(page, partial)
        page.goto(ORIGIN + "four")
        verify_lock(page, 2)
        check_zero_stars(page, old)
        print("PASS new and partial saves, zero-star unlock, pagination, catalog, album and resume locks")
        final = play_four(page, old)
        print("PASS upgrade, artwork, new touch step, resume, cumulative stars and totals")
        page.goto(ORIGIN + "three")
        tap(page, "#profile")
        assert "保留" in page.locator("#sheet").inner_text()
        close(page)
        tap(page, "#sound")
        assert state(page) == final
        page.goto(ORIGIN + "four")
        verify_stats(page, 4, 4, 20, 4)
        assert state(page) == final
        check_backup(page, old, final)
        assert not errors, errors
        browser.close()
        print("PASS protected downgrade, return to four, older backup import and rollback")


if __name__ == "__main__":
    main()
