"""Workshop model library framework (headless Blender / bpy).

Every model is built from mesh *parts*. Each part is bone-parented to an
armature ("rig"), so every part can be posed. Moving mechanisms (knobs,
switches, lids, triggers, jaws) are bones whose local Y axis is the hinge /
slide axis. Cables are real skinned meshes deformed by a bone chain.

Three actions are baked per model:
  Operate      - the device in use (knobs turn, switches flip, cables sway)
  Explode      - disassembly into an exploded view (staggered per part)
  Assemble     - the reverse of Explode
"""
import bpy, bmesh, math, os, json
from mathutils import Vector, Matrix, Quaternion

FPS = 24
OP_END = 120
EX_END = 72

# ----------------------------------------------------------------- scene ---
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils
    addon_utils.enable("cycles", default_set=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.unit_settings.system = 'METRIC'
    return sc

# -------------------------------------------------------------- materials ---
_MATS = {}
PALETTE = {
    # name: (rgb, metallic, roughness, emission_strength)
    'housing':   ((0.08, 0.085, 0.09), 0.0, 0.55, 0),
    'housing2':  ((0.22, 0.23, 0.25), 0.0, 0.5, 0),
    'panel':     ((0.035, 0.037, 0.04), 0.0, 0.45, 0),
    'lightgrey': ((0.62, 0.63, 0.64), 0.0, 0.45, 0),
    'white':     ((0.85, 0.85, 0.83), 0.0, 0.4, 0),
    'cream':     ((0.78, 0.74, 0.64), 0.0, 0.5, 0),
    'yellow':    ((0.95, 0.62, 0.05), 0.0, 0.45, 0),
    'orange':    ((0.95, 0.33, 0.04), 0.0, 0.45, 0),
    'red':       ((0.62, 0.04, 0.03), 0.0, 0.4, 0),
    'green':     ((0.05, 0.38, 0.12), 0.0, 0.45, 0),
    'blue':      ((0.04, 0.16, 0.5), 0.0, 0.45, 0),
    'teal':      ((0.03, 0.32, 0.36), 0.0, 0.45, 0),
    'esd':       ((0.16, 0.30, 0.42), 0.0, 0.75, 0),
    'rubber':    ((0.025, 0.025, 0.025), 0.0, 0.85, 0),
    'steel':     ((0.62, 0.63, 0.65), 1.0, 0.3, 0),
    'darksteel': ((0.25, 0.26, 0.28), 1.0, 0.4, 0),
    'chrome':    ((0.9, 0.9, 0.92), 1.0, 0.08, 0),
    'alu':       ((0.78, 0.79, 0.8), 1.0, 0.35, 0),
    'copper':    ((0.85, 0.42, 0.25), 1.0, 0.3, 0),
    'brass':     ((0.85, 0.65, 0.3), 1.0, 0.3, 0),
    'gold':      ((0.95, 0.72, 0.35), 1.0, 0.2, 0),
    'wood':      ((0.55, 0.38, 0.22), 0.0, 0.6, 0),
    'laminate':  ((0.72, 0.7, 0.65), 0.0, 0.5, 0),
    'glass':     ((0.6, 0.75, 0.8), 0.0, 0.05, 0),
    'lcd':       ((0.42, 0.48, 0.40), 0.0, 0.3, 0),
    'lcdtext':   ((0.03, 0.04, 0.03), 0.0, 0.5, 0),
    'screen':    ((0.01, 0.015, 0.03), 0.0, 0.15, 0),
    'trace1':    ((1.0, 0.85, 0.1), 0.0, 0.5, 6.0),
    'trace2':    ((0.1, 0.85, 1.0), 0.0, 0.5, 6.0),
    'trace3':    ((1.0, 0.2, 0.6), 0.0, 0.5, 6.0),
    'vfd':       ((0.2, 1.0, 0.75), 0.0, 0.5, 5.0),
    'ledred':    ((1.0, 0.05, 0.02), 0.0, 0.3, 8.0),
    'ledgreen':  ((0.1, 1.0, 0.15), 0.0, 0.3, 8.0),
    'ledamber':  ((1.0, 0.55, 0.0), 0.0, 0.3, 8.0),
    'lamp':      ((1.0, 0.95, 0.85), 0.0, 0.3, 12.0),
    'labelw':    ((0.9, 0.9, 0.9), 0.0, 0.5, 0),
    'pcb':       ((0.03, 0.25, 0.1), 0.0, 0.4, 0),
    'ceramic':   ((0.9, 0.88, 0.82), 0.0, 0.25, 0),
    'sponge':    ((0.75, 0.62, 0.3), 0.0, 0.95, 0),
    'cork':      ((0.45, 0.32, 0.2), 0.0, 0.9, 0),
    'warnyel':   ((1.0, 0.8, 0.0), 0.0, 0.45, 0),
}

def mat(name):
    if name in _MATS:
        return _MATS[name]
    rgb, metal, rough, em = PALETTE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if em:
        b.inputs['Emission Color'].default_value = (*rgb, 1)
        b.inputs['Emission Strength'].default_value = em
    if name == 'glass':
        b.inputs['Alpha'].default_value = 0.35
        b.inputs['Transmission Weight'].default_value = 0.0
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    m.diffuse_color = (*rgb, 1)
    _MATS[name] = m
    return m

# ------------------------------------------------------------ geometry -----
def _obj_from_bm(bm, name, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        me.materials.append(mat(material) if isinstance(material, str) else material)
    for p in me.polygons:
        p.use_smooth = False
    return ob

def _place(ob, loc=(0, 0, 0), rot=None, axis=None):
    """rot: euler degrees tuple, axis: direction the local +Z should point."""
    M = Matrix.Identity(4)
    if axis is not None:
        q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
        M = q.to_matrix().to_4x4()
    if rot is not None:
        from mathutils import Euler
        M = Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4() @ M
    M = Matrix.Translation(Vector(loc)) @ M
    ob.data.transform(M)
    ob.data.update()
    return ob

def autosmooth(ob, angle=35):
    me = ob.data
    for p in me.polygons:
        p.use_smooth = True
    try:
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
        ob.select_set(False)
        # apply the smooth-by-angle modifier for clean export
        for md in list(ob.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)
    except Exception:
        pass
    return ob

# For the ship's page (ferry/blender/er_machinery.py): fewer corners. Bevels in one step, round things in at most 16 sides,
# lettering cut coarse. Off for the engine room's own models and renders.
WEB = False


def box(size, loc=(0, 0, 0), material='housing', bevel=0.0, seg=3, rot=None, name='box'):
    if WEB:
        seg = 1
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(bevel, min(size) * 0.49),
                        segments=seg, affect='EDGES', profile=0.5)
    ob = _obj_from_bm(bm, name, material)
    _place(ob, loc, rot)
    if bevel > 0:
        autosmooth(ob)
    return ob

def cyl(r, depth, loc=(0, 0, 0), axis=(0, 0, 1), material='housing', verts=32, r2=None,
        bevel=0.0, rot=None, name='cyl', center=True):
    if WEB:
        verts = min(verts, 16 if r > 0.08 else 10)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts,
                          radius1=r, radius2=r if r2 is None else r2, depth=depth)
    if not center:
        bmesh.ops.translate(bm, vec=(0, 0, depth / 2), verts=bm.verts)
    if bevel > 0:
        edges = [e for e in bm.edges if all(len(v.link_edges) == 3 for v in e.verts)
                 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1 if WEB else 2, affect='EDGES')
    ob = _obj_from_bm(bm, name, material)
    _place(ob, loc, rot, axis)
    autosmooth(ob)
    return ob

