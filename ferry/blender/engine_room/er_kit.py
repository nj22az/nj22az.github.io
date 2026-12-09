"""Engine-room kit: structure, pipes with ISO 14726 bands, valves, pumps, coolers, tanks, handrails, ladders, stairs,
lights and signs. Everything is built in engine-room coordinates (x fwd of frame 28, y to port, z above keel) as plain
mesh objects; er_room.py joins them by family and puts them into collections."""
import math, random
from mathutils import Vector, Matrix
import bpy
import wslib as W
from wslib import box, cyl, tube, lathe
from jengine import xform, rx, frame_matrix

RND = random.Random(28)
BIN = {}          # family -> list of objects


def put(fam, *objs):
    for o in objs:
        if isinstance(o, (list, tuple)):
            put(fam, *o)
        elif o is not None:
            BIN.setdefault(fam, []).append(o)


def cyl_between(p0, p1, r, mat, verts=16):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    o = cyl(r, d.length, tuple((p0 + p1) / 2), axis=tuple(d.normalized()), material=mat, verts=verts)
    return o


def hexbolt(p, axis, a=0.024):
    p, ax = Vector(p), Vector(axis).normalized()
    return [cyl(a * 0.6, a * 0.12, tuple(p), axis=tuple(ax), material='steel', verts=12),
            cyl(a * 0.577, a * 0.6, tuple(p + ax * a * 0.36), axis=tuple(ax), material='darksteel', verts=6)]


def flange_at(p, axis, r_pipe, fam, bolts=None):
    """A bolted flange pair across a pipe at p."""
    ax = Vector(axis).normalized()
    R = r_pipe * 1.75 + 0.02
    out = [cyl(R, 0.028, tuple(Vector(p) - ax * 0.015), axis=tuple(ax), material='darksteel', verts=24),
           cyl(R, 0.028, tuple(Vector(p) + ax * 0.015), axis=tuple(ax), material='darksteel', verts=24)]
    n = bolts or (4 if r_pipe < 0.04 else 8 if r_pipe < 0.11 else 12)
    # a perpendicular basis
    u = ax.orthogonal().normalized()
    v = ax.cross(u)
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        q = Vector(p) + (u * math.cos(a) + v * math.sin(a)) * (R - 0.018 - r_pipe * 0.1)
        out.append(cyl(0.008 + r_pipe * 0.05, 0.1, tuple(q), axis=tuple(ax), material='steel', verts=6))
    put(fam, out)


# ---------------------------------------------------------------- pipes ---
# ISO 14726: main colour, additional (service) colour
SERVICE = {
    'SW':   ('swgreen', 'jyellow'),         # cooling sea water
    'BAL':  ('swgreen', 'violet'),
    'FW':   ('fwblue', 'violet'),           # cooling fresh water
    'HFO':  ('oilbrn', 'bilgeblk'),
    'MDO':  ('oilbrn', 'jyellow'),
    'LO':   ('lub', 'jyellow'),
    'HYD':  ('lub', 'airgrey'),
    'STEAM': ('steamsil', None),
    'AIR':  ('airgrey', 'jred'),            # starting air
    'CAIR': ('airgrey', 'violet'),          # control air
    'FIRE': ('firered', 'swgreen'),
    'DREN': ('firered', 'violet'),
    'BILGE': ('bilgeblk', 'swgreen'),
    'SOUND': ('maroon', None),
    'EXH':  ('lagging', None),
}
PIPES = []          # (service, dn, points) for the drawings


