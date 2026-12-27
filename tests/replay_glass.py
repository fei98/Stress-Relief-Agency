"""Replay the stained glass station through visible pieces and the lamp chain."""
CENTERS = (
    [(60, 67), (180, 60), (293, 66), (148, 168), (189, 225), (248, 275)],
    [(108, 39), (243, 49), (299, 152), (239, 256), (111, 253), (54, 143)],
    [(66, 67), (146, 143), (285, 64), (221, 137), (174, 221), (272, 286)],
)
PALETTES = ((0, 1, 2, 3, 4, 5), (1, 3, 0, 1, 3, 0), (3, 0, 2, 1, 4, 3))


def fill(t, i):
    t.tap(142 + 218 * i, 55)
    for n,(x,y) in enumerate(CENTERS[i]):
        p=PALETTES[i][n]
        if t.draft(10)['s']['colors'][i][n] != p:
            t.trail([(84+110*p,736),(168+x*384/360,205+y*326/304)],steps=6)
        assert t.draft(10)['s']['colors'][i][n]==p,(i,n,t.draft(10)['s'])
    if not t.draft(10)['s']['lit'][i]:
        t.trail([(621,408),(622,544)],steps=10)
    assert t.draft(10)['s']['lit'][i]
    if not i:
        t.trail([(233,387),(474,386)],steps=10)
    t.shot('glass-face-'+str(i))


def glass_min(t):
    for i in [0,1]:
        fill(t,i)


def glass(t):
    glass_min(t)
    fill(t,2)
