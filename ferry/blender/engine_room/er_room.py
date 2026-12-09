"""The Chisum's engine room and auxiliary engine room as one Blender scene.

python er_room.py OUTDIR [--fast] [--norender] [--views a,b,...]
Writes OUTDIR/chisum_engine_room.blend, chisum_engine_room.glb (static, decimated materials), renders, layout JSON.
"""
import sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_FERRY = os.environ.get('CHISUM_FERRY') or os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(_FERRY, 'blender'))           # lines.py: her hull lines
sys.path.append(os.path.join(_FERRY, 'yard', 'drawings'))       # cadsheet.py, if not beside this file
import bpy
from mathutils import Vector, Matrix
import wslib as W
import pbr
import jengine as J
import er_models as EM
import er_kit as K
from er_kit import put, pipe, valve, gauge, handrail, ladder, stair, light_fitting, sign, cyl_between
from wslib import box, cyl
from jengine import xform
import er_layout as LY
import lines as HL

T0 = time.time()


def hb(x, h):
    """Moulded half-breadth at x (ER coords) and height h above the keel."""
    return HL.hull_x(HL.Y(h), HL.Z(16.8 + x))


# ------------------------------------------------------------------ hull ---
def shell():
    """Ship's side (inner face of the plating, with frames) and the bottom/tank top, 0 <= x <= 30."""
    xs = [i * 0.3 for i in range(0, 101)]
    for s in (1, -1):
        verts, faces = [], []
        hs = [1.6 + 0.25 * j for j in range(21)]
        for i, x in enumerate(xs):
            for j, h in enumerate(hs):
                yv = max(hb(x, h), 0.3) - 0.02
                verts.append((x, s * yv, h))
        nh = len(hs)
        for i in range(len(xs) - 1):
            for j in range(nh - 1):
                a, b = i * nh + j, (i + 1) * nh + j
                f = (a, b, b + 1, a + 1) if s > 0 else (a, a + 1, b + 1, b)
                faces.append(f)
        me = bpy.data.meshes.new('shell')
        me.from_pydata(verts, [], faces)
        me.materials.append(W.mat('bulkhead'))
        ob = bpy.data.objects.new('shell', me)
        bpy.context.scene.collection.objects.link(ob)
        put('hull', ob)
        # frames every 0.6 m (web frames every 4th, deeper), side longitudinal stringer at 4.0
        for fr in range(28, 79):
            x = (fr - 28) * 0.6
            deep = fr % 4 == 0
            pts = []
            for h in [1.6 + 0.5 * j for j in range(11)]:
                pts.append((x, s * (max(hb(x, h), 0.3) - 0.02 - (0.18 if deep else 0.07) / 2), h))
            for a, b in zip(pts, pts[1:]):
                d = (0.012, abs(b[1] - a[1]) + (0.18 if deep else 0.08), b[2] - a[2])
                put('hull', box((0.012 if not deep else 0.014, (0.18 if deep else 0.07), (b[2] - a[2]) + 0.01),
                                (x, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), 'bulkhead'))
            if deep:
                put('hull', box((0.15, 0.012, 5.0), (x, s * (max(hb(x, 4.0), 0.3) - 0.2), 4.1), 'bulkhead'))
    # tank top forward of x 8.4, rising plated floor abaft it
    put('hull', box((21.6, 19.2, 0.02), (8.4 + 21.6 / 2, 0, 1.6), 'cast'))
    # bottom of the shaft space (rising), plated floor 2.2 to 2.6
    me = bpy.data.meshes.new('aftfloor')
    vs, fs = [], []
    for i, x in enumerate([0.0, 2.8, 5.6, 8.4]):
        z = 2.6 - 0.6 * x / 8.4
        w = max(hb(x, z + 0.05), 1.0) - 0.05
        vs += [(x, -w, z), (x, w, z)]
    for i in range(3):
        fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me.from_pydata(vs, [], fs)
    me.materials.append(W.mat('chequer'))
    ob = bpy.data.objects.new('aftfloor', me)
    bpy.context.scene.collection.objects.link(ob)
    put('floor', ob)


def bulkheads():
    for x, name in ((0.0, 'ER after bulkhead, frame 28'), (21.6, 'frame 64'), (30.0, 'AER forward bulkhead, frame 78')):
        holes = []
        segs = []
        w = 9.8
        if x == 21.6:
            # watertight sliding door at the centreline, 0.8 x 1.8, sill at the floor plates
            segs = [(-w, -0.4, 1.6, 6.6), (0.4, w, 1.6, 6.6), (-0.4, 0.4, 3.8, 6.6)]
        elif x == 0.0:
            segs = [(-w, -0.45, 1.6, 6.6), (0.45, w, 1.6, 6.6), (-0.45, 0.45, 6.2, 6.6), (-0.45, 0.45, 1.6, 4.7)]
        else:
            segs = [(-w, w, 1.6, 6.6)]
        for y0, y1, z0, z1 in segs:
            put('bulkheads', box((0.012, y1 - y0, z1 - z0), (x, (y0 + y1) / 2, (z0 + z1) / 2), 'bulkhead'))
        # vertical stiffeners every 0.7 m on the after face
        side = 1 if x > 0 else -1
        for k in range(-13, 14):
            y = k * 0.7
            if abs(y) < 0.6:
                continue
            put('bulkheads', box((0.12, 0.012, 4.9), (x - side * 0.06, y, 4.1), 'bulkhead'))
        if x == 21.6:
            # door frame and the sliding door (part open), yellow-black striped coaming
            put('doors', box((0.15, 1.0, 0.08), (21.6, 0, 3.84), 'jyellow'))
            for s in (-1, 1):
                put('doors', box((0.15, 0.08, 1.85), (21.6, s * 0.44, 2.92), 'jyellow'))
            put('doors', box((0.06, 0.85, 1.9), (21.68, 0.62, 2.95), 'machgrey', bevel=0.01))
            put('doors', box((0.4, 0.5, 0.5), (21.8, 1.4, 4.3), 'machgrey'))
            sign('WATERTIGHT DOOR - KEEP CLOSED AT SEA', (21.58, -1.2, 3.3), (0, -1, 0) if False else (0, 1, 0), 0.05, 'jyellow')