def pipe(service, dn, pts, lag=False, flanges=True, bands=True, fam='pipes', tag=None):
    """A pipe of nominal bore dn (mm) through pts (polyline, sharp bends get elbows). Painted in the main colour, with
    the service band (main, additional, main) at each end, every ~4 m and at every flange; lagged if lag."""
    main, add = SERVICE[service]
    r = dn / 2000.0 + 0.004
    if lag:
        r_out = r + 0.04 + dn / 4000.0
    pts = [Vector(p) for p in pts]
    PIPES.append(dict(service=service, dn=dn, pts=[tuple(p) for p in pts], tag=tag))
    mat_ = 'lagging' if lag else main
    rr = r_out if lag else r
    # straight runs, with a sphere-ish elbow at every corner
    for a, b in zip(pts, pts[1:]):
        if (b - a).length < 1e-4:
            continue
        put(fam, cyl_between(a, b, rr, mat_, verts=20 if dn >= 100 else 12))
    for p in pts[1:-1]:
        put(fam, W.sphere(rr * 1.02, tuple(p), mat_, seg=16 if dn >= 100 else 10))
    if lag:
        # cladding straps every 0.6 m
        for a, b in zip(pts, pts[1:]):
            L = (b - a).length
            d = (b - a).normalized() if L > 0 else Vector((1, 0, 0))
            n = int(L / 0.6)
            for i in range(1, n + 1):
                q = a + d * (i * L / (n + 1))
                put(fam, W.torus(rr + 0.002, 0.004, tuple(q), axis=tuple(d), material='darksteel', seg=24, rseg=4))
        return
    if flanges:
        for a, b in zip(pts, pts[1:]):
            L = (b - a).length
            if L > 3.5:
                d = (b - a).normalized()
                n = int(L / 3.0)
                for i in range(1, n + 1):
                    flange_at(a + d * (i * L / (n + 1)), d, r, fam)
    if bands and add:
        for a, b in zip(pts, pts[1:]):
            L = (b - a).length
            if L < 0.8:
                continue
            d = (b - a).normalized()
            for t in ([0.5] if L < 4 else [0.25, 0.75]):
                q = a + d * (L * t)
                put(fam, cyl(rr + 0.003, 0.09, tuple(q - d * 0.07), axis=tuple(d), material=main, verts=20))
                put(fam, cyl(rr + 0.003, 0.05, tuple(q), axis=tuple(d), material=add, verts=20))
                put(fam, cyl(rr + 0.003, 0.09, tuple(q + d * 0.07), axis=tuple(d), material=main, verts=20))
    # supports: a hanger every 2.5 m on horizontal runs (to the structure above)
    for a, b in zip(pts, pts[1:]):
        if abs(a.z - b.z) > 0.05:
            continue
        L = (b - a).length
        d = (b - a).normalized() if L > 0 else Vector((1, 0, 0))
        n = int(L / 2.5)
        for i in range(1, n + 1):
            q = a + d * (i * L / (n + 1))
            put('supports', W.torus(rr + 0.008, 0.006, tuple(q), axis=tuple(d), material='galv', seg=16, rseg=4))
            put('supports', box((0.05, 0.05, 0.05), (q.x, q.y, q.z - rr - 0.03), 'galv'))


def valve(p, axis, dn, kind='globe', hw='darksteel', fam='valves', spindle_up=0.0):
    """Valve body on a pipe at p, axis = pipe direction; handwheel up (+z) or on an extended spindle."""
    p, ax = Vector(p), Vector(axis).normalized()
    r = dn / 2000.0 + 0.004
    out = [cyl(r * 1.9 + 0.02, max(0.12, r * 4), tuple(p), axis=tuple(ax), material='cast', verts=20)]
    for s in (-1, 1):
        out.append(cyl(r * 1.75 + 0.02, 0.025, tuple(p + ax * s * max(0.06, r * 2)), axis=tuple(ax), material='darksteel', verts=20))
    if kind in ('globe', 'sdnr', 'gate'):
        h = 0.12 + r * 2.5
        up = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
        out.append(cyl(r * 0.9 + 0.02, h, tuple(p + up * h / 2), axis=tuple(up), material='cast', verts=16))
        sp = h + 0.05 + spindle_up
        out.append(cyl(0.008, sp, tuple(p + up * sp / 2), axis=tuple(up), material='steel', verts=8))
        out.append(W.torus(0.05 + r * 1.2, 0.009, tuple(p + up * sp), axis=tuple(up), material=hw, seg=24, rseg=6))
        for i in range(3):
            a = 2 * math.pi * i / 3
            u = up.orthogonal().normalized()
            v = up.cross(u)
            q = p + up * sp + (u * math.cos(a) + v * math.sin(a)) * (0.025 + r * 0.6)
            out.append(cyl_between(p + up * sp, q, 0.005, hw, 6))
    elif kind == 'butterfly':
        up = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
        out.append(box((0.08, 0.08, 0.12), tuple(p + up * (r * 2 + 0.08)), hw))
        out.append(box((0.22, 0.025, 0.025), tuple(p + up * (r * 2 + 0.15) + ax * 0.08), hw))
    put(fam, out)


