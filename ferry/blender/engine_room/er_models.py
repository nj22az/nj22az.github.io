"""Engine-room models other than the engines: the propulsion train on each side.

Built directly in engine-room coordinates: x forward of frame 28 (ER after bulkhead), y to PORT, z above keel.
hand=+1 is the port line (y > 0), hand=-1 the starboard line (mirrored; the shafts turn the other way:
outward-turning propellers).

J-PT: flexible coupling (FC), reduction gear with clutch and power take-off (GB), shaft generator (SG) on the PTO,
oil distribution box (OD), intermediate shaft (IS), plummer block (PB), shaft brake (SB), tail shaft coupling,
stern tube inboard seal (ST).
"""
import math
from mathutils import Vector, Matrix
import wslib as W
from wslib import box, cyl, lathe, tube
from jengine import EModel, NF, theta, rx, xform

TAN2 = math.tan(math.radians(2.0))
Z_OUT = 2.31          # output flange height at x 8.95
X_OUT = 8.95


def shaft_z(x):
    """Shaft line height above the keel: falls 2 deg aft from the gear's output flange."""
    return Z_OUT - (X_OUT - x) * TAN2


def crank_z(x):
    """Crankshaft line (parallel to the shaft line, beside it): 2.42 at the engine's after end x 11.85."""
    return 2.42 + (x - 11.85) * TAN2


def along(ob, x0, y, z0):
    """Tilt an object built on a horizontal X-axis line through (x0, y, z0) by the 2 deg shaft fall."""
    M = Matrix.Translation((x0, y, z0)) @ Matrix.Rotation(math.radians(-2.0), 4, 'Y') @ Matrix.Translation((-x0, -y, -z0))
    return xform(ob, M)


def shaft_seg(x0, x1, y, r, mat='forged', verts=32):
    zc = shaft_z((x0 + x1) / 2)
    o = cyl(r, x1 - x0, ((x0 + x1) / 2, y, zc), axis=(1, 0, 0), material=mat, verts=verts)
    return along(o, (x0 + x1) / 2, y, zc)


def flange(x, y, z, r, t, mat='forged', bolts=8, br=0.025):
    out = [cyl(r, t, (x, y, z), axis=(1, 0, 0), material=mat, verts=40)]
    for b in range(bolts):
        a = 2 * math.pi * b / bolts
        out.append(cyl(br, t + 0.06, (x, y + 0.78 * r * math.cos(a), z + 0.78 * r * math.sin(a)), axis=(1, 0, 0),
                       material='steel', verts=8))
    return out


