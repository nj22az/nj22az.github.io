"""Physically based, procedural materials for the engine room (Cycles).

No UVs are needed: every texture is driven by object coordinates. Each family gets
  painted : base colour with mottling, crevice grime (AO), worn edges showing steel (Bevel normal vs true normal),
            rounded-edge shading (Bevel node), fine orange-peel bump
  metal   : roughness streaks, slight tint variation, grime in crevices
  lagging : aluminium sheet cladding with seams every 0.5 m and dents
  rubber  : rough, slightly dusty
  chequer : blue painted floor plate with raised diamond tread and scuffed paint
  grating : galvanised bar grating (alpha cut-out pattern)
Import this module after wslib and before anything is built: it replaces wslib.mat.
"""
import bpy
import wslib as W

PAINTED = {'jgreen', 'jgreen2', 'jnavy', 'jyellow', 'jred', 'white', 'lightgrey', 'housing', 'housing2', 'panel',
           'swgreen', 'fwblue', 'lub', 'oilbrn', 'airgrey', 'yellow', 'orange', 'red', 'green', 'blue', 'teal',
           'warnyel', 'cream', 'machgrey', 'bulkhead', 'deckhead', 'firered', 'bilgeblk', 'steamsil', 'maroon',
           'violet', 'motorblue', 'pipewhite'}
METAL = {'steel', 'darksteel', 'chrome', 'forged', 'alu', 'brass', 'copper', 'cast', 'jbadge', 'gold', 'galv'}
W.PALETTE.update({
    'machgrey':  ((0.21, 0.25, 0.21), 0.0, 0.5, 0),       # auxiliaries' machinery grey-green
    'motorblue': ((0.10, 0.20, 0.33), 0.0, 0.45, 0),
    'bulkhead':  ((0.62, 0.64, 0.60), 0.0, 0.55, 0),      # engine room light grey
    'deckhead':  ((0.70, 0.71, 0.68), 0.0, 0.6, 0),
    'chequer':   ((0.08, 0.17, 0.32), 0.0, 0.5, 0),       # blue floor plates (owner's photograph F1)
    'grating':   ((0.42, 0.43, 0.42), 1.0, 0.5, 0),
    'galv':      ((0.55, 0.57, 0.56), 1.0, 0.45, 0),
    'firered':   ((0.55, 0.03, 0.02), 0.0, 0.4, 0),
    'bilgeblk':  ((0.03, 0.03, 0.03), 0.0, 0.5, 0),
    'steamsil':  ((0.65, 0.66, 0.66), 0.6, 0.4, 0),
    'maroon':    ((0.30, 0.05, 0.05), 0.0, 0.45, 0),
    'violet':    ((0.30, 0.10, 0.45), 0.0, 0.45, 0),
    'pipewhite': ((0.80, 0.80, 0.78), 0.0, 0.45, 0),
    'tubelamp':  ((1.0, 0.97, 0.90), 0.0, 0.3, 25.0),
    'glasspane': ((0.7, 0.8, 0.82), 0.0, 0.03, 0),
})
_MATS = W._MATS


def _n(nt, kind, loc, **inputs):
    n = nt.nodes.new(kind)
    n.location = loc
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


def _coords(nt, scale=1.0):
    tc = _n(nt, 'ShaderNodeTexCoord', (-1400, 0))
    mp = _n(nt, 'ShaderNodeMapping', (-1200, 0))
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    return mp.outputs['Vector']


def _noise(nt, vec, scale, detail=6, loc=(-900, 0), rough=0.55):
    nz = _n(nt, 'ShaderNodeTexNoise', loc)
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = detail
    nz.inputs['Roughness'].default_value = rough
    nt.links.new(vec, nz.inputs['Vector'])
    return nz