def gauge(p, normal, r=0.05, fam='instr'):
    n = Vector(normal).normalized()
    put(fam, [cyl(r, 0.035, tuple(Vector(p)), axis=tuple(n), material='darksteel', verts=24),
              cyl(r * 0.9, 0.006, tuple(Vector(p) + n * 0.019), axis=tuple(n), material='white', verts=24),
              cyl(0.006, 0.08, tuple(Vector(p) - n * 0.05 - Vector((0, 0, 0.04))), material='brass', verts=6)])


# ------------------------------------------------------------- machinery ---
def motor(cx, cy, z0, r, L, axis='z', colour='motorblue', fam='machines'):
    """Induction motor with cooling ribs, fan cowl and terminal box. axis 'z' (vertical, feet down) or 'x'/'y'."""
    out = []
    if axis == 'z':
        out.append(cyl(r, L, (cx, cy, z0 + L / 2), material=colour, verts=32, bevel=0.01))
        for i in range(16):
            a = 2 * math.pi * i / 16
            out.append(box((0.012, 0.012, L * 0.8), (cx + r * math.cos(a), cy + r * math.sin(a), z0 + L * 0.45), colour))
        out.append(cyl(r * 1.02, L * 0.2, (cx, cy, z0 + L + L * 0.1), material=colour, verts=32))
        out.append(box((r * 0.7, r * 0.6, r * 0.5), (cx + r * 0.95, cy, z0 + L * 0.6), colour))
        out.append(box((0.07, 0.004, 0.045), (cx, cy - r - 0.004, z0 + L * 0.5), 'jbadge'))
    else:
        ax = (1, 0, 0) if axis == 'x' else (0, 1, 0)
        c = Vector((cx, cy, z0 + r + 0.02))
        out.append(cyl(r, L, tuple(c), axis=ax, material=colour, verts=32, bevel=0.01))
        for i in range(16):
            a = 2 * math.pi * i / 16
            off = Vector((0, r * math.cos(a), r * math.sin(a))) if axis == 'x' else Vector((r * math.cos(a), 0, r * math.sin(a)))
            if off.z < -r * 0.6:
                continue
            out.append(box((L * 0.8, 0.012, 0.012) if axis == 'x' else (0.012, L * 0.8, 0.012), tuple(c + off), colour))
        d = Vector(ax)
        out.append(cyl(r * 1.02, L * 0.2, tuple(c - d * (L * 0.55)), axis=ax, material=colour, verts=32))
        out.append(box((r * 0.6, r * 0.6, r * 0.45), tuple(c + Vector((0, 0, r * 0.95))), colour))
        out.append(box((L * 0.8, r * 1.6, 0.04) if axis == 'x' else (r * 1.6, L * 0.8, 0.04), (cx, cy, z0 + 0.02), colour))
    put(fam, out)


def vpump(e, fam='machines'):
    x, y = (e['x0'] + e['x1']) / 2, (e['y0'] + e['y1']) / 2
    w = min(e['x1'] - e['x0'], abs(e['y1'] - e['y0']))
    z0, z1 = e['z0'], e['z1']
    H = z1 - z0
    out = [box((w * 1.05, w * 1.05, 0.06), (x, y, z0 + 0.03), 'machgrey', bevel=0.01)]
    # volute casing
    out.append(cyl(w * 0.42, H * 0.18, (x, y, z0 + 0.06 + H * 0.09), material='machgrey', verts=32, bevel=0.01))
    for i in range(12):
        a = 2 * math.pi * i / 12
        out += hexbolt((x + w * 0.39 * math.cos(a), y + w * 0.39 * math.sin(a), z0 + 0.06 + H * 0.18), (0, 0, 1), 0.02)
    # suction and discharge branches with flanges, facing the pipes (+-x)
    zc = z0 + 0.06 + H * 0.09
    out.append(cyl(w * 0.16, w * 0.45, (x - w * 0.42, y, zc), axis=(1, 0, 0), material='machgrey'))
    out.append(cyl(w * 0.26, 0.03, (x - w * 0.65, y, zc), axis=(1, 0, 0), material='darksteel'))
    out.append(cyl(w * 0.13, w * 0.45, (x + w * 0.42, y, zc + H * 0.04), axis=(1, 0, 0), material='machgrey'))
    out.append(cyl(w * 0.22, 0.03, (x + w * 0.65, y, zc + H * 0.04), axis=(1, 0, 0), material='darksteel'))
    # lantern with the coupling window
    out.append(cyl(w * 0.3, H * 0.22, (x, y, z0 + H * 0.35), material='machgrey', verts=24))
    out.append(box((w * 0.3, w * 0.62, H * 0.1), (x, y, z0 + H * 0.35), 'jyellow'))
    put(fam, out)
    motor(x, y, z0 + H * 0.46, w * 0.36, H * 0.48, 'z', fam=fam)
    gauge((x + w * 0.45, y + w * 0.1, zc + H * 0.2), (0, -1, 0))
    nameplate(e, (x, y - w * 0.6, z0 + H * 0.25), (1, 0, 0))


