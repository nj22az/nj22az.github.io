// Film sets imported from the studio's Blender scenes (pipeline/run.sh -> assets/sets/).
// Each set ships as two GLBs (architecture "shell", small dressing "detail"), a swatch atlas,
// a collision raster and its practical lights. The street still runs if any of it is missing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const BASE = new URL('../assets/sets/', import.meta.url);

/** Fetch JSON or a base64-wrapped GLB (hosts that cannot serve .glb get <name>.glb.json). */
async function fetchJSON(name) {
  const r = await fetch(new URL(name, BASE));
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return r.json();
}
async function fetchGLB(loader, name, wrapped) {
  if (wrapped) {
    const j = await fetchJSON(name + '.json');
    const bin = Uint8Array.from(atob(j.glb), (c) => c.charCodeAt(0));
    return loader.parseAsync(bin.buffer, '');
  }
  return loader.loadAsync(new URL(name, BASE).href);
}
async function loadTexture(name, wrapped) {
  let url = new URL(name, BASE).href;
  if (wrapped) {
    const j = await fetchJSON(name + '.json');
    url = 'data:image/jpeg;base64,' + j.data;
  }
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Atlas material: each face samples its own 1 m tile from the swatch atlas (cell in uv1.x). */
function patchAtlas(mat, atlas, n) {
  mat.map = atlas;
  mat.roughness = 1;
  mat.metalness = 1;
  mat.color.set(0xffffff);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 cellData;\nvarying vec3 vCellD;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvCellD = vec3(floor(cellData.x * 255.0 + 0.5), clamp(cellData.y, 0.04, 1.0), cellData.z);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCellD;')
      .replace('#include <map_fragment>', `
        {
          float N = ${n.toFixed(1)};
          vec2 cellXY = vec2(mod(vCellD.x, N), floor(vCellD.x / N + 0.001));
          vec2 f = fract(vMapUv);
          float inset = 1.5 / 128.0;
          vec2 auv = (cellXY + inset + f * (1.0 - 2.0 * inset)) / N;
          vec4 sampledDiffuseColor = textureGrad(map, auv, dFdx(vMapUv) / N, dFdy(vMapUv) / N);
          diffuseColor *= sampledDiffuseColor;
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vCellD.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(0.5, vCellD.z) * 0.85;');
  };
  mat.customProgramCacheKey = () => 'lh-atlas-' + n;
  mat.needsUpdate = true;
}

/**
 * Load every set listed in assets/sets/index.json.
 * opts: { wrapped, procMaterials: {name: THREE.Material}, shadows }
 * Returns { sets: [{id, title, shell, detail, collision, lights, range}], failed: [] }.
 */
export async function loadSets(scene, opts = {}) {
  const out = { sets: [], failed: [] };
  let index;
  try {
    index = await fetchJSON('index.json');
  } catch (e) {
    out.failed.push('index: ' + e.message);
    return out;
  }
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(index.sets.map(async (s) => {
    try {
      const [collision, lights, atlas] = await Promise.all([
        fetchJSON(s.collision), fetchJSON(s.lights).catch(() => []), loadTexture(s.id + '_atlas.jpg', opts.wrapped),
      ]);
      const groups = {};
      const meshes = [];
      for (const [g, file] of Object.entries(s.files)) {
        const gltf = await fetchGLB(loader, file, opts.wrapped);
        const root = gltf.scene;
        root.name = s.id + ':' + g;
        root.traverse((o) => {
          if (!o.isMesh) return;
          const geo = o.geometry;
          if (geo.attributes.color) { geo.setAttribute('cellData', geo.attributes.color); geo.deleteAttribute('color'); }
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          // Remove bright red/blue/orange party bunting emitters baked into street-south detail
          if (s.id === 'street-south' && mats.some((m) => /^EMIT_warm_[4-8]$/.test(m?.name || ''))) {
            o.visible = false;
            o.userData.hidden = true;
            return;
          }
          for (const m of mats) {
            prepMaterial(m, atlas, opts);
            // Soften Concert Room transom hot-emit bloom and upper lit-window glow so facades stay natural
            if (s.id === 'street-south' && /^EMIT_hot_[13]$/.test(m?.name || '') && m.emissiveIntensity > 1.8) {
              m.emissiveIntensity = 1.8;
            }
            if (s.id === 'street-south' && /^EMIT_warm_/.test(m?.name || '') && m.emissiveIntensity > 0.72) {
              m.emissiveIntensity = 0.72;
            }
          }
          o.castShadow = !!opts.shadows && g === 'shell';
          o.receiveShadow = !!opts.shadows;
          o.matrixAutoUpdate = false;
          o.updateMatrix();
        });
        root.updateMatrixWorld(true);
        // per-mesh bounds for distance culling (fog hides far geometry anyway)
        root.traverse((o) => {
          if (!o.isMesh || o.userData.hidden) return;
          o.geometry.computeBoundingSphere();
          const bs = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);
          meshes.push({ o, c: bs.center, r: bs.radius });
        });
        scene.add(root);
        groups[g] = root;
      }
      out.sets.push({ id: s.id, title: s.title, status: s.status, shell: groups.shell, detail: groups.detail, collision, lights, range: s.detail_range || 32, tris: s.tris, meshes });
    } catch (e) {
      out.failed.push(s.id + ': ' + (e.message || e));
    }
  }));
  return out;
}

const seen = new WeakSet();
function prepMaterial(m, atlas, opts) {
  if (seen.has(m)) return;
  seen.add(m);
  const name = m.name || '';
  if (name.startsWith('ATLAS_')) {
    const n = parseInt(name.split('_').pop(), 10) || 16;
    patchAtlas(m, atlas, n);
  } else if (name.startsWith('GLASS_')) {
    m.transparent = true;
    m.opacity = 0.22;
    m.depthWrite = false;
    m.roughness = 0.06;
    m.metalness = 0.0;
    if (opts.envMap) m.envMap = opts.envMap;
    m.envMapIntensity = 1.6;
  } else if (name.startsWith('EMIT_')) {
    m.emissive = m.emissive || new THREE.Color();
    m.emissive.copy(m.color);
    m.emissiveIntensity = name.includes('hot') ? 3.2 : 1.6;
  } else if (name.startsWith('PROC_')) {
    const k = name.slice(5);
    const pm = opts.procMaterials?.[k];
    if (pm) {
      // the street kit maps metres/tile onto its UVs; set UVs are plain metres, so repeat 1/tile
      const t = pm.userData?.tile || 1;
      const rep = (tx) => { if (!tx) return null; const c = tx.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(1 / t, 1 / t); c.needsUpdate = true; return c; };
      m.map = rep(pm.map); m.roughnessMap = rep(pm.roughnessMap); m.bumpMap = rep(pm.bumpMap); m.bumpScale = pm.bumpScale;
      m.color.copy(pm.color); m.roughness = pm.roughness; m.metalness = 0;
    }
  } else if (name.startsWith('IMG_')) {
    if (m.map) { m.map.anisotropy = 4; }
    if (m.transparent || m.alphaTest > 0) { m.alphaTest = 0.4; m.transparent = false; }
  }
}

/** Show dressing only near the camera (phones draw far fewer triangles). */
export function updateSetLOD(sets, camPos, scale = 1, cull = Infinity) {
  for (const s of sets) {
    if (cull < Infinity) {
      for (const m of s.meshes || []) {
        const dx = camPos.x - m.c.x, dy = camPos.y - m.c.y, dz = camPos.z - m.c.z;
        m.o.visible = Math.sqrt(dx * dx + dy * dy + dz * dz) - m.r < cull;
      }
    }
    if (!s.detail) continue;
    const c = s.collision;
    const cx = c.x0 + (c.nx * c.cell) / 2, cz = c.z0 + (c.nz * c.cell) / 2;
    const hx = (c.nx * c.cell) / 2, hz = (c.nz * c.cell) / 2;
    const dx = Math.max(0, Math.abs(camPos.x - cx) - hx), dz = Math.max(0, Math.abs(camPos.z - cz) - hz);
    s.detail.visible = Math.hypot(dx, dz) < s.range * scale;
  }
}

/** Lights from the sets in the LightPool's format. */
export function setLightSources(sets) {
  const out = [];
  for (const s of sets) {
    for (const l of s.lights) {
      if (l.name === 'street_bounce') continue;
      const c = new THREE.Color().setRGB(...l.color);
      // film lamps are tiny-radius point lights in watts; map to the preview's gas-lamp scale
      const indoor = s.id !== 'dockside';
      out.push({ x: l.x, y: l.y, z: l.z, color: c.getHex(), intensity: indoor ? 4 : 8, range: indoor ? 8 : 16, kind: indoor ? 'room' : 'lamp', set: s.id });
    }
  }
  return out;
}
