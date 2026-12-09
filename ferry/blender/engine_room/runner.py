"""Build one model: python runner.py TAG OUTDIR [--norender]"""
import sys, os, json, math, importlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import wslib as W

MODULES = ['m_power', 'm_test', 'm_solder', 'm_bench', 'm_safety','m_props','m_building']

def registry():
    reg = {}
    for mn in MODULES:
        try:
            mod = importlib.import_module(mn)
        except ModuleNotFoundError:
            continue
        reg.update(getattr(mod, 'MODELS', {}))
    return reg

def bbox_world(coll):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for ob in coll.objects:
        if ob.type != 'MESH':
            continue
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        pts += [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx

def setup_render(sc, res=(900, 700), samples=48):
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Punchy' if 'AgX - Punchy' in [
        i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items] else 'None'
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.55, 0.57, 0.6, 1)
    bg.inputs['Strength'].default_value = 0.3
    sc.world = w

def stage(sc, mn, mx):
    """Floor, lights and camera framed on bbox. Returns list of created objects."""
    made = []
    c = (mn + mx) / 2
    size = max((mx - mn).length, 0.05)
    fm = bpy.data.materials.get('floor') or bpy.data.materials.new('floor')
    fm.use_nodes = True
    fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.42, 0.44, 0.47, 1)
    fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    me = bpy.data.meshes.new('floor')
    s = size * 20
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    me.materials.append(fm)
    fl = bpy.data.objects.new('floor', me)
    fl.location = (c.x, c.y, mn.z - 0.0005)
    sc.collection.objects.link(fl)
    made.append(fl)
    for name, d, e, sz in [('key', (1.0, -1.3, 1.6), 260, 1.2), ('fill', (-1.4, -0.6, 0.8), 90, 2.0),
                           ('rim', (-0.3, 1.5, 1.4), 160, 1.0)]:
        ld = bpy.data.lights.new(name, 'AREA')
        ld.energy = e * size * size
        ld.size = sz * size
        lo = bpy.data.objects.new(name, ld)
        lo.location = c + Vector(d) * size * 1.6
        lo.rotation_euler = (c - lo.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(lo)
        made.append(lo)
    cd = bpy.data.cameras.new('cam')
    cd.lens = 55
    cam = bpy.data.objects.new('cam', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    made.append(cam)
    d = Vector((0.85, -1.25, 0.75)).normalized()
    ext = mx - mn
    # fit: distance so that the bbox radius fits the narrower fov
    fov = 2 * math.atan(36 / 2 / cd.lens)
    aspect = sc.render.resolution_x / sc.render.resolution_y
    r = 0.5 * ext.length
    dist = r / math.sin(min(fov, fov / aspect if aspect < 1 else fov) / 2 * 0.80) * 0.92
    cam.location = c + d * dist
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cd.clip_start = dist * 0.01
    cd.clip_end = dist * 20
    return made

def render_view(m, action, frame, path, res, samples):
    sc = bpy.context.scene
    m.set_action(action, frame)
    bpy.context.view_layer.update()
    mn, mx = bbox_world(m.coll)
    made = stage(sc, mn, mx)
    setup_render(sc, res, samples)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in made:
        bpy.data.objects.remove(o)

def main():
    tag, out = sys.argv[1], sys.argv[2]
    norender = '--norender' in sys.argv
    t0 = time.time()
    reg = registry()
    fn = reg[tag]
    W.reset()
    m = fn()
    m.build()
    os.makedirs(out, exist_ok=True)
    base = os.path.join(out, tag)
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, W.OP_END
    # glb
    ad = m.arm.animation_data
    ad.action = None
    bpy.ops.export_scene.gltf(filepath=base + '.glb', export_format='GLB', use_selection=False,
                              export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_apply=True, export_yup=True,
                              export_def_bones=False, export_optimize_animation_size=True,
                              export_extras=False, export_lights=False, export_cameras=False)
    # previews
    if not norender:
        render_view(m, 'Explode', 1, base + '_assembled.png', (800, 620), 28)
        render_view(m, 'Explode', W.EX_END, base + '_exploded.png', (800, 620), 28)
        render_view(m, 'Operate', 60, base + '_operate.png', (520, 400), 16)
    # blend (rest, Operate on as active action for convenience)
    m.set_action('Operate', 1)
    meta = dict(tag=m.tag, title=m.title, category=m.category, desc=m.desc,
                parts=len(m.order), cables=len(m.cables),
                moving=sorted({k[0] for k in m.keys}),
                bones=len(m.arm.data.bones),
                tris=sum(len(o.data.loop_triangles) if (o.data.calc_loop_triangles() or True) else 0
                         for o in m.coll.objects if o.type == 'MESH'),
                size_m=[round(v, 3) for v in (m.bbox[1] - m.bbox[0])],
                actions=['Operate', 'Explode', 'Assemble'], notes=m.notes,
                build_s=round(time.time() - t0, 1))
    with open(base + '.json', 'w') as f:
        json.dump(meta, f, indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=base + '.blend', compress=True)
    print('DONE', tag, meta['build_s'], 's')

if __name__ == '__main__':
    main()