def hpump(e, fam='machines'):
    x0, x1 = e['x0'], e['x1']
    y = (e['y0'] + e['y1']) / 2
    z0, z1 = e['z0'], e['z1']
    H = z1 - z0
    L = x1 - x0
    w = abs(e['y1'] - e['y0'])
    out = [box((L, w, 0.08), ((x0 + x1) / 2, y, z0 + 0.04), 'machgrey', bevel=0.01)]
    # screw pump body (aft) and its coupling guard
    out.append(cyl(w * 0.32, L * 0.38, (x0 + L * 0.21, y, z0 + 0.08 + w * 0.36), axis=(1, 0, 0), material='machgrey', verts=24, bevel=0.01))
    out.append(cyl(w * 0.2, w * 0.4, (x0 + L * 0.21, y, z0 + 0.08 + w * 0.72), material='machgrey'))
    out.append(cyl(w * 0.3, 0.03, (x0 + L * 0.21, y, z0 + 0.08 + w * 0.93), material='darksteel'))
    out.append(box((L * 0.12, w * 0.55, w * 0.5), (x0 + L * 0.46, y, z0 + 0.08 + w * 0.36), 'jyellow', bevel=0.01))
    put(fam, out)
    motor(x0 + L * 0.75, y, z0 + 0.06, min(w * 0.4, H * 0.4), L * 0.42, 'x', fam=fam)


def cooler(e, fam='machines'):
    x0, x1 = e['x0'], e['x1']
    y = (e['y0'] + e['y1']) / 2
    r = min(abs(e['y1'] - e['y0']), e['z1'] - e['z0']) / 2
    zc = (e['z0'] + e['z1']) / 2
    L = x1 - x0
    out = [cyl(r, L * 0.82, ((x0 + x1) / 2, y, zc), axis=(1, 0, 0), material='machgrey', verts=32)]
    for xe, s in ((x0 + L * 0.05, -1), (x1 - L * 0.05, 1)):
        out.append(cyl(r * 1.12, 0.05, (xe - s * L * 0.035, y, zc), axis=(1, 0, 0), material='machgrey', verts=32))
        out.append(lathe([(r * 1.05, 0), (r * 1.0, L * 0.05), (r * 0.5, L * 0.09), (0, L * 0.095)], material='machgrey', seg=32,
                         name='cap'))
        xform(out[-1], Matrix.Translation((xe - s * L * 0.01, y, zc)) @ Matrix(((0, 0, s, 0), (0, 1, 0, 0), (-s, 0, 0, 0), (0, 0, 0, 1))))
        for i in range(16):
            a = 2 * math.pi * i / 16
            out += hexbolt((xe - s * L * 0.035 + s * 0.03, y + r * 1.06 * math.cos(a), zc + r * 1.06 * math.sin(a)), (s, 0, 0), 0.022)
    for xs in (x0 + L * 0.2, x1 - L * 0.2):
        out.append(box((0.12, r * 1.6, zc - r * 0.6 - e['z0'] + 0.3), (xs, y, (zc - r * 0.6 + e['z0'] - 0.3) / 2 + 0.0), 'machgrey'))
    # shell nozzles
    for xs in (x0 + L * 0.25, x1 - L * 0.25):
        out.append(cyl(r * 0.28, r * 0.5, (xs, y, zc + r * 1.1), material='machgrey'))
        out.append(cyl(r * 0.4, 0.03, (xs, y, zc + r * 1.35), material='darksteel'))
    put(fam, out)
    gauge((x0 + L * 0.35, y, zc + r + 0.08), (0, 0, 1) if False else (0, -1 if y > 0 else 1, 0))
    nameplate(e, (x0 + L * 0.5, y - (r + 0.002) * (1 if y > 0 else -1), zc), (1, 0, 0) if y > 0 else (-1, 0, 0))


