"""Touch replay through the real warehouse and six sandboxed WebGL scenes."""
import argparse
import math
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
MODEL = (ROOT / 'game' / 'parcels.js').read_text(encoding='utf8')
KEY = 'sra.logbook.v3'


def stock(page):
    return page.evaluate('key=>JSON.parse(localStorage.getItem(key)).stock', KEY)


def projected(page, crate, variation):
    """Project the published lid geometry onto the iframe, without changing the game."""
    frame = page.locator('#embed iframe[aria-busy="false"]')
    frame.wait_for(timeout=25000)
    rect = frame.bounding_box()
    width, height = rect['width'], rect['height']
    t = min(1, max(0, (width / height - .52) / .61))
    wide = t * t * (3 - 2 * t)
    model = page.evaluate('args=>{\n' + MODEL + '\nreturn Parcels.layout(...args)}',
                          [crate, variation, wide])
    yaw, pitch = model['yaw'], model['pitch']
    sy, cy, sp, cp = math.sin(yaw), math.cos(yaw), math.sin(pitch), math.cos(pitch)

    def project(x, y, z):
        scale = 13.6 / (13.6 - (x * sy * cp - y * cy * cp + z * sp))
        return (scale * (x * cy + y * sy), scale * (x * sy * sp - y * cy * sp - z * cp))

    w, h, d = model['width'], model['half'], model['height']
    xs, ys = zip(*(project(x, y, z) for x in (-w, w) for y in (-h, h) for z in (0, -d)))
    top = max(5, height * .014)
    room = 53 if height <= 510 else (89 if height < 640 else 119) if width <= 780 else 97
    bottom = max(top + 85, height - max(room, height * (.144 if width <= 780 else .121)))
    factor = min(width * (.887 + .044 * wide) / (max(xs) - min(xs)),
                 max(90, bottom - top) * (.957 if height <= 520 else .942) / (max(ys) - min(ys)))

    def screen(point, z):
        x, y = project(*point, z)
        return (rect['x'] + width * .5 + factor * (x - .5 * (min(xs) + max(xs))),
                rect['y'] + (top + bottom) * .5 + factor * (y - .5 * (min(ys) + max(ys))))

    result = []
    for i in model['order']:
        strip = model['seals'][i]
        lift = .031 if crate == 0 and i else .08 + .027 * (i - 3) if crate == 5 and i >= 3 else .013 * i
        result.append((i, screen(strip['from'], lift + .063), screen(strip['to'], lift + .04)))
    return result


def drag(page, start, end, point=False, fraction=1.0):
    """Deliver native pointer events to the actual scene, including touch capture."""
    session = None if point else page.context.new_cdp_session(page)

    def event(kind, pos):
        if point:
            page.mouse.move(*pos)
            if kind == 'Start':
                page.mouse.down()
            if kind == 'End':
                page.mouse.up()
        else:
            touch = {'x': pos[0], 'y': pos[1], 'id': 0, 'radiusX': 4, 'radiusY': 4}
            session.send('Input.dispatchTouchEvent', {
                'type': 'touch' + kind, 'touchPoints': [] if kind == 'End' else [touch]})

    try:
        event('Start', start)
        for j in range(1, 11):
            pos = [a + (b - a) * fraction * j / 10 for a, b in zip(start, end)]
            event('Move', pos)
        event('End', pos)
    finally:
        if session:
            session.detach()


def wait_ready(page, crate):
    page.locator('#embed iframe[aria-busy="false"]').wait_for(timeout=25000)
    page.wait_for_function('([key,i])=>!!JSON.parse(localStorage.getItem(key)).stock[i]',
                           arg=[KEY, crate], timeout=20000)


