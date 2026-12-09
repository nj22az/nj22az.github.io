#!/usr/bin/env python3
"""
CHISUM engine room drawings, drawn from er_layout.py (the arrangement), lines.py (her hull) and jengine.py (the
Johansson engines), on the yard's A1 sheet (cadsheet.py, shared with the engine control room drawings):

    JS6-601-1  Machinery arrangement: lower level (tank top and floor plates)           1:50
    JS6-601-2  Machinery arrangement: platform and galleries at 4.0 m                   1:50
    JS6-601-3  Machinery arrangement: sections A-A (along ME1) and B-B (frame 53)       1:50
    JS6-603-1  Main engine Johansson JV 12-36: specification and outline
    JS6-603-2  Generating set Johansson JL 8-15 / JA-400: specification and outline
    JS6-604    Shafting, reduction gear and CP propeller: arrangement and oil systems (P&ID)
    JS7-705    Exhaust gas system (P&ID)
    JS7-707    Steam, feed and condensate system (P&ID)
    JS8-801-2  Ballast and heeling system (P&ID)
    JS8-802    Fire main, water mist and CO2 for the machinery spaces (P&ID)

python3 er_drawings.py OUTDIR [RENDERDIR]
"""
import bpy  # noqa: F401  (provides mathutils for jengine)
import os, sys, base64, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
_FERRY = os.environ.get('CHISUM_FERRY') or os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(_FERRY, 'blender'))           # lines.py: her hull lines
sys.path.append(os.path.join(_FERRY, 'yard', 'drawings'))       # cadsheet.py, if not beside this file
import cadsheet as C
from cadsheet import Sheet, INK, FAINT, RED, GREEN, BLUE, MEDIUM, PAPER
# media these sheets add to the shared ISO 14726 table (cadsheet.py stays as the ECR drawings have it)
MEDIUM.setdefault('FIRE', ('#c2412f', '#c2412f', 'fire fighting sea water'))
MEDIUM.setdefault('EXH', ('#5d6563', '#1c2022', 'exhaust gas, lagged'))
MEDIUM.setdefault('CO2', ('#c2412f', '#8f9896', 'CO2 fire extinguishing'))
import er_layout as LY
import lines as HL

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'drawings')
RENDERS = sys.argv[2] if len(sys.argv) > 2 else None
DATE = '9 December 2026'
os.makedirs(OUT, exist_ok=True)
MADE = []
COLX, COLW = 651.0, 176.0
KIND_FILL = dict(engine='#dfe9e1', gear='#dfe9e1', coupling='#dfe9e1', generator='#dde3ee', genset='#dfe9e1',
                 shafting='#e9e6dc', boiler='#f1e3dc', tank='#e3ecf1', room='#f2f0e8')


def hb(x, h):
    return HL.hull_x(HL.Y(h), HL.Z(16.8 + x))


def finish(s, name):
    s.frame()
    s.finish(OUT, name, OUT)
    MADE.append(name)


def embed(s, path, x, y, w, h):
    if not path or not os.path.exists(path):
        s.rect(x, y, x + w, y + h, 'thin', FAINT, 'none', 'hidden')
        s.text(x + w / 2, y + h / 2, '(render)', 3, 'middle', c=FAINT)
        return
    import io
    from PIL import Image                   # the renders go in as JPEG, 1,000 px wide, to keep the sheet light
    im = Image.open(path).convert('RGB')
    im.thumbnail((1000, 1000))
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=84)
    d = base64.b64encode(buf.getvalue()).decode()
    s.add(f'<image x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" preserveAspectRatio="xMidYMid slice" '
          f'href="data:image/jpeg;base64,{d}"/>')
    s.rect(x, y, x + w, y + h, 'fine')


