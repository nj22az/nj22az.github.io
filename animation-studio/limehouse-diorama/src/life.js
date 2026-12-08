// Period life on a seamless loop: gaslight flicker, chimney smoke, fog drifting in the street
// and over the river, the Thames moving, the pub sign swinging and a sailing barge going by.
// Every motion repeats exactly every LOOP seconds (all rates are whole multiples of 1/LOOP).
import * as THREE from 'three';
import { BLOCK, NOTCH, inBlock, cutMaterial } from './block.js';
import { earthTop, RIVER_WALL, WATER_Y, FOOTPRINT } from './ground.js';
import { rng } from '../../limehouse-street/src/textures.js';

export const LOOP = 48;
const TAU = Math.PI * 2;
const w = (k) => (TAU * k) / LOOP; // angular rate of k whole cycles per loop

// The river part of the block lies east of x = -27 (the dock end warehouse), so boats and
// water are clipped there as well as at the block's own faces.
const RIVER_X0 = -27;
const riverClip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -RIVER_X0 + 0.01)];

// ---------------------------------------------------------------- shader helpers
const CLIP_V_PARS = '\n#include <clipping_planes_pars_vertex>\n';
const CLIP_V = '\n#include <clipping_planes_vertex>\n';
const CLIP_F_PARS = '\n#include <clipping_planes_pars_fragment>\n';
const CLIP_F = '\n#include <clipping_planes_fragment>\n';

