// Loads the studio-built Blender props (assets/props/*.glb) listed in
// assets/props/manifest.json and places them. Local files only; if a file is
// missing the street still loads and the report says what failed.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadProps(scene, loadedSets = new Set()) {
  const report = { loaded: [], failed: [] };
  let manifest;
  try {
    const res = await fetch('assets/props/manifest.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    manifest = await res.json();
  } catch (e) {
    report.failed.push('manifest: ' + e.message);
    return report;
  }
  const loader = new GLTFLoader();
  const group = new THREE.Group();
  group.name = 'blender-props';
  await Promise.all(manifest.props.map(async (p) => {
    try {
      // Hosts that cannot serve .glb get a base64 wrapper: { "glb": "<base64>" } in a .glb.json file.
      let gltf;
      if (p.file.endsWith('.glb.json')) {
        const res = await fetch('assets/props/' + p.file);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const bin = Uint8Array.from(atob((await res.json()).glb), (c) => c.charCodeAt(0));
        gltf = await loader.parseAsync(bin.buffer, '');
      } else {
        gltf = await loader.loadAsync('assets/props/' + p.file);
      }
      const src = gltf.scene;
      src.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          const m = o.material;
          if (m && m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) m.emissiveIntensity *= 4;
        }
      });
      // a prop that stands in for dressing an imported film set already has is not placed when that set loaded
      if (p.skipIfSet && loadedSets.has(p.skipIfSet)) { report.loaded.push(p.name); return; }
      for (const pl of p.placements) {
        const inst = src.clone(true);
        inst.position.set(pl.x, pl.y, pl.z);
        inst.rotation.y = pl.rotY || 0;
        inst.scale.setScalar(pl.scale || 1);
        inst.name = p.name;
        inst.userData.provenance = p.provenance;
        group.add(inst);
      }
      report.loaded.push(p.name);
    } catch (e) {
      report.failed.push(p.file + ': ' + e.message);
    }
  }));
  scene.add(group);
  return report;
}