def build_train(hand=1, tag='J-PT-P'):
    side = 'port' if hand > 0 else 'starboard'
    m = EModel(tag, f'Propulsion train, {side} (FC, GB, SG, OD, IS, PB, SB, ST)', 'Propulsion',
               'Highly flexible coupling, Johansson JRG 44 single-reduction horizontal-offset gear 600:220 rpm with '
               'multi-plate clutch, thrust bearing and 1,200 rpm power take-off, 750 kW shaft generator, oil '
               'distribution box for the CP propeller, intermediate shaft 280 mm, plummer block, shaft brake and '
               'stern tube inboard seal.', hand=hand)
    yo, yi, yp = 3.40, 2.65, 2.05            # output, input, PTO
    # ------------------------------------------------ gear casing (lower half), on its seating
    zg = shaft_z(10.05)
    gx0, gx1 = 8.95, 11.15
    low = [box((gx1 - gx0, 2.5, 1.0), ((gx0 + gx1) / 2, 3.0, 1.95), 'jgreen', bevel=0.04),
           box((gx1 - gx0 + 0.3, 2.7, 0.12), ((gx0 + gx1) / 2, 3.0, 1.48), 'jgreen2'),
           box((gx1 - gx0 + 0.1, 2.6, 0.06), ((gx0 + gx1) / 2, 3.0, 2.47), 'jgreen2')]
    # attached oil pump, stand-by pump and gear oil cooler outboard
    low.append(cyl(0.18, 0.35, (gx0 + 0.5, 4.45, 1.9), axis=(0, 1, 0), material='jgreen2'))
    low.append(cyl(0.16, 1.4, ((gx0 + gx1) / 2, 4.55, 2.35), axis=(1, 0, 0), material='jgreen'))       # gear oil cooler GB-C
    for xx in (gx0 + 0.25, gx1 - 0.25):
        low.append(box((0.08, 0.3, 0.3), (xx, 4.45, 2.2), 'jgreen2'))
    low.append(m.label('JOHANSSON', Vector(((gx0 + gx1) / 2, 4.252, 2.0)), (-1, 0, 0), (0, 0, 1), 0.16, 'jbadge', 0.008))
    low.append(m.label('JRG 44  600 : 220', Vector(((gx0 + gx1) / 2, 4.252, 1.8)), (-1, 0, 0), (0, 0, 1), 0.07, 'jbadge', 0.004))
    m.part('gear_casing', low, pivot=((gx0 + gx1) / 2, 3.0, 1.45), explode=(0, 0, 0))
    # top cover (lifts on LR6)
    top = [box((gx1 - gx0, 2.5, 1.0), ((gx0 + gx1) / 2, 3.0, 3.0), 'jgreen', bevel=0.06),
           box((0.6, 0.5, 0.12), (gx0 + 0.6, 3.3, 3.56), 'jgreen2')]
    for xx in (gx0 + 0.3, gx1 - 0.3):
        top.append(W.torus(0.06, 0.015, (xx, 3.0, 3.58), axis=(0, 1, 0), material='jyellow', seg=16, rseg=6))
    top.append(m.label('JOHANSSON', Vector(((gx0 + gx1) / 2, 4.252, 3.0)), (-1, 0, 0), (0, 0, 1), 0.2, 'jbadge', 0.008))
    m.part('gear_cover', top, pivot=((gx0 + gx1) / 2, 3.0, 2.5), parent='gear_casing', explode=(0, 0, 1.9), stagger=0.0)
    # input pinion (on the engine's line), output wheel (on the shaft line), PTO gear
    zi = crank_z(11.0)
    pin = [cyl(0.32, 0.6, ((gx0 + gx1) / 2, yi, zi), axis=(1, 0, 0), material='brass', verts=40),
           cyl(0.11, gx1 - gx0 + 0.3, ((gx0 + gx1) / 2, yi, zi), axis=(1, 0, 0), material='forged')]
    for t in range(18):
        tb = box((0.56, 0.05, 0.05), ((gx0 + gx1) / 2, 0, 0.33), 'brass')
        xform(tb, Matrix.Translation((0, yi, zi)) @ rx(360 * t / 18))
        pin.append(tb)
    # multi-plate clutch drum on the input
    pin.append(cyl(0.36, 0.35, (gx1 - 0.35, yi, zi), axis=(1, 0, 0), material='darksteel', verts=40))
    m.part('pinion', pin, pivot=((gx0 + gx1) / 2, yi, zi), axis=(1, 0, 0), parent='gear_casing',
           explode=(0, -0.9 if True else 0, 1.3), stagger=0.3)
    zo = shaft_z(10.05)
    wh = [cyl(0.62, 0.55, ((gx0 + gx1) / 2, yo, zo), axis=(1, 0, 0), material='brass', verts=64),
          cyl(0.15, gx1 - gx0 - 0.2, ((gx0 + gx1) / 2, yo, zo), axis=(1, 0, 0), material='forged'),
          cyl(0.42, 0.25, (gx0 + 0.35, yo, zo), axis=(1, 0, 0), material='darksteel', verts=40)]      # thrust collar
    for t in range(40):
        tb = box((0.5, 0.045, 0.06), ((gx0 + gx1) / 2, 0, 0.625), 'brass')
        xform(tb, Matrix.Translation((0, yo, zo)) @ rx(360 * t / 40))
        wh.append(tb)
    m.part('wheel', wh, pivot=((gx0 + gx1) / 2, yo, zo), axis=(1, 0, 0), parent='gear_casing', explode=(0, 1.8, 0.9),
           stagger=0.35)
    zp = zo - 0.05
    pt = [cyl(0.22, 0.4, (gx0 + 0.6, yp, zp), axis=(1, 0, 0), material='brass', verts=32),
          cyl(0.09, 1.0, (gx0 + 0.3, yp, zp), axis=(1, 0, 0), material='forged')]
    for t in range(14):
        tb = box((0.38, 0.04, 0.04), (gx0 + 0.6, 0, 0.23), 'brass')
        xform(tb, Matrix.Translation((0, yp, zp)) @ rx(360 * t / 14))
        pt.append(tb)
    m.part('pto_gear', pt, pivot=(gx0 + 0.6, yp, zp), axis=(1, 0, 0), parent='gear_casing', explode=(0, -0.5, 1.5),
           stagger=0.4)
    # ------------------------------------------------ flexible coupling, engine flange to pinion
    fcx0, fcx1 = 11.15, 11.85
    fcz = crank_z(11.5)
    fc = [cyl(0.65, 0.42, (11.5, yi, fcz), axis=(1, 0, 0), material='rubber', verts=48),
          cyl(0.68, 0.06, (fcx0 + 0.1, yi, fcz), axis=(1, 0, 0), material='forged', verts=48),
          cyl(0.68, 0.06, (fcx1 - 0.1, yi, fcz), axis=(1, 0, 0), material='forged', verts=48)]
    for b in range(12):
        a = 2 * math.pi * b / 12
        fc.append(cyl(0.03, 0.5, (11.5, yi + 0.58 * math.cos(a), fcz + 0.58 * math.sin(a)), axis=(1, 0, 0), material='steel', verts=8))
    m.part('flex_coupling', fc, pivot=(11.5, yi, fcz), axis=(1, 0, 0), explode=(0.0, -1.3, 0.6), stagger=0.2)
    guard = [lathe([(0.78, -0.33), (0.82, -0.33), (0.82, 0.33), (0.78, 0.33)], material='jyellow', seg=24, arc=180, name='fcg')]
    xform(guard[0], Matrix.Translation((11.5, yi, fcz)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))))
    m.part('fc_guard', guard, pivot=(11.5, yi, fcz + 0.8), explode=(0, 0, 1.4), stagger=0.1)
    # ------------------------------------------------ shaft generator on the PTO, aft of the gear, under the platform
    sgx0, sgx1 = 6.4, 8.7
    sgz = 2.3
    sg = [cyl(0.6, sgx1 - sgx0 - 0.3, ((sgx0 + sgx1) / 2, yp, sgz), axis=(1, 0, 0), material='jnavy', verts=48, bevel=0.03),
          box((sgx1 - sgx0 - 0.2, 1.2, 0.2), ((sgx0 + sgx1) / 2, yp, sgz - 0.6), 'jnavy'),
          box((0.5, 0.35, 0.3), ((sgx0 + sgx1) / 2, yp, sgz + 0.72), 'jnavy', bevel=0.02),
          box((sgx1 - sgx0 + 0.4, 1.35, 0.3), ((sgx0 + sgx1) / 2, yp, 1.65), 'jgreen2')]
    for xx in (sgx0 + 0.4, (sgx0 + sgx1) / 2, sgx1 - 0.4):
        sg.append(W.torus(0.605, 0.012, (xx, yp, sgz), axis=(1, 0, 0), material='jbadge', seg=48, rseg=6))
    sg.append(m.label('JOHANSSON ELECTRIC', Vector(((sgx0 + sgx1) / 2, yp - 0.602, sgz + 0.05)), (1, 0, 0), (0, 0, 1), 0.09, 'jbadge', 0.004))
    sg.append(m.label('SG 940 kVA 690 V 60 Hz', Vector(((sgx0 + sgx1) / 2, yp - 0.602, sgz - 0.1)), (1, 0, 0), (0, 0, 1), 0.05, 'jbadge', 0.003))
    m.part('sg_stator', sg, pivot=((sgx0 + sgx1) / 2, yp, 1.5), explode=(-1.9, 0, 0.0), stagger=0.5)
    sgr = [cyl(0.42, sgx1 - sgx0 - 0.6, ((sgx0 + sgx1) / 2, yp, sgz), axis=(1, 0, 0), material='copper', verts=12),
           cyl(0.08, gx0 + 0.3 - sgx0 + 0.1, ((sgx0 + gx0 + 0.3) / 2, yp, sgz), axis=(1, 0, 0), material='forged', verts=16)]
    for b in range(6):
        pb = box((sgx1 - sgx0 - 0.7, 0.18, 0.1), ((sgx0 + sgx1) / 2, 0, 0.4), 'darksteel')
        xform(pb, Matrix.Translation((0, yp, sgz)) @ rx(60 * b))
        sgr.append(pb)
    # coupling SG-PTO
    sgr += flange(sgx1 + 0.12, yp, sgz, 0.25, 0.08)
    m.part('sg_rotor', sgr, pivot=((sgx0 + sgx1) / 2, yp, sgz), axis=(1, 0, 0), parent='sg_stator',
           explode=(-2.4, 0, 0.0), stagger=0.62)
    # ------------------------------------------------ shafting aft of the gear, on y_o
    sh = []
    sh += [along(o, X_OUT - 0.1, yo, shaft_z(X_OUT - 0.1)) for o in flange(X_OUT - 0.1, yo, shaft_z(X_OUT - 0.1), 0.42, 0.1)]
    sh.append(shaft_seg(5.8, X_OUT - 0.1, yo, 0.14))
    sh += [along(o, 5.8, yo, shaft_z(5.8)) for o in flange(5.8, yo, shaft_z(5.8), 0.4, 0.12)]
    sh.append(shaft_seg(2.0, 5.8, yo, 0.14))
    # brake disc on the coupling
    sh.append(along(cyl(0.45, 0.05, (5.95, yo, shaft_z(5.95)), axis=(1, 0, 0), material='steel', verts=48), 5.95, yo, shaft_z(5.95)))
    m.part('shaft', sh, pivot=(X_OUT, yo, Z_OUT), axis=(math.cos(math.radians(2)), 0, math.sin(math.radians(2))), explode=(0, 0, 0))
    # oil distribution box (stationary ring round the shaft), with pitch scale and hand lever
    od = [along(cyl(0.35, 0.6, (8.4, yo, shaft_z(8.4)), axis=(1, 0, 0), material='jnavy', verts=40), 8.4, yo, shaft_z(8.4)),
          box((0.5, 0.6, 0.2), (8.4, yo, shaft_z(8.4) - 0.42), 'jgreen2'),
          box((0.25, 0.06, 0.3), (8.4, yo - 0.37, shaft_z(8.4) + 0.12), 'white'),
          cyl(0.03, 0.4, (8.4, yo, shaft_z(8.4) + 0.5), material='lub', verts=8),
          cyl(0.025, 0.4, (8.25, yo, shaft_z(8.4) + 0.5), material='lub', verts=8)]
    od.append(m.label('PITCH', Vector((8.4, yo - 0.402, shaft_z(8.4) + 0.2)), (1, 0, 0), (0, 0, 1), 0.04, 'jnavy', 0.002))
    m.part('od_box', od, pivot=(8.4, yo, shaft_z(8.4)), explode=(0, 0.0, 0.9), stagger=0.7)
    # plummer block, base and cap
    pzc = shaft_z(7.4)
    pbb = [box((0.7, 0.8, pzc - 0.15 - 1.75), (7.4, yo, (pzc - 0.15 + 1.75) / 2), 'jgreen'),
           box((0.9, 1.0, 0.08), (7.4, yo, 1.75), 'jgreen2')]
    m.part('pb_base', pbb, pivot=(7.4, yo, 1.75), explode=(0, 0, 0))
    pbc = [box((0.7, 0.8, 0.35), (7.4, yo, pzc + 0.05), 'jgreen', bevel=0.05),
           cyl(0.05, 0.1, (7.4, yo, pzc + 0.27), material='brass', verts=12)]
    m.part('pb_cap', pbc, pivot=(7.4, yo, pzc), parent='pb_base', explode=(0, 0, 0.8), stagger=0.75)
    # shaft brake callipers and the locking pin
    bz = shaft_z(5.95)
    br = [box((0.18, 0.3, 0.3), (5.95, yo, bz + 0.42), 'jred'), box((0.18, 0.3, 0.3), (5.95, yo, bz - 0.42), 'jred'),
          box((0.12, 0.2, 1.0), (5.95, yo + 0.32, bz), 'jgreen2'), box((0.5, 0.6, bz - 0.45 - 1.9), (5.95, yo + 0.3, (bz - 0.45 + 1.9) / 2), 'jgreen2')]
    m.part('shaft_brake', br, pivot=(5.95, yo, bz), explode=(0, 0.9, 0), stagger=0.8)
    # stern tube inboard seal, drip tray
    sz = shaft_z(4.6)
    st = [along(cyl(0.3, 0.3, (4.6, yo, sz), axis=(1, 0, 0), material='jnavy', verts=32), 4.6, yo, sz),
          along(cyl(0.36, 0.06, (4.75, yo, sz), axis=(1, 0, 0), material='steel', verts=32), 4.75, yo, sz),
          box((0.8, 0.9, 0.08), (4.6, yo, sz - 0.45), 'steel'),
          along(cyl(0.38, 1.2, (3.85, yo, shaft_z(3.85)), axis=(1, 0, 0), material='jgreen2', verts=32), 3.85, yo, shaft_z(3.85))]
    m.part('stern_seal', st, pivot=(4.6, yo, sz), explode=(0, 0, 0))
    # ------------------------------------------------ motion
    frames = list(range(1, NF + 1))
    m.rot('pinion', [(f, theta(f)) for f in frames], linear=True)
    m.rot('flex_coupling', [(f, theta(f)) for f in frames], linear=True)
    m.rot('wheel', [(f, -theta(f) / 2.727) for f in frames], linear=True)
    m.rot('shaft', [(f, -theta(f) / 2.727) for f in frames], linear=True)
    m.rot('pto_gear', [(f, theta(f) * 2.0) for f in frames], linear=True)
    m.rot('sg_rotor', [(f, theta(f) * 2.0) for f in frames], linear=True)
    m.view = (0.6, -1.0, 0.7) if hand > 0 else (0.6, 1.0, 0.7)
    return m


MODELS = {
    'J-PT-P': lambda: build_train(1, 'J-PT-P'),
}
