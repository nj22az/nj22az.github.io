"""Shared building blocks for instruments."""
import math
from mathutils import Vector
from wslib import *

def reg_into(MODELS):
    def reg(tag):
        def d(fn):
            MODELS[tag] = fn
            return fn
        return d
    return reg

class Inst:
    """Generic bench instrument: chassis + cover + front panel, bail handle, flip feet.
    Front face at y = -D/2, sits on z = 0 (on feet)."""
    def __init__(self, m, W, D, H, cover='lightgrey', front='panel', handle=True, feet=0.012,
                 internals=None, bezel=True):
        self.m, self.W, self.D, self.H = m, W, D, H
        f = feet
        self.z0 = f
        zc = f + H / 2
        self.zc = zc
        t = 0.0025
        # chassis: bottom + rear + internals
        ch = [box((W - 0.004, D - 0.006, t), (0, 0.002, f + t / 2), 'darksteel'),
              box((W - 0.004, t, H - 0.004), (0, D / 2 - t / 2, zc), 'darksteel'),
              box((W * 0.75, D * 0.6, 0.0016), (0, 0.0, f + 0.012), 'pcb')]
        # rear vents/ IEC inlet
        ch.append(box((0.028, 0.004, 0.02), (W * 0.3, D / 2 + 0.001, f + 0.03), 'rubber'))
        for i in range(6):
            ch.append(box((W * 0.4, 0.003, 0.003), (-W * 0.15, D / 2 + 0.0005, f + H * 0.35 + i * 0.008), 'rubber'))
        if internals:
            ch += internals(self)
        m.part('chassis', ch, pivot=(0, 0, f), explode=(0, 0, 0))
        # cover (top + sides), rounded
        cv = [box((W, D, t * 1.4), (0, 0, f + H - t * 0.7), cover, bevel=0.002),
              box((t * 1.4, D, H), (-W / 2 + t * 0.7, 0, zc), cover, bevel=0.002),
              box((t * 1.4, D, H), (W / 2 - t * 0.7, 0, zc), cover, bevel=0.002)]
        m.part('cover', cv, pivot=(0, 0, f + H), parent='chassis', explode=(0, 0.02, H * 1.1),
               stagger=0.0)
        # front panel
        fp = [box((W + 0.004, 0.006, H + 0.004), (0, -D / 2 - 0.002, zc), front, bevel=0.003 if bezel else 0)]
        self.fy = -D / 2 - 0.005           # front surface y
        m.part('front', fp, pivot=(0, -D / 2, zc), parent='chassis', explode=(0, -D * 0.9, 0), stagger=0.2)
        self.front_extra = []
        # feet (rear fixed, front flip-out)
        rf = [cyl(0.006, f, (sx * (W / 2 - 0.02), D / 2 - 0.02, f / 2), material='rubber') for sx in (-1, 1)]
        m.part('feet_rear', rf, pivot=(0, D / 2 - 0.02, f / 2), parent='chassis', explode=(0, 0, -0.04),
               stagger=0.55)
        for sx in (-1, 1):
            leg = box((0.008, 0.035, 0.004), (sx * (W / 2 - 0.02), -D / 2 + 0.03 + 0.0175, f - 0.003), 'rubber')
            pad = cyl(0.006, f - 0.002, (sx * (W / 2 - 0.02), -D / 2 + 0.03, (f - 0.002) / 2), material='rubber')
            nm = 'foot_L' if sx < 0 else 'foot_R'
            m.part(nm, [leg, pad], pivot=(sx * (W / 2 - 0.02), -D / 2 + 0.03 + 0.033, f - 0.003),
                   axis=(1, 0, 0), parent='chassis', explode=(0, 0, -0.04), stagger=0.55)
            m.rot(nm, [(1, 0), (70, 0), (82, -80), (105, -80), (116, 0)])
        if handle:
            hw = W / 2 + 0.009
            py, pz = -D / 2 + 0.05, zc
            L = D - 0.04
            pts = [(-hw, py, pz), (-hw, py + L, pz), (-hw + 0.01, py + L + 0.012, pz),
                   (hw - 0.01, py + L + 0.012, pz), (hw, py + L, pz), (hw, py, pz)]
            h = tube(smooth_path(pts, 40), 0.0045, 'housing2', seg=10, name='handle')
            hubs = [cyl(0.011, 0.006, (sx * hw, py, pz), (1, 0, 0), 'housing2') for sx in (-1, 1)]
            m.part('handle', [h] + hubs, pivot=(0, py, pz), axis=(1, 0, 0), parent='chassis',
                   explode=(0, 0, H * 1.8), stagger=0.05)
            m.rot('handle', [(1, 0), (10, 0), (30, 95), (55, 95), (70, 0)])

    # front-panel elements -------------------------------------------------
    def fp(self, objs):
        self.front_extra += objs if isinstance(objs, list) else [objs]

    def finish_front(self):
        if self.front_extra:
            self.m.part('panel_detail', self.front_extra, pivot=(0, self.fy, self.zc), parent='front',
                        explode=(0, -0.01, 0))

    def screen(self, x, z, w, h, mat='screen'):
        y = self.fy
        self.fp([box((w + 0.006, 0.003, h + 0.006), (x, y - 0.0005, z), 'rubber', bevel=0.0015),
                 box((w, 0.002, h), (x, y - 0.0018, z), mat)])
        return y - 0.0029

    def knob(self, name, x, z, r=0.011, depth=0.014, col='housing2', keys=None, cap='alu'):
        y = self.fy
        prof = [(0, -depth), (r * 0.82, -depth), (r * 0.9, -depth + 0.0015), (r, -depth * 0.35),
                (r * 1.08, -0.0015), (r * 1.08, 0), (0, 0)]
        k = lathe(prof, (x, y, z), (0, 1, 0), col, seg=28)
        c = cyl(r * 0.6, 0.001, (x, y - depth - 0.0004, z), (0, -1, 0), cap, verts=24)
        p = box((r * 0.16, 0.0012, r * 0.65), (x, y - depth - 0.0008, z + r * 0.45), 'white')
        self.m.part(name, [k, c, p], pivot=(x, y, z), axis=(0, -1, 0), parent='front',
                    explode=(0, -0.05, 0))
        if keys:
            self.m.rot(name, keys)

    def button(self, name, x, z, w=0.012, h=0.008, col='housing2', at=None, lit=None):
        y = self.fy
        objs = [box((w, 0.005, h), (x, y - 0.0015, z), col, bevel=min(w, h) * 0.2)]
        if lit:
            objs.append(box((w * 0.5, 0.001, h * 0.18), (x, y - 0.0042, z + h * 0.28), lit))
        self.m.part(name, objs, pivot=(x, y, z), axis=(0, 1, 0), parent='front', explode=(0, -0.03, 0))
        if at:
            for f in (at if isinstance(at, (list, tuple)) else [at]):
                self.m.press(name, f, 0.0018)

    def post(self, x, z, col='red'):
        """4 mm safety binding post (static, part of panel detail)."""
        y = self.fy
        prof = [(0, 0), (0.0075, 0), (0.0075, -0.004), (0.0065, -0.0045), (0.0065, -0.014), (0.0055, -0.016),
                (0.0022, -0.016), (0.0022, -0.008), (0, -0.008)]
        self.fp(lathe(prof, (x, y, z), (0, 1, 0), col, seg=20))

    def label(self, s, x, z, size=0.004, col='labelw'):
        self.fp(text(s, (x, self.fy - 0.0002, z), size, col))

    def jack(self, x, z, col='rubber'):
        y = self.fy
        self.fp([cyl(0.0065, 0.003, (x, y - 0.001, z), (0, -1, 0), col),
                 cyl(0.0035, 0.0032, (x, y - 0.0012, z), (0, -1, 0), 'gold')])

    def bnc(self, x, z):
        y = self.fy
        prof = [(0, 0), (0.0068, 0), (0.0068, -0.003), (0.0048, -0.003), (0.0048, -0.012), (0.0035, -0.012),
                (0.0035, -0.004), (0, -0.004)]
        self.fp([lathe(prof, (x, y, z), (0, 1, 0), 'chrome', seg=20),
                 cyl(0.0024, 0.006, (x, y - 0.006, z), (0, -1, 0), 'ceramic', verts=12)])

def coil_cable(m, name, ctrl, r, parent, mat='rubber', nb=8, sway=0.2):
    return m.cable(name, ctrl, r, parent, mat, nbones=nb, sway=sway)