def sphere(r, loc=(0, 0, 0), material='housing', seg=24, scale=(1, 1, 1), name='sph'):
    if WEB:
        seg = min(seg, 12)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    ob = _obj_from_bm(bm, name, material)
    _place(ob, loc)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

def torus(R, r, loc=(0, 0, 0), axis=(0, 0, 1), material='housing', seg=32, rseg=12, arc=360,
          name='torus'):
    prof = [(R + r * math.cos(2 * math.pi * i / rseg), r * math.sin(2 * math.pi * i / rseg))
            for i in range(rseg)]
    return lathe(prof, loc, axis, material, seg, closed_profile=True, arc=arc, name=name)

def lathe(profile, loc=(0, 0, 0), axis=(0, 0, 1), material='housing', seg=32,
          closed_profile=False, arc=360, rot=None, name='lathe', smooth=True):
    """profile: list of (radius, z). Revolved around local Z."""
    bm = bmesh.new()
    vs = [bm.verts.new((max(r, 0.0), 0, z)) for r, z in profile]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    if closed_profile:
        es.append(bm.edges.new((vs[-1], vs[0])))
    full = abs(arc - 360) < 1e-6
    res = bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1),
                         angle=math.radians(arc), steps=seg, use_merge=full, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj_from_bm(bm, name, material)
    _place(ob, loc, rot, axis)
    if smooth:
        autosmooth(ob, 40)
    return ob