# ======================================================================================= plans
class Plan:
    """Paper coordinates for a plan at 1:50: x forward to the right, port up."""
    def __init__(self, s, x0=48.0, yc=232.0, k=20.0):
        self.s, self.x0, self.yc, self.k = s, x0, yc, k

    def P(self, x, y):
        return self.x0 + x * self.k, self.yc - y * self.k

    def rect(self, x0, x1, y0, y1, w='medium', c=INK, fill='none', dash=None):
        a, b = self.P(x0, y0), self.P(x1, y1)
        self.s.rect(a[0], a[1], b[0], b[1], w, c, fill, dash)

    def line(self, x0, y0, x1, y1, w='fine', c=INK, dash=None):
        a, b = self.P(x0, y0), self.P(x1, y1)
        self.s.line(a[0], a[1], b[0], b[1], w, c, dash)

    def text(self, x, y, t, size=2.2, anchor='middle', weight='400', c=INK, rotate=0):
        p = self.P(x, y)
        self.s.text(p[0], p[1], t, size, anchor, weight, c, rotate)

    def hull(self, h, w='heavy', dash=None, x0=0.0, x1=30.0):
        for s_ in (1, -1):
            pts = []
            n = int((x1 - x0) / 0.3)
            for i in range(n + 1):
                x = x0 + (x1 - x0) * i / n
                pts.append(self.P(x, s_ * max(hb(x, h), 0.0)))
            self.s.poly(pts, w, INK, dash=dash)

    def frames(self, y):
        for fr in range(28, 79, 2):
            x = (fr - 28) * 0.6
            p = self.P(x, y)
            self.s.line(p[0], p[1], p[0], p[1] + (2.4 if fr % 10 == 0 else 1.2), 'thin')
            if fr % 4 == 0:
                self.s.text(p[0], p[1] + 5, str(fr), 1.9, 'middle', c=FAINT)
        q = self.P(-0.4, y)
        self.s.text(q[0], q[1] + 5, 'Fr.', 1.9, 'end', c=FAINT)
        self.s.line(*self.P(0, y), *self.P(30, y), 'thin')

    def bulkheads(self, z):
        for x in (0.0, 21.6, 30.0):
            hw = hb(x, z) if hb(x, z) > 0 else 9.8
            a, b = self.P(x, hw), self.P(x, -hw)
            self.s.line(a[0], a[1], b[0], b[1], 'bold')
        self.s.hatch(*self.P(21.55, 0.4), *self.P(21.65, -0.4), 0.6) if False else None

    def item(self, e, dash=None, label=True, size=2.0):
        fill = KIND_FILL.get(e['kind'], '#ffffff')
        self.rect(e['x0'], e['x1'], e['y0'], e['y1'], 'medium' if not dash else 'fine', INK if not dash else FAINT, fill if not dash else 'none', dash)
        if label:
            w = (e['x1'] - e['x0']) * self.k
            h = (e['y1'] - e['y0']) * self.k
            rot = -90 if h > w * 1.6 and w < 14 else 0
            sz = min(size, (max(w, h) / max(4, len(e['tag']) * 0.65)))
            self.text((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2 - 0.02, e['tag'], max(1.4, sz), 'middle', '700',
                      INK if not dash else FAINT, rot)


def engine_plan(pl, e, hand):
    """ME outline in plan: block, two banks of heads, turbochargers forward, flywheel aft."""
    yc = (e['y0'] + e['y1']) / 2
    pl.rect(e['x0'] + 0.36, e['x0'] + 5.55, yc - 1.04, yc + 1.04, 'medium', INK, '#dfe9e1')
    for i in range(6):
        for b, off, xo in ((1, 1, 0.0), (-1, -1, 0.13)):
            xc = e['x0'] + 1.05 + i * 0.78 + xo
            yy = yc + hand * b * 0.85
            pl.rect(xc - 0.31, xc + 0.31, yy - 0.26, yy + 0.26, 'fine', INK, '#c9d6e6')
    pl.rect(e['x0'] + 5.72, e['x0'] + 6.58, yc - 0.98, yc + 0.98, 'fine', INK, '#e6e6e6')
    for ty in (0.62, -0.62):
        p = pl.P(e['x0'] + 6.15, yc + ty)
        pl.s.circle(p[0], p[1], 0.33 * pl.k, 'fine', INK, PAPER)
    pl.rect(e['x0'] + 0.1, e['x0'] + 0.34, yc - 0.88, yc + 0.88, 'fine', INK, '#d0d0d0')
    pl.line(e['x0'] - 0.2, yc, e['x1'] + 0.2, yc, 'thin', INK, 'center')
    pl.text((e['x0'] + e['x1']) / 2 - 0.4, yc + 0.08, e['tag'], 4.0, 'middle', '700')
    pl.text((e['x0'] + e['x1']) / 2 - 0.4, yc - 0.32, 'JOHANSSON JV 12-36', 2.1, 'middle')


def lower_plan():
    s = Sheet('JS6-601', '1', '3', 'Machinery arrangement: lower level',
              'Engine room (frames 28 to 64) and auxiliary engine room (frames 64 to 78) at the floor plates, 2.0 m above the keel',
              '1:50', date=DATE)
    pl = Plan(s)
    pl.hull(2.0)
    pl.hull(4.0, 'fine', 'hidden')
    pl.bulkheads(2.0)
    pl.frames(-10.4)
    # centreline and shaft lines
    pl.line(-1.0, 0, 30.6, 0, 'thin', INK, 'center')
    s.text(*pl.P(30.7, 0.05), 'CL', 2.4, 'start', '700')
    for sgn in (1, -1):
        pl.line(-1.0, sgn * 3.4, 11.15, sgn * 3.4, 'fine', INK, 'center')
        # shaft as drawn
        pl.rect(2.0, 8.95, sgn * 3.26, sgn * 3.54, 'fine', INK, '#d8d8d8')
    # platform edge (above, dashed): aft platform x 0..9.4, galleries
    pl.line(9.4, -4.6, 9.4, 4.6, 'fine', FAINT, 'hidden')
    for g in LY.GALLERIES:
        pl.line(g['x0'], g['y0'], g['x1'], g['y0'], 'fine', FAINT, 'hidden')
        pl.line(g['x1'], g['y0'], g['x1'], g['y1'], 'fine', FAINT, 'hidden')
    pl.text(4.2, 0.3, 'SHAFT SPACE UNDER THE PLATFORM (headroom 1.2 to 1.75 m)', 2.2, c=FAINT)
    # equipment
    for e in LY.EQ:
        if e['level'] != 'lower' or e['tag'] in ('TG1', 'TG2'):
            continue
        if e['kind'] == 'engine':
            engine_plan(pl, e, 1 if e['y0'] > 0 else -1)
            continue
        if e['kind'] == 'genset':
            yc = (e['y0'] + e['y1']) / 2
            pl.rect(e['x0'], e['x1'], e['y0'], e['y1'], 'medium', INK, '#dfe9e1')
            pl.rect(e['x1'] - 1.55, e['x1'], yc - 0.48, yc + 0.48, 'fine', INK, '#c9d6e6')
            pl.text(e['x0'] + 1.0, yc - 0.1, e['tag'], 2.6, 'middle', '700')
            continue
        pl.item(e)
    # aisles and clear ways
    for y0, y1, t in ((-0.89, 0.89, 'CENTRE AISLE 1.78 m CLEAR'),):
        pl.rect(8.4, 21.4, y0, y1, 'thin', GREEN, 'none', 'phantom')
        pl.text(14.9, -0.05, t, 2.3, 'middle', '700', GREEN)
    for sgn in (1, -1):
        pl.rect(11.85, 18.49, sgn * 4.41, sgn * 5.3, 'thin', GREEN, 'none', 'phantom')
        pl.text(15.2, sgn * 4.85 - 0.06, 'WING AISLE 0.9 m', 1.9, 'middle', '400', GREEN)
    s.dim(*pl.P(13.0, -0.89), *pl.P(13.0, 0.89), 5, '1780', 2.2)
    # SW cross-over step, WT door, ladders, wells
    st = LY.CROSSOVER_STEP
    pl.rect(st['x'] - st['w'] / 2, st['x'] + st['w'] / 2, -8.8, 8.8, 'thin', INK, 'none', 'hidden')
    pl.text(st['x'], -9.0, 'SW CROSS-OVER 300 UNDER RAISED STEP', 1.7, 'middle', c=FAINT, rotate=-90) if False else None
    pl.text(st['x'] - 0.05, 2.6, 'SW-01 300 UNDER STEP +0.35', 1.6, 'middle', c=GREEN, rotate=-90)
    p = pl.P(21.6, 0)
    s.rect(p[0] - 1.5, p[1] - 8, p[0] + 1.5, p[1] + 8, 'fine', INK, '#f3d27a')
    pl.text(22.3, -0.55, 'WT SLIDING DOOR 0.8 x 1.8', 1.7, 'start')
    for l in LY.LADDERS:
        a, b = pl.P(min(l['x_top'], l['x_bot']), l['y'] + 0.35), pl.P(max(l['x_top'], l['x_bot']), l['y'] - 0.35)
        s.rect(a[0], a[1], b[0], b[1], 'fine', INK, '#ffffff')
        n = 6
        for i in range(1, n):
            xx = a[0] + (b[0] - a[0]) * i / n
            s.line(xx, a[1], xx, b[1], 'thin')
        s.arrow(b[0], (a[1] + b[1]) / 2, 0, 2.0)
    for x, y in ((1.0, 0.0), (20.5, 8.3), (20.5, -8.3), (11.5, 0.0)):
        p = pl.P(x, y)
        s.rect(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3, 'thin', INK, 'none', 'hidden')
        s.text(p[0], p[1] + 5.5, 'BW', 1.7, 'middle', c=FAINT)
    # lifting rails above (phantom)
    for r in LY.RAILS:
        pl.line(r['x0'], r['y'], r['x1'], r['y'], 'fine', '#b7791f', 'phantom')
        pl.text(r['x0'] - 0.3, r['y'] - 0.08, r['tag'], 1.7, 'end', c='#b7791f')
    for r in LY.CROSS_RAILS:
        pl.line(r['x'], r['y0'], r['x'], r['y1'], 'fine', '#b7791f', 'phantom')
    sp = LY.SOFT_PATCH
    pl.rect(sp['x0'], sp['x1'], sp['y0'], sp['y1'], 'fine', '#b7791f', 'none', 'phantom')
    pl.text((sp['x0'] + sp['x1']) / 2, sp['y1'] + 0.15, 'SOFT PATCH SP1 (main deck)', 1.7, c='#b7791f')
    # space names
    pl.text(10.8, 9.15, 'ENGINE ROOM  FR 28-64', 3.2, 'middle', '700')
    pl.text(25.8, 9.15, 'AUX. ENGINE ROOM  FR 64-78', 3.2, 'middle', '700')
    pl.text(-0.6, 0.6, 'TO STEERING GEAR', 1.8, 'end', c=FAINT)
    # dimensions along the bottom
    y = -10.6
    for a, b in ((0.0, 8.95), (8.95, 11.15), (11.15, 11.85), (11.85, 18.49), (18.49, 21.6), (21.6, 30.0)):
        s.dim(*pl.P(a, y), *pl.P(b, y), -10, f'{(b - a) * 1000:.0f}', 2.0)
    schedule_column(s, 'lower')
    finish(s, 'JS6-601-1-machinery-arrangement-lower-level')


def schedule_column(s, level):
    rows = []
    seen = set()
    for e in LY.EQ:
        if (level == 'lower') != (e['level'] == 'lower'):
            continue
        base = e['tag']
        rows.append((base, e['name'], f"{e['x0']:.2f}-{e['x1']:.2f}", f"{(e['y0'] + e['y1']) / 2:+.2f}"))
    s.text(COLX, 26, 'EQUIPMENT (machinery design basis 1 and 2.3, 2.4)', 3.0, weight='700')
    y = s.table(COLX, 30, ('TAG', 'NAME', 'x (m)', 'y (m)'), (20, 104, 30, 22), rows, 1.75)
    notes = ['x is metres forward of the engine room\'s after bulkhead (frame 28, 16.8 m from the transom); frames 0.6 m; y metres '
             'off the centreline, + to port; heights above the keel.',
             'Main engines are Johansson JV 12-36 (JS6-603-1) and the generating sets Johansson JL 8-15 with JA-400 alternators '
             '(JS6-603-2): the owner\'s own makers, with the envelope of the design basis\'s engines.',
             'The owner\'s rule: no clutter. The centre aisle (1.78 m), wing aisles (0.9 m), the walkway before the control room and '
             'every ladder are kept clear: er_layout.check() fails the build if anything stands in them.',
             'Rooms on the platform are outlined only; see JS6-602 (control room) and CH-EW (workshops).']
    s.note_box(COLX, y + 7, COLW, 'NOTES', notes, 1.9)


def platform_plan():
    s = Sheet('JS6-601', '2', '3', 'Machinery arrangement: platform and galleries',
              'The platform deck at 4.0 m above the keel: switchboard room, control room, workshops, walkway, wing galleries; the auxiliary room platform',
              '1:50', date=DATE)
    pl = Plan(s)
    pl.hull(4.0)
    pl.hull(2.0, 'fine', 'hidden')
    pl.bulkheads(4.0)
    pl.frames(-10.4)
    pl.line(-1.0, 0, 30.6, 0, 'thin', INK, 'center')
    # decks: aft platform, walkway, galleries (gratings hatched)
    pl.rect(0, 8.4, -9.6, 9.6, 'fine', INK, '#f6f4ec')
    for x0, x1, y0, y1 in [(8.4, 9.4, -9.6, 9.6)] + [(g['x0'], g['x1'], min(g['y0'], g['y1']), max(g['y0'], g['y1'])) for g in LY.GALLERIES]:
        pl.rect(x0, x1, y0, y1, 'fine', INK, '#eeeeee')
        a, b = pl.P(x0, y1), pl.P(x1, y0)
        s.hatch(a[0], a[1], b[0], b[1], 1.6, '#b5b5b5', 'thin', 0)
    for r in LY.ROOMS:
        pl.rect(r['x0'], r['x1'], r['y0'], r['y1'], 'heavy', INK, '#ffffff')
        pl.text((r['x0'] + r['x1']) / 2, (r['y0'] + r['y1']) / 2, r['name'].upper(), 2.2, 'middle', '700')
        pl.text((r['x0'] + r['x1']) / 2, (r['y0'] + r['y1']) / 2 - 0.35, r['tag'], 1.8, 'middle', c=FAINT)
        if r.get('windows'):
            for a, b in r['windows']:
                p0, p1 = pl.P(r['x1'], a), pl.P(r['x1'], b)
                s.line(p0[0], p0[1], p1[0], p1[1], 2.0, '#7fb2d0')
        for key in ('door_inboard', 'door_outboard'):
            if r.get(key):
                d0, d1 = r[key]
                yy = min(abs(r['y0']), abs(r['y1'])) if key == 'door_inboard' else max(abs(r['y0']), abs(r['y1']))
                yy *= 1 if r['y0'] > 0 else -1
                p0, p1 = pl.P(d0, yy), pl.P(d1, yy)
                s.line(p0[0], p0[1], p1[0], p1[1], 1.6, PAPER)
                s.arc(p0[0], p0[1], abs(p1[0] - p0[0]), 270 if yy > 0 else 0, 360 if yy > 0 else 90, 'thin')
    for g in LY.GSP:
        pl.rect(g['x0'], g['x1'], g['y0'], g['y1'], 'medium', INK, '#e8e8e8')
        pl.text((g['x0'] + g['x1']) / 2, (g['y0'] + g['y1']) / 2 - 0.08, g['tag'], 1.9, 'middle', '700')
    # openings over the engines: dashed engine outlines below
    for e in LY.EQ:
        if e['kind'] == 'engine':
            pl.rect(e['x0'], e['x1'], e['y0'], e['y1'], 'fine', FAINT, 'none', 'hidden')
            pl.text((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2, f"{e['tag']} BELOW (OPEN TO THE FLOOR)", 2.0, c=FAINT)
            yc = (e['y0'] + e['y1']) / 2
            for sgn in (1, -1):
                pl.rect(11.9, 18.5, yc + sgn * 1.35, yc + sgn * 1.75, 'fine', INK, '#eeeeee')
        if e['level'] == 'platform' and e['kind'] != 'room':
            pl.item(e)
        if e['kind'] == 'room':
            pl.rect(e['x0'], e['x1'], e['y0'], e['y1'], 'heavy', INK, '#ffffff')
            pl.text((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2, 'SEPARATOR ROOM', 2.2, 'middle', '700')
            for i, t in enumerate(('FO-SEP1', 'FO-SEP2', 'FO-SEP3', 'LO-SEP1', 'LO-SEP2')):
                x = e['x0'] + 0.9 + i * 1.4
                p = pl.P(x, e['y0'] + 0.85)
                s.circle(p[0], p[1], 0.36 * pl.k, 'fine', INK, PAPER)
                s.text(p[0], p[1] + 10, t, 1.6, 'middle')
    # handrails (as drawn in the model)
    for g in LY.GALLERIES:
        e = g['y0']
        pl.line(g['x0'], e, g['x1'], e, 'medium', '#b7791f')
    pl.line(9.4, -4.6, 9.4, -0.5, 'medium', '#b7791f')
    pl.line(9.4, 0.5, 9.4, 4.6, 'medium', '#b7791f')
    # stair and ladders
    st = LY.STAIR_MAIN
    pl.rect(st['x0'], st['x1'], st['y0'], st['y1'], 'fine', INK, '#ffffff')
    for i in range(1, 13):
        xx = st['x0'] + (st['x1'] - st['x0']) * i / 13
        pl.line(xx, st['y0'], xx, st['y1'], 'thin')
    pl.text((st['x0'] + st['x1']) / 2, st['y0'] - 0.3, 'STAIR UP TO MAIN DECK (ER ENTRANCE)', 1.7)
    for l in LY.LADDERS:
        pl.rect(min(l['x_top'], l['x_bot']), max(l['x_top'], l['x_bot']), l['y'] - 0.35, l['y'] + 0.35, 'fine', INK, '#ffffff')
        pl.text((l['x_top'] + l['x_bot']) / 2, l['y'] + 0.5, 'DN', 1.6)
    for ex in LY.EXHAUST:
        p = pl.P(18.07, ex['y_riser'])
        s.circle(p[0], p[1], 0.45 * pl.k, 'medium', INK, '#e3e3e3')
        s.text(p[0], p[1] + 0.6, ex['tag'], 1.8, 'middle', '700')
        pl.line(18.07, ex['y_in'], 18.07, ex['y_riser'], 'medium', FAINT, 'hidden')
    p = pl.P(0.0, -8.5)
    s.text(p[0] + 2, p[1] + 1, 'ESCAPE TRUNK DOOR', 1.7)
    pl.text(10.8, 9.15 + 0.9, 'ENGINE ROOM PLATFORM +4.0', 3.0, 'middle', '700')
    pl.text(25.8, 9.15 + 0.9, 'AUX. ENGINE ROOM PLATFORM +4.0', 3.0, 'middle', '700')
    pl.text(8.9, -9.9, 'WALKWAY 1.0', 1.8, 'middle', c=FAINT)
    schedule_column(s, 'platform')
    finish(s, 'JS6-601-2-machinery-arrangement-platform')


def sections():
    s = Sheet('JS6-601', '3', '3', 'Machinery arrangement: sections',
              'A-A along the port shaft and engine line (y 2.65 to 3.40 P), looking to port; B-B at frame 53 (x 15.0), looking forward',
              '1:50 / 1:40', date=DATE)
    k = 20.0
    X0, Z0 = 48.0, 190.0           # section A-A: paper x = X0 + x k, paper y = Z0 - z k
    def A(x, z):
        return X0 + x * k, Z0 - z * k
    for z, t in ((0.0, 'BL'), (1.6, 'TANK TOP 1.6'), (2.0, 'FLOOR 2.0'), (4.0, 'PLATFORM 4.0'), (6.6, 'MAIN DECK 6.6')):
        s.line(*A(-0.8, z), *A(30.5, z), 'thin', FAINT, 'center' if z == 0 else None)
        s.text(*A(30.6, z + 0.05), t, 1.8, c=FAINT)
    # bottom (rising aft), tank top, deck, bulkheads
    pts = [A(x, 2.45 * (1 - x / 8.4) ** 1.6 if x < 8.4 else 0.0) for x in [i * 0.3 for i in range(101)]]
    s.poly(pts, 'heavy')
    s.line(*A(8.4, 1.6), *A(30, 1.6), 'heavy')
    s.line(*A(0, 6.6), *A(30, 6.6), 'heavy')
    for x in [i * 2.4 for i in range(13)]:
        s.rect(*A(x - 0.01, 6.6), *A(x + 0.01, 5.9), 'thin', INK, INK)
    for x in (0.0, 21.6, 30.0):
        s.line(*A(x, 1.6 if x > 0 else 2.45), *A(x, 6.6), 'bold')
    # floor plates, aft floor, platform
    s.line(*A(8.4, 2.0), *A(30, 2.0), 'medium', BLUE)
    s.line(*A(0, 2.6), *A(8.4, 2.0), 'medium', BLUE)
    s.line(*A(0, 4.0), *A(9.4, 4.0), 'heavy')
    s.line(*A(9.4, 4.0), *A(17.2, 4.0), 'medium', INK, 'hidden')
    s.line(*A(21.6, 4.0), *A(29.9, 4.0), 'medium', INK, 'hidden')
    # rooms over the shaft space (MSB room and ECR), with the ECR's window
    s.rect(*A(0.0, 6.2), *A(8.4, 4.0), 'fine', INK, '#f6f4ec')
    s.line(*A(4.2, 4.0), *A(4.2, 6.2), 'fine')
    s.text(*A(2.1, 5.0), 'MSB ROOM', 2.0, 'middle', '700')
    s.text(*A(6.3, 5.0), 'ECR', 2.0, 'middle', '700')
    s.rect(*A(8.36, 5.9), *A(8.44, 5.0), 'thin', INK, '#7fb2d0')
    # shaft line, falling 2 deg aft
    t2 = math.tan(math.radians(2))
    zs = lambda x: 2.31 - (8.95 - x) * t2
    s.line(*A(-0.8, zs(-0.8)), *A(11.15, zs(11.15)), 'fine', INK, 'center')
    s.rect(*A(2.0, zs(2.0) + 0.14), *A(8.95, zs(8.95) - 0.14), 'fine', INK, '#d8d8d8')
    for x0, x1, z0, z1, t in ((8.95, 11.15, 1.45, 3.5, 'GB1'), (6.4, 8.7, 1.7, 2.9, 'SG1 (beyond)'), (8.1, 8.7, 2.0, 2.65, 'OD1'),
                              (7.05, 7.75, 1.75, 2.5, 'PB1'), (5.85, 6.05, 1.75, 2.75, 'SB1'), (4.45, 4.75, 1.85, 2.5, 'ST1'),
                              (11.15, 11.85, 1.75, 3.1, 'FC1')):
        s.rect(*A(x0, z1), *A(x1, z0), 'medium' if 'beyond' not in t else 'fine', INK, '#dfe9e1' if 'beyond' not in t else 'none',
               None if 'beyond' not in t else 'hidden')
        s.text(*A((x0 + x1) / 2, z1 + 0.12), t, 1.8, 'middle', '700')
    # the engine in side elevation (simplified outline from the model's numbers)
    zc = lambda x: 2.42 + (x - 11.85) * t2
    ex0 = 11.85
    out = [(ex0 + 0.36, zc(ex0) - 0.55), (ex0 + 5.55, zc(ex0 + 5.55) - 0.55), (ex0 + 5.55, zc(ex0 + 5.55) + 1.36),
           (ex0 + 0.36, zc(ex0) + 1.36)]
    s.poly([A(*p) for p in out], 'medium', INK, '#dfe9e1', close=True)
    s.poly([A(ex0 + 0.45, zc(ex0) - 0.55), A(ex0 + 5.45, zc(ex0 + 5.45) - 0.55), A(ex0 + 5.45, zc(ex0 + 5.45) - 1.15),
            A(ex0 + 0.45, zc(ex0) - 1.15)], 'fine', INK, '#cfdacf', close=True)
    for i in range(6):
        xc = ex0 + 1.05 + i * 0.78
        s.rect(*A(xc - 0.33, zc(xc) + 1.36 + 0.31 * 0.866 + 0.55), *A(xc + 0.33, zc(xc) + 1.36), 'fine', INK, '#c9d6e6')
        s.rect(*A(xc - 0.3, zc(xc) + 2.25), *A(xc + 0.3, zc(xc) + 1.95), 'fine', INK, '#1d3360')
    s.rect(*A(ex0 + 5.6, zc(ex0 + 6) + 2.69), *A(ex0 + 6.64, zc(ex0 + 6) + 0.6), 'fine', INK, '#e6e6e6')
    s.circle(*A(ex0 + 0.22, zc(ex0)), 0.88 * k, 'fine', INK, 'none')
    s.line(*A(ex0 - 0.3, zc(ex0 - 0.3)), *A(ex0 + 6.9, zc(ex0 + 6.9)), 'thin', INK, 'center')
    s.text(*A(ex0 + 3.0, zc(ex0 + 3) + 0.3), 'ME1  JOHANSSON JV 12-36', 2.6, 'middle', '700')
    # footboard, exhaust crossing in the bay, rail, platform gallery edge
    s.line(*A(11.9, 3.4), *A(18.5, 3.4), 'medium', '#b7791f')
    s.text(*A(11.8, 3.45), 'FOOTBOARD 3.4', 1.7, 'end', c='#b7791f')
    s.rect(*A(17.62, 6.35), *A(18.52, 5.45), 'medium', INK, '#e3e3e3')
    s.text(*A(18.07, 6.45), 'EX1 700 IN THE BAY', 1.7, 'middle')
    s.line(*A(10.0, 5.55), *A(20.0, 5.55), 'medium', '#b7791f', 'phantom')
    s.text(*A(20.1, 5.5), 'LR1 hook 5.45', 1.7, c='#b7791f')
    # AER: a generating set and the tanks on the platform (beyond)
    s.rect(*A(22.6, 3.9), *A(26.3, 2.0), 'fine', INK, '#dfe9e1')
    s.text(*A(24.45, 3.0), 'DG1 JL 8-15', 1.9, 'middle', '700')
    s.rect(*A(21.8, 6.5), *A(29.9, 4.0), 'fine', FAINT, 'none', 'hidden')
    s.text(*A(25.8, 5.3), 'HFO SETTLING / SERVICE / MDO TANKS (beyond)', 1.8, 'middle', c=FAINT)
    s.text(*A(-0.5, 7.2), 'SECTION A-A  1:50', 3.4, 'start', '700')
    # heights dims
    for z0, z1, xx in ((1.6, 2.0, 21.0), (2.0, 4.0, 21.0), (4.0, 6.6, 21.0)):
        s.dim(*A(xx, z0), *A(xx, z1), 4, f'{(z1 - z0) * 1000:.0f}', 1.9)
    # ---------------------------------------------- section B-B at x 15.0, looking forward
    k2 = 25.0
    YC, ZB = 330.0, 440.0
    def B(y, z):
        return YC - y * k2, ZB - z * k2          # looking forward: port on the LEFT
    x = 15.0
    pts = [B(max(hb(x, h), 0.0), h) for h in [0.0 + 0.1 * i for i in range(67)]]
    s.poly(pts, 'heavy')
    s.poly([B(-p, h) for p, h in [(max(hb(x, h), 0.0), h) for h in [0.1 * i for i in range(67)]]], 'heavy')
    s.line(*B(9.8, 6.6), *B(-9.8, 6.6), 'heavy')
    s.line(*B(hb(x, 1.6), 1.6), *B(-hb(x, 1.6), 1.6), 'heavy')
    s.line(*B(hb(x, 2.0) - 0.05, 2.0), *B(-hb(x, 2.0) + 0.05, 2.0), 'medium', BLUE)
    for z, t in ((0.0, 'BL'), (2.0, '2.0'), (4.0, '4.0'), (6.6, '6.6')):
        s.text(*B(10.4, z), t, 1.8, 'end', c=FAINT)
    s.line(*B(0, -0.3), *B(0, 7.2), 'thin', INK, 'center')
    # engines as V cross-sections from the model's block profile
    import jengine as J
    P = J.jv12_params()
    for sgn in (1, -1):
        yc = sgn * 2.65
        zc = 2.42 + (x - 11.85) * t2
        prof = [(yc + py, zc + pz) for py, pz in P['block_profile']]
        s.poly([B(*p) for p in prof], 'medium', INK, '#dfe9e1', close=True)
        s.rect(*B(yc + 0.73, zc - 0.55), *B(yc - 0.73, zc - 1.15), 'fine', INK, '#cfdacf')
        for a in (-30, 30):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            # head and cover along the cylinder axis, axis direction (sin a?) in (y, z)
            uy, uz = math.sin(math.radians(-a)), math.cos(math.radians(a))
            py_, pz_ = math.cos(math.radians(a)), math.sin(math.radians(a))
            pts = []
            for (ly, lz) in ((-0.28, 1.40), (0.28, 1.40), (0.28, 1.97), (-0.28, 1.97)):
                pts.append((yc + uy * lz + py_ * ly, zc + uz * lz - math.sin(math.radians(-a)) * 0 + (-uy) * ly * 0))
            # simpler: rotate local (ly, lz) by a about the crank axis
            pts = []
            for (ly, lz) in ((-0.28, 1.40), (0.28, 1.40), (0.28, 2.0), (-0.28, 2.0)):
                th = math.radians(-a)
                yy = ly * math.cos(th) - lz * math.sin(th)
                zz = ly * math.sin(th) + lz * math.cos(th)
                pts.append((yc - yy, zc + zz))
            s.poly([B(*p) for p in pts], 'fine', INK, '#c9d6e6', close=True)
        s.circle(*B(yc, zc), 0.25 * k2, 'thin', INK)
        s.rect(*B(yc + 0.98, zc + 2.69), *B(yc - 0.98, zc + 1.6), 'fine', FAINT, 'none', 'hidden')
        s.text(*B(yc, zc + 0.4), 'ME1' if sgn > 0 else 'ME2', 2.8, 'middle', '700')
        # footboards and their rails
        for f in (1, -1):
            yb = yc + f * 1.55
            s.line(*B(yb - 0.2, 3.4), *B(yb + 0.2, 3.4), 'heavy', '#b7791f')
        # gallery, handrail, coolers and pumps under it
        s.line(*B(sgn * 4.6, 4.0), *B(sgn * (hb(x, 4.0) - 0.05), 4.0), 'heavy')
        s.line(*B(sgn * 4.6, 4.0), *B(sgn * 4.6, 5.0), 'medium', '#b7791f')
        s.circle(*B(sgn * 8.02, 2.78), 0.33 * k2, 'medium', INK, '#e9e6dc')
        s.text(*B(sgn * 8.02, 2.0 - 0.35), 'FW-C' + ('1' if sgn > 0 else '2'), 1.6, 'middle')
        s.rect(*B(sgn * 5.3, 3.4), *B(sgn * 6.0, 2.0), 'fine', INK, '#e9e6dc')
        s.rect(*B(sgn * 9.3, 5.3), *B(sgn * 9.3 - sgn * 0.0, 5.3), 'thin')
        # rails
        for ry in (0.97, 4.33):
            p = B(sgn * ry, 5.55)
            s.rect(p[0] - 1.6, p[1] - 2.4, p[0] + 1.6, p[1], 'fine', '#b7791f', '#f3d27a')
        # casing above the main deck
        s.rect(*B(sgn * 7.5, 13.2 if False else 7.6), *B(sgn * 9.8, 6.6), 'fine', FAINT, 'none', 'hidden')
    for xx in [-9.6 + 2.4 * i for i in range(9)]:
        pass
    s.dim(*B(0.89, 2.0), *B(-0.89, 2.0), -8, '1780', 2.0)
    s.dim(*B(4.41, 2.6), *B(5.3, 2.6), -6, '890', 1.8)
    s.dim(*B(2.65, 0.6), *B(-2.65, 0.6), -4, '5300', 1.9)
    s.text(*B(9.6, 7.6), 'SECTION B-B  (frame 53, looking forward)  1:40', 3.4, 'start', '700')
    s.text(*B(-5.0, 7.6), 'STBD', 2.4, 'middle', c=FAINT)
    s.text(*B(5.0, 7.6), 'PORT', 2.4, 'middle', c=FAINT)
    notes = ['Heights above the keel; the shaft line and the crankshafts fall 2 deg aft (design basis 2.1): crankshaft 2.42 m at the '
             'engine\'s after end, 2.53 m at mid-length; output flange 2.31 m at x 8.95.',
             'The main deck is 5.0 m over the tank top and carries trailers: nothing passes up through it on the centre. Engine tops '
             '5.34 m, rail hooks 5.45 m, web undersides 5.90 m (est.).',
             'Pistons draw out along the cylinder axis (30 deg off the vertical) on rails LR1 to LR4; loads leave through the soft '
             'patch SP1 at x 18.6 to 21.4.',
             'Footboards at 3.4 m along each bank; galleries at 4.0 m; centre aisle 1.78 m and wing aisles 0.9 m clear to the deck.']
    s.note_box(COLX, 30, COLW, 'NOTES', notes, 2.0)
    s.text(COLX, 150, 'LEVELS', 3.0, weight='700')
    s.table(COLX, 154, ('WHAT', 'ABOVE KEEL (m)'), (110, 40), [
        ('Engine well bottom', '1.20'), ('Tank top', '1.60'), ('Floor plates', '2.00'), ('Shaft at output flange', '2.31'),
        ('Crankshaft aft / mid / fwd', '2.42 / 2.53 / 2.65'), ('Footboards', '3.40'), ('Platform, galleries', '4.00'),
        ('Top of engines', '5.22 to 5.34'), ('Rail hooks', '5.45'), ('Web undersides', '5.90'), ('Main deck', '6.60')], 2.1)
    finish(s, 'JS6-601-3-machinery-arrangement-sections')


# ======================================================================================= engines
def engine_sheet(kind):
    import jengine as J
    if kind == 'JV':
        P = J.jv12_params()
        num, name, title = '1', 'JS6-603-1-main-engine-johansson-jv12-36', 'Main engine Johansson JV 12-36'
        sub = 'Two engines, ME1 (port) and ME2 (starboard, built handed). Specification, outline and brand; the owner\'s own maker'
        spec = [('Maker', 'Johansson Motor Works (the owner\'s own brand)'), ('Type', 'JV 12-36: four-stroke, trunk piston, 12 cylinders in a 60 deg V, non-reversing'),
                ('Bore x stroke', '360 x 430 mm; swept 43.8 l a cylinder, 525 l in all'), ('Rating (MCR)', '4,410 kW at 600 rpm; bmep 16.8 bar; mean piston speed 8.6 m/s'),
                ('Service rating', '3,750 kW at 600 rpm (85 %)'), ('Connecting rod', '950 mm centres; crank radius 215 mm (lambda 0.23)'),
                ('Firing order', 'A1-B1-A5-B5-A3-B3-A6-B6-A2-B2-A4-B4 (even, every 60 deg)'), ('Crankshaft', 'six throws at 0/240/120/120/240/0 deg, two rods side by side on a pin; 7 main bearings'),
                ('Valve gear', 'two inlet and two exhaust valves a head, bridged; rockers and pushrods from one camshaft a bank, low on the outside'),
                ('Turbocharging', 'two turbochargers on a bracket over the free end, one a bank; two sea-water charge air coolers under them'),
                ('Fuel', 'heavy fuel 180 cSt (13 cSt at the pumps); one injection pump a cylinder on the outside of the bank; starts and stops on MDO'),
                ('Lubrication', 'dry sump to the double-bottom circulating tank; electrically driven pumps (JS7-702)'),
                ('Cooling', 'jacket fresh water about 80 degC (JS7-703); charge air and LO coolers on sea water'),
                ('Starting', 'compressed air 30 bar, air-start valves in the heads of bank A; turning gear on the flywheel, interlocked'),
                ('Governor', 'hydraulic, on the control stand at the free end (aisle side)'),
                ('Dimensions', 'L 6.64 x W 3.52 x H 3.84 m over the turbochargers and oil pan; crankshaft 1.15 m over the pan'),
                ('Mass (dry)', 'about 48 t (est.)'), ('Colours', 'Johansson machinery green; rocker covers Johansson navy with raised polished name; guards yellow; lagging bare sheet')]
    else:
        P = J.jl8_params()
        num, name, title = '2', 'JS6-603-2-generating-set-johansson-jl8-15', 'Generating set Johansson JL 8-15 / JA-400'
        sub = 'Three sets DG1 to DG3 in the auxiliary engine room. Specification, outline and brand; the owner\'s own maker'
        spec = [('Maker', 'Johansson Motor Works; alternator Johansson Electric (the owner\'s own brands)'), ('Engine', 'JL 8-15: four-stroke, 8 cylinders in line, turbocharged and charge-air cooled'),
                ('Bore x stroke', '150 x 165 mm; 2.92 l a cylinder, 23.3 l in all'), ('Rating', '400 kW at 1,800 rpm; bmep 11.4 bar; mean piston speed 9.9 m/s'),
                ('Firing order', 'A1-A6-A2-A5-A8-A3-A7-A4'), ('Fuel', 'marine diesel oil by gravity from T-DOD (FO-15)'),
                ('Cooling', 'attached fresh water pump, set-mounted cooler on the harbour sea water line (SW-07)'),
                ('Starting', 'electric, 24 V (air start n/v for the pattern)'),
                ('Alternator', 'JA-400: brushless, 4 poles, 400 kVA 320 kW at pf 0.8, 690 V 60 Hz, IP23, with exciter and AVR'),
                ('Set', 'common bed frame on rubber mounts; about 3.7 x 1.3 x 1.9 m, 4.6 t (est.)'),
                ('Colours', 'engine Johansson green, alternator Johansson navy with polished bands')]
    s = Sheet('JS6-603', num, '2', title, sub, 'NTS (renders) / 1:25 outline', date=DATE)
    s.text(40, 30, 'SPECIFICATION', 3.2, weight='700')
    y = s.table(40, 34, ('ITEM', 'VALUE'), (40, 190), spec, 2.15)
    # outline in plan and elevation at 1:25 (k = 40 mm a metre) from the model's numbers
    kk = 40.0 if kind == 'JV' else 60.0
    ox, oy = 300.0, 80.0
    L = P['length']
    s.text(ox, 30, 'OUTLINE (from the model)', 3.2, weight='700')
    # elevation: block, pan, heads, turbo
    def E(x, z):
        return ox + x * kk, oy + 60 - z * kk
    s.rect(*E(P['block_x'][0], P['block_profile'][4][1] if kind == 'JV' else 0.5), *E(P['block_x'][1], -abs(P['pan_z'])), 'medium', INK, '#dfe9e1')
    s.rect(*E(P['pan'][0], P['pan_z']), *E(P['pan'][1], P['pan_z'] - P['pan_h']), 'fine', INK, '#cfdacf')
    eng = J.Engine.__new__(J.Engine)
    zd = P['stroke'] / 2 + P['rod'] + 0.6 * P['bore'] + 0.012
    for i in range(P['ncyl']):
        xc = P['x_first'] + i * P['pitch']
        top = zd + 0.85 * P['bore'] + 0.72 * P['bore']
        f = math.cos(math.radians(30)) if kind == 'JV' else 1.0
        s.rect(*E(xc - P['pitch'] * 0.43, top * f), *E(xc + P['pitch'] * 0.43, zd * f), 'fine', INK, '#c9d6e6')
    tz = P['turbo_z']
    s.rect(*E(P['turbo_x'][0], tz + P['turbo_r'] + P['turbo_out_h']), *E(P['turbo_x'][1], tz - P['turbo_r']), 'fine', INK, '#e6e6e6')
    s.circle(*E(P['flywheel_x'], 0), P['flywheel_r'] * kk, 'fine')
    s.line(*E(-0.3, 0), *E(L + 0.3, 0), 'thin', INK, 'center')
    s.dim(*E(0, -1.4 if kind == 'JV' else -0.6), *E(L, -1.4 if kind == 'JV' else -0.6), -6, f'{L * 1000:.0f}', 2.2)
    s.text(*E(L / 2, (2.9 if kind == 'JV' else 1.15)), 'ELEVATION (control side)', 2.4, 'middle', '700')
    if kind == 'JV':
        s.dim(*E(L + 0.4, -1.15), *E(L + 0.4, 2.69), 6, '3840', 2.2)
    if RENDERS:
        tag = 'J-ME-JV12' if kind == 'JV' else 'J-DG-JL8'
        ry = 250.0
        w, h = 196.0, 140.0
        for i, (suffix, cap) in enumerate((('assembled', 'ASSEMBLED'), ('exploded', 'EXPLODED VIEW (Explode action)'),
                                          ('operate', 'CUTAWAY: CRANK TRAIN AND ROCKER GEAR (Operate action)'))):
            xx = 40 + i * (w + 8)
            embed(s, os.path.join(RENDERS, f'{tag}_{suffix}.png'), xx, ry, w, h)
            s.text(xx, ry + h + 5, cap, 2.4, weight='700')
    # brand
    bx, by = 40.0, 420.0
    s.text(bx, by, 'BRAND (Johansson Motor Works)', 3.0, weight='700')
    for i, (col, nm) in enumerate((('#263d2c', 'Johansson green  sRGB approx. #6d9a7a (paint), engines and gears'),
                                    ('#0b2a5b', 'Johansson navy  #0b2a5b: rocker covers, alternators, badges'),
                                    ('#f2b705', 'Safety yellow: guards, lifting eyes, footboard rails'),
                                    ('#c9ccce', 'Polished name JOHANSSON, raised on every cover and charge air pipe'))):
        s.rect(bx, by + 6 + i * 8, bx + 12, by + 12 + i * 8, 'fine', INK, col)
        s.text(bx + 16, by + 10.5 + i * 8, nm, 2.3)
    s.note_box(bx + 200, by, 360, 'NOTES', [
        'Johansson Motor Works is the owner\'s own maker; the design is the yard\'s, not a copy of any real engine. The '
        'figures match the machinery design basis\'s envelope (section 1.1 and 2.2), so the arrangement JS6-601 is unchanged.',
        'The 3D model (J-ME-JV12 / J-DG-JL8) is rigged: crankshaft, pistons, connecting rods, pushrods, rockers, valve pairs, camshafts, '
        'turbocharger rotors and the fuel lever are bones. Operate shows two crank revolutions, one whole four-stroke cycle; Explode and '
        'Assemble take it apart in the overhaul order (covers, rocker gear, heads, pistons, crankshaft).',
        'Register note: JS6-603 earlier pointed at a smaller high-speed engine; the 124.8 m ship needs a medium-speed engine of 4,400 kW.'], 2.2)
    finish(s, name)


# ======================================================================================= P&IDs
def legend_col(s, media, lines, rows, notes, y=26.0):
    y = s.legend_media(COLX, y, media) - 1
    s.text(COLX, y + 2, 'LINES (machinery design basis, 3)', 3.0, weight='700')
    y = s.table(COLX, y + 4, ('LINE', 'FROM, TO', 'DN'), (17, 141, 18), lines, 1.85)
    if rows:
        s.text(COLX, y + 6, 'INSTRUMENTS, ALARMS AND TRIPS', 3.0, weight='700')
        y = s.table(COLX, y + 8, ('TAG', 'SERVICE', 'SETTING', 'TO'), (17, 60, 27, 72), rows, 1.85)
    s.note_box(COLX, y + 7, COLW, 'NOTES', notes, 2.0)


def user(s, x0, y0, x1, y1, tag, name=''):
    s.rect(x0, y0, x1, y1, 'medium', INK, '#eef0ec')
    s.text((x0 + x1) / 2, (y0 + y1) / 2 + 0.4, tag, 2.8, 'middle', '700')
    if name:
        s.text((x0 + x1) / 2, (y0 + y1) / 2 + 3.8, name, 1.8, 'middle', c=FAINT)


def inst(s, rows, letters, num, where, x, y, tx, ty, service, setting='', to=''):
    r = 3.6
    dx, dy = tx - x, ty - y
    L = max(1e-6, math.hypot(dx, dy))
    if L > r:
        s.line(x + dx / L * r, y + dy / L * r, tx, ty, 'thin', INK)
    s.instrument(x, y, letters, num, where)
    rows.append((f'{letters}-{num}', service, setting, to))


def shafting():
    s = Sheet('JS6-604', '1', '1', 'Shafting, reduction gear and CP propeller',
              'Each line: engine, flexible coupling, Johansson JRG 44 gear with clutch and PTO, shaft generator, oil distribution box, intermediate shaft, plummer block, brake, stern tube, CP propeller; gear oil, pitch oil and stern tube oil',
              'NTS', date=DATE)
    rows = []
    G = 'GEAR'
    for sgn, yb, n in ((1, 110, 1), (-1, 330, 2)):
        side = 'PORT' if sgn > 0 else 'STARBOARD'
        s.text(40, yb - 62, f'{side} LINE', 3.0, weight='700')
        # propulsion train as a single line diagram, aft to the left
        y = yb
        s.line(40, y, 600, y, 'heavy', INK, 'center')
        user(s, 470, y - 22, 590, y + 22, f'ME{n}', 'JOHANSSON JV 12-36  4,410 kW 600 rpm')
        s.rect(440, y - 14, 470, y + 14, 'medium', INK, '#eef0ec'); s.text(455, y + 20, f'FC{n}', 2.3, 'middle', '700')
        s.rect(370, y - 30, 440, y + 30, 'heavy', INK, '#eef0ec'); s.text(405, y - 33, f'GB{n}  JRG 44  600:220', 2.4, 'middle', '700')
        s.text(405, y + 36, 'clutch, thrust bearing, PTO 1,200 rpm', 1.8, 'middle', c=FAINT)
        # PTO to the SG
        s.line(405, y + 30, 405, y + 45, 'medium'); s.line(405, y + 45, 345, y + 45, 'medium')
        s.rect(300, y + 35, 345, y + 55, 'medium', INK, '#dde3ee'); s.text(322, y + 46, f'SG{n}', 2.6, 'middle', '700')
        s.text(322, y + 60, '750 kW 690 V 60 Hz (to MSB)', 1.8, 'middle', c=FAINT)
        for x, t in ((330, f'OD{n}'), (285, f'PB{n}'), (240, f'SB{n}'), (195, f'ST{n}')):
            s.rect(x - 7, y - 9, x + 7, y + 9, 'medium', INK, '#e9e6dc')
            s.text(x, y - 12, t, 2.3, 'middle', '700')
        s.rect(60, y - 4, 190, y + 4, 'fine', INK, '#d8d8d8')
        s.text(125, y - 6, 'TAIL SHAFT 280, 14.6 m', 1.8, 'middle', c=FAINT)
        # propeller symbol
        s.poly([(48, y), (40, y - 22), (52, y - 22), (56, y)], 'medium', INK, '#e8d9b0', close=True)
        s.poly([(48, y), (40, y + 22), (52, y + 22), (56, y)], 'medium', INK, '#e8d9b0', close=True)
        s.text(46, y + 30, f'CP{n} 3.0 m 4 blades', 2.0, 'middle', '700')
        # gear oil (LO-10)
        s.tank(372, y + 62, 438, y + 76, 'GB SUMP', None)
        s.pump(390, y + 92, 4.0, 'gear', 'right', motor=False)
        s.text(390, y + 100, 'attached', 1.7, 'middle', c=FAINT)
        s.pump(420, y + 92, 4.0, 'screw', 'right', tag=f'GB-P{n}')
        s.exchanger(460, y + 92, f'GB-C{n}')
        s.filter(490, y + 92, f'GB-F{n}', duplex=True)
        s.pipe([(380, y + 76), (380, y + 92), (386, y + 92)], G)
        s.pipe([(394, y + 92), (456, y + 92)], G, label='LO-10', arrows=True)
        s.pipe([(464, y + 92), (486, y + 92)], G, arrows=False)
        s.pipe([(495, y + 92), (510, y + 92), (510, y + 40), (430, y + 40), (430, y + 30)], G, arrows=True)
        inst(s, rows, 'PT', f'7{n}1', 'ams', 520, y + 82, 510, y + 82, f'GB{n} lubricating oil pressure', '1.5 bar low', f'GEARS CPP: GEAR {n} LO PRESS; starts GB-P')
        inst(s, rows, 'PSL', f'7{n}2', 'ecr', 520, y + 62, 510, y + 62, f'GB{n} clutch oil pressure', '15 bar low', f'GEARS CPP: CLUTCH {n} PRESS; declutches')
        inst(s, rows, 'TT', f'7{n}3', 'ams', 470, y + 108, 470, y + 92, f'GB{n} oil after cooler', '60 degC high', f'AMS: GEAR {n} OIL TEMP HIGH')
        inst(s, rows, 'TT', f'7{n}4', 'ams', 380, y - 40, 385, y - 30, f'GB{n} thrust bearing temperature', '75 degC high', 'GEARS CPP: THRUST BRG TEMP')
        # pitch oil unit (LO-12) to the OD box
        s.tank(150, y - 58, 210, y - 40, f'CPH{n}', 'tank 600 l')
        s.pump(230, y - 49, 4.0, 'screw', 'right', tag=None)
        s.pump(230, y - 33, 4.0, 'screw', 'right', tag=None)
        s.text(244, y - 41, f'CPH-P{n}A/B', 1.8, c=FAINT)
        s.filter(260, y - 49, None)
        s.valve(285, y - 49, 'three', s=2.6)
        s.text(285, y - 55, 'pitch setter', 1.7, 'middle', c=FAINT)
        s.pipe([(210, y - 49), (226, y - 49)], G, arrows=False)
        s.pipe([(234, y - 49), (256, y - 49)], G, arrows=False)
        s.pipe([(264, y - 49), (282, y - 49)], G, arrows=False)
        s.pipe([(288, y - 49), (330, y - 49), (330, y - 9)], G, label='LO-12', arrows=True)
        s.pipe([(326, y - 9), (326, y - 25), (300, y - 25), (300, y - 40), (210, y - 40)], G, arrows=True, dash='hidden')
        s.exchanger(250, y - 25, f'CPH-C{n}', r=3.6)
        s.text(130, y - 10, 'pitch oil in two tubes inside the shaft to the hub', 1.7, c=FAINT)
        inst(s, rows, 'PT', f'7{n}5', 'ams', 300, y - 62, 300, y - 49, f'Pitch oil pressure line {n}', 'low', f'GEARS CPP: CPP {n} OIL PRESS; starts stand-by')
        inst(s, rows, 'ZT', f'7{n}6', 'ecr', 345, y - 20, 336, y - 9, f'Propeller pitch feedback {n}', '-23 to +32 deg', f'GEARS CPP: PITCH {n} DEVIATION; ECR and bridge indicators')
        inst(s, rows, 'LAL', f'7{n}7', 'ams', 180, y - 70, 180, y - 58, f'CPH{n} tank level', 'low', 'AMS: PITCH OIL LEVEL LOW')
        # stern tube oil (LO-11)
        s.tank(176, y + 40, 214, y + 52, f'STH{n}', '100 l at 9.0 m')
        s.pipe([(195, y + 40), (195, y + 9)], G, label='LO-11', arrows=True)
        inst(s, rows, 'TT', f'7{n}8', 'ams', 172, y + 24, 192, y + 4, f'Stern tube after bearing {n}', '65 degC high', 'AMS: STERN TUBE TEMP HIGH (level: GEARS CPP STERN TUBE LEVEL)')
        inst(s, rows, 'TT', f'7{n}9', 'ams', 285, y + 24, 285, y + 9, f'PB{n} bearing temperature', '70 degC high', 'AMS: PLUMMER BRG TEMP HIGH')
    s.tank(250, 225, 300, 240, 'STD', 'drain tank and pump')
    s.pipe([(195, 152), (195, 232), (250, 232)], G, arrows=True, dash='hidden')
    s.pipe([(195, 372), (195, 236), (250, 236)], G, arrows=True, dash='hidden')
    s.text(305, 233, 'returns to STH1, STH2', 1.8, c=FAINT)
    s.valve(150, 220, 'gate', vertical=True, closed=True)
    s.pipe([(150, 52), (150, 388)], G, arrows=False, dash='hidden')
    s.text(153, 222, 'cross-connection CPH1-CPH2, normally shut [P4]', 1.7, c=FAINT)
    lines = [('LO-10', 'Gear sump, attached pump or GB-P, GB-C, filter, bearings, sprays and the clutch valve', '65'),
             ('LO-11', 'STH header tanks to the stern tubes; tubes to STD and back to the headers', '25'),
             ('LO-12', 'CPH tank, screw pump, filter, pitch setter, OD box, two tubes in the shaft to the hub; return via cooler', '40 / 50'),
             ('SW-06', 'Sea water to GB-C1, GB-C2, CPH coolers and plummer blocks (JS7-703)', '50 / 40 / 15')]
    legend_col(s, ['GEAR'], lines, rows, [
        'Shaft 280 mm hollow-bored; line falls 2 deg aft; output flange 2.31 m over the keel at x 8.95; screw 3.0 m, 220 rpm, 4 blades, '
        'pitch 32 deg ahead to 23 deg astern [P4].',
        'Gear 600:220 rpm (2.73:1), output torque 192 kNm; PTO before the clutch: the shaft generator can run with the propeller '
        'declutched (port mode) at 60 Hz with the engine at 600 rpm.',
        'The gear oil and pitch oil strip at the foot of JS7-702 refers here.',
        'Instrument numbers 7n1 to 7n9: n = 1 port, 2 starboard.'])
    finish(s, 'JS6-604-shafting-gear-and-cp-propeller')


def exhaust():
    s = Sheet('JS7-705', '1', '1', 'Exhaust gas system', 'Main engines through the economisers and silencers to the funnels; generating sets and the boiler',
              'NTS', date=DATE)
    rows = []
    E = '#6f6f6f'
    for n, x0, side in ((1, 70, 'PORT'), (2, 330, 'STBD')):
        user(s, x0, 380, x0 + 150, 430, f'ME{n}', 'JOHANSSON JV 12-36')
        for j, tx in enumerate((x0 + 35, x0 + 115)):
            s.circle(tx, 360, 9, 'medium', INK, PAPER)
            s.text(tx, 362, 'TC', 2.4, 'middle', '700')
            s.pipe([(tx, 380), (tx, 369)], E, arrows=False)
            inst(s, rows, 'TT', f'8{n}{j + 1}', 'ams', tx + 16, 372, tx + 7, 372, f'ME{n} turbocharger {"A" if j == 0 else "B"} inlet', '560 degC high', 'AMS: EXH TEMP HIGH')
        for c in range(6):
            s.instrument(x0 + 12 + c * 25, 442, 'TI', '', 'ams', r=3.0)
        s.text(x0 + 75, 452, f'TT-8{n}3 to 8{n}8 (A1-A6) and the B bank: one a cylinder, deviation alarm', 1.7, 'middle', c=FAINT)
        rows.append((f'TT-8{n}3..', f'ME{n} exhaust each cylinder', '+-50 K from mean', 'AMS: EXH DEVIATION'))
        s.pipe([(x0 + 35, 351), (x0 + 35, 330), (x0 + 115, 330), (x0 + 115, 351)], E, arrows=False)
        s.pipe([(x0 + 75, 330), (x0 + 75, 220)], E, label=f'EX-0{n} DN 700', arrows=True, w='heavy')
        s.text(x0 + 82, 300, 'bellows at the engine; crosses outboard in the bay at 5.9 m; rises in the casing', 1.7, c=FAINT)
        s.rect(x0 + 55, 160, x0 + 95, 220, 'medium', INK, '#f1e3dc')
        s.text(x0 + 75, 190, f'EGE{n}', 2.8, 'middle', '700'); s.text(x0 + 75, 195, '700 kg/h', 1.8, 'middle', c=FAINT)
        s.pipe([(x0 + 75, 160), (x0 + 75, 110)], E, arrows=True, w='heavy')
        s.rect(x0 + 58, 60, x0 + 92, 110, 'medium', INK, '#e6e6e6')
        for k in range(5):
            s.line(x0 + 60, 66 + k * 9, x0 + 90, 66 + k * 9, 'thin', FAINT)
        s.text(x0 + 75, 56, f'SIL{n}', 2.8, 'middle', '700')
        s.pipe([(x0 + 75, 60), (x0 + 75, 40)], E, arrows=True, w='heavy')
        s.text(x0 + 75, 36, f'FUNNEL {side} 22.4 m', 2.0, 'middle', '700')
        inst(s, rows, 'PI', f'8{n}9', 'local', x0 + 115, 235, x0 + 75, 235, f'ME{n} exhaust back pressure', '3 kPa max', 'local, trials')
        s.pipe([(x0 + 30, 190), (x0 + 55, 190)], 'STEAM', arrows=True)
        s.offpage(x0 + 28, 190, 'ST-10 from/to AB', 'JS7-707', False)
        inst(s, rows, 'TT', f'8{n}0', 'ams', x0 + 115, 165, x0 + 95, 165, f'EGE{n} gas outlet (soot fire watch)', '+40 K', 'AMS: ECONOMISER FIRE')
        s.text(x0 + 100, 150, 'soot blowers (steam 25)', 1.7, c=FAINT)
    # generating sets and boiler
    for i, (t, x) in enumerate((('DG1', 520), ('DG2', 560), ('DG3', 600))):
        user(s, x - 15, 400, x + 15, 425, t, 'JL 8-15')
        s.pipe([(x, 400), (x, 130)], E, label=f'EX-0{i + 3} 250', arrows=True)
        s.rect(x - 8, 90, x + 8, 130, 'medium', INK, '#e6e6e6'); s.text(x, 86, f'SIL{i + 3}', 2.2, 'middle', '700')
        s.pipe([(x, 90), (x, 40)], E, arrows=True)
        inst(s, rows, 'TT', f'86{i + 1}', 'ams', x + 12, 300, x, 300, f'{t} exhaust after turbocharger', '520 degC high', 'AMS: DG EXH TEMP')
    s.text(560, 36, 'FUNNEL STBD', 2.0, 'middle', '700')
    user(s, 480, 330, 505, 355, 'AB', 'boiler')
    s.pipe([(492, 330), (492, 220), (505, 200), (505, 40)], E, label='EX-06 350', arrows=True)
    s.valve(492, 300, 'butterfly', vertical=True)
    s.text(496, 300, 'damper', 1.7, c=FAINT)
    lines = [('EX-01', 'ME1 turbochargers, EGE1, SIL1, port funnel', '700'), ('EX-02', 'ME2 turbochargers, EGE2, SIL2, starboard funnel', '700'),
             ('EX-03..05', 'DG1 to DG3, SIL3 to SIL5, starboard funnel', '250'), ('EX-06', 'Boiler AB to the starboard funnel, with a damper', '350'),
             ('EX-07', 'Emergency set to its silencer on the house top (not in the ER)', '250')]
    legend_col(s, ['EXH', 'STEAM'], lines, rows, [
        'All exhaust pipes are lagged with mineral wool under sheet cladding wherever they can be touched or oil can reach them '
        '(SOLAS II-2/4.2.2.6: surfaces over 220 degC).',
        'Each engine\'s pipe crosses to the side once, forward of the gallery ends, in the bay between two deck webs (underside 5.45 m), '
        'and rises through the main deck into the casing (design basis 2.1.3).',
        'Bellows at each engine and in the long run, fixed points at the economiser and the silencer, drains at the low points.'])
    finish(s, 'JS7-705-exhaust-gas-system')


def steam():
    s = Sheet('JS7-707', '1', '1', 'Steam, feed and condensate system', 'Oil-fired boiler with the two exhaust gas economisers; consumers; hotwell and feed',
              'NTS', date=DATE)
    rows = []
    S_, F_ = 'STEAM', 'FW'
    s.rect(90, 230, 150, 360, 'heavy', INK, '#f1e3dc'); s.text(120, 250, 'AB', 4, 'middle', '700')
    s.text(120, 258, '1,500 kg/h, 7 bar', 2.0, 'middle', c=FAINT); s.text(120, 263, 'steam drum of EGE1, EGE2', 1.8, 'middle', c=FAINT)
    s.line(92, 290, 148, 290, 'thin', BLUE, 'hidden')
    s.rect(150, 320, 175, 345, 'medium', INK, '#f3cfc8'); s.text(162, 351, 'AB-BR', 2.0, 'middle', '700')
    s.offpage(178, 333, 'FO-16 HFO / MDO', 'JS7-701', True)
    # steam main to header
    s.pipe([(120, 230), (120, 200), (300, 200)], S_, label='ST-01 DN 65', arrows=True)
    s.valve(140, 200, 'globe', s=2.4); s.text(140, 194, 'main stop', 1.7, 'middle', c=FAINT)
    for dx in (100, 112):
        s.valve(dx, 225, 'relief', s=2.0)
    s.text(96, 218, '2 safety valves 7.5 bar', 1.7, 'end', c=FAINT)
    s.rect(300, 185, 320, 395, 'heavy', INK, '#e9e6dc'); s.text(310, 181, 'HEADER', 2.4, 'middle', '700')
    users = [('ST-02', 'bunker tank coils T-HF1P/S, T-HF2P/S (via 7/3 bar reducing station)', 40),
             ('ST-03', 'T-HFS, T-HFD, T-SL, T-BH, T-OF, T-LR coils', 25), ('ST-04', 'FO-H1, FO-H2, LO separator heaters', 25),
             ('ST-05', 'Booster unit heaters (FO-VIS controls)', 25), ('ST-06', 'Tracing of every HFO pipe', 15),
             ('ST-07', 'Jacket preheater FW-PH', 32), ('ST-08', 'House: AHU heaters, calorifier, galley (3 bar)', 40),
             ('ST-09', 'Dump valve > 7.5 bar to DC', 50)]
    for i, (ln, txt, dn) in enumerate(users):
        y = 200 + i * 24
        s.pipe([(320, y), (470, y)], S_, label=f'{ln} {dn}', arrows=True)
        s.valve(335, y, 'globe', s=2.0)
        s.rect(470, y - 6, 600, y + 6, 'fine', INK, '#eef0ec')
        s.text(474, y + 0.8, txt, 1.75)
        if ln == 'ST-02':
            s.valve(360, y, 'globe', s=2.4, label=None); s.text(360, y - 5, 'PCV 7/3', 1.6, 'middle', c=FAINT)
        if ln != 'ST-09':
            s.line(600, y, 615, y, 'fine', '#8f9896')
            s.text(617, y + 0.8, 'trap', 1.6, c=FAINT)
    # condensate return to hotwell
    s.pipe([(615, 200), (630, 200), (630, 450), (420, 450)], S_, label='ST-12 condensate', arrows=True, dash='hidden')
    s.exchanger(560, 392, 'DC', label='dump condenser, SW')
    s.pipe([(560, 387), (560, 450)], S_, arrows=True, dash='hidden')
    s.tank(330, 430, 420, 470, 'HW', 'hotwell and observation tank 1.5 m3', level=0.6)
    inst(s, rows, 'AH', '951', 'ams', 400, 420, 395, 432, 'Oil in condensate (observation tank)', 'detected', 'AMS: OIL IN CONDENSATE')
    s.offpage(330, 480, 'FW-10 make-up from hydrophore', 'JS8', False)
    # feed pumps to boiler
    s.pipe([(340, 470), (340, 500), (290, 500)], F_, arrows=True)
    ys = (490, 510)
    for y, t in zip(ys, ('FD-P1', 'FD-P2')):
        s.pump(260, y, 4.0, 'centrifugal', 'left', tag=None)
        s.text(260, y + 8, t, 2.0, 'middle', '700')
    s.pipe([(290, 490), (290, 510)], F_, arrows=False)
    s.pipe([(230, 490), (230, 510)], F_, arrows=False)
    s.pipe([(230, 500), (200, 500), (200, 340), (150, 340)], F_, label='ST-11 feed', arrows=True)
    s.valve(200, 400, 'sdnr', vertical=True, s=2.2); s.text(205, 400, 'feed check', 1.7, c=FAINT)
    inst(s, rows, 'LIC', '952', 'local', 70, 290, 90, 290, 'Boiler water level: starts/stops FD-P', 'normal band', 'boiler panel')
    inst(s, rows, 'LSLL', '953', 'ams', 70, 310, 90, 310, 'Boiler water low-low: burner cut-out', 'low-low', 'AMS: BOILER LEVEL LOW, trips AB-BR')
    inst(s, rows, 'PT', '954', 'ams', 160, 180, 160, 200, 'Steam pressure', '6 / 8 bar', 'AMS: STEAM PRESS')
    inst(s, rows, 'AT', '955', 'ams', 215, 480, 215, 500, 'Feed water salinity (refit)', 'high', 'AMS: FEED SALINITY HIGH')
    # economiser circulation
    s.pipe([(90, 300), (50, 300), (50, 110)], F_, label='ST-10 water 50', arrows=True)
    for y, t in ((300, 'BC-P1'), (320, 'BC-P2')):
        pass
    s.pump(50, 260, 4.0, 'centrifugal', 'up', tag='BC-P1/2')
    s.rect(30, 70, 70, 110, 'medium', INK, '#f1e3dc'); s.text(50, 66, 'EGE1, EGE2', 2.3, 'middle', '700')
    s.pipe([(70, 90), (100, 90), (100, 230)], S_, label='ST-10 steam/water 65', arrows=True)
    s.offpage(30, 90, 'in the exhaust trunks', 'JS7-705', False)
    inst(s, rows, 'FSL', '956', 'ams', 32, 180, 50, 180, 'Economiser circulation flow', 'no flow', 'AMS: ECONOMISER NO FLOW')
    s.pipe([(150, 355), (170, 380), (170, 395)], 'BILGE', arrows=True)
    s.text(174, 395, 'ST-13 blow-down to shell valve', 1.7, c=FAINT)
    lines = [(a, b, str(c)) for a, b, c in users] + [('ST-01', 'AB main stop valve to the header', '65'),
                                                    ('ST-10', 'AB water space, BC-P, EGE1/2, back to the steam space', '50 / 65'),
                                                    ('ST-11', 'HW, FD-P1/2, feed check valves, AB', '25'),
                                                    ('ST-12', 'All traps to the observation tank', '25 to 40'), ('ST-13', 'Blow-down to shell', '25')]
    legend_col(s, ['STEAM', 'FW', 'BILGE'], lines, rows, [
        'Saturated steam 7 bar (170 degC); 3 bar after the reducing station for tank coils and the house (design basis 3.0).',
        'Thermal oil is not used: in 1975 steam heated the heavy fuel; the refit kept it.',
        'Returns from fuel tank coils pass the observation tank: oil in the condensate is seen before it reaches the boiler.'])
    finish(s, 'JS7-707-steam-feed-and-condensate')


def ballast():
    s = Sheet('JS8-801', '2', '2', 'Ballast and heeling system', 'Ballast pumps in the forward pump room; the heeling pump in the auxiliary engine room between the heeling tanks',
              'NTS', date=DATE)
    rows = []
    B_ = 'BALLAST'
    s.tank(40, 60, 130, 120, 'HEEL TK P', 'heeling tank, lower hold wing', level=0.5)
    s.tank(480, 60, 570, 120, 'HEEL TK S', 'heeling tank, lower hold wing', level=0.5)
    s.pipe([(130, 100), (270, 100)], B_, label='BA-02 DN 300', arrows=False)
    s.pipe([(330, 100), (480, 100)], B_, arrows=False)
    s.valve(160, 100, 'butterfly', actuator='H'); s.valve(450, 100, 'butterfly', actuator='H')
    s.circle(300, 100, 12, 'heavy', INK, PAPER); s.text(300, 102, 'HL-P', 3, 'middle', '700')
    s.text(300, 122, 'reversible axial 600 m3/h either way, 22 kW (AER x 28.3-29.7)', 1.9, 'middle', c=FAINT)
    s.arrow(285, 92, 180, 2.4, GREEN); s.arrow(315, 92, 0, 2.4, GREEN)
    s.pipe([(288, 100), (270, 100)], B_, arrows=False); s.pipe([(312, 100), (330, 100)], B_, arrows=False)
    inst(s, rows, 'ZT', '1101', 'ecr', 300, 70, 300, 88, 'Inclinometer: heeling control', '+-1 deg', 'starts HL-P one way or the other')
    for x, t, n in ((85, 'P', 2), (525, 'S', 3)):
        inst(s, rows, 'LSH', f'110{n}', 'ams', x + 30, 50, x + 20, 60, f'Heeling tank {t} high', '95 %', 'stops HL-P')
        inst(s, rows, 'LSL', f'110{n + 2}', 'ams', x - 30, 50, x - 20, 60, f'Heeling tank {t} low', '5 %', 'stops HL-P')
    s.text(300, 140, 'Remote butterfly valves at each tank: shut at sea, as on the pattern [H5]', 1.9, 'middle', c=FAINT)
    # ballast pumps (forward pump room)
    s.text(40, 200, 'BALLAST (forward pump room, frames 144-164)', 3.0, weight='700')
    s.rect(40, 210, 80, 240, 'medium', INK, '#e3ecf1'); s.text(60, 227, 'SEA CHEST', 2.0, 'middle', '700')
    s.pipe([(80, 225), (120, 225), (120, 245), (140, 245)], B_, arrows=True)
    s.pipe([(120, 225), (120, 205), (140, 205)], B_, arrows=False)
    for y, t in ((205, 'BA-P1 (also 3rd bilge pump)'), (245, 'BA-P2')):
        s.valve(150, y, 'gate', s=2.2)
        s.pump(180, y, 4.6, 'centrifugal', 'right')
        s.text(180, y + 10, t, 1.9, 'middle', '700')
        s.valve(205, y, 'sdnr', s=2.2)
        s.pipe([(140, y), (146, y)], B_, arrows=False); s.pipe([(154, y), (175, y)], B_, arrows=False)
        s.pipe([(185, y), (202, y)], B_, arrows=False); s.pipe([(208, y), (230, y)], B_, arrows=False)
    s.pipe([(230, 205), (230, 245)], B_, arrows=False)
    s.pipe([(230, 225), (300, 225), (300, 300), (600, 300)], B_, label='BA-01 ballast main DN 150', arrows=True)
    s.offpage(110, 180, 'bilge main suction to BA-P1', 'JS8-801-1', False)
    s.pipe([(110, 185), (110, 205), (140, 205)], 'BILGE', arrows=True)
    tanks = ['FORE PEAK', 'DEEP TK P', 'DEEP TK S', 'DB TK 1 P/S', 'DB TK 2 P/S', 'WING BALL. P', 'WING BALL. S']
    for i, t in enumerate(tanks):
        x = 330 + i * 40
        s.pipe([(x, 300), (x, 340)], B_, arrows=False)
        s.valve(x, 325, 'butterfly', vertical=True, actuator='H')
        s.tank(x - 17, 340, x + 17, 370, t, None)
    s.pipe([(260, 225), (260, 400), (280, 400)], B_, arrows=True)
    s.valve(270, 400, 'sdnr', s=2.2)
    s.text(285, 401, 'overboard (deballast), SDNR at shell', 1.8, c=FAINT)
    inst(s, rows, 'PT', '1110', 'ams', 245, 190, 230, 205, 'Ballast main pressure', '', 'cargo office mimic')
    rows.append(('LT-1111..', 'Each ballast tank level (refit mimic)', '', 'cargo office mimic panel BV'))
    lines = [('BA-01', 'Pump room chest, BA-P1/P2, ballast main to the fore peak, deep, DB and wing tanks; back overboard', '150 / 100-125'),
             ('BA-02', 'Heeling tank P, HL-P, heeling tank S', '300'), ('BA-03', 'Air and sounding pipes of every ballast tank', '100-150')]
    legend_col(s, ['BALLAST', 'BILGE'], lines, rows, [
        'The ballast pumps and valves are controlled from the cargo office (BV): in 1975 a hand pump and a panel without a mimic; '
        'a mimic with tank levels at the refit [H5].',
        'Bilge pumping is JS8-801-1 (drawn with the engine control room set).',
        'Only the heeling pump and the 300 cross-over stand in the machinery spaces.'])
    finish(s, 'JS8-801-2-ballast-and-heeling-system')


def fire():
    s = Sheet('JS8-802', '1', '1', 'Fire main, water mist and CO2: machinery spaces', 'Fire pumps FP1 (ER), FP2 (AER), FP3 (emergency, pump room); the main and hydrants; local water mist; the CO2 system',
              'NTS', date=DATE)
    rows = []
    F_ = '#c2412f'
    s.line(40, 120, 610, 120, 'heavy', F_)
    s.text(300, 115, 'FI-02 FIRE MAIN DN 125, port and starboard along the casings at the main deck; risers 65', 2.2, 'middle', c=F_)
    for i, (t, x, where, src) in enumerate((('FP1', 120, 'ER lower x 16.8', 'SW cross-over'), ('FP2', 300, 'AER lower x 22.2', 'own sea inlet 150'),
                                           ('FP3', 480, 'forward pump room (emergency board)', 'own sea chest'))):
        s.pump(x, 200, 5.0, 'centrifugal', 'up', tag=t, label=f'70 m3/h 8 bar - {where}')
        s.pipe([(x, 195), (x, 160)], F_, arrows=True)
        s.valve(x, 170, 'sdnr', vertical=True, s=2.4)
        s.valve(x + 12, 150, 'relief', s=2.0)
        s.pipe([(x, 160), (x, 120)], F_, arrows=True)
        s.pipe([(x, 205), (x, 240)], 'SW', arrows=False)
        s.text(x, 246, src, 1.8, 'middle', c=FAINT)
        inst(s, rows, 'PT', f'100{i + 1}', 'ams', x + 22, 175, x, 175, f'{t} delivery pressure', '4 bar low at hydrants', 'bridge and AMS: FIRE MAIN PRESS')
    s.valve(210, 120, 'gate', closed=False); s.text(210, 114, 'isolating at the WT bulkhead', 1.7, 'middle', c=FAINT)
    s.valve(390, 120, 'gate'); s.text(390, 114, 'isolating at the WT bulkhead', 1.7, 'middle', c=FAINT)
    for x, t in ((70, 'ER hydrant (4: two a level)'), (160, 'ER hydrant'), (260, 'AER hydrant (2)'), (440, 'steering gear, decks, house')):
        s.pipe([(x, 120), (x, 90)], F_, arrows=False)
        s.valve(x, 98, 'globe', vertical=True, s=2.0)
        s.rect(x - 6, 76, x + 6, 90, 'fine', F_, '#f3cfc8'); s.text(x, 72, t, 1.7, 'middle', c=FAINT)
    s.pipe([(560, 120), (560, 80), (600, 80)], F_, arrows=True)
    s.text(604, 81, 'FI-04 to drencher (locked NRV)', 1.7, c=FAINT)
    s.offpage(40, 130, 'FI-03 international shore connection', 'bunker stations', False)
    # water mist
    s.text(40, 290, 'LOCAL WATER MIST (refit): WM-01', 3.0, weight='700')
    s.tank(40, 300, 80, 330, 'FW', 'fresh water')
    s.pump(110, 315, 4.5, 'centrifugal', 'right', tag='WM-P', label='high-pressure unit 15 kW (emergency board)')
    s.pipe([(80, 315), (105, 315)], 'FW', arrows=False)
    s.pipe([(115, 315), (180, 315)], F_, arrows=True)
    for i, t in enumerate(('ME1 top', 'ME2 top', 'DG1-3', 'separators', 'boiler front')):
        y = 305 + i * 10
        s.pipe([(180, 315), (180, y), (230, y)], F_, arrows=False)
        s.valve(200, y, 'ball', s=1.8)
        s.text(234, y + 0.8, t, 1.8)
    inst(s, rows, 'BS', '1010', 'ams', 260, 300, 230, 305, 'Flame detectors start the section', 'flame', 'AMS: WATER MIST RELEASED')
    # CO2
    s.text(330, 290, 'FIXED CO2 (machinery spaces): CO-01', 3.0, weight='700')
    for i in range(12):
        s.rect(330 + i * 9, 300, 336 + i * 9, 330, 'fine', INK, '#e8e8e8')
    s.text(385, 336, '34 x 45 kg (12 shown) = 1,530 kg (35 % of 2,460 m3)', 1.9, 'middle', c=FAINT)
    s.line(333, 296, 438, 296, 'thick', '#8f9896')
    for i in range(12):
        s.line(333 + i * 9, 296, 333 + i * 9, 300, 'thin', '#8f9896')
    s.text(333, 293, 'bottle manifold, flexible hoses and check valves', 1.7, c=FAINT)
    s.pipe([(438, 296), (438, 280), (460, 280)], '#8f9896', arrows=True)
    s.valve(448, 280, 'ball', s=2.0); s.text(448, 276, 'main valve', 1.7, 'middle', c=FAINT)
    for i, (t, y) in enumerate((('ENGINE ROOM nozzles (50)', 270), ('AUX. ENGINE ROOM nozzles (32)', 290))):
        s.pipe([(460, 280), (460, y), (520, y)], '#8f9896', arrows=True)
        s.valve(480, y, 'ball', s=2.0)
        s.text(524, y + 0.8, t, 1.8)
    inst(s, rows, 'XA', '1020', 'ecr', 470, 320, 460, 300, 'Release cabinet door open: pre-discharge alarm, fans stop', 'door', 'alarm in the space, 20 s delay')
    s.text(330, 360, 'Release: stops the fans, shuts the QC valves and the fire dampers; 85 % of the gas in 2 minutes', 1.8, c=FAINT)
    lines = [('FI-01', 'FP1, FP2, FP3 to the fire main', '150 / 125'), ('FI-02', 'Main along the casings, risers, hydrants with hose boxes', '125 / 65'),
             ('FI-03', 'International shore connection', '65'), ('FI-04', 'Fire main to the drencher main, locked NRV', '100'),
             ('WM-01', 'WM-P, section valves, nozzles over engines, sets, separators, boiler front', '15'), ('CO-01', 'CO2 room to the ER and AER nozzles', '50 / 32')]
    legend_col(s, ['FIRE', 'SW', 'FW', 'CO2'], lines, rows, [
        'Passenger ship rule: three fire pumps; a fire in one compartment must not stop all of them, so FP3 has its own chest and the '
        'emergency board [R6].',
        'Hydrants: four in the engine room (two a level), two in the auxiliary engine room (design basis FI-02).',
        'Drencher (DR-01, DR-02) for the vehicle decks is outside the machinery spaces and not drawn here.'])
    finish(s, 'JS8-802-fire-main-water-mist-and-co2')


if __name__ == '__main__':
    lower_plan()
    platform_plan()
    sections()
    engine_sheet('JV')
    engine_sheet('JL')
    shafting()
    exhaust()
    steam()
    ballast()
    fire()
    C.bind(OUT, MADE, 'JS6-JS8-engine-room-set.pdf')
    print('made', len(MADE))