def deck_structure():
    """Main deck plating (6.6) with web beams every 4th frame and ordinary beams between, girders at y +-3.4."""
    put('deck', box((30.0, 19.6, 0.02), (15.0, 0, 6.61), 'deckhead'))
    for fr in range(28, 79):
        x = (fr - 28) * 0.6
        deep = fr % 4 == 0
        d = 0.7 if deep else 0.25
        put('deck', box((0.012, 19.4, d), (x, 0, 6.6 - d / 2), 'deckhead'))
        put('deck', box((0.15, 19.4, 0.015), (x, 0, 6.6 - d), 'deckhead'))
    for y in (-6.0, -3.4, 3.4, 6.0):
        put('deck', box((30.0, 0.012, 0.7), (15.0, y, 6.25), 'deckhead'))
        put('deck', box((30.0, 0.2, 0.015), (15.0, y, 5.9), 'deckhead'))


def floor_plates():
    """Chequered floor plates 1.0 x 0.7 m at 2.0 m with 6 mm joints; lifting plates edged yellow; nothing under the
    engines, gears, generating sets and the boiler (they stand on seatings below)."""
    holes = []
    for e in LY.EQ:
        if e['kind'] in ('engine', 'gear', 'genset', 'boiler') or e['tag'] in ('T-SL',):
            holes.append((e['x0'] - 0.05, e['x1'] + 0.05, e['y0'] - 0.05, e['y1'] + 0.05))
    holes.append((LY.CROSSOVER_STEP['x'] - 0.45, LY.CROSSOVER_STEP['x'] + 0.45, -9.5, 9.5))
    rnd = K.RND
    x = 8.4
    while x < 30.0 - 0.01:
        x1 = min(x + 1.0, 30.0)
        if x < 21.6 < x1:
            x1 = 21.6
        xm = (x + x1) / 2
        y = -9.5
        while y < 9.5:
            y1 = y + 0.7
            ym = (y + y1) / 2
            lim = hb(xm, 2.0) - 0.05
            if abs(ym) + 0.35 < lim and not any(a <= xm <= b and c <= ym <= d for a, b, c, d in holes) \
                    and not (21.55 < xm < 21.65):
                put('floor', box((x1 - x - 0.006, 0.694, 0.012), (xm, ym, 2.0), 'chequer'))
                if rnd.random() < 0.08:
                    for dx, dy, w, h in ((0, 0.33, x1 - x - 0.02, 0.025), (0, -0.33, x1 - x - 0.02, 0.025),
                                         ((x1 - x) / 2 - 0.02, 0, 0.025, 0.66), (-(x1 - x) / 2 + 0.02, 0, 0.025, 0.66)):
                        put('floor', box((w, h, 0.004), (xm + dx, ym + dy, 2.008), 'jyellow'))
                    put('floor', cyl(0.025, 0.006, (xm + 0.3, ym, 2.009), material='darksteel', verts=12))
            y = y1
        x = x1
    # the raised step over the SW cross-over, yellow nosing
    st = LY.CROSSOVER_STEP
    for s in (-1, 1):
        put('floor', box((st['w'], 8.6, 0.012), (st['x'], s * 4.9, 2.0 + st['h']), 'chequer'))
        for xx in (st['x'] - st['w'] / 2, st['x'] + st['w'] / 2):
            put('floor', box((0.012, 8.6, st['h']), (xx, s * 4.9, 2.0 + st['h'] / 2), 'chequer'))
            put('floor', box((0.05, 8.6, 0.015), (xx, s * 4.9, 2.0 + st['h'] + 0.005), 'jyellow'))
    put('floor', box((st['w'], 1.2, 0.012), (st['x'], 0, 2.0 + st['h']), 'chequer'))
    # floor plate bearers under the plates' edges (seen through the joints) and engine seatings
    for e in LY.EQ:
        if e['kind'] == 'engine':
            for yy in (e['y0'] + 0.25, e['y1'] - 0.25):
                put('hull', box((e['x1'] - e['x0'] + 0.4, 0.35, 0.65), ((e['x0'] + e['x1']) / 2, yy, 1.6 + 0.32), 'jgreen2'))
                for xx in [e['x0'] + 0.3 + i * 0.5 for i in range(13)]:
                    put('hull', box((0.03, 0.3, 0.3), (xx, yy + (0.15 if yy > (e['y0'] + e['y1']) / 2 else -0.15), 2.1), 'jgreen2'))
            # oil-stained well under the engine
            put('hull', box((e['x1'] - e['x0'] - 0.2, e['y1'] - e['y0'] - 0.8, 0.02), ((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2, 1.22), 'bilgeblk'))
        if e['kind'] == 'genset':
            put('hull', box((e['x1'] - e['x0'], e['y1'] - e['y0'], 0.4), ((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2, 1.8), 'jgreen2'))
        if e['kind'] == 'gear':
            put('hull', box((e['x1'] - e['x0'] + 0.2, e['y1'] - e['y0'] + 0.2, 0.0), ((e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2, 1.45), 'jgreen2'))


def platform():
    P = LY.PLATFORM
    # deck of the after platform x 0-8.4 (plated, chequer), beams under
    put('platform', box((8.4, 19.0, 0.012), (4.2, 0, P), 'chequer'))
    for x in [0.6 * i for i in range(15)]:
        put('platform', box((0.012, 19.0, 0.3), (x, 0, P - 0.15), 'bulkhead'))
        put('platform', box((0.12, 19.0, 0.012), (x, 0, P - 0.3), 'bulkhead'))
    # walkway before the ECR windows (grating) and the wing galleries
    put('platform', box((1.0, 19.0, 0.04), (8.9, 0, P), 'grating'))
    for g in LY.GALLERIES:
        y0, y1 = sorted((g['y0'], g['y1']))
        ym = (y0 + y1) / 2
        put('platform', box((g['x1'] - g['x0'], y1 - y0, 0.04), ((g['x0'] + g['x1']) / 2, ym, P), 'grating'))
        for x in [g['x0'] + 0.6 * i for i in range(int((g['x1'] - g['x0']) / 0.6) + 1)]:
            put('platform', box((0.012, y1 - y0, 0.22), (x, ym, P - 0.13), 'jgreen2'))
        edge = y0 if g['side'] > 0 else y1
        put('platform', box((g['x1'] - g['x0'], 0.012, 0.22), ((g['x0'] + g['x1']) / 2, edge, P - 0.13), 'jgreen2'))
        # stanchions to the tank top
        for x in (g['x0'] + 0.3, (g['x0'] + g['x1']) / 2, g['x1'] - 0.1):
            put('platform', cyl(0.06, 2.0, (x, edge + g['side'] * 0.1, 3.0), material='jgreen2', verts=12))
        # handrail along the inboard edge and the forward end, leaving the ladder head open
        s = g['side']
        handrail([(g['x0'] + 0.05, edge, P), (g['x1'] - 0.02, edge, P),
                  (g['x1'] - 0.02, s * 4.85, P)])
        handrail([(g['x1'] - 0.02, s * 5.6, P), (g['x1'] - 0.02, s * 9.4, P)])
    # walkway handrail along its forward edge, open at the centre ladder and onto the galleries
    for y0, y1 in ((-4.6, -0.5), (0.5, 4.6)):
        handrail([(9.4, y0, P), (9.4, y1, P)])
    # aft platform's forward edge from the ECR/workshop front to the walkway is solid: walls of the rooms
    # AER platform: port tanks/separators deck and starboard LO storage corner
    put('platform', box((8.2, 7.0, 0.012), (25.8, 6.1, P), 'chequer'))
    put('platform', box((4.5, 3.2, 0.012), (24.1, -8.1, P), 'chequer'))
    put('platform', box((1.0, 16.0, 0.04), (22.0 - 0.3, 0, P), 'grating'))
    handrail([(21.75, -6.5, P), (21.75, 2.0, P)])
    handrail([(22.2, 2.6, P), (29.6, 2.6, P)])
    handrail([(21.9, -6.5, P), (26.3, -6.5, P)])


def rooms():
    P = LY.PLATFORM
    H = 2.2
    for r in LY.ROOMS:
        x0, x1 = r['x0'], r['x1']
        y0, y1 = sorted((r['y0'], r['y1']))
        s = 1 if y0 > 0 else -1
        yi, yo = (y0, y1) if s > 0 else (y1, y0)
        walls = []
        # forward wall (x1), with windows for the ECR
        holes = []
        if r.get('windows'):
            for a, b in r['windows']:
                holes.append((a, b, r['win_sill'], r['win_head']))
        def wall_x(x, ya, yb, holes):
            ya, yb = sorted((ya, yb))
            edges = sorted({ya, yb, *[h[0] for h in holes], *[h[1] for h in holes]})
            for a, b in zip(edges, edges[1:]):
                mid = (a + b) / 2
                zs = [(0, H)]
                for h in holes:
                    if h[0] <= abs(mid) <= h[1] and (mid > 0) == (s > 0):
                        zs = [(0, h[2]), (h[3], H)]
                for z0, z1 in zs:
                    put('rooms', box((0.06, b - a, z1 - z0), (x, mid, P + (z0 + z1) / 2), 'bulkhead'))
        if x1 == 8.4:
            wall_x(x1, yi, yo, holes)
            for a, b in r.get('windows', []):
                put('glass', box((0.012, b - a, r['win_head'] - r['win_sill']), (x1, s * (a + b) / 2, P + (r['win_sill'] + r['win_head']) / 2), 'glasspane'))
                put('rooms', box((0.1, b - a + 0.08, 0.04), (x1, s * (a + b) / 2, P + r['win_sill']), 'darksteel'))
        elif x1 == 4.2:
            wall_x(x1, yi, yo, [])
        # inboard wall (y = yi) with door; outboard wall (yo) with door to the side passage if any
        for yw, door in ((yi, r.get('door_inboard')), (yo, r.get('door_outboard'))):
            segs = [(x0, x1)]
            if door:
                segs = [(x0, door[0]), (door[1], x1)]
                put('rooms', box(((door[1] - door[0]), 0.06, H - 2.0), ((door[0] + door[1]) / 2, yw, P + 2.0 + (H - 2.0) / 2), 'bulkhead'))
                put('doors', box(((door[1] - door[0]) - 0.04, 0.05, 1.98), ((door[0] + door[1]) / 2 - 0.0, yw, P + 1.0), 'machgrey', bevel=0.01))
                put('doors', box((0.12, 0.08, 0.025), (door[0] + 0.12, yw - s * 0.05, P + 1.05), 'steel'))
            for a, b in segs:
                if b - a > 0.01:
                    put('rooms', box((b - a, 0.06, H), ((a + b) / 2, yw, P + H / 2), 'bulkhead'))
        # lined deckhead
        put('rooms', box((x1 - x0, y1 - y0, 0.03), ((x0 + x1) / 2, (y0 + y1) / 2, P + H), 'deckhead'))
        sign(r['name'].upper(), ((x0 + x1) / 2, yi - s * 0.035, P + 2.05), (1, 0, 0) if s < 0 else (-1, 0, 0), 0.06, 'pipewhite')
    # group starter boards in the side passages
    for g in LY.GSP:
        y0, y1 = sorted((g['y0'], g['y1']))
        put('machines', box((g['x1'] - g['x0'], 0.6, 2.0), ((g['x0'] + g['x1']) / 2, (y0 + y1) / 2, 4.0 + 1.0), 'lightgrey', bevel=0.01))
        for i in range(6):
            xx = g['x0'] + 0.22 + i * 0.43
            put('machines', box((0.36, 0.01, 0.8), (xx, (y0 if abs(y0) > abs(y1) else y1) + (0.0), 4.0 + 1.3), 'lightgrey'))
        sign(g['tag'], ((g['x0'] + g['x1']) / 2, y0 - 0.01 if y0 < 0 else y0 - 0.01, 6.05), (1, 0, 0) if y0 < 0 else (1, 0, 0), 0.06, 'pipewhite')


def access():
    for l in LY.LADDERS:
        ladder(l['x_top'], l['x_bot'], l['y'], l['z_top'], l['z_bot'])
    s = LY.STAIR_MAIN
    stair(s['x0'], s['x1'], s['y0'], s['y1'], s['z_bot'], s['z_top'])
    # footboards along each engine bank at 3.4, with handrails and short ladders at the after end
    for e in LY.EQ:
        if e['kind'] != 'engine':
            continue
        yc = (e['y0'] + e['y1']) / 2
        for side in (1, -1):
            yb = yc + side * 1.55
            put('access', box((6.6, 0.4, 0.035), (15.2, yb, LY.FOOTBOARD_Z), 'grating'))
            for xx in (12.0, 13.6, 15.2, 16.8, 18.4):
                put('access', box((0.04, 0.42, 0.06), (xx, yb, LY.FOOTBOARD_Z - 0.04), 'jgreen2'))
                put('access', box((0.04, 0.04, 0.5), (xx, yc + side * 1.25, LY.FOOTBOARD_Z - 0.25), 'jgreen2'))
            handrail([(11.95, yb + side * 0.2, LY.FOOTBOARD_Z), (18.45, yb + side * 0.2, LY.FOOTBOARD_Z)], h=0.9, toe=False, posts=1.6)
            ladder(11.95, 11.55, yb, LY.FOOTBOARD_Z, 2.0, width=0.4)
    # escape trunk door at the after starboard corner of the platform
    put('doors', box((0.06, 0.7, 1.8), (0.04, -8.5, 4.9), 'jgreen2'))
    sign('EMERGENCY ESCAPE', (0.1, -8.5, 6.0), (0, -1, 0), 0.06, 'swgreen', 'pipewhite')
    sign('EMERGENCY ESCAPE', (21.55, -8.6, 6.0), (0, 1, 0), 0.06, 'swgreen', 'pipewhite')


def lifting():
    z = LY.RAIL_Z
    def ibeam(p0, p1):
        p0, p1 = Vector(p0), Vector(p1)
        d = (p1 - p0)
        L = d.length
        ang = math.atan2(d.y, d.x)
        for dz, h, w in ((0.0, 0.015, 0.16), (0.12, 0.24, 0.012), (0.24, 0.015, 0.16)):
            b = box((L, w, h), (0, 0, 0), 'jyellow')
            xform(b, Matrix.Translation((p0 + p1) / 2 + Vector((0, 0, dz))) @ Matrix.Rotation(ang, 4, 'Z'))
            put('rails', b)
    for r in LY.RAILS:
        ibeam((r['x0'], r['y'], z), (r['x1'], r['y'], z))
        K.sign(r['tag'] + '  SWL 3 t', ((r['x0'] + r['x1']) / 2, r['y'] - 0.09, z + 0.12), (1, 0, 0), 0.05, 'jyellow')
    for r in LY.CROSS_RAILS:
        ibeam((r['x'], r['y0'], z), (r['x'], r['y1'], z))
    # trolleys with chain blocks parked high, hooks up
    for x, y in ((19.6, 0.0), (10.0, 4.0), (10.0, -4.0)):
        put('rails', box((0.3, 0.25, 0.15), (x, y, z - 0.1), 'jyellow'))
        put('rails', box((0.22, 0.18, 0.3), (x, y, z - 0.35), 'jred', bevel=0.02))
        put('rails', W.torus(0.05, 0.012, (x, y, z - 0.58), axis=(1, 0, 0), material='jyellow', seg=16, rseg=6))


def exhausts():
    for ex in LY.EXHAUST:
        s = ex['side']
        # the two turbocharger outlets join over the free end, then the pipe crosses outboard in the bay and rises
        pts_a = [(18.07, s * (2.65 + 0.62), 5.18), (18.07, s * (2.65 + 0.62), ex['z'])]
        pts_b = [(18.07, s * (2.65 - 0.62), 5.18), (18.07, s * (2.65 - 0.62), ex['z']), (18.07, s * (2.65 + 0.62), ex['z'])]
        pipe('EXH', 500, pts_a, lag=True)
        pipe('EXH', 500, pts_b, lag=True)
        pipe('EXH', 700, [(18.07, s * (2.65 + 0.62), ex['z']), (18.07, s * 8.6, ex['z']), (18.07, s * 8.6, 6.6)], lag=True, tag=ex['tag'])
        # bellows at the engine
        for yy in (2.03, 3.27):
            put('pipes', W.torus(0.33, 0.03, (18.07, s * yy, 5.32), material='steel', seg=24, rseg=6))
        sign('HOT SURFACE', (18.07 - 0.6, s * 6.0, ex['z'] - 0.55), (1, 0, 0), 0.05, 'jyellow')
    # generating sets' exhausts to the starboard casing
    for tag, y in (('DG1', 1.6), ('DG2', -2.0), ('DG3', -5.6)):
        pipe('EXH', 250, [(25.0, y + 0.12, 3.5), (25.0, y + 0.12, 5.7), (25.0, -8.7, 5.7), (25.0, -8.7, 6.6)], lag=True)


def machinery():
    for e in LY.EQ:
        k = e['kind']
        if k == 'vpump':
            K.vpump(e)
        elif k == 'hpump':
            K.hpump(e)
        elif k == 'cooler':
            K.cooler(e)
        elif k == 'tank':
            K.tank(e)
        elif k in ('unit', 'skid', 'filter'):
            K.unit(e)
        elif k == 'vessel':
            K.vessel(e)
        elif k == 'receiver':
            K.vessel(e, horizontal=True)
        elif k == 'compressor':
            K.compressor(e)
        elif k == 'boiler':
            K.boiler(e)
        elif k == 'spares':
            K.spares(e)
        elif k == 'seachest':
            K.seachest(e)
        elif k == 'room':
            sep_room(e)
        elif k == 'unit':
            K.unit(e)


def sep_room(e):
    """Separator room on the AER platform: walls with a window, five separators inside in a row."""
    x0, x1, y0, y1 = e['x0'], e['x1'], e['y0'], e['y1']
    P = LY.PLATFORM
    for yy in (y0,):
        put('rooms', box((x1 - x0, 0.05, 2.3), ((x0 + x1) / 2, yy, P + 1.15), 'bulkhead'))
    for xx in (x0, x1):
        put('rooms', box((0.05, y1 - y0, 2.3), (xx, (y0 + y1) / 2, P + 1.15), 'bulkhead'))
    put('rooms', box((x1 - x0, y1 - y0, 0.03), ((x0 + x1) / 2, (y0 + y1) / 2, P + 2.3), 'deckhead'))
    for i, tag in enumerate(('FO-SEP1', 'FO-SEP2', 'FO-SEP3', 'LO-SEP1', 'LO-SEP2')):
        x = x0 + 0.9 + i * 1.4
        d = dict(tag=tag, x0=x - 0.5, x1=x + 0.5, y0=y0 + 0.4, y1=y0 + 1.3, z0=P, z1=P + 1.3)
        put('machines', box((1.0, 0.9, 0.7), (x, y0 + 0.85, P + 0.35), 'pipewhite', bevel=0.03))
        put('machines', cyl(0.36, 0.5, (x, y0 + 0.85, P + 0.95), material='pipewhite', bevel=0.03))
        put('machines', cyl(0.2, 0.15, (x, y0 + 0.85, P + 1.27), material='steel'))
        K.motor(x + 0.45, y0 + 0.85 + 0.0, P + 0.1, 0.16, 0.35, 'y')
        K.nameplate(d, (x, y0 + 0.39, P + 0.5), (1, 0, 0))
    sign('SEPARATOR ROOM', ((x0 + x1) / 2, y0 - 0.03, P + 2.15), (-1, 0, 0), 0.07, 'pipewhite')


def lighting():
    # fluorescent fittings between the web beams over the aisles, galleries and under the platform
    for x in [9.6 + 2.4 * i for i in range(9)]:
        for y in (0.0, 4.9, -4.9, 7.5, -7.5):
            if x > 21.4 and abs(y) > 7:
                continue
            light_fitting(x + 1.2, y, 5.82)
    for x in (1.2, 3.6, 6.0):
        for y in (0.0, 8.5, -8.5):
            light_fitting(x, y, 6.0)
    for x in (1.5, 4.0, 6.5):
        for y in (2.0, -2.0, 4.5, -4.5):
            light_fitting(x, y, 3.65)                     # in the shaft space, under the platform
    for x in (12.5, 15.5):
        for y in (6.5, -6.5):
            light_fitting(x, y, 3.75)                     # under the galleries


def piping():
    """The main runs of each system, as the design basis section 3 lists them (simplified to the visible pipes)."""
    for s in (1, -1):
        # --- fire main along each side at 3.6 m, hydrants with hose boxes
        y = s * 8.9
        pipe('FIRE', 125, [(0.6, y, 3.6), (29.4, y, 3.6)], tag='FI-02')
        for x in (10.5, 20.0, 27.0):
            valve((x, y, 3.6), (1, 0, 0), 65, 'globe', hw='jred')
            put('machines', box((0.5, 0.25, 0.7), (x + 0.6, s * 8.7, 3.0), 'firered', bevel=0.02))
            sign('FIRE HOSE', (x + 0.6, s * 8.57, 3.45), (-s, 0, 0) if False else ((1, 0, 0) if s > 0 else (-1, 0, 0)), 0.04, 'firered', 'pipewhite')
        # --- SW: chest -> strainer -> cross-over (under the step at x 20.9)
        pipe('SW', 300, [(15.9, s * 8.5, 2.45), (20.9, s * 8.5, 2.45), (20.9, s * 8.5, 1.85), (20.9, 0, 1.85)], tag='SW-01')
        # --- LO cooler <-> pumps <-> filter, on the side under the gallery
        pipe('LO', 125, [(9.55, s * 5.55, 2.55), (9.55, s * 5.55, 3.25), (9.0, s * 7.95, 3.25), (9.0, s * 7.95, 3.05)], tag='LO-02')
        pipe('LO', 125, [(12.1, s * 7.95, 3.05), (12.1, s * 7.95, 3.4), (10.9, s * 6.3, 3.4), (10.9, s * 6.3, 3.3)], tag='LO-02')
        pipe('LO', 125, [(10.9, s * 6.3, 2.0), (10.9, s * 6.3, 1.85), (11.3, s * 4.5, 1.85)], tag='LO-02')
        valve((9.55, s * 5.55, 3.0), (0, 0, 1), 125, 'butterfly', hw='lub')
        # --- jacket water: pumps -> engine (risers from under the floor), cooler
        pipe('FW', 125, [(12.95, s * 5.65, 3.4), (12.95, s * 5.65, 3.65), (16.0, s * 7.9, 3.65), (16.0, s * 7.9, 3.1)], tag='FW-02')
        pipe('FW', 125, [(12.8, s * 8.0, 2.75), (12.2, s * 8.0, 2.75), (12.2, s * 8.0, 1.85), (16.9, s * 1.55, 1.85),
                         (16.9, s * 1.55, 2.2)], tag='FW-01')
        valve((12.2, s * 8.0, 2.3), (0, 0, 1), 125, 'globe', hw='fwblue')
    # --- SW pumps: suction from the cross-over, discharge main along the port side
    pipe('SW', 250, [(17.2, 5.9, 2.25), (17.2, 4.95, 2.25), (17.2, 4.95, 1.85), (20.9, 4.95, 1.85)], tag='SW-02')
    pipe('SW', 250, [(18.3, 5.9, 2.25), (18.3, 4.9, 2.25), (18.3, 4.9, 1.9)], tag='SW-02')
    pipe('SW', 200, [(17.45, 5.9, 3.0), (17.45, 7.2, 3.0), (16.4, 7.2, 3.0), (16.4, 8.05, 3.0)], tag='SW-04')
    pipe('SW', 150, [(17.45, 7.2, 3.0), (17.45, 7.2, 5.3), (19.1, 7.2, 5.3), (19.1, -7.2, 5.3), (16.4, -7.2, 5.3),
                     (16.4, -7.2, 3.0), (16.4, -8.05, 3.0)], tag='SW-05')
    for s in (1, -1):
        pipe('SW', 150, [(19.1, s * 3.27, 5.3), (18.6, s * 3.27, 5.3), (18.6, s * 3.27, 3.6), (18.3, s * 3.27, 3.6)], tag='SW-05')
    valve((17.45, 6.5, 3.0), (0, 1, 0), 200, 'sdnr', hw='swgreen')
    # emergency bilge suction on SW-P1, red handwheel on a spindle
    pipe('BILGE', 250, [(17.0, 6.2, 2.25), (17.0, 7.7, 2.25), (17.0, 7.7, 1.75)], tag='SW-03')
    valve((17.0, 7.2, 2.25), (0, 1, 0), 250, 'sdnr', hw='jred', spindle_up=0.25)
    sign('EMERGENCY BILGE SUCTION', (17.0, 7.75, 3.3), (1, 0, 0), 0.04, 'jred', 'pipewhite')
    # --- fuel: booster unit on the port gallery -> supply header -> both engines (and return)
    for dz, tag in ((0.0, 'FO-11'), (0.12, 'FO-12')):
        pipe('HFO', 50, [(16.6, 5.4, 4.3 + dz), (17.35, 5.4, 4.3 + dz), (17.35, 1.6, 4.3 + dz), (17.35, 1.6, 2.25 + dz)], tag=tag, bands=True)
        pipe('HFO', 32, [(17.35, 1.6, 4.3 + dz), (17.35, 0.5, 5.25 + dz), (17.35, -1.6, 5.25 + dz), (17.35, -1.6, 2.25 + dz)], tag=tag)
    # --- starting air: AER receivers through the bulkhead to each engine
    pipe('AIR', 50, [(29.2, 4.0, 2.4), (28.6, 4.0, 2.4), (28.6, 4.0, 5.35), (21.8, 0.5, 5.35), (17.6, 0.5, 5.35)], tag='AIR-03')
    for s in (1, -1):
        pipe('AIR', 50, [(17.6, 0.5, 5.35), (17.6, s * 1.35, 5.35), (17.6, s * 1.35, 2.3)], tag='AIR-03')
    valve((17.6, 1.35, 3.0), (0, 0, 1), 50, 'globe', hw='airgrey')
    # --- control air ring from the gallery compressor
    pipe('CAIR', 25, [(11.8, -6.4, 5.3), (11.8, -2.0, 5.5), (11.8, 2.0, 5.5), (12.6, 5.3, 5.3)], tag='AIR-06')
    # --- bilge main (visible part): valve chest by BG-P1
    pipe('BILGE', 125, [(18.3, -5.9, 2.25), (18.3, -4.95, 2.25), (18.3, -4.95, 1.85), (11.5, -0.3, 1.85)], tag='BG-01')
    for i in range(4):
        valve((18.3 + 0.0, -4.95, 2.25 + 0.0), (0, 1, 0), 80, 'sdnr', hw='bilgeblk') if i == 0 else None
    # --- steam main and the booster unit tracing (silver)
    pipe('STEAM', 65, [(27.7, -6.5, 6.0), (22.0, -6.5, 6.2), (22.0, 3.0, 6.2), (16.8, 6.0, 6.2), (16.8, 6.0, 5.6)], lag=True, tag='ST-05')
    # --- ballast/heeling cross-over (300) at the heeling pump
    pipe('BAL', 300, [(29.0, -9.0, 2.4), (29.0, -0.7, 2.4)], tag='BA-02')
    pipe('BAL', 300, [(29.0, 0.7, 2.4), (29.0, 9.0, 2.4)], tag='BA-02')
    for yy in (-8.0, 8.0):
        valve((29.0, yy, 2.4), (0, 1, 0), 300, 'butterfly', hw='swgreen')
    # --- sounding pipes with self-closing cocks
    for x, y in ((11.5, 0.3), (20.5, 7.8), (20.5, -7.8), (25.0, -0.3)):
        pipe('SOUND', 50, [(x, y, 1.6), (x, y, 2.6)], bands=False, flanges=False)
        put('valves', cyl(0.04, 0.08, (x, y, 2.64), material='brass'))
    # --- CO2 nozzles under the deck and water mist over the engines
    for x in (10.5, 13.5, 16.5, 19.5):
        for y in (0.0, 5.0, -5.0):
            put('instr', cyl(0.02, 0.12, (x, y, 5.8), material='brass', verts=8))
    for s in (1, -1):
        pipe('FIRE', 25, [(11.9, s * 2.65, 5.5), (18.5, s * 2.65, 5.5)], bands=False, flanges=False, tag='WM-01')
    # pipes to the generating sets (fuel, air) and the boiler feed
    for tag, y in (('DG1', 1.6), ('DG2', -2.0), ('DG3', -5.6)):
        pipe('MDO', 25, [(28.9, 6.0, 4.1), (28.9, 6.0, 4.6) if y > 0 else (28.9, 6.0, 5.6), (26.6, y + 0.6, 4.6 if y > 0 else 5.6), (26.6, y + 0.6, 3.0)], tag='FO-15')


def signs():
    sign('DANGER  CO2  -  LEAVE WHEN THE ALARM SOUNDS', (9.0, -9.3, 5.2), (1, 0, 0), 0.055, 'jred', 'pipewhite')
    sign('HEARING PROTECTION MUST BE WORN', (8.43, 3.0, 5.2), (0, 1, 0) if False else (0, -1, 0), 0.05, 'fwblue', 'pipewhite')
    sign('ENGINE ROOM  -  JOHANSSON JV 12-36  x 2', (0.05, 3.5, 5.6), (0, -1, 0), 0.07, 'jnavy', 'pipewhite')
    sign('AUXILIARY ENGINE ROOM', (21.65, 4.0, 3.6), (0, 1, 0), 0.07, 'jnavy', 'pipewhite')
    for s in (1, -1):
        sign('ME1' if s > 0 else 'ME2', (11.83, s * 2.65, 3.1), (0, -1, 0) if True else (0, 1, 0), 0.12, 'jnavy', 'pipewhite')


# ------------------------------------------------------------------ build ---
def collect(coll_name, fams):
    coll = bpy.data.collections.new(coll_name)
    bpy.context.scene.collection.children.link(coll)
    for fam in fams:
        objs = K.BIN.pop(fam, [])
        if not objs:
            continue
        # join in chunks to keep the join fast
        chunk = 400
        for i in range(0, len(objs), chunk):
            ob = W.join(objs[i:i + chunk], f'{coll_name}_{fam}_{i // chunk}')
            for c in list(ob.users_collection):
                c.objects.unlink(ob)
            coll.objects.link(ob)
    return coll


def place_model(m, loc, rot_y_deg=0.0):
    arm = m.arm
    arm.location = loc
    arm.rotation_euler = (0, math.radians(rot_y_deg), 0)
    ad = arm.animation_data
    ad.action = m.actions['Operate']
    J.__dict__  # noqa
    W._assign_slot(ad, m.actions['Operate'])


def build_scene():
    W.reset()
    models = {}
    # main engines: the engine's after end at x 11.85, crankshaft 2.42 m above the keel there, rising 2 deg forward
    for tag, hand, y in (('ME1', 1, 2.65), ('ME2', -1, -2.65)):
        m = J.build_jv12(hand, tag)
        m.build()
        place_model(m, (11.85, y, 2.42), -2.0)
        models[tag] = m
    for tag, hand in (('PT-P', 1), ('PT-S', -1)):
        m = EM.build_train(hand, tag)
        m.build()
        place_model(m, (0, 0, 0))
        models[tag] = m
    # generating sets: alternator forward; the set model has its alternator aft (X < 0), so turn it 180 deg
    for tag, y in (('DG1', 1.6), ('DG2', -2.0), ('DG3', -5.6)):
        m = J.build_jl8(1, tag)
        m.build()
        arm = m.arm
        arm.location = (24.45 - 0.2, y, 2.0 + 0.62 + 0.13 + 0.08)
        arm.rotation_euler = (0, 0, math.radians(180))
        ad = arm.animation_data
        ad.action = m.actions['Operate']
        W._assign_slot(ad, m.actions['Operate'])
        models[tag] = m
    # the room
    shell()
    bulkheads()
    deck_structure()
    floor_plates()
    platform()
    rooms()
    access()
    lifting()
    exhausts()
    machinery()
    piping()
    lighting()
    signs()
    collect('ER_structure', ['hull', 'bulkheads', 'floor', 'platform', 'rooms', 'doors', 'glass'])
    collect('ER_deck', ['deck'])
    collect('ER_access', ['access', 'rails'])
    collect('ER_machinery', ['machines', 'tanks'])
    collect('ER_piping', ['pipes', 'valves', 'supports', 'instr'])
    collect('ER_lights', ['lights', 'lamps'])
    collect('ER_labels', ['labels'])
    for k in list(K.BIN):
        collect('ER_misc', [k])
    return models


# ---------------------------------------------------------------- render ---
VIEWS = {
    # name: (camera location, target, lens, hide deck)
    'overview': ((-4.0, 16.0, 17.0), (13.0, 0.0, 2.5), 24, True),
    'aisle': ((9.9, 0.0, 3.65), (19.0, 0.0, 2.8), 18, False),
    'gallery_port': ((9.8, 6.2, 5.6), (17.5, 2.2, 3.4), 20, False),
    'shaftspace': ((1.2, 1.5, 3.2), (9.0, 3.2, 2.3), 18, False),
    'aer': ((22.0, 2.9, 3.7), (27.5, -5.5, 2.6), 16, False),
    'engine_top': ((20.3, 0.3, 4.9), (13.0, 2.65, 3.5), 20, False),
}


def render_views(out, names, fast):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24 if fast else (40 if '--mid' in sys.argv else 96)
    sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 24
    sc.render.resolution_x, sc.render.resolution_y = ((960, 600) if fast else ((1440, 900) if '--mid' in sys.argv else (1920, 1200)))
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.022, 0.025, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    sc.world = w
    # fill lights so the noise converges: area lights just under the deck over each aisle
    fills = []
    for x in (4.0, 12.0, 17.0, 26.0):
        for y in (0.0, 6.0, -6.0):
            ld = bpy.data.lights.new('fill', 'AREA')
            ld.energy = 170
            ld.size = 2.0
            ld.color = (1.0, 0.96, 0.9)
            lo = bpy.data.objects.new('fill', ld)
            lo.location = (x, y, 5.6 if x > 8.4 else 3.6)
            sc.collection.objects.link(lo)
            fills.append(lo)
    cd = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    deck = bpy.data.collections['ER_deck']
    sc.frame_set(30)
    sd = bpy.data.lights.new('sun', 'SUN')
    sd.energy = 2.5
    sd.angle = 0.2
    sun = bpy.data.objects.new('sun', sd)
    sun.rotation_euler = (0.5, 0.25, 0.6)
    sc.collection.objects.link(sun)
    for name in names:
        loc, tgt, lens, hide = VIEWS[name]
        cam.location = loc
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        cd.lens = lens
        cd.clip_start = 0.05
        for o in deck.objects:
            o.hide_render = hide
        sun.hide_render = not hide          # daylight only for the cut-away overview
        for o in bpy.data.collections['ER_lights'].objects:
            o.hide_render = False
        sc.render.filepath = os.path.join(out, f'ER_{name}.png')
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print('rendered', name, round(time.time() - t), 's', flush=True)
    for o in deck.objects:
        o.hide_render = False


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    fast = '--fast' in sys.argv
    views = list(VIEWS)
    for a in sys.argv:
        if a.startswith('--views='):
            views = a.split('=', 1)[1].split(',')
    if '--from-blend' in sys.argv:          # render only, from the saved scene
        bpy.ops.wm.open_mainfile(filepath=os.path.join(out, 'chisum_engine_room.blend'))
        render_views(out, views, fast)
        print('DONE', round(time.time() - T0), 's')
        return
    models = build_scene()
    print('built in', round(time.time() - T0), 's; objects', len(bpy.data.objects), flush=True)
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, J.NF
    tris = 0
    for o in bpy.data.objects:
        if o.type == 'MESH':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('triangles', tris, flush=True)
    layout = dict(axes='x fwd of frame 28, y to port, z above keel (m)', equipment=LY.EQ,
                  pipes=K.PIPES, models={k: dict(title=m.title, parts=len(m.order)) for k, m in models.items()},
                  check=LY.check(), clear=LY.footprint_clear(), triangles=tris)
    with open(os.path.join(out, 'chisum_engine_room_layout.json'), 'w') as f:
        json.dump(layout, f, indent=1, default=str)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'chisum_engine_room.blend'), compress=True)
    if '--norender' not in sys.argv:
        render_views(out, views, fast)
    print('DONE', round(time.time() - T0), 's')


if __name__ == '__main__':
    main()