def prism(poly2d, depth, loc=(0, 0, 0), material='housing', rot=None, axis=None, name='prism',
          bevel=0.0):
    """Extrude a 2D polygon (XY) along Z by depth (centered)."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, -depth / 2)) for x, y in poly2d]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, depth), verts=top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    ob = _obj_from_bm(bm, name, material)
    _place(ob, loc, rot, axis)
    autosmooth(ob, 30)
    return ob

def tube(points, r, material='rubber', seg=10, name='tube', closed=False):
    """Sweep a circle along a polyline (list of xyz). Returns mesh object."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
    sp.use_cyclic_u = closed
    cu.bevel_depth = r
    cu.bevel_resolution = max(1, seg // 4)
    cu.use_fill_caps = True
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    return to_mesh(ob, material)

def smooth_path(ctrl, n=48):
    """Catmull-Rom through control points -> dense polyline."""
    P = [Vector(p) for p in ctrl]
    P = [P[0] + (P[0] - P[1])] + P + [P[-1] + (P[-1] - P[-2])]
    out = []
    segs = len(P) - 3
    for i in range(segs):
        p0, p1, p2, p3 = P[i:i + 4]
        steps = max(2, n // segs)
        for k in range(steps):
            t = k / steps
            t2, t3 = t * t, t * t * t
            v = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
                       (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(tuple(v))
    out.append(tuple(P[-2]))
    return out

def helix(R, r, pitch, turns, loc=(0, 0, 0), axis=(0, 0, 1), material='rubber', name='coil'):
    pts = []
    n = int(turns * 24)
    for i in range(n + 1):
        a = 2 * math.pi * i / 24
        pts.append((R * math.cos(a), R * math.sin(a), pitch * i / 24))
    ob = tube(pts, r, material, name=name)
    _place(ob, loc, None, axis)
    return ob

def to_mesh(ob, material=None):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    name = ob.name
    data = ob.data
    bpy.data.objects.remove(ob)
    if isinstance(data, bpy.types.Curve):
        bpy.data.curves.remove(data)
    elif isinstance(data, bpy.types.TextCurve):
        bpy.data.curves.remove(data)
    nob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(nob)
    if material:
        me.materials.clear()
        me.materials.append(mat(material))
    for p in me.polygons:
        p.use_smooth = True
    return nob

def text(s, loc=(0, 0, 0), size=0.01, material='labelw', rot=(90, 0, 0), extrude=0.0003,
         align='CENTER', name='txt'):
    """Text as mesh. Default rot makes it face -Y (front panels)."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = s
    cu.size = size
    cu.extrude = extrude
    if WEB:
        cu.resolution_u = 2
    cu.align_x = align
    cu.align_y = 'CENTER'
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    m = to_mesh(ob, material)
    for p in m.data.polygons:
        p.use_smooth = False
    _place(m, loc, rot)
    return m

def wave(fn, w, h, loc, n=120, r=0.0006, material='trace1', plane='XZ', name='wave'):
    """Waveform polyline drawn on a screen plane. fn: t in [0,1] -> [-1,1]."""
    pts = []
    for i in range(n + 1):
        t = i / n
        x = (t - 0.5) * w
        y = fn(t) * h / 2
        if plane == 'XZ':
            pts.append((loc[0] + x, loc[1], loc[2] + y))
        else:
            pts.append((loc[0] + x, loc[1] + y, loc[2]))
    return tube(pts, r, material, seg=4, name=name)

def join(objs, name):
    objs = [o for o in objs if o is not None]
    if len(objs) == 1:
        objs[0].name = name
        return objs[0]
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs,
                                   selected_objects=objs):
        bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]

def array(fn, n, step):
    """Call fn(i, offset_vector) n times, return list of objects."""
    out = []
    for i in range(n):
        out.append(fn(i, Vector(step) * i))
    return out

def mirror_x(ob):
    """Duplicate mesh mirrored across X=0 and join."""
    me = ob.data.copy()
    me.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    me.flip_normals()
    o2 = bpy.data.objects.new(ob.name + '_m', me)
    bpy.context.scene.collection.objects.link(o2)
    return join([ob, o2], ob.name)

# ---------------------------------------------------------------- model ----
class Model:
    def __init__(self, tag, title, category, desc=''):
        self.tag, self.title, self.category, self.desc = tag, title, category, desc
        self.parts = {}      # name -> dict
        self.order = []
        self.cables = []
        self.keys = []       # (bone, channel, idx, [(frame, value)])
        self.notes = []

    # -- parts --
    def part(self, name, objs, pivot=(0, 0, 0), axis=(0, 0, 1), parent=None, explode=(0, 0, 0),
             stagger=None):
        if not isinstance(objs, (list, tuple)):
            objs = [objs]
        ob = join(list(objs), f'{self.tag}_{name}')
        self.parts[name] = dict(obj=ob, pivot=Vector(pivot), axis=Vector(axis).normalized(),
                                parent=parent, explode=Vector(explode), stagger=stagger)
        self.order.append(name)
        return ob

    def cable(self, name, ctrl, r, parent, material='rubber', nbones=8, sway=0.25, seg=10,
              explode=(0, 0, 0), amp_axis='X'):
        """Skinned cable along smooth path through ctrl points, attached to parent part."""
        pts = smooth_path(ctrl, n=max(48, nbones * 8))
        ob = tube(pts, r, material, seg=seg, name=f'{self.tag}_{name}')
        # cumulative length
        L = [0.0]
        for a, b in zip(pts, pts[1:]):
            L.append(L[-1] + (Vector(b) - Vector(a)).length)
        total = L[-1]
        # bone joints evenly by length
        joints = []
        for k in range(nbones + 1):
            target = total * k / nbones
            for i in range(len(L) - 1):
                if L[i + 1] >= target - 1e-9:
                    f = 0 if L[i + 1] == L[i] else (target - L[i]) / (L[i + 1] - L[i])
                    joints.append(Vector(pts[i]).lerp(Vector(pts[i + 1]), f))
                    break
        self.cables.append(dict(name=name, obj=ob, joints=joints, parent=parent, nbones=nbones,
                                sway=sway, explode=Vector(explode), total=total, amp_axis=amp_axis))
        return ob

    # -- animation primitives (Operate action) --
    def rot(self, part, keys):
        """keys: [(frame, degrees)] rotation about the part's axis."""
        self.keys.append((part, 'rot', keys))

    def slide(self, part, keys):
        """keys: [(frame, metres)] translation along the part's axis."""
        self.keys.append((part, 'slide', keys))

    def spin(self, part, f0, f1, turns):
        self.keys.append((part, 'spin', [(f0, 0), (f1, 360 * turns)]))

    def press(self, part, frame, depth=0.0015, dur=6):
        self.slide(part, [(frame, 0), (frame + dur // 2, -depth), (frame + dur, 0)])

    def toggle(self, part, f, a0, a1, f2=None):
        k = [(1, a0), (f, a0), (f + 6, a1)]
        if f2:
            k += [(f2, a1), (f2 + 6, a0)]
        self.rot(part, k)

    # ------------------------------------------------------------- build ---
    def build(self):
        sc = bpy.context.scene
        coll = bpy.data.collections.new(self.tag)
        sc.collection.children.link(coll)
        self.coll = coll
        arm_d = bpy.data.armatures.new(f'{self.tag}_rig')
        arm = bpy.data.objects.new(f'{self.tag}_RIG', arm_d)
        coll.objects.link(arm)
        arm_d.display_type = 'STICK'
        self.arm = arm
        # bbox for bone length scale
        allv = []
        for p in self.parts.values():
            allv += [p['obj'].matrix_world @ v.co for v in p['obj'].data.vertices]
        mn = Vector((min(v.x for v in allv), min(v.y for v in allv), min(v.z for v in allv)))
        mx = Vector((max(v.x for v in allv), max(v.y for v in allv), max(v.z for v in allv)))
        self.bbox = (mn, mx)
        size = (mx - mn).length
        bl = max(size * 0.04, 0.004)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode='EDIT')
        eb = arm_d.edit_bones
        root = eb.new('root')
        root.head = (0, 0, mn.z)
        root.tail = (0, 0, mn.z + bl * 2)
        for name in self.order:
            p = self.parts[name]
            b = eb.new(name)
            b.head = p['pivot']
            b.tail = p['pivot'] + p['axis'] * bl
            # stable roll: align bone X with world X if possible
            try:
                b.align_roll(Vector((0, 0, 1)) if abs(p['axis'].z) < 0.9 else Vector((0, -1, 0)))
            except Exception:
                pass
        for c in self.cables:
            prev = eb[c['parent']]
            for k in range(c['nbones']):
                b = eb.new(f"{c['name']}_{k:02d}")
                b.head = c['joints'][k]
                b.tail = c['joints'][k + 1]
                if (b.tail - b.head).length < 1e-5:
                    b.tail = b.head + Vector((0, 0, 0.001))
                b.parent = prev
                b.use_connect = k > 0
                prev = b
        for name in self.order:
            p = self.parts[name]
            eb[name].parent = eb[p['parent']] if p['parent'] else root
            eb[name].use_connect = False
        bpy.ops.object.mode_set(mode='OBJECT')
        for pb in arm.pose.bones:
            pb.rotation_mode = 'XYZ'
        bpy.context.view_layer.update()
        # bone-parent part meshes
        for name in self.order:
            ob = self.parts[name]['obj']
            mw = ob.matrix_world.copy()
            for c in list(ob.users_collection):
                c.objects.unlink(ob)
            coll.objects.link(ob)
            ob.parent = arm
            ob.parent_type = 'BONE'
            ob.parent_bone = name
            bpy.context.view_layer.update()
            ob.matrix_world = mw
        # skin cables
        for c in self.cables:
            ob = c['obj']
            for cc in list(ob.users_collection):
                cc.objects.unlink(ob)
            coll.objects.link(ob)
            ob.parent = arm
            ob.matrix_parent_inverse = arm.matrix_world.inverted()
            groups = [ob.vertex_groups.new(name=f"{c['name']}_{k:02d}") for k in range(c['nbones'])]
            J = c['joints']
            n = c['nbones']
            for v in ob.data.vertices:
                # project onto chain: find nearest segment
                best, bk, bt = 1e9, 0, 0
                for k in range(n):
                    a, b = J[k], J[k + 1]
                    ab = b - a
                    t = 0 if ab.length_squared == 0 else max(0, min(1, (v.co - a).dot(ab) / ab.length_squared))
                    d = (a + ab * t - v.co).length
                    if d < best:
                        best, bk, bt = d, k, t
                # blend with neighbour near joints
                if bt > 0.5 and bk < n - 1:
                    w = (bt - 0.5)
                    groups[bk].add([v.index], 1 - w, 'REPLACE')
                    groups[bk + 1].add([v.index], w, 'REPLACE')
                elif bt < 0.5 and bk > 0:
                    w = (0.5 - bt)
                    groups[bk].add([v.index], 1 - w, 'REPLACE')
                    groups[bk - 1].add([v.index], w, 'REPLACE')
                else:
                    groups[bk].add([v.index], 1.0, 'REPLACE')
            md = ob.modifiers.new('Armature', 'ARMATURE')
            md.object = arm
        # leftover helper objects in scene root -> remove
        for ob in list(sc.collection.objects):
            bpy.data.objects.remove(ob)
        self._animate()
        return arm

    # ----------------------------------------------------------- animate ---
    def _bone_local(self, bname, vec_world):
        b = self.arm.data.bones[bname]
        return b.matrix_local.to_3x3().inverted() @ vec_world

    def _new_action(self, name):
        arm = self.arm
        ad = arm.animation_data or arm.animation_data_create()
        act = bpy.data.actions.new(f'{name}')
        act.use_fake_user = True
        ad.action = act
        return act

    def _key_rest(self, frames):
        for pb in self.arm.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_euler = (0, 0, 0)
            for f in frames:
                pb.keyframe_insert('location', frame=f)
                pb.keyframe_insert('rotation_euler', frame=f)

    def _animate(self):
        arm = self.arm
        acts = {}
        # ---- Operate
        acts['Operate'] = self._new_action('Operate')
        self._key_rest([1, OP_END])
        for part, kind, keys in self.keys:
            pb = arm.pose.bones[part]
            for f, v in keys:
                if kind in ('rot', 'spin'):
                    pb.rotation_euler = (0, math.radians(v), 0)
                    pb.keyframe_insert('rotation_euler', index=1, frame=f)
                elif kind == 'slide':
                    pb.location = (0, v, 0)
                    pb.keyframe_insert('location', index=1, frame=f)
                pb.location = (0, 0, 0)
                pb.rotation_euler = (0, 0, 0)
            if kind == 'spin':
                self._linear(acts['Operate'], part)
        for c in self.cables:
            amp = c['sway']
            for k in range(c['nbones']):
                pb = arm.pose.bones[f"{c['name']}_{k:02d}"]
                for f in range(1, OP_END + 1, 10):
                    ph = 2 * math.pi * (f - 1) / (OP_END - 1)
                    a = amp * math.sin(2 * ph + k * 0.6) * (k + 1) / c['nbones'] * 0.6
                    b = amp * 0.5 * math.sin(ph + k * 0.9) * (k + 1) / c['nbones'] * 0.6
                    pb.rotation_euler = (a, 0, b)
                    pb.keyframe_insert('rotation_euler', frame=f)
                pb.rotation_euler = (0, 0, 0)
        # ---- Explode
        acts['Explode'] = self._new_action('Explode')
        self._key_rest([1])
        movers = [n for n in self.order if self.parts[n]['explode'].length > 0]
        movers += [c['name'] + '_00' for c in self.cables if c['explode'].length > 0]
        N = max(1, len(movers))
        for i, name in enumerate(movers):
            if name in self.parts:
                p = self.parts[name]
                d = p['explode']
                st = p['stagger']
            else:
                c = [c for c in self.cables if c['name'] + '_00' == name][0]
                d = c['explode']
                st = None
            pb = arm.pose.bones[name]
            if st is None:
                st = i / N
            f0 = 1 + int(st * (EX_END - 30))
            f1 = f0 + 24
            pb.location = (0, 0, 0)
            pb.keyframe_insert('location', frame=f0)
            pb.location = self._bone_local(name, d)
            pb.keyframe_insert('location', frame=f1)
            pb.keyframe_insert('location', frame=EX_END)
            pb.location = (0, 0, 0)
        # ---- Assemble (time-reversed Explode)
        ex = acts['Explode']
        asm = ex.copy()
        asm.name = 'Assemble'
        asm.use_fake_user = True
        for fc in _fcurves(asm):
            pts = [(EX_END + 1 - k.co.x, k.co.y) for k in fc.keyframe_points]
            for k, (x, y) in zip(fc.keyframe_points, pts):
                k.co = (x, y)
                k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
            fc.update()
        acts['Assemble'] = asm
        # push to NLA so exporters and users find all clips
        ad = arm.animation_data
        ad.action = None
        for nm in ('Operate', 'Explode', 'Assemble'):
            tr = ad.nla_tracks.new()
            tr.name = nm
            st = tr.strips.new(nm, 1, acts[nm])
            tr.mute = True
        self.actions = acts

    def _linear(self, act, bone):
        for fc in _fcurves(act):
            if f'"{bone}"' in fc.data_path:
                for k in fc.keyframe_points:
                    k.interpolation = 'LINEAR'

    def set_action(self, name, frame):
        ad = self.arm.animation_data
        ad.action = self.actions[name]
        _assign_slot(ad, self.actions[name])
        bpy.context.scene.frame_set(frame)


def _fcurves(act):
    try:
        return list(act.fcurves)
    except Exception:
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out += list(cb.fcurves)
        return out

def _assign_slot(ad, act):
    try:
        if act.slots and ad.action_slot is None:
            ad.action_slot = act.slots[0]
    except Exception:
        pass
