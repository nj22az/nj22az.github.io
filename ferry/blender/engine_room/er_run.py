"""Build one engine-room model: python er_run.py TAG OUTDIR [--norender] [--fast]"""
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import wslib as W
import runner as R
import pbr
import jengine
import er_models

REG = {}
REG.update(jengine.MODELS)
REG.update(getattr(er_models, 'MODELS', {}))

# parts hidden for the "cutaway" operate view (shows the moving crank train)
CUT_HIDE = ('block', 'oil_pan', 'cc_doors_', 'cam_doors_', 'exman_', 'air_', 'fuel_', 'free_end', 'flywheel_guard',
            '_liner', 'gearcase_top', 'housing', 'casing_', 'stator')


def hide_for_cut(m, hide):
    for name in m.order:
        ob = m.parts[name]['obj']
        h = hide and any(s in name for s in CUT_HIDE)
        # bank A: covers off so the rocker gear shows; bank B (toward the camera): heads off so pistons show
        if hide and name.endswith('_cover'):
            h = True
        if hide and name.startswith('B') and any(s in name for s in ('_head', '_rockshaft', '_rk_', '_vv_')):
            h = True
        ob.hide_render = h


def look(sc):
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    sc.view_settings.exposure = 0.0
    sc.cycles.max_bounces = 8
    sc.cycles.glossy_bounces = 4
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.use_adaptive_sampling = True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.055, 0.06, 1)
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35


def render(m, action, frame, path, res, samples, cut=False, view=None):
    sc = bpy.context.scene
    m.set_action(action, frame)
    hide_for_cut(m, cut)
    bpy.context.view_layer.update()
    mn, mx = R.bbox_world(m.coll)
    made = R.stage(sc, mn, mx)
    for o in made:
        if o.type == 'LIGHT':
            o.data.energy *= 0.28
            if o.name.startswith('key'):
                o.data.color = (1.0, 0.95, 0.88)
            if o.name.startswith('rim'):
                o.data.energy *= 1.8
                o.data.color = (0.85, 0.92, 1.0)
        if o.name.startswith('floor'):
            b = o.data.materials[0].node_tree.nodes['Principled BSDF']
            b.inputs['Base Color'].default_value = (0.05, 0.052, 0.055, 1)
            b.inputs['Roughness'].default_value = 0.35
    if view is not None:
        cam = sc.camera
        c = (mn + mx) / 2
        d = Vector(view).normalized()
        dist = (cam.location - c).length
        cam.location = c + d * dist
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    R.setup_render(sc, res, samples)
    look(sc)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in made:
        bpy.data.objects.remove(o)
    hide_for_cut(m, False)


def main():
    tag, out = sys.argv[1], sys.argv[2]
    norender = '--norender' in sys.argv
    fast = '--fast' in sys.argv
    t0 = time.time()
    W.reset()
    m = REG[tag]()
    m.build()
    os.makedirs(out, exist_ok=True)
    base = os.path.join(out, tag)
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, W.OP_END
    ad = m.arm.animation_data
    ad.action = None
    bpy.ops.export_scene.gltf(filepath=base + '.glb', export_format='GLB', use_selection=False,
                              export_animations=True, export_animation_mode='ACTIONS',
                              export_force_sampling=True, export_apply=True, export_yup=True,
                              export_def_bones=False, export_optimize_animation_size=True,
                              export_extras=False, export_lights=False, export_cameras=False)
    if not norender:
        s = 10 if fast else 40
        res = (640, 480) if fast else (1400, 1000)
        view = getattr(m, 'view', None)
        render(m, 'Explode', 1, base + '_assembled.png', res, s, view=view)
        render(m, 'Explode', W.EX_END, base + '_exploded.png', res, s, view=view)
        render(m, 'Operate', 40, base + '_operate.png', res, s, cut=True, view=view)
    m.set_action('Operate', 1)
    meta = dict(tag=m.tag, title=m.title, category=m.category, desc=m.desc, parts=len(m.order),
                moving=sorted({k[0] for k in m.keys}), bones=len(m.arm.data.bones),
                size_m=[round(v, 3) for v in (m.bbox[1] - m.bbox[0])],
                actions=['Operate', 'Explode', 'Assemble'], notes=m.notes, build_s=round(time.time() - t0, 1))
    with open(base + '.json', 'w') as f:
        json.dump(meta, f, indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=base + '.blend', compress=True)
    print('DONE', tag, meta['build_s'], 's', meta['size_m'], meta['notes'])


if __name__ == '__main__':
    main()