def tank(e, fam='tanks', mat='machgrey'):
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    out = [box((x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat, bevel=0.015)]
    # stiffeners on the faces
    n = max(1, int((x1 - x0) / 0.7))
    for i in range(1, n):
        x = x0 + i * (x1 - x0) / n
        for yy in (y0 - 0.02, y1 + 0.02):
            out.append(box((0.05, 0.04, z1 - z0 - 0.1), (x, yy, (z0 + z1) / 2), mat))
    # level gauge on the inboard face
    yi = y0 if abs(y0) < abs(y1) else y1
    s = -1 if yi == y0 else 1
    out.append(cyl(0.025, z1 - z0 - 0.4, (x0 + 0.4, yi + s * 0.06, (z0 + z1) / 2), material='glass', verts=12))
    out.append(cyl(0.035, z1 - z0 - 0.3, (x0 + 0.4, yi + s * 0.09, (z0 + z1) / 2), material='steel', verts=6))
    # manhole on top
    out.append(cyl(0.3, 0.04, ((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.02), material=mat, verts=32))
    for i in range(16):
        a = 2 * math.pi * i / 16
        out += hexbolt(((x0 + x1) / 2 + 0.26 * math.cos(a), (y0 + y1) / 2 + 0.26 * math.sin(a), z1 + 0.04), (0, 0, 1), 0.02)
    put(fam, out)
    nameplate(e, ((x0 + x1) / 2, yi + s * 0.005 * 0 + (s * 0.002), z0 + (z1 - z0) * 0.65), (s * -1, 0, 0) if False else ((-1, 0, 0) if s > 0 else (1, 0, 0)), big=True)


def unit(e, fam='machines'):
    """Skid or packaged unit, as an open frame: base frame and drip tray, four posts and top rails, a small
    control cabinet at one end, two filter/heater vessels and a heater barrel, and a pair of pumps on the tray."""
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    if y0 > y1:
        y0, y1 = y1, y0
    L, Wd, H = x1 - x0, y1 - y0, z1 - z0
    xc, yc = (x0 + x1) / 2, (y0 + y1) / 2
    inb = y0 if abs(y0) < abs(y1) else y1                     # the side that faces the walkway
    sgn = -1 if inb == y0 else 1
    out = [box((L, Wd, 0.04), (xc, yc, z0 + 0.13), 'machgrey', bevel=0.005)]          # drip tray
    for yy in (y0 + 0.06, y1 - 0.06):                                                 # base channels
        out.append(box((L, 0.12, 0.15), (xc, yy, z0 + 0.075), 'machgrey', bevel=0.01))
    for xx in (x0 + 0.06, x1 - 0.06):
        out.append(box((0.12, Wd, 0.15), (xx, yc, z0 + 0.075), 'machgrey', bevel=0.01))
    for xx in (x0 + 0.04, x1 - 0.04):                                                 # posts and top rails
        for yy in (y0 + 0.04, y1 - 0.04):
            out.append(box((0.08, 0.08, H - 0.15), (xx, yy, z0 + 0.15 + (H - 0.15) / 2), 'machgrey', bevel=0.006))
    for yy in (y0 + 0.04, y1 - 0.04):
        out.append(box((L, 0.08, 0.08), (xc, yy, z1 - 0.04), 'machgrey', bevel=0.006))
    for xx in (x0 + 0.04, x1 - 0.04):
        out.append(box((0.08, Wd, 0.08), (xx, yc, z1 - 0.04), 'machgrey', bevel=0.006))
    cw = min(0.8, L * 0.22)                                                            # control cabinet
    out.append(box((cw, min(0.45, Wd * 0.35), H * 0.62), (x0 + 0.1 + cw / 2, inb - sgn * 0.3, z0 + 0.15 + H * 0.31), 'machgrey', bevel=0.015))
    out.append(box((cw * 0.6, 0.004, H * 0.18), (x0 + 0.1 + cw / 2, inb - sgn * 0.08, z0 + H * 0.55), 'panel'))
    r = min(0.2, Wd * 0.12)
    for i, xx in enumerate((x0 + L * 0.42, x0 + L * 0.56)):                          # filter / mixing vessels
        out.append(cyl(r, H * 0.55, (xx, yc + sgn * Wd * 0.12, z0 + 0.15 + H * 0.3), material='machgrey', bevel=0.02, verts=24))
        out.append(cyl(r * 1.15, 0.05, (xx, yc + sgn * Wd * 0.12, z0 + 0.15 + H * 0.58), material='machgrey', verts=24))
    hr = min(0.17, H * 0.1)                                                            # heater barrel, lagged
    out.append(cyl(hr, L * 0.32, (x0 + L * 0.78, yc, z0 + H * 0.62), axis=(1, 0, 0), material='lagging', verts=24))
    out.append(cyl(0.04, H * 0.5, (x0 + L * 0.78, yc - sgn * Wd * 0.3, z0 + 0.15 + H * 0.25), material='oilbrn', verts=12))
    out.append(cyl(0.04, L * 0.6, (x0 + L * 0.55, yc - sgn * Wd * 0.3, z0 + H * 0.4), axis=(1, 0, 0), material='oilbrn', verts=12))
    put(fam, out)
    for k in range(2):                                                                 # duty and stand-by pumps
        py0 = y0 + 0.12 + k * (Wd - 0.24) / 2
        hpump(dict(x0=x0 + L * 0.62, x1=x1 - 0.12, y0=py0, y1=py0 + min(0.36, (Wd - 0.24) / 2 - 0.05), z0=z0 + 0.15, z1=z0 + 0.5), fam)
    nameplate(e, (x0 + 0.1 + cw / 2, inb - sgn * 0.075, z0 + H * 0.74), (1, 0, 0))


def vessel(e, fam='machines', horizontal=False):
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    if horizontal or (abs(y1 - y0) > 1.6 * (z1 - z0)):
        r = (z1 - z0) / 2
        L = abs(y1 - y0)
        out = [cyl(r, L - 2 * r * 0.4, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), axis=(0, 1, 0), material='airgrey', verts=32)]
        for s in (-1, 1):
            out.append(W.sphere(r, ((x0 + x1) / 2, (y0 + y1) / 2 + s * (L / 2 - r * 0.4), (z0 + z1) / 2), 'airgrey', seg=24, scale=(1, 0.45, 1)))
        out.append(cyl(0.03, 0.15, ((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.07), material='brass'))
    else:
        r = min(x1 - x0, abs(y1 - y0)) / 2
        out = [cyl(r, z1 - z0 - r, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), material='airgrey', verts=32)]
        out.append(W.sphere(r, ((x0 + x1) / 2, (y0 + y1) / 2, z1 - r / 2), 'airgrey', seg=24, scale=(1, 1, 0.5)))
    put(fam, out)
    gauge(((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.15), (1, 0, 0))


def compressor(e, fam='machines'):
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    L, Wd, H = x1 - x0, y1 - y0, z1 - z0
    out = [box((L, Wd, 0.1), ((x0 + x1) / 2, (y0 + y1) / 2, z0 + 0.05), 'machgrey')]
    out.append(box((L * 0.45, Wd * 0.8, H * 0.45), (x0 + L * 0.3, (y0 + y1) / 2, z0 + 0.1 + H * 0.22), 'machgrey', bevel=0.02))
    for i in range(2):
        cx = x0 + L * (0.18 + 0.25 * i)
        out.append(cyl(Wd * 0.18, H * 0.35, (cx, (y0 + y1) / 2, z0 + 0.1 + H * 0.62), material='machgrey'))
        for j in range(6):
            out.append(cyl(Wd * 0.22, 0.012, (cx, (y0 + y1) / 2, z0 + 0.1 + H * 0.48 + j * 0.035), material='machgrey', verts=20))
    out.append(box((L * 0.1, Wd * 0.6, H * 0.35), (x0 + L * 0.6, (y0 + y1) / 2, z0 + 0.1 + H * 0.22), 'jyellow'))
    put(fam, out)
    motor(x0 + L * 0.85, (y0 + y1) / 2, z0 + 0.06, min(Wd, H) * 0.3, L * 0.28, 'x', fam=fam)


def boiler(e, fam='machines'):
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    r = min(x1 - x0, abs(y1 - y0)) / 2
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    out = [cyl(r, z1 - z0 - 0.3, (cx, cy, (z0 + z1) / 2 - 0.15), material='lagging', verts=40)]
    out.append(W.sphere(r, (cx, cy, z1 - 0.3), 'lagging', seg=32, scale=(1, 1, 0.3)))
    for zz in [z0 + 0.4 + i * 0.5 for i in range(int((z1 - z0) / 0.5) - 1)]:
        out.append(W.torus(r + 0.003, 0.006, (cx, cy, zz), material='darksteel', seg=40, rseg=4))
    # burner on the inboard face
    s = 1 if cy < 0 else -1
    out.append(box((0.8, 1.2, 0.8), (cx, cy + s * (r + 0.55), z0 + 1.0), 'jred', bevel=0.03))
    out.append(cyl(0.3, 0.5, (cx, cy + s * (r + 0.1), z0 + 1.0), axis=(0, 1, 0), material='darksteel'))
    # gauge glasses and safety valves
    for dx in (-0.25, 0.25):
        out.append(cyl(0.02, 0.5, (cx + dx, cy + s * (r + 0.05), z0 + 2.6), material='glass'))
    put(fam, out)
    pipe('STEAM', 65, [(cx, cy, z1), (cx, cy, z1 + 0.4), (cx - 1.2, cy, z1 + 0.4)], lag=True)
    nameplate(e, (cx, cy + s * (r + 0.005), z0 + 2.0), (-s, 0, 0) if False else ((1, 0, 0) if s < 0 else (-1, 0, 0)))


def spares(e, fam='machines'):
    x0, x1, y0, y1, z0, z1 = e['x0'], e['x1'], e['y0'], e['y1'], e['z0'], e['z1']
    out = [box((x1 - x0, y1 - y0, 0.12), ((x0 + x1) / 2, (y0 + y1) / 2, z0 + 0.06), 'jgreen2')]
    # a spare piston in its cradle and a cylinder head under a lashed cover, all clamped down
    out.append(cyl(0.18, 0.6, ((x0 + x1) / 2 - 0.2, (y0 + y1) / 2, z0 + 0.45), material='alu', verts=32))
    out.append(box((0.6, 0.5, 0.4), ((x0 + x1) / 2 + 0.25, (y0 + y1) / 2, z0 + 0.32), 'jgreen', bevel=0.02))
    for xx in (x0 + 0.15, x1 - 0.15):
        out.append(box((0.04, y1 - y0, 0.04), (xx, (y0 + y1) / 2, z0 + 0.8), 'jyellow'))
    put(fam, out)


def seachest(e, fam='machines'):
    x0, x1 = e['x0'], e['x1']
    yi = e['y0'] if abs(e['y0']) < abs(e['y1']) else e['y1']
    s = 1 if yi > 0 else -1
    xc = (x0 + x1) / 2
    # strainer inboard of the chest
    st = [cyl(0.35, 0.9, (xc, yi - s * 0.1 + s * 0.35, 2.45), material='machgrey', verts=32),
          cyl(0.42, 0.06, (xc, yi - s * 0.1 + s * 0.35, 2.93), material='darksteel', verts=32)]
    for i in range(12):
        a = 2 * math.pi * i / 12
        st += hexbolt((xc + 0.38 * math.cos(a), yi + s * 0.25 + 0.38 * math.sin(a), 2.96), (0, 0, 1), 0.025)
    put(fam, st)
    gauge((xc, yi + s * 0.25, 3.12), (-1, 0, 0))
    # sea valve with extended spindle above the floor plates, red handwheel
    valve((xc - 0.55, yi + s * 0.3, 1.9), (0, 1, 0), 300, 'gate', hw='jred', spindle_up=0.6)


def nameplate(e, p, right, big=False):
    up = (0, 0, 1)
    r = Vector(right)
    n = r.cross(Vector(up))
    pp = Vector(p) - n * 0.004
    sz = 0.09 if big else 0.045
    w = max(0.16, sz * 0.62 * len(e['tag']) + 0.06)
    pl = box((w, 0.004, sz * 1.6), (0, 0, 0), 'white')
    xform(pl, frame_matrix(pp, right, up) @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))))
    t = W.text(e['tag'], (0, 0, 0), sz, 'bilgeblk', rot=(0, 0, 0), extrude=0.0008)
    xform(t, frame_matrix(pp + n * 0.003, right, up))
    put('labels', pl, t)


