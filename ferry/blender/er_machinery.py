"""
The engine room's machinery, landed aboard: the Johansson engines, the gear and shafting, the generating sets, every pump,
cooler, tank and skid, the pipes in their colours, the exhausts, the floor plates, the engines' footboards and the
lifting rails.

The owner, 9 December 2026: "draw a CAD PID of the Main Engine room, and make Johansson Brand engines, and build it in
Blender after"; and, 10 December, of the ship on the page: "Can't you build it ? Don't you remember what it looks like ?"

They are built by the engine room's own builder (engine_room/: er_layout.py says where everything stands, the same numbers
that draw JS6-601), in the room's axes (x forward of frame 28, y to port, z above the keel). Here each thing it makes is
taken as it stands at rest, moved into her axes and handed to the yard as her parts, coloured as built. The room's own
steel (shell, bulkheads, the platform and its galleries, the rooms on it, the stairs, the lamps) is hers already and is not
taken from it; nor are the engine room builder's own lights and signs.

What is left out for the page: nothing moves (the engines' operate and explode motions stay in the engine room's own
models, ferry/blender/engine_room/), and the bar gratings are drawn as plates.
"""
import math
import os
import re
import sys
import bpy
from mathutils import Matrix, Vector
import lines as L
from shipyard import Part

HERE = os.path.dirname(os.path.abspath(__file__))
ER = os.path.join(HERE, 'engine_room')

# what each of the engine room builder's colours is made of, in the yard's looks
METAL = {'steel', 'darksteel', 'forged', 'cast', 'galv', 'alu'}
LOOK = {'brass': 'Bronze', 'copper': 'Bronze', 'gold': 'Bronze', 'chrome': 'Chrome', 'jbadge': 'Chrome', 'lagging': 'Stainless',
        'rubber': 'Rubber', 'glass': 'Window glass', 'glasspane': 'Window glass', 'chequer': 'Floor plate', 'grating': 'Floor plate',
        'lamp': 'Lamp diffuser', 'tubelamp': 'Lamp diffuser', 'ledred': 'Lit red', 'ledgreen': 'Lit green', 'ledamber': 'Signal amber',
        'screen': 'Screen', 'panel': 'Console paint', 'wood': 'Varnished wood'}
# What runs inside the engines, the sets and the gears, and is not seen while they stand closed: the page shows them
# at rest, so these are left out of her (they are in the engine room's own models, which take the engines apart).
HIDDEN = re.compile(r'(^|_)(vv_in|vv_ex|rk_in|rk_ex|pr_in|pr_ex|piston|rod|liner|crankshaft|rockshaft|cam_[AB]|tc\d_rotor|alt_rotor|sg_rotor|wheel|pinion|pto_gear)$')
# which of the builder's families of things are taken (er_kit.BIN), and the part each goes to
FAMILIES = {'floor': 'Engine room floor plates', 'access': 'Engine footboards', 'machines': 'Engine room auxiliaries',
            'tanks': 'Engine room tanks', 'pipes': 'Engine room piping', 'valves': 'Engine room valves', 'supports': 'Engine room pipe supports',
            'instr': 'Engine room gauges', 'exhaust': 'Exhaust uptakes', 'lifting': 'Engine room lifting rails', 'rails': 'Engine footboards'}


def _to_srgb(c):
    return tuple(max(0.0, min(1.0, (12.92 * v) if v <= 0.0031308 else (1.055 * v ** (1 / 2.4) - 0.055))) for v in c)


def _ship(p):
    """The engine room's axes (x forward of frame 28, y to port, z above the keel) -> hers (x port, y up, z forward)."""
    return (p[1], L.Y(p[2]), L.Z(16.8 + p[0]))


def _look_of(name, palette):
    base = name.split('.')[0]
    if base in LOOK:
        return LOOK[base]
    if base in METAL:
        return 'Shaft steel'
    rgb, metal, rough, em = palette.get(base, ((0.5, 0.5, 0.5), 0.0, 0.5, 0))
    if em:
        return 'Lamp diffuser'
    return 'Shaft steel' if metal > 0.5 else 'Machinery paint'


def _colour_of(name, palette):
    base = name.split('.')[0]
    rgb = palette.get(base, ((0.5, 0.5, 0.5), 0, 0.5, 0))[0]
    return _to_srgb(rgb)


