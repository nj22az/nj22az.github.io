# make the yard's materials look in Cycles/glTF as they do on the page: glass see-through, lamps and screens lit
import bpy
def fix():
    for m in bpy.data.materials:
        j = m.get('jmf')
        if not j or not m.use_nodes: continue
        j = j.to_dict() if hasattr(j, 'to_dict') else dict(j)
        b = m.node_tree.nodes.get('Principled BSDF')
        if not b: continue
        if j.get('transparent'):
            b.inputs['Alpha'].default_value = float(j.get('opacity', 0.3))
            try: m.surface_render_method = 'BLENDED'
            except Exception: m.blend_method = 'BLEND'
            if 'Transmission Weight' in b.inputs and m.name in ('Window glass', 'Dial glass', 'Clear glass', 'Clear plastic'):
                b.inputs['Alpha'].default_value = float(j.get('opacity', 0.3)) * 0.6
        if j.get('emissive'):
            h = j['emissive'].lstrip('#'); c = tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
            vc = [n for n in m.node_tree.nodes if n.type == 'VERTEX_COLOR']
            key = 'Emission Color' if 'Emission Color' in b.inputs else 'Emission'
            if vc: m.node_tree.links.new(vc[0].outputs['Color'], b.inputs[key])
            else: b.inputs[key].default_value = (*c, 1)
            b.inputs['Emission Strength'].default_value = 1.5 * float(j.get('emissiveIntensity', 1.0))
