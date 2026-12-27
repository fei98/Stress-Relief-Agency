"""Public gestures for the greenhouse and frozen wind-chime commissions."""


def _dry(t):
    t.tap(568, 719)
    for x in (168, 360, 552):
        t.trail([(x, 179), (x, 638)], steps=13)


def _harbor(t):
    t.tap(152, 72)
    t.tap(152, 720)
    t.trail([(202, 204), (210, 273), (185, 339), (221, 403), (208, 476), (190, 553)], steps=3)
    t.trail([(483, 230), (501, 306), (477, 383), (499, 464), (489, 551)], steps=3)
    _dry(t)
    t.trail([(160, 584), (303, 500), (434, 451)])


def _garden(t):
    t.tap(360, 72)
    t.tap(360, 720)
    t.trail([(137, 419), (163, 329), (222, 268), (299, 248), (367, 290), (422, 349),
             (501, 368), (570, 310)], steps=3)
    t.shot('rain-foam')
    _dry(t)


def _valley(t):
    t.tap(568, 72)
    t.tap(152, 720)
    t.trail([(315, 196), (349, 257), (354, 329), (323, 406), (355, 477), (334, 553)], steps=3)
    t.tap(360, 720)
    t.trail([(574, 491), (508, 433), (441, 377), (366, 348), (282, 361),
             (210, 411), (139, 464)], steps=3)
    _dry(t)


def rain_min(t):
    t.shot('rain-before')
    _harbor(t)
    t.shot('rain-harbor')
    _garden(t)
    assert [a['best'] > 0 for a in t.draft(4)['s']['glass']] == [True, True, False]
    t.shot('rain-minimum')


def rain(t):
    rain_min(t)
    _valley(t)
    data = t.draft(4)['s']
    assert data['boat'] and all(0 < a['best'] <= 3 for a in data['glass'])
    assert data['glass'][0]['rinsed'] and data['glass'][1]['soaped']
    t.shot('rain-valley')


_CRACKS = [
    [(235, 369, 78), (473, 484, 103)],
    [(477, 359, 118), (252, 402, 76), (421, 540, 95)],
    [(204, 441, 88), (498, 371, 132), (338, 538, 114)],
    [(432, 327, 86), (261, 392, 126), (466, 493, 95), (320, 542, 133)],
    [(203, 377, 115), (490, 379, 82), (233, 510, 98), (474, 512, 138)],
]


def _chip(t, i):
    t.tap(108 + 126 * i, 729)
    for n, (x, y, force) in enumerate(_CRACKS[i]):
        t.trail([(x, y), (x, y - force)], steps=7)
        if i == 0 and n == 0:
            t.shot('ice-first-crack')
    if i == 1:
        t.shot('ice-amber')
        t.trail([(218, 533), (68, 557)])
    hook = (360, 132, 588, 246, 474)[i]
    t.trail([(360, 448), (hook, 107)], steps=10)


def ice_min(t):
    t.shot('ice-first')
    for i in (0, 1, 2):
        _chip(t, i)
    data = t.draft(6)['s']
    assert [p['hung'] for p in data['blocks']] == [True, True, True, False, False]
    t.trail([(90, 169), (640, 169)], steps=14)
    t.shot('ice-minimum')


def ice(t):
    ice_min(t)
    for i in (3, 4):
        _chip(t, i)
    t.trail([(640, 169), (90, 169)], steps=16)
    data = t.draft(6)['s']
    assert all(a['hung'] and a['matched'] and a['careful'] for a in data['blocks'])
    assert data['leaf'] and data['rung'] == 5
    t.shot('ice-wind')