class _Parts:
    """Her parts, one a look within each heading, filled corner by corner."""

    def __init__(self):
        self.parts = {}

    def get(self, title, look):
        key = (title, look)
        if key not in self.parts:
            p = Part(f'{title}, {look.lower()}', look, smooth=False)
            p.group = 'machinery'
            self.parts[key] = p
        return self.parts[key]

    def take(self, ob, title, palette, dg):
        ev = ob.evaluated_get(dg)
        try:
            me = ev.to_mesh()
        except RuntimeError:
            return 0
        if me is None:
            return 0
        M = ob.matrix_world
        mirrored = M.determinant() < 0              # a corner order that would turn the faces inside out
        mats = [s.material.name if s.material else 'steel' for s in ob.material_slots] or ['steel']
        n = 0
        vmaps = {}                                    # part -> this object's corners already given to it
        for poly in me.polygons:
            mname = mats[min(poly.material_index, len(mats) - 1)]
            part = self.get(title, _look_of(mname, palette))
            vmap = vmaps.setdefault(id(part), {})
            idx = []
            for vi in poly.vertices:
                j = vmap.get(vi)
                if j is None:
                    j = vmap[vi] = part.vert(_ship(M @ me.vertices[vi].co))
                idx.append(j)
            if mirrored:
                idx.reverse()
            part.face(idx, _colour_of(mname, palette), smooth=bool(poly.use_smooth))
            n += max(1, len(idx) - 2)
        ev.to_mesh_clear()
        return n


def build():
    sys.path.insert(0, ER)
    import wslib as W
    W.WEB = True                                  # fewer corners for the page (wslib.WEB)
    import pbr                                    # noqa: F401  (the engine room's paints, added to the palette)
    import jengine as J
    import er_models as EM
    import er_kit as K
    import er_layout as LY
    import er_room as R
    before = set(bpy.data.objects)
    groups = {}                                   # object -> heading
    # the engines, the trains and the sets, at rest where JS6-601 puts them
    for tag, hand, y in (('ME1', 1, 2.65), ('ME2', -1, -2.65)):
        m = J.build_jv12(hand, tag)
        m.build()
        R.place_model(m, (11.85, y, 2.42), -2.0)
        groups[tag] = (m, f'Main engine {tag}, Johansson JV 12-36')
    for tag, hand in (('PT-P', 1), ('PT-S', -1)):
        m = EM.build_train(hand, tag)
        m.build()
        R.place_model(m, (0, 0, 0))
        groups[tag] = (m, f"{'Port' if hand > 0 else 'Starboard'} gear and shaft generator, Johansson JRG 44")
    for tag, y in (('DG1', 1.6), ('DG2', -2.0), ('DG3', -5.6)):
        m = J.build_jl8(1, tag)
        m.build()
        m.arm.location = (24.45 - 0.2, y, 2.0 + 0.62 + 0.13 + 0.08)
        m.arm.rotation_euler = (0, 0, math.radians(180))
        groups[tag] = (m, f'Generating set {tag}, Johansson JL 8-15')
    # what stands round them (not the room's steel, which is hers)
    R.floor_plates()
    _footboards(R, K, LY)
    R.lifting()
    R.exhausts()
    R.machinery()
    R.piping()
    bpy.context.scene.frame_set(1)
    dg = bpy.context.evaluated_depsgraph_get()
    heading = {}
    for tag, (m, title) in groups.items():
        inside = {m.parts[n]['obj'] for n in m.order if HIDDEN.search(n)}
        for ob in m.arm.children_recursive:
            if ob not in inside:
                heading[ob] = title
    for fam, objs in K.BIN.items():
        title = FAMILIES.get(fam)
        for ob in objs:
            if ob not in heading:
                heading[ob] = title
    parts = _Parts()
    made = 0
    for ob in [o for o in bpy.data.objects if o not in before]:
        title = heading.get(ob)
        if not title or ob.type not in ('MESH', 'FONT', 'CURVE'):
            continue
        made += parts.take(ob, title, W.PALETTE, dg)
    # the engine room builder's own objects are not hers: they go
    for ob in [o for o in bpy.data.objects if o not in before]:
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in [c for c in bpy.data.collections if c.name.startswith(('ER_', 'MODEL_'))]:
        bpy.data.collections.remove(coll)
    out = [p for p in parts.parts.values() if p.f]
    print(f'engine room machinery: {made} triangles in {len(out)} parts')
    return out


def _footboards(R, K, LY):
    """Footboards along each engine bank at 3.4 m, with their rails and the short ladders at their after ends (er_room.access,
    without the room's main stair and ladders, which are hers)."""
    from wslib import box
    for e in LY.EQ:
        if e['kind'] != 'engine':
            continue
        yc = (e['y0'] + e['y1']) / 2
        for side in (1, -1):
            yb = yc + side * 1.55
            K.put('access', box((6.6, 0.4, 0.035), (15.2, yb, LY.FOOTBOARD_Z), 'grating'))
            for xx in (12.0, 13.6, 15.2, 16.8, 18.4):
                K.put('access', box((0.04, 0.42, 0.06), (xx, yb, LY.FOOTBOARD_Z - 0.04), 'jgreen2'))
                K.put('access', box((0.04, 0.04, 0.5), (xx, yc + side * 1.25, LY.FOOTBOARD_Z - 0.25), 'jgreen2'))
            K.handrail([(11.95, yb + side * 0.2, LY.FOOTBOARD_Z), (18.45, yb + side * 0.2, LY.FOOTBOARD_Z)], h=0.9, toe=False, posts=1.6)
            K.ladder(11.95, 11.55, yb, LY.FOOTBOARD_Z, 2.0, width=0.4)
