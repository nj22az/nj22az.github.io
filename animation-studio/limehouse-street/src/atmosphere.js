// Fog, gas-light pool, lamp halos and the "photographed miniature" grade.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BUILDINGS, LANE, YARD, BRANCH, DOCK, SPINE } from './layout.js';
import { rng } from './textures.js';

export const FOG_COLOR = new THREE.Color(0x161d28);

export function setupAtmosphere(scene, renderer) {
  scene.background = FOG_COLOR.clone();
  scene.fog = new THREE.FogExp2(FOG_COLOR, 0.034);
  const hemi = new THREE.HemisphereLight(0x3a4a66, 0x120e0a, 0.75);
  scene.add(hemi);
  // cool moonlight through the fog, the only shadow-casting light
  const moon = new THREE.DirectionalLight(0x9fb4d8, 0.55);
  moon.position.set(-18, 30, 22);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  const sc = moon.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  // environment for wet reflections: a dim night with warm lamp blobs
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0f16);
  const blob = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.8) });
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), blob);
    const a = (i / 9) * Math.PI * 2;
    m.position.set(Math.cos(a) * 8, 2 + (i % 3), Math.sin(a) * 8);
    envScene.add(m);
  }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 8), new THREE.MeshBasicMaterial({ color: 0x1a2232, side: THREE.BackSide }));
  envScene.add(sky);
  scene.environment = pm.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.55;
  return { moon, hemi };
}