def _ramp(nt, inp, a, b, loc, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.location = loc
    r.color_ramp.elements[0].position = a
    r.color_ramp.elements[0].color = ca
    r.color_ramp.elements[1].position = b
    r.color_ramp.elements[1].color = cb
    nt.links.new(inp, r.inputs['Fac'])
    return r


def _mix(nt, fac, a, b, loc, blend='MIX'):
    m = nt.nodes.new('ShaderNodeMix')
    m.data_type = 'RGBA'
    m.blend_type = blend
    m.location = loc
    if isinstance(fac, float):
        m.inputs[0].default_value = fac
    else:
        nt.links.new(fac, m.inputs[0])
    for idx, v in ((6, a), (7, b)):
        if isinstance(v, tuple):
            m.inputs[idx].default_value = v
        else:
            nt.links.new(v, m.inputs[idx])
    return m.outputs[2]


def _math(nt, op, a, b, loc):
    m = nt.nodes.new('ShaderNodeMath')
    m.operation = op
    m.location = loc
    for i, v in enumerate((a, b)):
        if isinstance(v, (int, float)):
            m.inputs[i].default_value = v
        else:
            nt.links.new(v, m.inputs[i])
    return m.outputs[0]


def _base(name):
    rgb, metal, rough, em = W.PALETTE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*rgb, 1)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    return m, nt, b, rgb, metal, rough, em


