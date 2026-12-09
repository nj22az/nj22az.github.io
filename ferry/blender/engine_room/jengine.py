"""Johansson Motor Works engines for the Chisum (fictional brand, original design).

  JV 12-36  main engine: 12 cylinders in a 60 deg V, bore 360 mm, stroke 430 mm, 4,410 kW at 600 rpm
  JL 8-15   generator engine: 8 cylinders in line, bore 150 mm, stroke 165 mm, 400 kW at 1,800 rpm,
            with a Johansson Electric JA-400 brushless alternator (400 kVA, 690 V, 60 Hz) on a common bed.

Every engine is rigged with the workshop library's Model (wslib): crankshaft, pistons, connecting rods,
pushrods, rockers, valves, camshafts and turbocharger rotors are bones. Operate = two crank revolutions
(one full four-stroke cycle, so every valve event is seen), Explode/Assemble = a staged teardown.

Engine coordinates: X along the crankshaft from the flywheel (aft) end, Z up, crank centre at Z = 0.
hand=+1 builds the engine with its "A" bank to +Y and the control side to -Y; hand=-1 is the mirror
(used for the starboard engine so that both control stands face the centre aisle).
"""
import math
from mathutils import Vector, Matrix
import bpy
import wslib as W
from wslib import box, cyl, lathe, prism, tube, join, Model

# ------------------------------------------------------------------ brand ---
W.PALETTE.update({
    'jgreen':  ((0.15, 0.29, 0.19), 0.0, 0.42, 0),     # Johansson machinery green (period light green)
    'jgreen2': ((0.09, 0.18, 0.12), 0.0, 0.48, 0),
    'jnavy':   ((0.012, 0.035, 0.11), 0.15, 0.35, 0),   # the studio's navy 0x0b2a5b
    'jbadge':  ((0.86, 0.88, 0.90), 1.0, 0.22, 0),     # polished lettering
    'lagging': ((0.74, 0.75, 0.76), 1.0, 0.42, 0),     # sheet cladding over insulation
    'cast':    ((0.20, 0.21, 0.22), 0.6, 0.55, 0),
    'forged':  ((0.55, 0.56, 0.58), 1.0, 0.28, 0),
    'jyellow': ((0.95, 0.70, 0.05), 0.0, 0.45, 0),
    'jred':    ((0.70, 0.06, 0.04), 0.0, 0.4, 0),
    'oilbrn':  ((0.35, 0.20, 0.08), 0.0, 0.45, 0),     # ISO 14726 fuel brown
    'lub':     ((0.85, 0.45, 0.10), 0.0, 0.45, 0),     # orange: oils
    'fwblue':  ((0.10, 0.25, 0.60), 0.0, 0.45, 0),
    'swgreen': ((0.10, 0.45, 0.20), 0.0, 0.45, 0),
    'airgrey': ((0.55, 0.57, 0.58), 0.0, 0.45, 0),
})

BRAND = 'JOHANSSON'


def xform(ob, M):
    ob.data.transform(M)
    ob.data.update()
    return ob


def frame_matrix(origin, right, up):
    r, u = Vector(right).normalized(), Vector(up).normalized()
    n = r.cross(u)
    M = Matrix((
        (r.x, u.x, n.x, origin[0]),
        (r.y, u.y, n.y, origin[1]),
        (r.z, u.z, n.z, origin[2]),
        (0, 0, 0, 1)))
    return M


def rx(deg):
    return Matrix.Rotation(math.radians(deg), 4, 'X')


class EModel(Model):
    """Model that can be built mirrored in Y, keeping lettering readable."""

    def __init__(self, tag, title, category, desc='', hand=1):
        super().__init__(tag, title, category, desc)
        self.hand = hand
        self._texts = {}          # object name -> reading direction (unmirrored)
        self.linear = []

    def label(self, s, centre, right, up, size, material='jbadge', extrude=0.004):
        t = W.text(s, (0, 0, 0), size, material, rot=(0, 0, 0), extrude=extrude, name='lbl')
        xform(t, frame_matrix(centre, right, up))
        self._texts[t.name] = Vector(right)
        return t

    def part(self, name, objs, pivot=(0, 0, 0), axis=(0, 0, 1), parent=None, explode=(0, 0, 0),
             stagger=None):
        if not isinstance(objs, (list, tuple)):
            objs = [objs]
        objs = [o for o in objs if o is not None]
        if self.hand < 0:
            S = Matrix.Scale(-1, 4, (0, 1, 0))
            for o in objs:
                if o.name in self._texts:
                    r = self._texts[o.name].copy()
                    r.y = -r.y
                    xform(o, S)
                    c = sum((v.co for v in o.data.vertices), Vector()) / max(1, len(o.data.vertices))
                    H = Matrix.Identity(3) - 2 * r.outer_product(r) if hasattr(r, 'outer_product') else None
                    if H is None:
                        H = Matrix(((1 - 2 * r.x * r.x, -2 * r.x * r.y, -2 * r.x * r.z),
                                    (-2 * r.y * r.x, 1 - 2 * r.y * r.y, -2 * r.y * r.z),
                                    (-2 * r.z * r.x, -2 * r.z * r.y, 1 - 2 * r.z * r.z)))
                    M = Matrix.Translation(c) @ H.to_4x4() @ Matrix.Translation(-c)
                    xform(o, M)
                else:
                    xform(o, S)
                    o.data.flip_normals()
            pivot = (pivot[0], -pivot[1], pivot[2])
            axis = (axis[0], -axis[1], axis[2])
            explode = (explode[0], -explode[1], explode[2])
        return super().part(name, objs, pivot, axis, parent, explode, stagger)

    def rot(self, part, keys, linear=False):
        if self.hand < 0:
            keys = [(f, -v) for f, v in keys]
        super().rot(part, keys)
        if linear:
            self.linear.append(part)

    def slide(self, part, keys, linear=False):
        super().slide(part, keys)
        if linear:
            self.linear.append(part)

    def spin(self, part, f0, f1, turns):
        self.keys.append((part, 'spin', [(f0, 0), (f1, 360 * turns * (1 if self.hand > 0 else -1))]))

    def build(self):
        arm = super().build()
        for p in set(self.linear):
            self._linear(self.actions['Operate'], p)
        return arm


# ---------------------------------------------------------------- engine ---
NF = 120            # Operate frames; the crank turns 720 deg over frames 1..NF


def theta(f):
    return 720.0 * (f - 1) / (NF - 1)


def lift_profile(c, open_, close, lmax):
    """c: cycle angle 0..720 (0 = firing TDC). Smooth lift between open_ and close (may wrap)."""
    span = (close - open_) % 720
    d = (c - open_) % 720
    if d > span:
        return 0.0
    return lmax * math.sin(math.pi * d / span) ** 2