/** A fixed number of point lights reassigned to the nearest gas lamps (no shader recompiles). */
export class LightPool {
  constructor(scene, sources, size = 12) {
    this.sources = sources;
    this.lights = [];
    for (let i = 0; i < size; i++) {
      const l = new THREE.PointLight(0xffb060, 0, 14, 2);
      l.userData.target = 0;
      l.userData.src = null;
      scene.add(l);
      this.lights.push(l);
    }
    this.t = 1;
  }
  update(camPos, dt, time) {
    this.t += dt;
    if (this.t > 0.3) {
      this.t = 0;
      const ranked = this.sources
        .map((s) => ({ s, d: (s.x - camPos.x) ** 2 + (s.z - camPos.z) ** 2 + (s.kind === 'room' ? 30 : 0) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, this.lights.length)
        .map((r) => r.s);
      const free = this.lights.filter((l) => !ranked.includes(l.userData.src));
      for (const s of ranked) {
        if (this.lights.some((l) => l.userData.src === s)) continue;
        const l = free.shift();
        if (!l) break;
        l.userData.src = s;
        l.position.set(s.x, s.y, s.z);
        l.color.set(s.color);
        l.distance = s.range;
        l.intensity = 0;
      }
      for (const l of this.lights) l.userData.active = ranked.includes(l.userData.src);
    }
    for (const [i, l] of this.lights.entries()) {
      const s = l.userData.src;
      const flick = 1 + 0.035 * Math.sin(time * 11 + i * 1.7) + 0.02 * Math.sin(time * 23.1 + i);
      const target = s && l.userData.active ? s.intensity * flick : 0;
      l.intensity += (target - l.intensity) * Math.min(1, dt * 6);
    }
  }
}

/** Instanced, camera-facing fog cards, tinted warm near lamps; fade near the camera. */
export function fogCards(scene, tex, lightSources, count = 320) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: tex }, time: { value: 0 }, fogColor: { value: FOG_COLOR }, opacity: { value: 0.2 } },
    vertexShader: /* glsl */ `
      attribute vec4 iData; // x,z offset handled by instanceMatrix; data: scale, phase, drift, alpha
      attribute vec3 iTint;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist;
      uniform float time;
      void main() {
        vUv = uv;
        vec4 c = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        c.x += sin(time * iData.z + iData.y) * 0.8;
        c.z += cos(time * iData.z * 0.7 + iData.y) * 0.5;
        vec4 mv = modelViewMatrix * c;
        mv.xy += position.xy * iData.x * vec2(1.6, 0.7);
        vDist = -mv.z;
        vA = iData.w;
        vTint = iTint;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float opacity; uniform vec3 fogColor;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist;
      void main() {
        float a = texture2D(map, vUv).a * vA * opacity;
        a *= smoothstep(1.2, 5.0, vDist) * (1.0 - smoothstep(38.0, 60.0, vDist));
        gl_FragColor = vec4(vTint, a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  const data = new Float32Array(count * 4);
  const tint = new Float32Array(count * 3);
  const r = rng(99);
  const areas = [
    { x0: SPINE.x0, x1: SPINE.x1, z0: -5, z1: 5, w: 0.5 },
    { x0: LANE.x0, x1: LANE.x1, z0: LANE.z0, z1: LANE.z1, w: 0.06 },
    { x0: YARD.x0, x1: YARD.x1, z0: YARD.z0, z1: YARD.z1, w: 0.12 },
    { x0: BRANCH.x0, x1: BRANCH.x1, z0: BRANCH.z0, z1: BRANCH.z1, w: 0.07 },
    { x0: DOCK.x0, x1: DOCK.x1, z0: DOCK.z0, z1: DOCK.wall + 12, w: 0.45 },
  ];
  const total = areas.reduce((s, a) => s + a.w, 0);
  const m4 = new THREE.Matrix4();
  const base = new THREE.Color(0x56627a);
  for (let i = 0; i < count; i++) {
    let k = r() * total, a = areas[0];
    for (const ar of areas) { if (k < ar.w) { a = ar; break; } k -= ar.w; }
    const x = a.x0 + r() * (a.x1 - a.x0), z = a.z0 + r() * (a.z1 - a.z0);
    const y = 0.3 + Math.pow(r(), 1.8) * 4.5;
    m4.makeTranslation(x, y, z);
    mesh.setMatrixAt(i, m4);
    data.set([3 + r() * 6, r() * 6.28, 0.05 + r() * 0.12, 0.35 + r() * 0.65], i * 4);
    const c = base.clone().multiplyScalar(0.4);
    for (const s of lightSources) {
      const d2 = (s.x - x) ** 2 + (s.z - z) ** 2 + (s.y - y) ** 2;
      const w = Math.min(0.8, (s.intensity * 0.9) / (1 + d2));
      c.r += w * 0.5; c.g += w * 0.3; c.b += w * 0.14;
    }
    tint.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('iData', new THREE.InstancedBufferAttribute(data, 4));
  geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3));
  mesh.name = 'fogCards';
  scene.add(mesh);
  return mesh;
}

export function lampHalos(scene, tex, sources) {
  const g = new THREE.Group();
  const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffc080, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, fog: false });
  for (const s of sources) {
    if (s.kind !== 'lamp') continue;
    const sp = new THREE.Sprite(mat);
    sp.position.set(s.x, s.y, s.z);
    sp.scale.setScalar(2.4);
    g.add(sp);
  }
  g.name = 'halos';
  scene.add(g);
  return g;
}

// Grade: vignette, grain, gentle split-tone and an optional tilt-shift band (miniature lens).
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, tilt: { value: 0 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float time; uniform float tilt; uniform vec2 res; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float band = smoothstep(0.12, 0.42, abs(vUv.y - 0.46)) * tilt;
      if (band > 0.001) {
        vec3 acc = c; float wsum = 1.0;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996;
          float r = sqrt(float(i) + 0.5) / 3.5;
          vec2 o = vec2(cos(a), sin(a)) * r * band * 6.0 / res;
          acc += texture2D(tDiffuse, vUv + o).rgb; wsum += 1.0;
        }
        c = acc / wsum;
      }
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, c * vec3(0.92, 0.98, 1.08), 1.0 - smoothstep(0.0, 0.35, l));   // cool shadows
      c = mix(c, c * vec3(1.06, 1.0, 0.9), smoothstep(0.35, 0.9, l));           // warm highlights
      vec2 d = vUv - 0.5; c *= 1.0 - dot(d, d) * 0.95;                           // vignette
      c += (h(vUv * res + time) - 0.5) * 0.035;                                   // grain
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function makeComposer(renderer, scene, camera, { bloom = true } = {}) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let bloomPass = null;
  if (bloom) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.5, 0.88);
    composer.addPass(bloomPass);
  }
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  return { composer, grade, bloomPass };
}