def painted(name, wear=1.0):
    m, nt, b, rgb, metal, rough, em = _base(name)
    v = _coords(nt)
    big = _noise(nt, v, 1.6, 4, (-900, 300))
    fine = _noise(nt, v, 60.0, 8, (-900, -300), 0.7)
    # mottled base
    mot = _ramp(nt, big.outputs['Fac'], 0.3, 0.7, (-650, 350), (0.88, 0.88, 0.88, 1), (1.06, 1.06, 1.06, 1))
    base = _mix(nt, 1.0, (*rgb, 1), mot.outputs['Color'], (-400, 300), 'MULTIPLY')
    # crevice grime via ambient occlusion
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', (-900, 0))
    ao.inputs['Distance'].default_value = 0.12
    gr = _ramp(nt, ao.outputs['AO'], 0.25, 0.95, (-650, 0), (1, 1, 1, 1), (0, 0, 0, 1))
    gmask = _math(nt, 'MULTIPLY', gr.outputs['Color'], big.outputs['Fac'], (-450, 0))
    gmask = _math(nt, 'MULTIPLY', gmask, 0.9 * wear, (-300, 0))
    base = _mix(nt, gmask, base, (0.045, 0.035, 0.025, 1), (-150, 250))
    # worn edges: bevel normal differs from the true normal at a sharp edge
    bev = _n(nt, 'ShaderNodeBevel', (-900, -600))
    bev.samples = 6
    bev.inputs['Radius'].default_value = 0.012
    geo = _n(nt, 'ShaderNodeNewGeometry', (-900, -800))
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    dot.location = (-700, -700)
    nt.links.new(bev.outputs['Normal'], dot.inputs[0])
    nt.links.new(geo.outputs['Normal'], dot.inputs[1])
    edge = _math(nt, 'SUBTRACT', 1.0, dot.outputs['Value'], (-550, -700))
    edge = _math(nt, 'MULTIPLY', edge, 9.0, (-400, -700))
    em_ = _math(nt, 'MULTIPLY', edge, fine.outputs['Fac'], (-300, -700))
    em_ = _ramp(nt, em_, 0.45 / max(wear, 0.05), 0.6 / max(wear, 0.05), (-150, -700))
    base = _mix(nt, em_.outputs['Color'], base, (0.32, 0.31, 0.30, 1), (100, 200))
    nt.links.new(base, b.inputs['Base Color'])
    met = _math(nt, 'MULTIPLY', em_.outputs['Color'], 0.9, (100, -400))
    nt.links.new(met, b.inputs['Metallic'])
    rr = _math(nt, 'MULTIPLY_ADD', big.outputs['Fac'], 0.25, (100, -100))
    m_add = nt.nodes[-1]
    m_add.inputs[2].default_value = rough - 0.12
    rr = _math(nt, 'ADD', rr, gmask, (250, -100))
    nt.links.new(rr, b.inputs['Roughness'])
    # orange peel bump on top of the rounded-edge normal
    bump = _n(nt, 'ShaderNodeBump', (100, -600))
    bump.inputs['Strength'].default_value = 0.04
    bump.inputs['Distance'].default_value = 0.002
    nt.links.new(fine.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bev.outputs['Normal'], bump.inputs['Normal'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def metal(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    v = _coords(nt)
    mp = nt.nodes['Mapping']
    streak = _noise(nt, v, 25.0, 4, (-900, 200))
    nt.nodes['Mapping'].inputs['Scale'].default_value = (1.0, 1.0, 12.0)
    big = _noise(nt, _coords(nt, 1.0), 2.0, 3, (-900, -200))
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', (-900, 500))
    ao.inputs['Distance'].default_value = 0.08
    gr = _ramp(nt, ao.outputs['AO'], 0.3, 0.95, (-650, 500), (1, 1, 1, 1), (0, 0, 0, 1))
    base = _mix(nt, _math(nt, 'MULTIPLY', gr.outputs['Color'], 0.7, (-450, 500)), (*rgb, 1), (0.05, 0.045, 0.04, 1), (-200, 400))
    tint = _ramp(nt, big.outputs['Fac'], 0.3, 0.7, (-650, -200), (0.9, 0.9, 0.9, 1), (1.04, 1.04, 1.04, 1))
    base = _mix(nt, 1.0, base, tint.outputs['Color'], (0, 300), 'MULTIPLY')
    nt.links.new(base, b.inputs['Base Color'])
    rr = _math(nt, 'MULTIPLY_ADD', streak.outputs['Fac'], 0.22, (-200, 0))
    nt.nodes[-1].inputs[2].default_value = max(0.03, rough - 0.1)
    nt.links.new(rr, b.inputs['Roughness'])
    bev = _n(nt, 'ShaderNodeBevel', (-200, -400))
    bev.samples = 4
    bev.inputs['Radius'].default_value = 0.004
    nt.links.new(bev.outputs['Normal'], b.inputs['Normal'])
    return m


def lagging(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    v = _coords(nt)
    wave = _n(nt, 'ShaderNodeTexWave', (-900, 0))
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'X'
    wave.inputs['Scale'].default_value = 1.0
    wave.inputs['Distortion'].default_value = 0.0
    nt.links.new(v, wave.inputs['Vector'])
    seam = _ramp(nt, wave.outputs['Fac'], 0.02, 0.06, (-650, 0), (0, 0, 0, 1), (1, 1, 1, 1))
    dent = _noise(nt, v, 4.0, 3, (-900, -300))
    h = _math(nt, 'ADD', seam.outputs['Color'], _math(nt, 'MULTIPLY', dent.outputs['Fac'], 0.3, (-650, -300)), (-450, -100))
    bump = _n(nt, 'ShaderNodeBump', (-200, -200))
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.004
    nt.links.new(h, bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    rr = _math(nt, 'MULTIPLY_ADD', dent.outputs['Fac'], 0.2, (-200, 200))
    nt.nodes[-1].inputs[2].default_value = 0.28
    nt.links.new(rr, b.inputs['Roughness'])
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', (-900, 400))
    ao.inputs['Distance'].default_value = 0.1
    gr = _ramp(nt, ao.outputs['AO'], 0.3, 0.95, (-650, 400), (0.35, 0.3, 0.25, 1), (*rgb, 1))
    nt.links.new(gr.outputs['Color'], b.inputs['Base Color'])
    return m


def rubber(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    v = _coords(nt)
    nz = _noise(nt, v, 8.0, 5, (-900, 0))
    c = _ramp(nt, nz.outputs['Fac'], 0.4, 0.7, (-650, 0), (*rgb, 1), (rgb[0] * 2 + 0.02, rgb[1] * 2 + 0.02, rgb[2] * 2 + 0.02, 1))
    nt.links.new(c.outputs['Color'], b.inputs['Base Color'])
    return m


def chequer(name):
    m = painted(name, wear=1.6)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    v = _coords(nt)
    # diamond tread: two sets of bands at +-45 deg in the deck plane
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    sep.location = (-1100, -1100)
    nt.links.new(v, sep.inputs[0])
    out = []
    for i, s in enumerate((1.0, -1.0)):
        a = _math(nt, 'MULTIPLY_ADD', sep.outputs['Y'], s, (-950, -1000 - 150 * i))
        nt.links.new(sep.outputs['X'], nt.nodes[-1].inputs[2]) if False else None
        add = _math(nt, 'ADD', a, sep.outputs['X'], (-800, -1000 - 150 * i))
        fr = _math(nt, 'MULTIPLY', add, 22.0, (-650, -1000 - 150 * i))
        fr = _math(nt, 'FRACT', fr, 0.0, (-500, -1000 - 150 * i))
        out.append(fr)
    d = _math(nt, 'MULTIPLY', out[0], out[1], (-350, -1050))
    d = _math(nt, 'GREATER_THAN', d, 0.55, (-200, -1050))
    bump = nt.nodes.get('Bump')
    bump2 = _n(nt, 'ShaderNodeBump', (250, -900))
    bump2.inputs['Strength'].default_value = 0.6
    bump2.inputs['Distance'].default_value = 0.003
    nt.links.new(d, bump2.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bump2.inputs['Normal'])
    nt.links.new(bump2.outputs['Normal'], b.inputs['Normal'])
    return m


def grating(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    v = _coords(nt)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    sep.location = (-1000, 0)
    nt.links.new(v, sep.inputs[0])
    gx = _math(nt, 'FRACT', _math(nt, 'MULTIPLY', sep.outputs['X'], 1 / 0.033, (-850, 100)), 0.0, (-700, 100))
    gy = _math(nt, 'FRACT', _math(nt, 'MULTIPLY', sep.outputs['Y'], 1 / 0.10, (-850, -100)), 0.0, (-700, -100))
    bx = _math(nt, 'LESS_THAN', gx, 0.15, (-550, 100))
    by = _math(nt, 'LESS_THAN', gy, 0.06, (-550, -100))
    solid = _math(nt, 'MAXIMUM', bx, by, (-400, 0))
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    tr.location = (0, -300)
    mx = nt.nodes.new('ShaderNodeMixShader')
    mx.location = (300, 0)
    out = nt.nodes['Material Output']
    nt.links.new(solid, mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(b.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    out.location = (500, 0)
    try:
        m.surface_render_method = 'DITHERED'
    except Exception:
        pass
    return m


def emissive(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    b.inputs['Emission Color'].default_value = (*rgb, 1)
    b.inputs['Emission Strength'].default_value = em
    return m


def glass(name):
    m, nt, b, rgb, met, rough, em = _base(name)
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['Roughness'].default_value = 0.02
    b.inputs['IOR'].default_value = 1.5
    return m


def mat(name):
    if name in _MATS:
        return _MATS[name]
    rgb, met, rough, em = W.PALETTE[name]
    if em:
        m = emissive(name)
    elif name in ('glass', 'glasspane'):
        m = glass(name)
    elif name == 'chequer':
        m = chequer(name)
    elif name == 'grating':
        m = grating(name)
    elif name == 'lagging':
        m = lagging(name)
    elif name == 'rubber':
        m = rubber(name)
    elif name in METAL or met >= 0.9:
        m = metal(name)
    elif name in PAINTED:
        m = painted(name, wear=0.6 if name in ('jnavy', 'bulkhead', 'deckhead') else 1.0)
    else:
        m = painted(name, wear=0.4)
    _MATS[name] = m
    return m


W.mat = mat


def _fast_autosmooth(ob, angle=35):
    import math as _m
    me = ob.data
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=_m.radians(angle))
    except Exception:
        pass
    return ob


W.autosmooth = _fast_autosmooth
