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

// Height fog: dense river mist that lies in the street (knee to first-floor height) and thins above,
// so rooflines, chimney pots and the church tower read as silhouettes against the sky glow.
// Replaces three.js's FogExp2 maths globally (all built-in materials, including the film-set atlas).
export const HEIGHT_FOG = { density: 0.025, floor: 0.0, falloff: 3.8, haze: 0.0055 };
function installHeightFog() {
  if (THREE.ShaderChunk.__lhHeightFog) return;
  THREE.ShaderChunk.__lhHeightFog = true;
  THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogWorld;\n#endif`;
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);\n#endif`;
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor;\n varying float vFogDepth;\n varying vec3 vFogWorld;\n #ifdef FOG_EXP2\n  uniform float fogDensity;\n #else\n  uniform float fogNear;\n  uniform float fogFar;\n #endif\n#endif`;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float lhDist = length(vFogWorld - cameraPosition);
    float lhF = ${HEIGHT_FOG.falloff.toFixed(2)};
    float lhH0 = max(cameraPosition.y - ${HEIGHT_FOG.floor.toFixed(2)}, 0.0);
    float lhH1 = max(vFogWorld.y - ${HEIGHT_FOG.floor.toFixed(2)}, 0.0);
    float lhDh = lhH1 - lhH0;
    float lhAvg = abs(lhDh) > 0.05 ? (exp(-lhH0 / lhF) - exp(-lhH1 / lhF)) * lhF / lhDh : exp(-lhH0 / lhF);
    // Subtle 3D spatial mist wisps so the river fog breathes organically down the street
    float lhWisp = 0.86 + 0.14 * sin(vFogWorld.x * 0.13 + vFogWorld.z * 0.09) * cos(vFogWorld.z * 0.19 - vFogWorld.y * 0.35);
    float fogFactor = 1.0 - exp(-(fogDensity * lhAvg * lhWisp + ${HEIGHT_FOG.haze.toFixed(4)}) * lhDist);
    // Warm gaslit amber in-scattering low in the street, cooling to deep Thames indigo-slate above roofs
    float lhLow = exp(-lhH1 * 0.32) * smoothstep(4.0, 26.0, lhDist);
    vec3 lhCool = mix(fogColor, vec3(0.052, 0.070, 0.102), smoothstep(18.0, 72.0, lhDist));
    vec3 lhWarm = vec3(0.185, 0.138, 0.092);
    vec3 lhFar = mix(lhCool, lhWarm, lhLow * 0.42);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    vec3 lhFar = fogColor;
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, lhFar, clamp(fogFactor, 0.0, 1.0));
#endif`;
}

/** Night sky dome: city/gas glow low on the horizon fading to near-black, so roofs read in silhouette. */
function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 glow = vec3(0.20, 0.16, 0.13);   // gaslit London haze on the horizon
        vec3 mid  = vec3(0.075, 0.085, 0.11);
        vec3 top  = vec3(0.018, 0.022, 0.035);
        vec3 c = mix(glow, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.75, h));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), mat);
  m.name = 'sky';
  m.frustumCulled = false;
  m.renderOrder = -1;
  m.onBeforeRender = (r, s, cam) => m.position.copy(cam.position);
  return m;
}

export function setupAtmosphere(scene, renderer) {
  installHeightFog();
  scene.background = new THREE.Color(0x0a0d14);
  scene.fog = new THREE.FogExp2(FOG_COLOR, HEIGHT_FOG.density);
  scene.add(skyDome());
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
    uniforms: { map: { value: tex }, time: { value: 0 }, fogColor: { value: FOG_COLOR }, opacity: { value: 0.044 } },
    vertexShader: /* glsl */ `
      attribute vec4 iData; // x,z offset handled by instanceMatrix; data: scale, phase, drift, alpha
      attribute vec3 iTint;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist; varying float vWorldY;
      uniform float time;
      void main() {
        vUv = uv;
        vec4 c = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        c.x += sin(time * iData.z + iData.y) * 0.8;
        c.z += cos(time * iData.z * 0.7 + iData.y) * 0.5;
        vec4 mv = modelViewMatrix * c;
        mv.xy += position.xy * iData.x * vec2(1.5, 0.58);
        vWorldY = c.y + position.y * iData.x * 0.58;
        vDist = -mv.z;
        vA = iData.w;
        vTint = iTint;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float opacity; uniform vec3 fogColor;
      varying vec2 vUv; varying float vA; varying vec3 vTint; varying float vDist; varying float vWorldY;
      void main() {
        float a = texture2D(map, vUv).a * vA * opacity;
        // Soft vertical & ground-clearance fade so cards never slice sharply into cobbles or storefronts
        a *= smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.74, vUv.y);
        a *= smoothstep(0.02, 0.95, vWorldY);
        a *= smoothstep(2.2, 7.5, vDist) * (1.0 - smoothstep(38.0, 62.0, vDist));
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
    // soft mist drifting down the cobble roadway and river dockside, staying off shopfront glass
    { x0: SPINE.x0, x1: SPINE.x1, z0: -3.1, z1: 3.1, w: 0.34 },
    { x0: LANE.x0, x1: LANE.x1, z0: LANE.z0, z1: LANE.z1, w: 0.06 },
    { x0: YARD.x0, x1: YARD.x1, z0: YARD.z0, z1: YARD.z1, w: 0.08 },
    { x0: BRANCH.x0, x1: BRANCH.x1, z0: BRANCH.z0, z1: BRANCH.z1, w: 0.07 },
    { x0: DOCK.x0, x1: DOCK.x1, z0: DOCK.wall - 2, z1: DOCK.wall + 14, w: 0.45 },
  ];
  const total = areas.reduce((s, a) => s + a.w, 0);
  const m4 = new THREE.Matrix4();
  const base = new THREE.Color(0x56627a);
  for (let i = 0; i < count; i++) {
    let k = r() * total, a = areas[0];
    for (const ar of areas) { if (k < ar.w) { a = ar; break; } k -= ar.w; }
    const x = a.x0 + r() * (a.x1 - a.x0), z = a.z0 + r() * (a.z1 - a.z0);
    const y = 0.65 + Math.pow(r(), 2.0) * 2.5;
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
  const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffc080, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.52, fog: false });
  // Volumetric-style gaslamp light shafts (Fresnel + vertical + distance fade, super cheap GPU cost)
  const coneGeo = new THREE.ConeGeometry(2.15, 3.6, 18, 1, true);
  coneGeo.translate(0, -1.8, 0);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uColor: { value: new THREE.Color(0xffb866) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir; varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir; varying float vDist;
      void main() {
        float ndv = clamp(dot(normalize(vNormalV), normalize(vViewDir)), 0.0, 1.0);
        float fres = pow(ndv, 3.2);
        float vFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float dFade = smoothstep(2.0, 5.5, vDist) * (1.0 - smoothstep(32.0, 56.0, vDist));
        float a = fres * vFade * dFade * 0.085;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
  for (const s of sources) {
    if (s.kind !== 'lamp') continue;
    const sp = new THREE.Sprite(mat);
    sp.position.set(s.x, s.y, s.z);
    sp.scale.setScalar(2.2);
    g.add(sp);
    if (s.y > 2.6) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(s.x, s.y - 0.05, s.z);
      g.add(cone);
    }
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