# ---------------------------------------------------------------- access ---
def handrail(pts, h=1.0, fam='rails', posts=1.5, toe=True):
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]):
        L = (b - a).length
        if L < 1e-3:
            continue
        d = (b - a).normalized()
        n = max(1, int(math.ceil(L / posts)))
        for i in range(n + 1):
            q = a + d * (L * i / n)
            put(fam, cyl(0.022, h, (q.x, q.y, q.z + h / 2), material='galv', verts=10))
        for hh in (h, h * 0.5):
            put(fam, cyl_between(a + Vector((0, 0, hh)), b + Vector((0, 0, hh)), 0.02, 'galv', 10))
        if toe:
            put(fam, cyl_between(a + Vector((0, 0, 0.05)), b + Vector((0, 0, 0.05)), 0.004, 'jyellow', 4))
            mid = (a + b) / 2
            tb = box((L, 0.006, 0.1), (0, 0, 0), 'jyellow')
            xform(tb, Matrix.Translation(mid + Vector((0, 0, 0.05))) @ Matrix.Rotation(math.atan2(d.y, d.x), 4, 'Z'))
            put(fam, tb)


def ladder(x_top, x_bot, y, z_top, z_bot, width=0.7, fam='access'):
    """Inclined ladder (steep stair) between two levels, along x."""
    run = x_bot - x_top
    rise = z_top - z_bot
    n = max(3, int(round(rise / 0.22)))
    for s in (-1, 1):
        put(fam, cyl_between((x_top, y + s * width / 2, z_top + 0.05), (x_bot, y + s * width / 2, z_bot), 0.035, 'jgreen2', 6))
        # handrails
        put(fam, cyl_between((x_top - 0.15 * math.copysign(1, run), y + s * (width / 2 + 0.05), z_top + 1.0),
                             (x_bot, y + s * (width / 2 + 0.05), z_bot + 0.9), 0.022, 'jyellow', 10))
        put(fam, cyl(0.022, 0.9, (x_bot, y + s * (width / 2 + 0.05), z_bot + 0.45), material='jyellow', verts=10))
    for i in range(1, n):
        t = i / n
        put(fam, box((0.16, width, 0.03), (x_top + run * t, y, z_top - rise * t), 'grating'))
        put(fam, box((0.02, width, 0.03), (x_top + run * t + 0.08 * math.copysign(1, run), y, z_top - rise * t + 0.005), 'jyellow'))