/** Camera-facing soft puffs (fog banks and chimney smoke) on the GPU, looping. */
function puffMaterial(tex, { smoke = false } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    clipping: true,
    uniforms: { map: { value: tex }, time: { value: 0 }, opacity: { value: smoke ? 0.2 : 0.17 }, moon: { value: new THREE.Color(0x8a9ab8) } },
    vertexShader: /* glsl */ `
      attribute vec4 iA; // fog: size, phase, drift, alpha     smoke: size, phase(0..1), life, alpha
      attribute vec3 iB; // fog: tint                          smoke: wind x, wind z, rise
      uniform float time;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist;
      ${CLIP_V_PARS}
      void main() {
        vUv = uv;
        vec4 c = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float size = iA.x;
        ${smoke ? `
        float age = fract(time / iA.z + iA.y);           // 0..1 over its life
        float t = age * iA.z;
        c.xyz += vec3(iB.x * t, iB.z * (1.0 - exp(-t * 0.35)) / 0.35, iB.y * t);
        size *= 0.35 + age * 1.9;
        vA = iA.w * smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.45, 1.0, age));
        vTint = mix(vec3(0.36, 0.35, 0.36), vec3(0.24, 0.27, 0.33), age);
        ` : `
        c.x += sin(time * ${w(1).toFixed(6)} + iA.y) * iA.z;
        c.z += cos(time * ${w(1).toFixed(6)} + iA.y * 1.7) * iA.z * 0.6;
        c.y += sin(time * ${w(2).toFixed(6)} + iA.y * 0.5) * 0.15;
        vA = iA.w;
        vTint = iB;
        `}
        vec4 mvPosition = modelViewMatrix * c;
        mvPosition.xy += position.xy * size * vec2(1.5, ${smoke ? '1.1' : '0.62'});
        vDist = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
        ${CLIP_V}
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float opacity;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist;
      ${CLIP_F_PARS}
      void main() {
        ${CLIP_F}
        float a = texture2D(map, vUv).a * vA * opacity * smoothstep(1.0, 4.0, vDist);
        gl_FragColor = vec4(vTint, a);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- lights
/**
 * A fixed set of point lights for the whole loop (no reassignment, so nothing pops while orbiting):
 * the cellars on the cut faces, the pub, and street lamps spread along the block.
 */
export class GasLights {
  constructor(scene, sources, cellarLamps, size, haloTex) {
    const inside = sources.filter((s) => inBlock(s.x, s.y, s.z, -0.2));
    const street = inside.filter((s) => s.kind === 'lamp' || (s.y > 3.0 && Math.abs(s.z) < 6.5) || s.z > 23);
    const rooms = inside.filter((s) => !street.includes(s));
    const pick = [];
    for (const c of cellarLamps) pick.push({ x: c[0], y: c[1], z: c[2], color: 0xffa860, intensity: 2.6, range: 7, kind: 'cellar' });
    // two pub lamps, then lamps spread by x
    pick.push(...rooms.filter((s) => s.set === 'hound-hen' && s.y > 1.8).slice(0, 2).map((s) => ({ ...s, intensity: 3.5, range: 9 })));
    const spread = (list, n) => {
      const sorted = [...list].sort((a, b) => a.x - b.x || a.z - b.z);
      const out = [];
      for (let i = 0; i < n && sorted.length; i++) out.push(sorted[Math.floor(((i + 0.5) / n) * sorted.length)]);
      return [...new Set(out)];
    };
    const left = Math.max(0, size - pick.length);
    pick.push(...spread(street, Math.ceil(left * 0.7)).map((s) => ({ ...s, intensity: 9, range: 15 })));
    pick.push(...spread(rooms.filter((s) => s.set !== 'hound-hen'), size - pick.length).map((s) => ({ ...s, intensity: 4, range: 8 })));
    this.lights = pick.slice(0, size).map((s, i) => {
      const l = new THREE.PointLight(s.color, s.intensity, s.range, 2);
      l.position.set(s.x, s.y, s.z);
      l.userData = { base: s.intensity, ph: i * 1.37, k: 29 + (i * 7) % 23 };
      scene.add(l);
      return l;
    });
    // a halo on every lamp in the block (cheap sprites; no light of their own)
    this.halos = new THREE.Group();
    this.halos.name = 'halos';
    const mat = new THREE.SpriteMaterial({ map: haloTex, color: 0xffd090, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32, fog: false });
    for (const s of street) {
      const sp = new THREE.Sprite(mat);
      sp.position.set(s.x, s.y, s.z);
      sp.scale.setScalar(1.3);
      this.halos.add(sp);
    }
    this.haloMat = mat;
    scene.add(this.halos);
    this.sources = pick;
  }
  update(t) {
    for (const l of this.lights) {
      const u = l.userData;
      l.intensity = u.base * (1 + 0.05 * Math.sin(t * w(u.k) + u.ph) + 0.03 * Math.sin(t * w(u.k * 3 + 1) + u.ph * 2.3));
    }
    this.haloMat.opacity = 0.3 + 0.05 * Math.sin(t * w(41)) + 0.03 * Math.sin(t * w(97));
  }
}

// ---------------------------------------------------------------- fog
export function fogBanks(scene, tex, lightSources, count) {
  const areas = [
    { x0: BLOCK.x0, x1: BLOCK.x1, z0: -5.2, z1: 5.2, y0: 0.2, y1: 3.6, w: 0.42 },
    { x0: RIVER_X0, x1: BLOCK.x1, z0: 24.2, z1: 30.5, y0: 0.2, y1: 3.0, w: 0.16 },
    { x0: RIVER_X0, x1: BLOCK.x1, z0: RIVER_WALL + 0.8, z1: BLOCK.z1 - 1, y0: WATER_Y + 0.2, y1: WATER_Y + 2.4, w: 0.34 },
    { x0: 30.5, x1: 35.8, z0: 5.6, z1: 24, y0: 0.2, y1: 3, w: 0.08 },
  ];
  const total = areas.reduce((s, a) => s + a.w, 0);
  const geo = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(geo, puffMaterial(tex), count);
  const A = new Float32Array(count * 4), Bv = new Float32Array(count * 3);
  const r = rng(1888);
  const m4 = new THREE.Matrix4();
  const base = new THREE.Color(0x4a5670);
  for (let i = 0; i < count; i++) {
    let k = r() * total, a = areas[0];
    for (const ar of areas) { if (k < ar.w) { a = ar; break; } k -= ar.w; }
    const x = a.x0 + r() * (a.x1 - a.x0), z = a.z0 + r() * (a.z1 - a.z0);
    if (x > NOTCH.x0 - 1 && x < NOTCH.x1 + 1 && z < NOTCH.z1 + 1) { i--; continue; }
    const y = a.y0 + Math.pow(r(), 1.6) * (a.y1 - a.y0);
    m4.makeTranslation(x, y, z);
    mesh.setMatrixAt(i, m4);
    A.set([2.2 + r() * 4.5, r() * TAU, 0.3 + r() * 0.9, 0.3 + r() * 0.7], i * 4);
    const c = base.clone().multiplyScalar(0.55);
    for (const s of lightSources) {
      const d2 = (s.x - x) ** 2 + (s.z - z) ** 2 + (s.y - y) ** 2;
      const wgt = Math.min(0.9, (s.intensity * 0.5) / (1 + d2 * 0.8));
      c.r += wgt * 0.55; c.g += wgt * 0.32; c.b += wgt * 0.12;
    }
    Bv.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
  geo.setAttribute('iB', new THREE.InstancedBufferAttribute(Bv, 3));
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.name = 'fog';
  scene.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------- smoke
export function chimneySmoke(scene, tex, pots, { perPot = 9, maxPots = 26 } = {}) {
  // one pot in three, spread over the block, a few always idle (not every grate is lit)
  const r = rng(7);
  const chosen = pots.filter((p) => inBlock(p.x, p.y, p.z, -0.5) && r() < 0.42).slice(0, maxPots);
  const count = chosen.length * perPot;
  const geo = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(geo, puffMaterial(tex, { smoke: true }), Math.max(1, count));
  const A = new Float32Array(Math.max(1, count) * 4), Bv = new Float32Array(Math.max(1, count) * 3);
  const m4 = new THREE.Matrix4();
  let i = 0;
  for (const p of chosen) {
    const life = LOOP / (3 + Math.floor(r() * 2)); // 12 or 16 s: whole lives per loop
    const ph0 = r();
    for (let k = 0; k < perPot; k++) {
      m4.makeTranslation(p.x, p.y + 0.05, p.z);
      mesh.setMatrixAt(i, m4);
      A.set([0.7 + r() * 0.3, (ph0 + k / perPot) % 1, life, 0.5 + r() * 0.35], i * 4);
      Bv.set([0.38 + r() * 0.12, -0.08 + r() * 0.1, 0.42 + r() * 0.2], i * 3); // wind from the west, a breath of rise
      i++;
    }
  }
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
  geo.setAttribute('iB', new THREE.InstancedBufferAttribute(Bv, 3));
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  mesh.name = 'smoke';
  scene.add(mesh);
  return { mesh, emitters: chosen.length };
}

// ---------------------------------------------------------------- the river
function normalTex() {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const im = ctx.createImageData(S, S);
  // a sum of whole-period waves: tiles exactly
  const waves = [];
  const r = rng(46);
  for (let i = 0; i < 14; i++) waves.push({ kx: Math.round((r() - 0.5) * 14), ky: Math.round((r() - 0.5) * 10) || 1, a: 0.6 / (1 + i * 0.35), ph: r() * TAU });
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = 0, dy = 0;
    for (const v of waves) {
      const c = Math.cos(TAU * (v.kx * x + v.ky * y) / S + v.ph) * v.a;
      dx += c * v.kx * 0.06; dy += c * v.ky * 0.06;
    }
    const n = new THREE.Vector3(-dx, -dy, 1).normalize();
    const k = (y * S + x) * 4;
    im.data[k] = (n.x * 0.5 + 0.5) * 255; im.data[k + 1] = (n.y * 0.5 + 0.5) * 255; im.data[k + 2] = (n.z * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 3);
  return t;
}

export function river(scene, envMap) {
  const group = new THREE.Group();
  group.name = 'thames';
  const nt = normalTex();
  const x0 = RIVER_X0, x1 = BLOCK.x1, z0 = RIVER_WALL - 0.3, z1 = BLOCK.z1;
  // surface: dark, glossy, two normal layers drifting downstream at whole tiles per loop
  const surf = new THREE.MeshStandardMaterial({ color: 0x0f1a1d, roughness: 0.16, metalness: 0.25, normalMap: nt, normalScale: new THREE.Vector2(0.55, 0.55), envMap, envMapIntensity: 1.8, transparent: true, opacity: 0.9 });
  surf.onBeforeCompile = (sh) => {
    sh.uniforms.uFlow = { value: 0 };
    surf.userData.shader = sh;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        vec3 n1 = texture2D(normalMap, vNormalMapUv + vec2(uFlow * 2.0, 0.0)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(normalMap, vNormalMapUv * 1.7 + vec2(-uFlow * 3.0, uFlow)).xyz * 2.0 - 1.0;
        vec3 mapN = normalize(vec3((n1.xy + n2.xy) * normalScale, 1.0));
        normal = normalize(tbn * mapN);`)
      .replace('void main() {', 'uniform float uFlow;\nvoid main() {');
  };
  surf.clippingPlanes = riverClip;
  const sg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1);
  sg.rotateX(-Math.PI / 2);
  sg.translate((x0 + x1) / 2, WATER_Y, (z0 + z1) / 2);
  const top = new THREE.Mesh(sg, surf);
  top.name = 'river-surface';
  top.receiveShadow = true;
  top.renderOrder = 2;
  group.add(top);
  // the water seen in section on the cut faces: murky, lighter near the top
  const secMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 vP; ${CLIP_V_PARS}
      void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition; ${CLIP_V} }`,
    fragmentShader: `uniform float time; varying vec3 vP; ${CLIP_F_PARS}
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        ${CLIP_F}
        float d = clamp((${WATER_Y.toFixed(2)} - vP.y) / 4.5, 0.0, 1.0);
        vec3 c = mix(vec3(0.008, 0.013, 0.012), vec3(0.001, 0.002, 0.003), d);
        // drifting silt
        vec2 q = vec2(vP.x + vP.z + time * ${(-60 / LOOP).toFixed(5)}, vP.y) * 7.0;
        float s = step(0.99, h(floor(q))) * 0.012;
        // a bright line where the surface meets the cut
        float edge = 1.0 - smoothstep(0.0, 0.05, ${WATER_Y.toFixed(2)} - vP.y);
        gl_FragColor = vec4(c + s * vec3(1.0,0.95,0.8) + edge * vec3(0.12,0.14,0.15), 0.62 + d * 0.3 + edge * 0.1);