class Engine:
    """Parametric four-stroke trunk-piston engine (V or in-line)."""

    def __init__(self, m, P):
        self.m, self.P = m, P
        self.k = P['bore'] / 0.36          # detail scale relative to the JV 12-36
        self.r = P['stroke'] / 2
        self.l = P['rod']
        self.cyls = []                     # dicts: name, X, alpha, throw angle, bank sign
        banks = P['banks']                 # list of (bank letter, alpha deg, X offset, outward sign)
        for bi, (bl, alpha, xoff, o) in enumerate(banks):
            for i in range(P['ncyl']):
                X = P['x_first'] + i * P['pitch'] + xoff
                self.cyls.append(dict(name=f'{bl}{i + 1}', bank=bl, X=X, alpha=alpha, phi=P['throws'][i],
                                      o=o, i=i, frame=Matrix.Translation((X, 0, 0)) @ rx(alpha)))
        self.crown = 0.6 * P['bore']
        self.z_deck = self.r + self.l + self.crown + 0.012       # head joint along the cylinder axis
        self.h_head = 0.85 * P['bore']
        self.h_cover = 0.72 * P['bore']
        self._firing()

    # ---- kinematics
    def pin_axis_dist(self, beta_deg):
        b = math.radians(beta_deg)
        return self.r * math.cos(b) + math.sqrt(self.l ** 2 - (self.r * math.sin(b)) ** 2)

    def _firing(self):
        """Even firing: within a bank the throws fire in the in-line order; the second bank follows
        each throw by the bank angle."""
        P = self.P
        order = P['inline_order']                       # e.g. [1,5,3,6,2,4]
        fire = {}
        for n, cyl_no in enumerate(order):
            fire[('A', cyl_no)] = n * 720.0 / len(order)
        if len(P['banks']) == 2:
            dA = P['banks'][0][1]
            dB = P['banks'][1][1]
            off = (dB - dA) % 360                       # crank angle from A's TDC to B's on the same throw
            for cyl_no in order:
                fire[('B', cyl_no)] = (fire[('A', cyl_no)] + off) % 720
        for c in self.cyls:
            # crank angle (from rest) at which this cylinder is at TDC on its firing stroke
            base = (c['alpha'] - c['phi']) % 360            # TDC when theta + phi = alpha
            want = fire[(c['bank'], c['i'] + 1)]
            # choose the TDC (base or base+360) and shift the whole sequence so cylinder A1 fires at 'base' of A1
            c['fire'] = want
        a1 = [c for c in self.cyls if c['name'] == 'A1'][0]
        shift = (a1['alpha'] - a1['phi']) % 360
        for c in self.cyls:
            c['fire'] = (c['fire'] + shift) % 720
            tdc = (c['alpha'] - c['phi']) % 360
            assert abs(((c['fire'] - tdc) % 360)) < 1e-6 or abs(((c['fire'] - tdc) % 360) - 360) < 1e-6, c
        seq = sorted(self.cyls, key=lambda c: (c['fire'] - a1['fire']) % 720)
        self.firing_order = [c['name'] for c in seq]

    # ---- geometry helpers (cylinder frame: x' along X, z' along the cylinder axis)
    def cf(self, c, ob):
        return xform(ob, c['frame'])

    def cpt(self, c, x, y, z):
        return c['frame'] @ Vector((x, y, z))

    def axis(self, c):
        return (c['frame'].to_3x3() @ Vector((0, 0, 1))).normalized()

    # ------------------------------------------------------------- build ---
    def build(self):
        m, P, k = self.m, self.P, self.k
        L = P['length']
        # ---------------- block, oil pan, end covers (static root parts)
        prof = P['block_profile']
        bl = prism(prof, P['block_x'][1] - P['block_x'][0], material='jgreen', name='block')
        xform(bl, Matrix.Translation(((P['block_x'][0] + P['block_x'][1]) / 2, 0, 0)) @
              Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        blk = [bl]
        # cylinder decks/bosses so heads sit on something
        for c in self.cyls:
            blk.append(self.cf(c, box((P['pitch'] * 0.92, 0.62 * k, 0.06 * k), (0, 0, self.z_deck - 0.04 * k), 'jgreen')))
        # ribs on the block sides
        for c in self.cyls:
            if c['bank'] == 'A' or len(P['banks']) == 1:
                for sgn in ((1, -1) if len(P['banks']) == 2 else (1, -1)):
                    yb = P['side_y'] * sgn
                    blk.append(box((0.05 * k, 0.04 * k, P['side_rib_h']), (c['X'] - P['pitch'] / 2, yb, P['side_rib_z']), 'jgreen2'))
        for s_ in (1, -1):
            for zr_ in P.get('long_ribs', ()):
                blk.append(box((P['block_x'][1] - P['block_x'][0] - 0.1, 0.05 * k, 0.05 * k),
                               ((P['block_x'][0] + P['block_x'][1]) / 2, s_ * (P['side_y'] + 0.02 * k), zr_), 'jgreen'))
        # jacket water outlet header (blue) along each bank, with a branch from every head
        for bl_, alpha_, xoff_, o_ in P['banks']:
            cs_ = [c for c in self.cyls if c['bank'] == bl_]
            hp = self.cpt(cs_[0], 0, o_ * 0.36 * k, self.z_deck + 0.08 * k)
            x0_, x1_ = cs_[0]['X'] - 0.3 * k, P['block_x'][1] + 0.1
            blk.append(cyl(0.055 * k, x1_ - x0_, ((x0_ + x1_) / 2, hp.y, hp.z), axis=(1, 0, 0), material='fwblue', verts=16))
            for c in cs_:
                q = self.cpt(c, 0.2 * k, o_ * 0.28 * k, self.z_deck + 0.12 * k)
                blk.append(tube([tuple(q), (q.x, hp.y, hp.z)], 0.03 * k, 'fwblue', seg=8))
                # indicator/thermometer pocket per cylinder
                blk.append(cyl(0.012 * k, 0.08 * k, (q.x, hp.y, hp.z + 0.09 * k), material='brass', verts=8))
                blk.append(cyl(0.03 * k, 0.012 * k, (q.x, hp.y, hp.z + 0.14 * k), material='white', verts=16))
        m.part('block', blk, pivot=(L / 2, 0, 0), explode=(0, 0, 0))

        pan = [box((P['pan'][1] - P['pan'][0], P['pan_w'], P['pan_h']),
                   ((P['pan'][0] + P['pan'][1]) / 2, 0, P['pan_z'] - P['pan_h'] / 2), 'jgreen2', bevel=0.02 * k)]
        for xs in (0.3, 0.7):
            pan.append(cyl(0.09 * k, 0.12 * k, (P['pan'][0] + xs * (P['pan'][1] - P['pan'][0]), 0,
                           P['pan_z'] - P['pan_h'] - 0.06 * k), material='jgreen2'))
        m.part('oil_pan', pan, pivot=(L / 2, 0, P['pan_z']), explode=(0, 2.4 * k + 0.4, -1.0 * k - 0.4), stagger=0.62)

        # ---------------- crankshaft with flywheel and damper
        self._crankshaft()
        # ---------------- per cylinder: liner, piston, rod, head, cover, rockers, valves, pushrods
        for c in self.cyls:
            self._cylinder(c)
        # ---------------- camshafts
        self._camshafts()
        # ---------------- crankcase and camshaft doors
        self._doors()
        # ---------------- manifolds, turbochargers, coolers, fuel pumps
        self._air_exhaust()
        self._fuel()
        self._free_end()
        self._animate_crank_train()

    # ---- crankshaft
    def _crankshaft(self):
        m, P, k, r = self.m, self.P, self.k, self.r
        parts = []
        jr = P['journal_r']
        mains = P['mains']
        x0, x1 = mains[0] - 0.12 * k, mains[-1] + 0.12 * k
        # throws
        throwX = P['throwX']
        for i, X in enumerate(throwX):
            phi = P['throws'][i]
            pin = rx(phi) @ Vector((0, 0, r))
            pl = P['pin_len']
            for s in (-1, 1):
                wx = X + s * (pl / 2 + 0.035 * k)
                web = box((0.07 * k, 2.3 * jr, r + 2.2 * jr), (wx, 0, (r) / 2), 'forged', bevel=0.01 * k)
                xform(web, Matrix.Translation((wx, 0, 0)) @ rx(phi) @ Matrix.Translation((-wx, 0, 0)))
                cw = box((0.07 * k, 3.2 * jr, 1.5 * jr), (wx, 0, -r * 0.7), 'forged', bevel=0.01 * k)
                xform(cw, Matrix.Translation((wx, 0, 0)) @ rx(phi) @ Matrix.Translation((-wx, 0, 0)))
                parts += [web, cw]
            parts.append(cyl(P['pin_r'], pl + 0.02, (X, pin.y, pin.z), axis=(1, 0, 0), material='chrome', verts=24))
        # journals between throws
        for X in mains:
            parts.append(cyl(jr, 0.16 * k, (X, 0, 0), axis=(1, 0, 0), material='chrome', verts=24))
        parts.append(cyl(jr * 0.9, x1 - x0, ((x0 + x1) / 2, 0, 0), axis=(1, 0, 0), material='forged', verts=24))
        # flywheel with ring gear and timing marks
        fx = P['flywheel_x']
        fr = P['flywheel_r']
        parts.append(cyl(fr, 0.16 * k, (fx, 0, 0), axis=(1, 0, 0), material='darksteel', verts=48))
        parts.append(W.torus(fr, 0.02 * k, (fx, 0, 0), axis=(1, 0, 0), material='steel', seg=64, rseg=6))
        for a in range(0, 360, 30):
            v = rx(a) @ Vector((0, 0, fr * 0.97))
            parts.append(box((0.165 * k, 0.012, 0.03 * k), (fx, v.y, v.z), 'warnyel' if a == 0 else 'white'))
        parts.append(cyl(jr * 1.1, fx - mains[0] + 0.1, ((fx + mains[0]) / 2, 0, 0), axis=(1, 0, 0), material='forged'))
        # coupling flange aft of the flywheel
        parts.append(cyl(fr * 0.55, 0.08 * k, (fx - 0.12 * k, 0, 0), axis=(1, 0, 0), material='forged', verts=32))
        for a in range(0, 360, 45):
            v = rx(a) @ Vector((0, 0, fr * 0.45))
            parts.append(cyl(0.025 * k, 0.1 * k, (fx - 0.12 * k, v.y, v.z), axis=(1, 0, 0), material='steel', verts=8))
        # torsional vibration damper at the free end
        dx = P['damper_x']
        parts.append(cyl(P['damper_r'], 0.14 * k, (dx, 0, 0), axis=(1, 0, 0), material='darksteel', verts=40))
        parts.append(cyl(jr, dx - mains[-1], ((dx + mains[-1]) / 2, 0, 0), axis=(1, 0, 0), material='forged'))
        m.part('crankshaft', parts, pivot=(P['length'] / 2, 0, 0), axis=(1, 0, 0),
               explode=(0, 0, -(1.6 * k + 0.9)), stagger=0.82)
        self.crank_parts = parts

    # ---- one cylinder
    def _cylinder(self, c):
        m, P, k, r, l = self.m, self.P, self.k, self.r, self.l
        B = P['bore']
        nm = c['name']
        o = c['o']
        zd, hh, hc = self.z_deck, self.h_head, self.h_cover
        ax = self.axis(c)
        # liner (hidden in the block until exploded)
        lin = lathe([(B / 2, l - r - 0.05 * k), (B / 2 + 0.03 * k, l - r - 0.05 * k), (B / 2 + 0.03 * k, zd - 0.06 * k),
                     (B / 2 + 0.06 * k, zd - 0.06 * k), (B / 2 + 0.06 * k, zd), (B / 2, zd)], material='steel', seg=32)
        self.cf(c, lin)
        m.part(f'{nm}_liner', [lin], pivot=tuple(self.cpt(c, 0, 0, zd)), axis=tuple(ax),
               explode=tuple(ax * (1.9 * k + 0.6) + Vector((0, 0, 0))), stagger=0.55 + 0.01 * c['i'])
        # piston (rest: theta = 0) with rings and pin
        s0 = self.pin_axis_dist(0 + c['phi'] - c['alpha'])
        c['s0'] = s0
        crown = s0 + self.crown
        pis = [lathe([(0, crown), (B / 2 - 0.003, crown), (B / 2 - 0.002, crown - 0.02 * k), (B / 2 - 0.002, s0 - 0.25 * k),
                      (B / 2 - 0.01, s0 - 0.28 * k), (0.03, s0 - 0.28 * k)], material='alu', seg=32)]
        for j in range(3):
            pis.append(W.torus(B / 2 - 0.002, 0.004 * k, (0, 0, crown - (0.035 + 0.028 * j) * k), material='darksteel',
                               seg=32, rseg=6))
        pis.append(cyl(0.055 * k, B * 0.86, (0, 0, s0), axis=(1, 0, 0), material='chrome', verts=16))
        pis = [self.cf(c, p) for p in pis]
        m.part(f'{nm}_piston', pis, pivot=tuple(self.cpt(c, 0, 0, s0)), axis=tuple(ax),
               explode=tuple(ax * (2.6 * k + 1.0)), stagger=0.5 + 0.012 * c['i'])
        # connecting rod: from the piston pin to the crank pin (rest)
        pinA = self.cpt(c, 0, 0, s0)
        cpin = rx(c['phi']) @ Vector((0, 0, r))
        cpin.x = c['X']
        rodv = cpin - pinA
        rod = []
        n = 8
        # I-section shank as tapered box, built along local -Z then aimed
        Lr = rodv.length
        sh = box((0.07 * k, 0.11 * k, Lr - 0.25 * k), (0, 0, -Lr / 2), 'forged', bevel=0.01 * k)
        se = cyl(0.085 * k, 0.09 * k, (0, 0, 0), axis=(1, 0, 0), material='forged', verts=24)
        be = cyl(P['pin_r'] + 0.04 * k, 0.11 * k, (0, 0, -Lr), axis=(1, 0, 0), material='forged', verts=28)
        cap = box((0.11 * k, 2 * P['pin_r'] + 0.12 * k, 0.07 * k), (0, 0, -Lr - P['pin_r'] - 0.02 * k), 'forged')
        bolts = [cyl(0.012 * k, 0.16 * k, (0, s * (P['pin_r'] + 0.035 * k), -Lr - 0.02 * k), material='steel', verts=8)
                 for s in (-1, 1)]
        rod = [sh, se, be, cap] + bolts
        # aim: local -Z -> rodv, keep local X along world X
        d = rodv.normalized()
        zl = -d
        xl = Vector((1, 0, 0))
        yl = zl.cross(xl)
        Mr = Matrix(((xl.x, yl.x, zl.x, pinA.x), (xl.y, yl.y, zl.y, pinA.y), (xl.z, yl.z, zl.z, pinA.z), (0, 0, 0, 1)))
        rod = [xform(p, Mr) for p in rod]
        c['rod_rest'] = rodv.copy()
        m.part(f'{nm}_rod', rod, pivot=tuple(pinA), axis=(1, 0, 0), parent=f'{nm}_piston',
               explode=tuple(ax * (0.5 * k) + Vector((0, 0, 0))), stagger=0.6 + 0.012 * c['i'])
        # cylinder head
        hd = [box((P['pitch'] * 0.86, 0.56 * k, hh), (0, 0.0, zd + hh / 2), 'jgreen', bevel=0.012 * k)]
        hd.append(box((P['pitch'] * 0.9, 0.6 * k, 0.03 * k), (0, 0, zd + 0.015 * k), 'jgreen2'))
        # studs/nuts
        for sx in (-1, 0, 1):
            for sy in (-1, 1):
                hd += hexbolt(sx * 0.3 * k, sy * 0.25 * k, zd + hh, 0.06 * k)
        # exhaust port stub toward the V (inward), air inlet outward
        hd.append(cyl(0.085 * k, 0.14 * k, (0.09 * k, -o * 0.34 * k, zd + hh * 0.45), axis=(0, 1, 0), material='jgreen'))
        hd.append(cyl(0.075 * k, 0.12 * k, (-0.09 * k, o * 0.33 * k, zd + hh * 0.45), axis=(0, 1, 0), material='jgreen'))
        # indicator cock and safety valve
        hd.append(cyl(0.012 * k, 0.08 * k, (0.25 * k, o * 0.2 * k, zd + hh + 0.04 * k), material='brass', verts=8))
        hd.append(box((0.03 * k, 0.03 * k, 0.05 * k), (0.25 * k, o * 0.2 * k, zd + hh + 0.09 * k), 'jred'))
        # lifting eye (yellow)
        hd.append(W.torus(0.035 * k, 0.01 * k, (-0.25 * k, 0, zd + hh + 0.05 * k), axis=(0, 1, 0), material='jyellow', seg=16, rseg=6))
        # injector body through the head centre
        hd.append(cyl(0.025 * k, hh + 0.08 * k, (0, 0, zd + hh / 2 + 0.04 * k), material='steel', verts=12))
        hd = [self.cf(c, p) for p in hd]
        m.part(f'{nm}_head', hd, pivot=tuple(self.cpt(c, 0, 0, zd)), axis=tuple(ax),
               explode=tuple(ax * (1.4 * k + 0.45)), stagger=0.22 + 0.01 * c['i'])
        # rocker cover: navy with the brand on top
        ztop = zd + hh
        cv = [box((P['pitch'] * 0.8, 0.5 * k, hc), (0, 0, ztop + hc / 2), 'jnavy', bevel=0.03 * k)]
        cv.append(box((P['pitch'] * 0.82, 0.52 * k, 0.02 * k), (0, 0, ztop + 0.01 * k), 'darksteel'))
        for sx in (-1, 1):
            cv.append(cyl(0.022 * k, 0.03 * k, (sx * 0.22 * k, 0, ztop + hc + 0.01 * k), material='jbadge', verts=12))
        for sx in (-0.3, -0.1, 0.1, 0.3):
            for sy in (-1, 1):
                cv += hexbolt(sx * P['pitch'] / 0.78 * k if False else sx * P['pitch'], sy * 0.268 * k, ztop + 0.03 * k, 0.03 * k)
        cv = [self.cf(c, p) for p in cv]
        if P.get('cover_text', True):
            yv = (self.cpt(c, 0, 1, 0) - self.cpt(c, 0, 0, 0)) * (-o)
            cv.append(self.m.label(BRAND, self.cpt(c, 0, 0, ztop + hc + 0.002), (-o, 0, 0), yv,
                                   0.1 * k, 'jbadge', 0.006 * k))
        m.part(f'{nm}_cover', cv, pivot=tuple(self.cpt(c, 0, 0, ztop)), axis=tuple(ax), parent=f'{nm}_head',
               explode=tuple(ax * (0.9 * k + 0.35)), stagger=0.02 + 0.01 * c['i'])
        # rocker gear: shaft brackets on the head (static, part of a 'rockshaft' part), two rockers, two valve pairs,
        # two pushrods
        zr = ztop + 0.10 * k
        yp = o * 0.13 * k          # rocker pivot (y')
        ypr = o * 0.22 * k         # pushrod (y')
        rs = [cyl(0.02 * k, P['pitch'] * 0.6, (0, yp, zr), axis=(1, 0, 0), material='steel', verts=12)]
        for sx in (-1, 0, 1):
            rs.append(box((0.03 * k, 0.05 * k, 0.1 * k), (sx * 0.2 * k, yp, ztop + 0.05 * k), 'jgreen2'))
        rs = [self.cf(c, p) for p in rs]
        m.part(f'{nm}_rockshaft', rs, pivot=tuple(self.cpt(c, 0, yp, zr)), axis=(1, 0, 0), parent=f'{nm}_head',
               explode=tuple(ax * (0.55 * k + 0.2)), stagger=0.12 + 0.01 * c['i'])
        for vi, (vn, vx) in enumerate((('in', -0.11 * k), ('ex', 0.11 * k))):
            # rocker arm (pivot at yp, valve end at 0, pushrod end at ypr)
            ra = [box((0.045 * k, abs(ypr) + 0.03 * k, 0.04 * k), (vx, ypr / 2, zr), 'darksteel', bevel=0.006 * k),
                  cyl(0.032 * k, 0.05 * k, (vx, yp, zr), axis=(1, 0, 0), material='darksteel', verts=16),
                  cyl(0.012 * k, 0.04 * k, (vx, 0, zr - 0.035 * k), material='steel', verts=8),
                  sphere_cup(vx, ypr, zr - 0.03 * k, 0.016 * k)]
            ra = [self.cf(c, p) for p in ra]
            m.part(f'{nm}_rk_{vn}', ra, pivot=tuple(self.cpt(c, vx, yp, zr)), axis=(1, 0, 0), parent=f'{nm}_rockshaft',
                   explode=tuple(ax * (0.18 * k)), stagger=0.1 + 0.01 * c['i'])
            # valve pair with bridge
            vp = [box((0.04 * k, 0.2 * k, 0.025 * k), (vx, 0, zr - 0.06 * k), 'steel')]
            for vy in (-0.07 * k, 0.07 * k):
                vp.append(cyl(0.009 * k, zr - 0.07 * k - (zd + 0.01 * k), (vx, vy, (zr - 0.07 * k + zd + 0.01 * k) / 2), material='steel', verts=8))
                vp.append(cyl(0.05 * k, 0.012 * k, (vx, vy, zd + 0.02 * k), material='steel', verts=20))
                vp.append(W.helix(0.022 * k, 0.004 * k, 0.018 * k, 4, (vx, vy, ztop + 0.0), material='darksteel'))
            vp = [self.cf(c, p) for p in vp]
            m.part(f'{nm}_vv_{vn}', vp, pivot=tuple(self.cpt(c, vx, 0, zr - 0.06 * k)), axis=tuple(ax), parent=f'{nm}_head',
                   explode=tuple(ax * (0.42 * k)), stagger=0.18 + 0.01 * c['i'])
            # pushrod from the camshaft follower to the rocker
            zc = P['cam_zp']
            pr = [cyl(0.014 * k, zr - 0.04 * k - zc, (vx, ypr, (zr - 0.04 * k + zc) / 2), material='steel', verts=8),
                  cyl(0.03 * k, 0.07 * k, (vx, ypr, zc + 0.035 * k), material='darksteel', verts=12)]
            pr = [self.cf(c, p) for p in pr]
            m.part(f'{nm}_pr_{vn}', pr, pivot=tuple(self.cpt(c, vx, ypr, zc)), axis=tuple(ax),
                   explode=tuple(ax * (1.9 * k + 0.6) + self.axis_perp(c) * 0.3 * k), stagger=0.3 + 0.01 * c['i'])
        c['yp'], c['ypr'], c['zr'] = yp, ypr, zr

    def axis_perp(self, c):
        return (c['frame'].to_3x3() @ Vector((0, c['o'], 0))).normalized()

    def _camshafts(self):
        m, P, k = self.m, self.P, self.k
        for bl, alpha, xoff, o in P['banks']:
            c0 = [c for c in self.cyls if c['bank'] == bl][0]
            pos = c0['frame'].to_3x3() @ Vector((0, o * 0.22 * k, P['cam_zp'] - 0.06 * k))
            x0, x1 = P['mains'][0], P['mains'][-1] + 0.1
            parts = [cyl(0.05 * k, x1 - x0, ((x0 + x1) / 2, pos.y, pos.z), axis=(1, 0, 0), material='forged', verts=16)]
            for c in self.cyls:
                if c['bank'] != bl:
                    continue
                for vx in (-0.11 * k, 0.11 * k):
                    lobe = cyl(0.07 * k, 0.045 * k, (c['X'] + vx, pos.y, pos.z), axis=(1, 0, 0), material='chrome', verts=16)
                    parts.append(lobe)
            # cam gear at the aft end
            parts.append(cyl(0.2 * k, 0.05 * k, (x0 - 0.05, pos.y, pos.z), axis=(1, 0, 0), material='brass', verts=40))
            m.part(f'cam_{bl}', parts, pivot=(x0, pos.y, pos.z), axis=(1, 0, 0),
                   explode=(-(P['length'] * 0.3), pos.y * 1.5 + o * 0.6 * k, 0), stagger=0.7)
            m.spin(f'cam_{bl}', 1, NF, 1)

    def _doors(self):
        m, P, k = self.m, self.P, self.k
        sides = (1, -1)
        for s in sides:
            doors, cdoors = [], []
            for i, X in enumerate(P['throwX']):
                y = s * (P['side_y'] + 0.02)
                d = cyl(0.17 * k, 0.04 * k, (X, y, P['door_z']), axis=(0, 1, 0), material='jgreen', verts=32, bevel=0.01 * k)
                rv = cyl(0.06 * k, 0.06 * k, (X, y + s * 0.04 * k, P['door_z']), axis=(0, 1, 0), material='darksteel', verts=16)
                cl = box((0.38 * k, 0.03 * k, 0.03 * k), (X, y + s * 0.03 * k, P['door_z']), 'steel')
                doors += [d, rv, cl]
                if P.get('cam_doors', True):
                    cdoors.append(box((0.5 * k, 0.03 * k, 0.2 * k), (X, s * (P['side_y'] + 0.01), P['door_z'] + 0.36 * k), 'jgreen2', bevel=0.01 * k))
            sn = 'p' if s > 0 else 's'
            m.part(f'cc_doors_{sn}', doors, pivot=(P['length'] / 2, s * P['side_y'], P['door_z']),
                   explode=(0, s * (0.9 * k + 0.3), 0), stagger=0.3)
            if cdoors:
                m.part(f'cam_doors_{sn}', cdoors, pivot=(P['length'] / 2, s * P['side_y'], P['door_z'] + 0.36 * k),
                       explode=(0, s * (0.7 * k + 0.25), 0.2 * k), stagger=0.28)

    def _air_exhaust(self):
        m, P, k = self.m, self.P, self.k
        tx = P['turbo_x']
        # exhaust manifolds (one per bank), lagged, joined to the turbochargers
        for bi, (bl, alpha, xoff, o) in enumerate(P['banks']):
            cs = [c for c in self.cyls if c['bank'] == bl]
            pts = []
            ex = []
            mp = P['exman'](o)             # (y, z) of the manifold run
            x0, x1 = cs[0]['X'] - 0.25 * k, tx[0] + 0.1
            ex.append(cyl(0.13 * k, x1 - x0, ((x0 + x1) / 2, mp[0], mp[1]), axis=(1, 0, 0), material='lagging', verts=20))
            for c in cs:
                port = self.cpt(c, 0.09 * k, -o * 0.4 * k, self.z_deck + self.h_head * 0.45)
                ex.append(tube([tuple(port), (port.x, mp[0], mp[1])], 0.065 * k, 'lagging', seg=12))
                ex.append(W.torus(0.13 * k, 0.012 * k, (c['X'] + 0.25 * k, mp[0], mp[1]), axis=(1, 0, 0), material='steel', seg=24, rseg=6))
                ex.append(W.torus(0.131 * k, 0.006 * k, (c['X'] - 0.1 * k, mp[0], mp[1]), axis=(1, 0, 0), material='darksteel', seg=24, rseg=4))
            ex.append(m.label('HOT', Vector(((x0 + x1) / 2, mp[0], mp[1] + 0.132 * k)), (1, 0, 0), (0, 1, 0), 0.06 * k, 'jred', 0.002))
            sn = 'A' if bl == 'A' else 'B'
            m.part(f'exman_{sn}', ex, pivot=(L2(P), mp[0], mp[1]), explode=(0, mp[0] * 0.4, 1.1 * k + 0.35), stagger=0.08)
        # turbochargers on the bracket over the free end, one a bank (in-line: one)
        tys = P['turbo_y']
        brk = [box((tx[1] - tx[0] + 0.1, (max(tys) - min(tys)) + 0.7 * k, 0.12 * k),
                   ((tx[0] + tx[1]) / 2, (max(tys) + min(tys)) / 2, P['turbo_z'] - 0.42 * k), 'jgreen', bevel=0.02 * k)]
        brk.append(box((0.25 * k, 0.5 * k, P['turbo_z'] - 0.42 * k - P['brk_foot']),
                       (tx[0] + 0.12 * k, (max(tys) + min(tys)) / 2, (P['turbo_z'] - 0.42 * k + P['brk_foot']) / 2), 'jgreen'))
        m.part('tc_bracket', brk, pivot=((tx[0] + tx[1]) / 2, 0, P['turbo_z'] - 0.42 * k), explode=(0, 0, 0))
        for ti, ty in enumerate(tys):
            tz = P['turbo_z']
            R = P['turbo_r']
            tlen = tx[1] - tx[0]
            cas = []
            # turbine volute (aft half, toward the manifold), bearing housing, compressor (forward)
            xt = tx[0] + 0.28 * tlen
            xc = tx[0] + 0.78 * tlen
            cas.append(cyl(R, 0.3 * tlen, (xt, ty, tz), axis=(1, 0, 0), material='lagging', verts=32, bevel=0.02 * k))
            cas.append(cyl(R * 0.45, 0.25 * tlen, ((xt + xc) / 2, ty, tz), axis=(1, 0, 0), material='jnavy', verts=24))
            cas.append(cyl(R * 1.05, 0.26 * tlen, (xc, ty, tz), axis=(1, 0, 0), material='alu', verts=40, bevel=0.02 * k))
            cas.append(cyl(R * 0.55, 0.12 * tlen, (tx[1] + 0.02, ty, tz), axis=(1, 0, 0), material='alu', verts=32))
            # navy band with the name
            cas.append(cyl(R * 1.07, 0.04 * k, (xc - 0.08 * tlen, ty, tz), axis=(1, 0, 0), material='jnavy', verts=40))
            # gas outlet: upward from the turbine casing
            cas.append(cyl(R * 0.62, P['turbo_out_h'], (xt, ty, tz + R + P['turbo_out_h'] / 2 - 0.05), material='lagging', verts=24))
            cas.append(cyl(R * 0.8, 0.04 * k, (xt, ty, tz + R + P['turbo_out_h'] - 0.05), material='steel', verts=24))
            # gas inlet from the manifold below/behind
            cas.append(cyl(R * 0.5, 0.35 * tlen, (tx[0] - 0.02, ty, tz - R * 0.2), axis=(1, 0, 0), material='lagging', verts=20))
            cas.append(self.m.label(BRAND, Vector((xc - 0.02 * tlen, ty + (R * 1.06 if ty >= 0 else -R * 1.06), tz)),
                                    (-1, 0, 0) if ty >= 0 else (1, 0, 0), (0, 0, 1), 0.07 * k, 'jbadge', 0.004 * k))
            tn = f'tc{ti + 1}'
            m.part(tn, cas, pivot=(xt, ty, tz), explode=(0.0, ty * 0.6, 1.2 * k + 0.45), stagger=0.04)
            rot = [cyl(R * 0.7, 0.04 * k, (xt, ty, tz), axis=(1, 0, 0), material='steel', verts=24),
                   cyl(R * 0.85, 0.05 * k, (xc, ty, tz), axis=(1, 0, 0), material='chrome', verts=24),
                   cyl(0.03 * k, xc - xt, ((xt + xc) / 2, ty, tz), axis=(1, 0, 0), material='steel', verts=12)]
            for b in range(12):
                a = 360 * b / 12
                for xx, rr, mat_ in ((xt, R * 0.68, 'steel'), (xc, R * 0.8, 'chrome')):
                    bl_ = box((0.035 * k, 0.012 * k, rr * 0.9), (xx, 0, rr * 0.5), mat_)
                    xform(bl_, Matrix.Translation((0, ty, tz)) @ rx(a) @ Matrix.Translation((0, 0, 0)))
                    xform(bl_, Matrix.Translation((0, 0, 0)))
                    rot.append(bl_)
            m.part(f'{tn}_rotor', rot, pivot=(xt, ty, tz), axis=(1, 0, 0), parent=tn,
                   explode=(0.9 * k + 0.4, 0, 0.0), stagger=0.16)
            m.spin(f'{tn}_rotor', 1, NF, 14)
        # charge air coolers under the turbochargers, and the charge air pipes along each bank
        for ci, (bl, alpha, xoff, o) in enumerate(P['banks']):
            cy = P['cooler_y'](o)
            cz = P['cooler_z']
            ca = [box((P['cooler_l'], P['cooler_w'], P['cooler_h']), (P['cooler_x'], cy, cz), 'jgreen', bevel=0.02 * k)]
            for sx in (-1, 1):
                ca.append(box((0.04 * k, P['cooler_w'] + 0.06 * k, P['cooler_h'] + 0.06 * k),
                              (P['cooler_x'] + sx * P['cooler_l'] / 2, cy, cz), 'jgreen2'))
            # sea water connections
            ca.append(cyl(0.06 * k, 0.15 * k, (P['cooler_x'] + P['cooler_l'] / 2 + 0.06 * k, cy + 0.12 * k, cz - 0.15 * k),
                          axis=(1, 0, 0), material='swgreen'))
            ca.append(cyl(0.06 * k, 0.15 * k, (P['cooler_x'] + P['cooler_l'] / 2 + 0.06 * k, cy - 0.12 * k, cz + 0.15 * k),
                          axis=(1, 0, 0), material='swgreen'))
            # charge air pipe along the bank's outer side
            cs = [c for c in self.cyls if c['bank'] == bl]
            ap = P['airpipe'](o)
            x0 = cs[0]['X'] - 0.2 * k
            x1 = P['cooler_x'] - P['cooler_l'] / 2
            ca.append(cyl(0.11 * k, x1 - x0, ((x0 + x1) / 2, ap[0], ap[1]), axis=(1, 0, 0), material='jgreen'))
            ca.append(tube([(x1, ap[0], ap[1]), (x1 + 0.05, ap[0], ap[1]), (x1 + 0.08, cy, cz)], 0.1 * k, 'jgreen', seg=12))
            for c in cs:
                inl = self.cpt(c, -0.09 * k, o * 0.4 * k, self.z_deck + self.h_head * 0.45)
                ca.append(tube([tuple(inl), (inl.x, ap[0], ap[1])], 0.06 * k, 'jgreen', seg=10))
            # the brand, large, on the charge air pipe
            if P.get('side_text', True):
                side = 1 if ap[0] >= 0 else -1
                ca.append(self.m.label(BRAND, Vector(((x0 + x1) / 2, ap[0] + side * 0.112 * k, ap[1])),
                                       (-side, 0, 0), (0, 0, 1), 0.13 * k, 'jbadge', 0.006 * k))
            sn = bl
            m.part(f'air_{sn}', ca, pivot=(P['cooler_x'], cy, cz), explode=(0.25 * k, cy * 0.7 + o * 0.5 * k, 0.4 * k), stagger=0.1)

    def _fuel(self):
        m, P, k = self.m, self.P, self.k
        for bl, alpha, xoff, o in P['banks']:
            cs = [c for c in self.cyls if c['bank'] == bl]
            fp = []
            for c in cs:
                p = self.cpt(c, 0.0, o * P.get('fip_yp', 0.42) * k, P['fip_zp'])
                fpb = box((0.15 * k, 0.15 * k, 0.32 * k), (0, 0, 0), 'jgreen2', bevel=0.01 * k)
                xform(fpb, Matrix.Translation(p))
                fp.append(fpb)
                top = p + Vector((0, 0, 0.2 * k))
                inj = self.cpt(c, 0.0, o * 0.08 * k, self.z_deck + self.h_head * 0.8)
                fp.append(tube([tuple(top), tuple(top + Vector((0, 0, 0.08 * k))), tuple(inj)], 0.008 * k, 'steel', seg=6))
            # fuel rails (brown: ISO 14726)
            p0 = self.cpt(cs[0], 0, o * P.get('fip_yp', 0.42) * k, P['fip_zp'])
            for dz, mt in ((-0.2 * k, 'oilbrn'), (-0.26 * k, 'oilbrn')):
                x0, x1 = cs[0]['X'] - 0.3 * k, P['length'] - 0.6 * k
                fp.append(cyl(0.02 * k, x1 - x0, ((x0 + x1) / 2, p0.y + o * 0.1 * k * (1 if P['banks'][0][1] else 1), p0.z + dz),
                              axis=(1, 0, 0), material=mt, verts=10))
            m.part(f'fuel_{bl}', fp, pivot=(L2(P), p0.y, p0.z), explode=(0, (1 if p0.y >= 0 else -1) * (0.8 * k + 0.35), 0.15 * k),
                   stagger=0.2)

    def _free_end(self):
        m, P, k = self.m, self.P, self.k
        L = P['length']
        fe = []
        # gear case cover at the free end
        gx = P['block_x'][1]
        prof = P['block_profile']
        gc = prism(prof, 0.12 * k, material='jgreen2', name='gc')
        xform(gc, Matrix.Translation((gx + 0.06 * k, 0, 0)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        fe.append(gc)
        # damper guard
        fe.append(cyl(P['damper_r'] + 0.06 * k, 0.24 * k, (P['damper_x'], 0, 0), axis=(1, 0, 0), material='jyellow', verts=40))
        # brass name plate on the free end
        fe.append(box((0.012, 0.62 * k, 0.26 * k), (gx + 0.125 * k, 0, P['plate_z']), 'brass'))
        fe.append(m.label(BRAND, Vector((gx + 0.132 * k, 0, P['plate_z'] + 0.06 * k)), (0, 1, 0), (0, 0, 1), 0.07 * k, 'jnavy', 0.003))
        fe.append(m.label(P['plate_line'], Vector((gx + 0.132 * k, 0, P['plate_z'] - 0.04 * k)), (0, 1, 0), (0, 0, 1),
                          0.032 * k, 'jnavy', 0.002))
        fe.append(m.label('JOHANSSON MOTOR WORKS', Vector((gx + 0.132 * k, 0, P['plate_z'] - 0.095 * k)), (0, 1, 0), (0, 0, 1),
                          0.026 * k, 'jnavy', 0.002))
        # badge: gear and bolt (the studio's signs) on the gear case
        bx = gx + 0.13 * k
        bz = P['badge_z']
        fe.append(W.torus(0.11 * k, 0.018 * k, (bx, 0, bz), axis=(1, 0, 0), material='jnavy', seg=40, rseg=8))
        for t in range(10):
            a = 360 * t / 10
            tb = box((0.02 * k, 0.04 * k, 0.04 * k), (0, 0, 0.135 * k), 'jnavy')
            xform(tb, Matrix.Translation((bx, 0, bz)) @ rx(a))
            fe.append(tb)
        bolt = prism([(-0.03, 0.08), (0.02, 0.08), (-0.005, 0.01), (0.03, 0.01), (-0.03, -0.08), (-0.005, -0.015), (-0.035, -0.015)],
                     0.02, material='jyellow', name='bolt')
        xform(bolt, Matrix.Translation((bx + 0.012 * k, 0, bz)) @ Matrix(((0, 0, 1, 0), (k, 0, 0, 0), (0, k, 0, 0), (0, 0, 0, 1))))
        fe.append(bolt)
        m.part('free_end', fe, pivot=(gx, 0, 0), explode=(1.0 * k + 0.4, 0, 0), stagger=0.4)
        # control stand on the control side (-Y in the unmirrored engine), governor above
        cs = P['ctrl_side']
        st = []
        sx, sy = P['stand_xy']
        st.append(box((0.5 * k, 0.32 * k, 1.1 * k), (sx, sy, P['stand_z'] + 0.55 * k), 'jgreen', bevel=0.02 * k))
        st.append(box((0.48 * k, 0.02, 0.4 * k), (sx, sy + cs * 0.165 * k, P['stand_z'] + 0.85 * k), 'jnavy'))
        for gi in range(3):
            for gj in range(2):
                st.append(cyl(0.05 * k, 0.03, (sx - 0.13 * k + gi * 0.13 * k, sy + cs * 0.18 * k, P['stand_z'] + 0.95 * k - gj * 0.17 * k),
                              axis=(0, 1, 0), material='white', verts=20))
        st.append(m.label('JOHANSSON', Vector((sx, sy + cs * 0.177 * k, P['stand_z'] + 1.04 * k + 0.0)),
                          (cs * -1, 0, 0) if False else ((-1 if cs > 0 else 1), 0, 0), (0, 0, 1), 0.04 * k, 'jbadge', 0.002))
        # governor
        st.append(box((0.25 * k, 0.25 * k, 0.35 * k), (sx, sy - cs * 0.05 * k, P['stand_z'] + 1.3 * k), 'jnavy', bevel=0.02 * k))
        m.part('control_stand', st, pivot=(sx, sy, P['stand_z']), explode=(0.2 * k, cs * (0.7 * k + 0.3), 0), stagger=0.35)
        # start/fuel levers: animated
        lv = [box((0.03 * k, 0.03 * k, 0.3 * k), (sx + 0.1 * k, sy + cs * 0.19 * k, P['stand_z'] + 0.62 * k + 0.15 * k), 'darksteel'),
              W.sphere(0.03 * k, (sx + 0.1 * k, sy + cs * 0.19 * k, P['stand_z'] + 0.62 * k + 0.3 * k), 'jred')]
        m.part('fuel_lever', lv, pivot=(sx + 0.1 * k, sy + cs * 0.19 * k, P['stand_z'] + 0.62 * k), axis=(0, 1, 0),
               parent='control_stand', explode=(0, cs * 0.1, 0))
        m.rot('fuel_lever', [(1, -20), (20, -20), (34, 25), (100, 25), (116, -20)])
        # connection flanges, low at the free end on the control side
        cf = []
        for j, (dn, mt) in enumerate(((0.125, 'lub'), (0.125, 'fwblue'), (0.125, 'fwblue'), (0.15, 'swgreen'),
                                       (0.05, 'airgrey'), (0.032, 'oilbrn'), (0.032, 'oilbrn'))):
            x = gx - 0.25 * k - j * 0.22 * k
            yy = cs * (P['side_y'] + 0.05)
            cf.append(cyl(dn / 2 + 0.01, 0.12, (x, yy + cs * 0.06, P['conn_z']), axis=(0, 1, 0), material=mt, verts=16))
            cf.append(cyl(dn / 2 + 0.05, 0.03, (x, yy + cs * 0.13, P['conn_z']), axis=(0, 1, 0), material='steel', verts=16))
        m.part('connections', cf, pivot=(gx, cs * P['side_y'], P['conn_z']), explode=(0, cs * 0.6, -0.2), stagger=0.33)
        # turning gear at the flywheel (engages the ring gear)
        if P.get('turning_gear', True):
            tg = [box((0.4 * k, 0.3 * k, 0.35 * k), (P['flywheel_x'] + 0.05, cs * (P['flywheel_r'] * 0.75), -P['flywheel_r'] * 0.55), 'jnavy', bevel=0.02 * k),
                  cyl(0.12 * k, 0.4 * k, (P['flywheel_x'] + 0.05, cs * (P['flywheel_r'] * 0.75 + 0.3 * k), -P['flywheel_r'] * 0.55),
                      axis=(0, 1, 0), material='jgreen2')]
            m.part('turning_gear', tg, pivot=(P['flywheel_x'], cs * P['flywheel_r'], -P['flywheel_r'] * 0.5),
                   explode=(-0.4, cs * 0.6, -0.3), stagger=0.38)
        # flywheel guard (half cover over the top)
        fg = [lathe([(P['flywheel_r'] + 0.04, -0.13 * k), (P['flywheel_r'] + 0.07, -0.13 * k), (P['flywheel_r'] + 0.07, 0.13 * k),
                     (P['flywheel_r'] + 0.04, 0.13 * k)], material='jyellow', seg=24, arc=180, name='fg')]
        xform(fg[0], Matrix.Translation((P['flywheel_x'], 0, 0)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))) @ Matrix.Rotation(math.radians(0), 4, 'Z'))
        m.part('flywheel_guard', fg, pivot=(P['flywheel_x'], 0, P['flywheel_r']), explode=(0, 0, 0.6 * k + 0.4), stagger=0.06)

    # ---- animation of the crank train
    def _animate_crank_train(self):
        m, P, k = self.m, self.P, self.k
        frames = list(range(1, NF + 1))
        m.rot('crankshaft', [(f, theta(f)) for f in frames], linear=True)
        for c in self.cyls:
            nm = c['name']
            pk, rk = [], []
            rin, rex, vin, vex, pin_, pex = [], [], [], [], [], []
            lmax = 0.032 * k
            for f in frames:
                th = theta(f)
                beta = th + c['phi'] - c['alpha']
                s = self.pin_axis_dist(beta)
                pk.append((f, s - c['s0']))
                # rod angle (about +X)
                cp = rx(th + c['phi']) @ Vector((0, 0, self.r))
                pinpos = self.axis(c) * s
                v = Vector((0, cp.y - pinpos.y, cp.z - pinpos.z))
                a_cur = math.degrees(math.atan2(-v.y, v.z))
                v0 = c['rod_rest']
                a_rest = math.degrees(math.atan2(-v0.y, v0.z))
                d = (a_cur - a_rest + 180) % 360 - 180
                rk.append((f, d))
                cyc = (th - c['fire']) % 720
                li = lift_profile(cyc, 340, 590, lmax)
                le = lift_profile(cyc, 130, 380, lmax)
                for lift, rl, vl, pl in ((li, rin, vin, pin_), (le, rex, vex, pex)):
                    rl.append((f, c['o'] * math.degrees(lift / (0.13 * k))))
                    vl.append((f, -lift))
                    pl.append((f, lift * 0.09 / 0.13))
            m.slide(f'{nm}_piston', pk, linear=True)
            m.rot(f'{nm}_rod', rk, linear=True)
            m.rot(f'{nm}_rk_in', rin, linear=True)
            m.rot(f'{nm}_rk_ex', rex, linear=True)
            m.slide(f'{nm}_vv_in', vin, linear=True)
            m.slide(f'{nm}_vv_ex', vex, linear=True)
            m.slide(f'{nm}_pr_in', pin_, linear=True)
            m.slide(f'{nm}_pr_ex', pex, linear=True)


def hexbolt(x, y, z, a, axis=(0, 0, 1)):
    """A hex head with a washer, axis along 'axis', across-flats a."""
    out = [cyl(a * 0.62, a * 0.15, (x, y, z), axis=axis, material='steel', verts=16),
           cyl(a * 0.577, a * 0.65, (x + axis[0] * a * 0.4, y + axis[1] * a * 0.4, z + axis[2] * a * 0.4), axis=axis,
               material='darksteel', verts=6)]
    return out


def sphere_cup(x, y, z, r):
    return W.sphere(r, (x, y, z), 'steel', seg=12)


def L2(P):
    return P['length'] / 2


# ------------------------------------------------------------- the types ---
def jv12_params():
    k = 1.0
    r = 0.215
    a = 30.0
    def exman(o):
        return (0.0, 1.62)
    P = dict(
        type='JV 12-36', bore=0.36, stroke=0.43, rod=0.95, ncyl=6, pitch=0.78,
        banks=[('A', -a, 0.0, 1), ('B', a, 0.13, -1)],
        x_first=1.05, throws=[0, 240, 120, 120, 240, 0], inline_order=[1, 5, 3, 6, 2, 4],
        length=6.64,
        block_x=(0.36, 5.55),
        block_profile=[(-0.74, -0.55), (0.74, -0.55), (0.95, -0.30), (1.04, 0.30), (1.0, 1.02), (0.40, 1.36),
                       (0.16, 1.05), (-0.16, 1.05), (-0.40, 1.36), (-1.0, 1.02), (-1.04, 0.30), (-0.95, -0.30)],
        side_y=1.02, side_rib_h=0.55, side_rib_z=0.45, long_ribs=(0.18, 0.72),
        pan=(0.45, 5.45), pan_w=1.46, pan_h=0.60, pan_z=-0.55,
        journal_r=0.15, pin_r=0.13, pin_len=0.34,
        mains=[0.62 + i * 0.78 for i in range(7)],
        throwX=[1.05 + 0.065 + i * 0.78 for i in range(6)],
        flywheel_x=0.22, flywheel_r=0.88, damper_x=5.82, damper_r=0.42,
        cam_zp=0.40, fip_zp=0.95, fip_yp=0.78, door_z=-0.12,
        turbo_x=(5.72, 6.58), turbo_y=(0.62, -0.62), turbo_z=2.18, turbo_r=0.33, turbo_out_h=0.20, brk_foot=0.3,
        exman=exman,
        cooler_x=6.1, cooler_l=0.75, cooler_w=0.62, cooler_h=0.85, cooler_z=1.05,
        cooler_y=lambda o: o * 0.62,
        airpipe=lambda o: (o * 1.22, 0.95),
        ctrl_side=-1, stand_xy=(5.95, -1.30), stand_z=-0.3,
        conn_z=-0.35, plate_z=0.25, badge_z=0.62,
        plate_line='JV 12-36  4410 kW  600/min  No. 7501',
    )
    return P


def jl8_params():
    k = 0.15 / 0.36
    def exman(o):
        return (-0.30, 0.57)
    P = dict(
        type='JL 8-15', bore=0.15, stroke=0.165, rod=0.33, ncyl=8, pitch=0.205,
        banks=[('A', 0.0, 0.0, 1)],
        x_first=0.42, throws=[0, 180, 270, 90, 90, 270, 180, 0], inline_order=[1, 6, 2, 5, 8, 3, 7, 4],
        length=2.2,
        block_x=(0.22, 2.0),
        block_profile=[(-0.30, -0.22), (0.30, -0.22), (0.36, -0.08), (0.36, 0.30), (0.30, 0.50), (-0.30, 0.50), (-0.36, 0.30),
                       (-0.36, -0.08)],
        side_y=0.36, side_rib_h=0.22, side_rib_z=0.12,
        pan=(0.25, 1.95), pan_w=0.56, pan_h=0.32, pan_z=-0.22,
        journal_r=0.06, pin_r=0.055, pin_len=0.07,
        mains=[0.42 - 0.1025 + i * 0.205 for i in range(9)],
        throwX=[0.42 + i * 0.205 for i in range(8)],
        flywheel_x=0.12, flywheel_r=0.33, damper_x=2.12, damper_r=0.16,
        cam_zp=0.17, fip_zp=0.38, door_z=-0.05, cam_doors=False,
        turbo_x=(1.86, 2.2), turbo_y=(-0.12,), turbo_z=0.98, turbo_r=0.13, turbo_out_h=0.1, brk_foot=0.35,
        exman=exman,
        cooler_x=2.06, cooler_l=0.2, cooler_w=0.26, cooler_h=0.3, cooler_z=0.55,
        cooler_y=lambda o: 0.22,
        airpipe=lambda o: (0.42, 0.42),
        ctrl_side=-1, stand_xy=(2.05, -0.5), stand_z=-0.42,
        conn_z=-0.15, plate_z=0.12, badge_z=0.32,
        plate_line='JL 8-15  400 kW  1800/min',
        cover_text=True, side_text=True, turning_gear=False,
    )
    return P


def build_jv12(hand=1, tag='J-ME-JV12'):
    title = 'Johansson JV 12-36 main engine' + (' (port, ME1)' if hand > 0 else ' (starboard, ME2)')
    m = EModel(tag, title, 'Main engine',
               '12 cylinders in a 60 deg V, 360 x 430 mm, 4,410 kW at 600 rpm, non-reversing, two turbochargers, '
               'charge air cooled, heavy fuel. Johansson Motor Works (fictional).', hand=hand)
    e = Engine(m, jv12_params())
    e.build()
    m.notes.append('Firing order ' + '-'.join(e.firing_order))
    m.engine = e
    return m


def build_jl8(hand=1, tag='J-DG-JL8'):
    m = EModel(tag, 'Johansson JL 8-15 generating set', 'Generating set',
               '8 cylinders in line, 150 x 165 mm, 400 kW at 1,800 rpm, with a Johansson Electric JA-400 brushless '
               'alternator, 400 kVA 690 V 60 Hz, on a common bed on rubber mounts (fictional).', hand=hand)
    P = jl8_params()
    e = Engine(m, P)
    e.build()
    k = e.k
    # common bed frame and alternator forward of the free end? The generator is at the flywheel end: put the
    # alternator aft of the flywheel (X < 0), bed under both.
    zb = -0.62
    bed = [box((3.7, 1.15, 0.18), (2.2 - 3.7 / 2 + 0.15, 0, zb), 'jgreen2', bevel=0.01)]
    for x in (-1.25, -0.4, 0.5, 1.3, 2.1):
        for s in (-1, 1):
            bed.append(cyl(0.06, 0.08, (x, s * 0.5, zb - 0.13), material='rubber', verts=12))
    for x in (0.4, 1.6):
        for s in (-1, 1):
            bed.append(box((0.12, 0.08, 0.42), (x, s * 0.33, zb + 0.28), 'jgreen2'))
    m.part('bed', bed, pivot=(0, 0, zb), explode=(0, 0, -0.5), stagger=0.9)
    # alternator stator (navy) with terminal box, and its rotor (spins with the crank)
    ax0, ax1 = -1.55, -0.05
    st = [cyl(0.48, ax1 - ax0 - 0.2, ((ax0 + ax1) / 2, 0, 0), axis=(1, 0, 0), material='jnavy', verts=48, bevel=0.03)]
    for xx in (ax0 + 0.05, ax1 - 0.05):
        st.append(cyl(0.44, 0.12, (xx, 0, 0), axis=(1, 0, 0), material='jnavy', verts=48))
    for xx in (ax0 + 0.25, (ax0 + ax1) / 2, ax1 - 0.25):
        st.append(W.torus(0.485, 0.012, (xx, 0, 0), axis=(1, 0, 0), material='jbadge', seg=48, rseg=6))
    for s in (-1, 1):
        st.append(box((0.3, 0.14, 0.42), (ax0 + 0.6 + s * 0.45, 0.32 * s * 0, -0.45 + 0.1), 'jnavy'))
    st.append(box((0.5, 0.3, 0.32), ((ax0 + ax1) / 2, 0, 0.6), 'jnavy', bevel=0.02))
    st.append(m.label('JOHANSSON ELECTRIC', Vector(((ax0 + ax1) / 2, -0.482, 0.05)), (1, 0, 0), (0, 0, 1), 0.075, 'jbadge', 0.004))
    st.append(m.label('JA-400  400 kVA  690 V  60 Hz', Vector(((ax0 + ax1) / 2, -0.482, -0.07)), (1, 0, 0), (0, 0, 1), 0.04, 'jbadge', 0.003))
    st.append(m.label('JOHANSSON ELECTRIC', Vector(((ax0 + ax1) / 2, 0.482, 0.05)), (-1, 0, 0), (0, 0, 1), 0.075, 'jbadge', 0.004))
    for s in (-1, 1):
        st.append(box((0.9, 0.08, 0.55), ((ax0 + ax1) / 2, s * 0.45, -0.36), 'jnavy'))
    m.part('alternator', st, pivot=((ax0 + ax1) / 2, 0, 0), parent='bed', explode=(-0.6, 0, 0.9), stagger=0.25)
    ro = [cyl(0.36, ax1 - ax0 - 0.5, ((ax0 + ax1) / 2, 0, 0), axis=(1, 0, 0), material='copper', verts=8),
          cyl(0.06, ax1 - ax0 + 0.15, ((ax0 + ax1) / 2, 0, 0), axis=(1, 0, 0), material='forged', verts=16)]
    for b in range(4):
        pb = box((ax1 - ax0 - 0.55, 0.16, 0.08), ((ax0 + ax1) / 2, 0, 0.33), 'darksteel')
        xform(pb, rx(90 * b))
        ro.append(pb)
    ro.append(cyl(0.22, 0.12, (ax0 + 0.18, 0, 0), axis=(1, 0, 0), material='copper', verts=24))   # exciter
    m.part('alt_rotor', ro, pivot=((ax0 + ax1) / 2, 0, 0), axis=(1, 0, 0), parent='alternator', explode=(-1.4, 0, 0.0),
           stagger=0.45)
    frames = list(range(1, NF + 1))
    m.rot('alt_rotor', [(f, theta(f)) for f in frames], linear=True)
    m.notes.append('Firing order ' + '-'.join(e.firing_order))
    m.engine = e
    return m


MODELS = {
    'J-ME-JV12': lambda: build_jv12(1, 'J-ME-JV12'),
    'J-DG-JL8': lambda: build_jl8(1, 'J-DG-JL8'),
}