def stair(x0, x1, y0, y1, z0, z1, fam='access'):
    """Stair rising forward from (x0, z0) to (x1, z1)."""
    n = max(4, int(round((z1 - z0) / 0.2)))
    w = y1 - y0
    for i in range(n):
        t = i / n
        put(fam, box(((x1 - x0) / n + 0.03, w - 0.1, 0.035), (x0 + (x1 - x0) * (t + 0.5 / n), (y0 + y1) / 2, z0 + (z1 - z0) * (t + 1 / n)), 'grating'))
        put(fam, box((0.025, w - 0.1, 0.03), (x0 + (x1 - x0) * (t + 1 / n) - 0.012, (y0 + y1) / 2, z0 + (z1 - z0) * (t + 1 / n) + 0.003), 'jyellow'))
    for yy in (y0 + 0.03, y1 - 0.03):
        put(fam, cyl_between((x0, yy, z0), (x1, yy, z1), 0.04, 'jgreen2', 4))
        put(fam, cyl_between((x0, yy, z0 + 0.95), (x1, yy, z1 + 0.95), 0.022, 'jyellow', 10))


def light_fitting(x, y, z, along='x', fam='lights'):
    L = 1.25
    sz = (L, 0.16, 0.08) if along == 'x' else (0.16, L, 0.08)
    put(fam, box(sz, (x, y, z), 'pipewhite', bevel=0.01))
    for o in (-0.035, 0.035):
        if along == 'x':
            put('lamps', cyl(0.014, L - 0.1, (x, y + o, z - 0.05), axis=(1, 0, 0), material='tubelamp', verts=8))
        else:
            put('lamps', cyl(0.014, L - 0.1, (x + o, y, z - 0.05), axis=(0, 1, 0), material='tubelamp', verts=8))
    put(fam, box((sz[0] - 0.04, sz[1] - 0.02, 0.005), (x, y, z - 0.075), 'glass'))


def sign(text, p, right, size=0.06, colour='jyellow', ink='bilgeblk', w=None, h=None, fam='labels'):
    up = Vector((0, 0, 1))
    r = Vector(right).normalized()
    n = r.cross(up)
    w = w or (len(text) * size * 0.62 + 0.08)
    h = h or size * 2.2
    pl = box((w, h, 0.006), (0, 0, 0), colour)
    xform(pl, frame_matrix(Vector(p) + n * 0.004, r, up))
    t = W.text(text, (0, 0, 0), size, ink, rot=(0, 0, 0), extrude=0.0008)
    xform(t, frame_matrix(Vector(p) + n * 0.009, r, up))
    put(fam, pl, t)