#include <colorspace_fragment>

      }`,
  });
  const panel = (ax, az, bx, bz) => {
    const pos = [], idx = [];
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      pos.push(x, WATER_Y, z, x, earthTop(z) - 0.02, z);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, secMat);
    m.renderOrder = 3;
    group.add(m);
  };
  panel(x1, RIVER_WALL, x1, z1); // east face
  panel(x0, RIVER_WALL, x0, z1); // west (dock end) face
  panel(x0, z1, x1, z1);          // the south face, out in the river
  scene.add(group);
  return { group, surf, secMat };
}

// ---------------------------------------------------------------- a Thames sailing barge
function barge() {
  const g = new THREE.Group();
  g.name = 'barge';
  const L = 24, Bm = 5.6;
  const tar = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.6 });
  const strake = new THREE.MeshStandardMaterial({ color: 0x6a5a3a, roughness: 0.7 });
  const deck = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 });
  const spar = new THREE.MeshStandardMaterial({ color: 0x5a442c, roughness: 0.8 });
  const sail = new THREE.MeshStandardMaterial({ color: 0x8a3c22, roughness: 0.95, side: THREE.DoubleSide });
  // hull: flat-bottomed, near-straight sides, bluff bow (towards -x: she sails west, up river)
  const s = new THREE.Shape();
  s.moveTo(L / 2, -Bm / 2);
  s.lineTo(-L / 2 + 3.2, -Bm / 2);
  s.quadraticCurveTo(-L / 2, -Bm / 2 + 0.3, -L / 2, 0);
  s.quadraticCurveTo(-L / 2, Bm / 2 - 0.3, -L / 2 + 3.2, Bm / 2);
  s.lineTo(L / 2, Bm / 2);
  s.lineTo(L / 2, -Bm / 2);
  const hg = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false });
  hg.rotateX(Math.PI / 2); // extrude downwards, deck at y = 0
  g.add(new THREE.Mesh(hg, tar));
  const dg = new THREE.ShapeGeometry(s);
  dg.rotateX(Math.PI / 2);
  dg.scale(0.97, 1, 0.94);
  dg.translate(0, 0.02, 0);
  const deckM = new THREE.Mesh(dg, deck);
  deckM.rotation.x = Math.PI; deckM.position.y = 0.04; // face up
  g.add(deckM);
  // a pale rubbing strake along the sheer
  for (const side of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(L - 3, 0.16, 0.08), strake);
    b.position.set(1.5, -0.12, side * (Bm / 2 + 0.03));
    g.add(b);
  }
  // hatches, a cabin at the stern
  for (const [x, l] of [[-5, 4.5], [2, 6]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(l, 0.45, 3.2), deck); h.position.set(x, 0.24, 0); g.add(h); }
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 3.6), deck); cab.position.set(L / 2 - 2, 0.35, 0); g.add(cab);
  // leeboards: big fans on each side
  const lb = new THREE.Shape(); lb.moveTo(0, 0); lb.lineTo(1.1, 0); lb.lineTo(1.8, -3.0); lb.lineTo(-0.6, -3.0); lb.lineTo(0, 0);
  for (const side of [-1, 1]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(lb, { depth: 0.12, bevelEnabled: false }), tar); m.position.set(-4, 0.2, side * (Bm / 2 + 0.06) - (side > 0 ? 0 : 0.12)); g.add(m); }
  // mast, sprit and the tanned sails
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 17, 8), spar); mast.position.set(-3, 8.5, 0); g.add(mast);
  const sprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 15.5, 8), spar);
  sprit.position.set(1.8, 8.8, 0.3); sprit.rotation.z = -0.62; g.add(sprit);
  const quad = (pts) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, sail);
  };
  // mainsail: luff on the mast, peak at the sprit's head, clew aft
  g.add(quad([[-2.95, 1.6, 0.2], [-2.95, 12.6, 0.2], [6.3, 15.0, 0.6], [6.6, 2.0, 1.1]]));
  // topsail above, foresail ahead of the mast
  g.add(quad([[-2.95, 12.8, 0.2], [-2.95, 16.6, 0.2], [-0.6, 16.0, 0.3], [2.6, 13.6, 0.5]]));
  g.add(quad([[-3.1, 10.8, 0.15], [-3.1, 10.8, 0.15], [-11.6, 0.6, 0.15], [-4.4, 0.8, 0.9]]));
  // lights: red to port, green to starboard, a white stern lantern
  const lamp = (x, y, z, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); g.add(m); };
  // heading -x: port is +z, starboard -z
  lamp(-6, 1.3, Bm / 2 + 0.1, new THREE.Color(3, 0.25, 0.15));
  lamp(-6, 1.3, -Bm / 2 - 0.1, new THREE.Color(0.2, 2.6, 0.8));
  lamp(L / 2 - 0.4, 1.6, 0, new THREE.Color(2.6, 2.2, 1.6));
  const glow = new THREE.PointLight(0xffc890, 3, 9, 2); glow.position.set(L / 2 - 0.4, 1.8, 0); g.add(glow);
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = o.material;
    m.clippingPlanes = riverClip;
  });
  return g;
}

// ---------------------------------------------------------------- the pub sign, swinging
/** Lift the Hound & Hen's hanging board out of the merged set so it can swing on its hook. */
export function liftSign(sets) {
  const pub = sets.find((s) => s.id === 'hound-hen');
  if (!pub?.detail) return null;
  let face = null;
  pub.detail.traverse((o) => { if (o.isMesh && (o.material?.name || '').includes('sign_texture')) face = o; });
  if (!face) return null;
  face.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(face);
  const size = bb.getSize(new THREE.Vector3());
  // the board's frame and chains are in the atlas mesh: take every triangle inside the board's box
  const grab = bb.clone().expandByVector(new THREE.Vector3(0.06, 0.06, 0.06));
  grab.max.y = bb.max.y + 0.03; // stop under the bracket
  const parts = [];
  pub.detail.traverse((o) => {
    if (!o.isMesh || o === face) return;
    const g = o.geometry;
    if (!g.index) return;
    const pos = g.attributes.position;
    const idx = g.index.array;
    const keep = [];
    const v = new THREE.Vector3();
    o.updateMatrixWorld(true);
    const inside = (i) => grab.containsPoint(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    for (let t = 0; t < idx.length; t += 3) {
      if (inside(idx[t]) && inside(idx[t + 1]) && inside(idx[t + 2])) {
        keep.push(idx[t], idx[t + 1], idx[t + 2]);
        idx[t] = idx[t + 1] = idx[t + 2] = idx[t]; // collapse it in the static set
      }
    }
    if (!keep.length) return;
    g.index.needsUpdate = true;
    const ng = g.clone();
    ng.setIndex(keep);
    parts.push({ geo: ng, mat: o.material, matrix: o.matrixWorld.clone() });
  });
  // pivot on the top edge, axis along the board's long horizontal side
  const pivot = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y + 0.02, (bb.min.z + bb.max.z) / 2);
  const holder = new THREE.Group();
  holder.position.copy(pivot);
  holder.name = 'pub-sign';
  const toLocal = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  const faceClone = new THREE.Mesh(face.geometry.clone().applyMatrix4(face.matrixWorld).applyMatrix4(toLocal), face.material);
  face.visible = false;
  holder.add(faceClone);
  for (const p of parts) holder.add(new THREE.Mesh(p.geo.applyMatrix4(p.matrix).applyMatrix4(toLocal), p.mat));
  holder.userData.axis = size.x < size.z ? 'z' : 'x'; // board thin in x: it hangs in the y-z plane and swings about z
  return holder;
}

// ---------------------------------------------------------------- all of it
export class Life {
  constructor(scene, { tex, envMap, lightSources, cellarLamps, pots, sets, lowfx }) {
    this.lights = new GasLights(scene, lightSources, cellarLamps, lowfx ? 10 : 18, tex.glow);
    this.fog = fogBanks(scene, tex.fog, this.lights.sources, lowfx ? 150 : 300);
    this.smoke = chimneySmoke(scene, tex.fog, pots, { perPot: lowfx ? 6 : 9, maxPots: lowfx ? 16 : 26 });
    this.river = river(scene, envMap);
    this.barge = barge();
    scene.add(this.barge);
    this.sign = liftSign(sets);
    if (this.sign) {
      scene.add(this.sign);
      this.sign.traverse((o) => { if (o.isMesh) cutMaterial(o.material); });
    }
    this.lampGlass = [];
  }
  /** t: seconds into the loop (0..LOOP). */
  update(t) {
    this.lights.update(t);
    this.fog.material.uniforms.time.value = t;
    this.smoke.mesh.material.uniforms.time.value = t;
    this.river.secMat.uniforms.time.value = t;
    const sh = this.river.surf.userData.shader;
    if (sh) sh.uniforms.uFlow.value = t / LOOP;
    // the barge works up river, westward, once a loop; she is out of the block for part of it
    const p = t / LOOP;
    const b = this.barge;
    b.position.set(78 - 150 * p, WATER_Y + 1.15 + 0.05 * Math.sin(t * w(9)), 55.2);
    b.rotation.set(0.012 * Math.sin(t * w(7)), 0, 0.008 * Math.sin(t * w(5) + 1));
    b.visible = b.position.x > RIVER_X0 - 14 && b.position.x < BLOCK.x1 + 14;
    if (this.sign) {
      const a = 0.07 * Math.sin(t * w(6)) + 0.03 * Math.sin(t * w(13) + 0.7);
      if (this.sign.userData.axis === 'z') this.sign.rotation.z = a; else this.sign.rotation.x = a;
    }
  }
}
