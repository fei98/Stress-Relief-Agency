"""Mobile gestures for the yarn and pottery orders, leaving delivery to the caller."""
import math


def arc(x, y, radius, start, turns, samples):
    return [(x + radius * math.cos(start + math.tau * turns * n / samples),
             y + radius * math.sin(start + math.tau * turns * n / samples))
            for n in range(samples + 1)]


def wind(t, index, turns):
    t.trail(arc(566, 672, 82, 0, turns, math.ceil(turns * 16)), steps=1)
    assert t.draft(7)["s"]["balls"][index]["record"], f"Ball {index} did not wind completely"


def _first_skeins(t):
    t.trail([(151, 354), (295, 355)])
    t.trail([(495, 373), (637, 373)])
    wind(t, 0, 2.25)
    t.tap(276, 80)
    t.trail([(572, 302), (445, 349)])
    t.trail([(147, 302), (275, 349)])
    t.trail([(360, 441), (360, 565)])
    wind(t, 1, 2.6)


def yarn_min(t):
    _first_skeins(t)
    assert sum(bool(b["record"]) for b in t.draft(7)["s"]["balls"]) == 2


def yarn(t):
    t.shot("level-07-single")
    t.trail([(186, 726), (307, 726)])
    _first_skeins(t)
    t.tap(444, 80)
    t.trail([(373, 234), (373, 328)])
    t.shot("level-07-pin")
    t.trail(arc(491, 374, 77, math.pi * .19, -.585, 14), steps=2)
    t.trail([(200, 417), (73, 417)])
    wind(t, 2, 2.96)
    t.tap(612, 80)
    t.shot("level-07-links")
    t.trail([(570, 362), (455, 366)])
    t.trail([(418, 331), (522, 236)])
    t.trail([(189, 501), (197, 394)])
    t.trail([(277, 257), (147, 220)])
    wind(t, 3, 3.5)
    s = t.draft(7)["s"]
    assert s["fish"] and s["balls"][0]["record"]["clean"]
    assert all(b["record"] for b in s["balls"])
    assert max(b["record"]["longest"] for b in s["balls"]) >= 2000
    t.shot("level-07-wound")


def spin(t):
    t.trail([(185, 583), (360, 597), (535, 583)], steps=5)


def glaze(t, color, start, end):
    t.tap(71 + color * 90, 710)
    t.trail([start, end])


def fire(t, index):
    t.tap(586, 724)
    assert t.draft(9)["s"]["pieces"][index]["fired"], f"Clay {index} was not fired"


def _bowl(t, decorate=False):
    spin(t)
    t.trail([(360, 437), (360, 327)])
    t.trail([(449, 295), (548, 295)])
    if decorate:
        t.trail([(71, 426), (361, 454)])
        glaze(t, 0, (336, 452), (383, 429))
        glaze(t, 1, (334, 390), (385, 370))
        glaze(t, 2, (349, 322), (386, 302))
    else:
        glaze(t, 0, (362, 445), (362, 315))
    fire(t, 0)


def _cup(t):
    t.tap(360, 75)
    spin(t)
    t.trail([(360, 437), (360, 270)])
    t.trail([(450, 352), (425, 352)])
    glaze(t, 4, (365, 470), (365, 252))
    fire(t, 1)


def clay_min(t):
    _bowl(t)
    _cup(t)
    assert sum(bool(p["fired"]) for p in t.draft(9)["s"]["pieces"]) == 2


def clay(t):
    t.shot("level-09-wheel")
    _bowl(t, True)
    t.shot("level-09-bowl")
    _cup(t)
    t.shot("level-09-cup")
    t.tap(581, 75)
    spin(t)
    t.trail([(360, 442), (360, 232)])
    t.trail([(450, 247), (387, 247)])
    glaze(t, 0, (365, 450), (365, 240))
    glaze(t, 3, (361, 283), (364, 260))
    fire(t, 2)
    assert all(p["fired"] for p in t.draft(9)["s"]["pieces"])
    t.shot("level-09-vase")
