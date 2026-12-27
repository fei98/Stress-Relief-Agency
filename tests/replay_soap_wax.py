"""Exercise the florist and candle maker through their public touch controls."""
import math


def _job(t, level, which):
    return t.draft(level)['s']['jobs'][which]


def _choose(t, level, which):
    if t.draft(level)['s']['at'] != which:
        t.tap(132 + 228 * which, 60)
    assert t.draft(level)['s']['at'] == which
    return _job(t, level, which)


def _rose(t):
    j = _choose(t, 5, 0)
    if abs(j['turn']) == 540:
        return
    for i in range(3):
        j = _job(t, 5, 0)
        progress = j['cuts'][i][0] if len(j['cuts']) > i else 0
        if progress == 1000:
            continue
        x = 579 if i == 1 else 141
        d = -1 if i == 1 else 1
        y = 264 + 98 * i
        t.trail([(x + d * 438 * progress / 1000, y), (x + d * 466, y)], steps=11)
    t.shot('soap-ribbons')
    if not _job(t, 5, 0)['seal']:
        t.trail([(557, 184), (360, 397)])
    direction = -1 if j['turn'] < 0 else 1
    t.trail([(360 + 156 * math.cos(i * math.pi / 9),
              397 + 156 * direction * math.sin(i * math.pi / 9))
             for i in range(30)], steps=1)
    assert abs(_job(t, 5, 0)['turn']) == 540
    t.shot('soap-rose')


def _jade(t):
    _choose(t, 5, 1)
    for i in range(4):
        j = _job(t, 5, 1)
        edge = 615 - sum(c[0] for c in j['cuts'][:i])
        w, progress, _ = j['cuts'][i] if len(j['cuts']) > i else (58, 0, 0)
        if progress != 1000:
            t.trail([(edge-w, 221 + progress * .29), (edge-w, 542)], steps=9)
        if i == 1:
            t.shot('soap-facets')
    slots = [(360, 266), (491, 397), (360, 528), (229, 397)]
    for i in range(4):
        assigned = _job(t, 5, 1)['placed']
        if assigned[i] == -1:
            slot = next(k for k in range(4) if k not in assigned)
            t.trail([(132 + i * 152, 682), slots[slot]])
    assert -1 not in _job(t, 5, 1)['placed']
    t.shot('soap-lotus')


def _mosaic(t):
    j = _choose(t, 5, 2)
    if j['press'] == 1000:
        return
    for x in [232, 488, 232]:
        if len(_job(t, 5, 2)['chips']) < 16:
            t.trail([(x, 182), (x, 431), (x, 170)], steps=8)
    j = _job(t, 5, 2)
    assert len(j['chips']) == 16
    t.shot('soap-press')
    t.trail([(360, 222 + j['press'] * .313), (416, 566)], steps=12)
    assert _job(t, 5, 2)['press'] == 1000
    t.page.wait_for_timeout(550)
    t.shot('soap-daisy')


def soap_min(t):
    _rose(t)
    _jade(t)


def soap(t):
    soap_min(t)
    _mosaic(t)


def _candle(t, i):
    j = _choose(t, 8, i)
    if j['lit'] == 2:
        return
    shades = [(0, 2), (3, 1, 0), (1, 3)][i]
    for layer in range(len(j['layers']), len(shades)):
        j = _job(t, 8, i)
        if not j['poured']:
            if layer and i == 1 and j['cool'] < 1000:
                t.trail([(116, 506), (379, 467)])
            if not j['chips']:
                t.trail([(132 + 152 * shades[layer], 730), (450, 240)])
                if i == 2 and not layer:
                    t.trail([(132, 730), (450, 240)])
            if j['melt'] < 1000:
                t.trail([(381, 238), (452, 189), (519, 240),
                         (453, 290), (381, 238)], steps=3)
            if i == 1 and layer < 2:
                t.trail([(360, 511), (509 if layer == 0 else 212, 511)])
        t.trail([(597, 285), (521, 123)], steps=11)
        assert len(_job(t, 8, i)['layers']) == layer + 1
        if not layer:
            t.shot('wax-base-' + str(i))
    j = _job(t, 8, i)
    if j['cool'] < 1000:
        t.trail([(116, 506), (379, 467)])
    t.shot('wax-mold-' + str(i))
    if j['open'] < 1000:
        motions = [[(360, 466), (360, 663)], [(360, 315), (360, 134)],
                   [(205, 421), (508, 421)]]
        t.trail(motions[i], steps=11)
    t.trail([(126, 687), (312, 687), (360, 235)], steps=9)
    assert _job(t, 8, i)['lit'] == 2
    t.page.wait_for_timeout(350)
    t.shot('wax-glow-' + str(i))


def wax_min(t):
    _candle(t, 0)
    _candle(t, 1)


def wax(t):
    wax_min(t)
    _candle(t, 2)
