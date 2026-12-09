# A realistic still of the engine control room from the ship's blend (run with Blender's Python, bpy):
#   real_render.py BLEND OUT camX camY camZ tgtX tgtY tgtZ [lens] [samples] [w] [h] [focus] [exposure]
# PBR: every material's roughness and metalness from the yard's LOOKS, a bevel shader on every edge (1.5 mm), a faint
# noise in the roughness of paint and plastics; the room lit by its fluorescent fittings (area lights under them) and
# the engine room's light coming in at the windows; AgX view transform, a little depth of field.
import sys, bpy, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=a[0])
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import looks; looks.fix()
out = a[1]; cam = Vector(map(float, a[2:5])); tgt = Vector(map(float, a[5:8]))
lens = float(a[8]) if len(a) > 8 else 18; samples = int(a[9]) if len(a) > 9 else 96
W = int(a[10]) if len(a) > 10 else 1920; H = int(a[11]) if len(a) > 11 else 1080
sc = bpy.context.scene
MATT = ('paint', 'Primer', 'Lining', 'Plastic', 'Rubber', 'Vinyl', 'Laminate', 'Upholstery', 'Marking', 'Deck')
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    if not b: continue
    bev = nt.nodes.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value = 0.0015; bev.samples = 6
    nt.links.new(bev.outputs['Normal'], b.inputs['Normal'])
    if any(k.lower() in m.name.lower() for k in MATT) and not b.inputs['Roughness'].is_linked:
        r0 = b.inputs['Roughness'].default_value
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 180.0; nz.inputs['Detail'].default_value = 6.0
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['To Min'].default_value = max(0.05, r0 - 0.08); mr.inputs['To Max'].default_value = min(1.0, r0 + 0.08)
        nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.03; bump.inputs['Distance'].default_value = 0.0005
        nt.links.new(nz.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bev.inputs['Normal'])
cd = bpy.data.cameras.new('c'); cd.lens = lens; cd.clip_start = 0.02
co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); co.location = cam
co.rotation_euler = (tgt - cam).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
cd.dof.use_dof = True; cd.dof.focus_distance = float(a[12]) if len(a) > 12 else (tgt - cam).length; cd.dof.aperture_fstop = 5.6
# the room: yard 21.0 to 25.2 (X -41.4 to -37.2), x 0.9 to 7.4 (Y), floor Z -1.6, fittings at about Z 0.65
for X in (-40.6, -39.3, -38.0):
    for Y in (2.3, 5.4):
        ld = bpy.data.lights.new('fitting', 'AREA'); ld.shape = 'RECTANGLE'; ld.size = 1.2; ld.size_y = 0.16
        ld.energy = 140; ld.color = (1.0, 0.96, 0.9)
        lo = bpy.data.objects.new('fitting', ld); sc.collection.objects.link(lo); lo.location = (X, Y, 0.62)
        lo.rotation_euler = (0, 0, math.pi / 2)
for Y in (2.5, 5.1):        # the engine room beyond the windows: warm, bright
    ld = bpy.data.lights.new('er', 'AREA'); ld.size = 1.6; ld.energy = 220; ld.color = (1.0, 0.86, 0.68)
    lo = bpy.data.objects.new('er', ld); sc.collection.objects.link(lo); lo.location = (-36.2, Y, -0.1)
    lo.rotation_euler = (0, -math.pi / 2, 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[1].default_value = 0.05
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: sc.view_settings.view_transform = 'Filmic'
sc.view_settings.exposure = float(a[13]) if len(a) > 13 else 0.3
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