def open_crate(page, crate, point=False):
    """Open the selected crate; leave the finished scene on the Proceed button."""
    wait_ready(page, crate)
    saved = stock(page)[crate]
    assert not saved['cleared'], 'The selected box was already open'
    gestures = projected(page, crate, saved['variation'])
    for i, start, end in gestures:
        if saved['tapes'][i][0] >= .985:
            continue
        if crate == 5 and i < 3:
            page.frame_locator('#embed iframe').locator('#sub').filter(
                has_text='内层胶带').wait_for(timeout=8000)
        drag(page, start, end, point)
        page.wait_for_function(
            '([key,box,n])=>JSON.parse(localStorage.getItem(key)).stock[box].tapes[n][0]>=.985',
            arg=[KEY, crate, i], timeout=6000)
    page.locator('#proceed').wait_for(state='visible', timeout=18000)
    final = stock(page)[crate]
    assert final['cleared'] and all(p >= .985 for p, _ in final['tapes']), final
    return final


def run(page, point=False, output=None):
    def shot(name):
        if output:
            output.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(output / (name + '.png')), scale='css')

    def enter():
        page.locator('#resume').click()
        page.locator('[data-action=start]').click()
        page.locator('#stockroom').wait_for()
        assert page.locator('[data-bin]').count() == 6

    def select(i):
        page.locator(f'[data-bin="{i}"]').click()
        wait_ready(page, i)

    enter()
    shot('warehouse')
    assert not page.locator('#dispatch').is_visible()
    # Put a half-open cutlery box back on its shelf. Two other completed
    # objects still do not satisfy the order until the third one is finished.
    select(4)
    i, a, b = projected(page, 4, 0)[0]
    drag(page, a, b, point, .4)
    page.wait_for_function('([key,n])=>JSON.parse(localStorage.getItem(key)).stock[4].tapes[n][0]>.1',
                           arg=[KEY, i])
    partial = stock(page)[4]
    assert not partial['cleared'] and .1 < partial['tapes'][i][0] < .9
    page.locator('#rack').click()
    page.locator('#stockroom').wait_for()
    shot('warehouse-returned')
    for done, crate in enumerate([3, 5, 4, 1, 2, 0], start=1):
        if crate == 4:
            page.reload()
            enter()
            assert stock(page)[4] == partial
            assert not page.locator('#dispatch').is_visible()
        select(crate)
        if crate == 4:
            assert stock(page)[crate] == partial
        shot(f'crate-{crate}')
        result = open_crate(page, crate, point)
        assert result['strokes'] == len(result['tapes']) + (crate == 4), result
        shot(f'opened-{crate}')
        page.locator('#proceed').click()
        page.locator('#stockroom').wait_for()
        assert page.locator('#dispatch').is_visible() == (done >= 3)
        assert len([v for v in stock(page) if v and v['cleared']]) == done
        if crate == 5:
            shot('warehouse-two-and-a-half')
        if crate == 4:
            shot('warehouse-three')
        print('PASS box', crate, 'strokes', result['strokes'], flush=True)
    snapshot = stock(page)
    shot('warehouse-all')
    # Practice uses new tape directions and must never erase a kitchen item.
    select(1)
    variant = (snapshot[1]['variation'] + 1) % 4
    _, start, end = projected(page, 1, variant)[0]
    drag(page, start, end, point)
    page.frame_locator('#embed iframe').locator('#sub').filter(has_text='1 / 3').wait_for()
    page.locator('#rack').click()
    page.locator('#stockroom').wait_for()
    assert stock(page) == snapshot
    page.locator('#dispatch').click()
    page.locator('#board').wait_for()
    page.wait_for_function('key=>JSON.parse(localStorage.getItem(key)).drafts[1].k===1', arg=KEY)
    assert stock(page) == snapshot
    shot('warehouse-bowl')
    print('PASS partial restore, any-three unlock, six-item shelf and isolated replay')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default=(ROOT / 'index.html').as_uri())
    parser.add_argument('--output', type=Path)
    parser.add_argument('--width', type=int, default=390)
    parser.add_argument('--height', type=int, default=844)
    parser.add_argument('--point', action='store_true')
    options = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=playwright.chromium.executable_path)
        test_page = browser.new_page(viewport={'width': options.width, 'height': options.height},
                                     has_touch=not options.point, is_mobile=not options.point,
                                     reduced_motion='reduce')
        errors = []
        test_page.on('pageerror', lambda e: errors.append(str(e)))
        test_page.set_default_timeout(10000)
        test_page.goto(options.url)
        run(test_page, options.point, options.output)
        assert not errors, errors
        browser.close()
