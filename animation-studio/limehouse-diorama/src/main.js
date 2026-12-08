// Limehouse cutaway diorama. Entry point.
// One block of the Limehouse street at night, cut out of the ground and floating in the dark:
// the street and its film sets on top, cellars, vaults, mains and sewers in the cut, and the
// Thames at the river stairs. Built from the walkable preview's own modules and web GLBs.
import * as THREE from 'three';
import { buildScene } from '../../limehouse-street/src/scene.js';
import { loadSets, setLightSources } from '../../limehouse-street/src/sets.js';
import { setupAtmosphere, makeComposer } from '../../limehouse-street/src/atmosphere.js';
import { RECORD } from '../../limehouse-street/src/kit.js';
import { BLOCK, globalPlanes, cutSubtree, inBlock } from './block.js';
import { buildGround, CELLARS } from './ground.js';
import { Life, LOOP } from './life.js';
import { OrbitRig } from './orbit.js';
import { scaleFigure } from './scale.js';

const params = new URLSearchParams(location.search);
const COARSE = matchMedia('(pointer: coarse)').matches;
// tablets and phones: fewer lights and puffs, smaller shadow map, 1.5x pixels at most
const LOWFX = params.has('lowfx') || (COARSE && !params.has('hifx'));
if (COARSE) document.body.classList.add('touch');

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOWFX ? 1.5 : 2));
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.55;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true;
renderer.clippingPlanes = globalPlanes();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 1, 700);

const status = document.getElementById('loading-status');
const setStatus = (t) => { if (status) status.textContent = t; };

// night: the street's moon and sky, re-aimed to light the whole block
const atmo = setupAtmosphere(scene, renderer);
const CENTRE = new THREE.Vector3((BLOCK.x0 + BLOCK.x1) / 2, 0, (BLOCK.z0 + BLOCK.z1) / 2);
atmo.moon.intensity = 1.1;
atmo.moon.target.position.copy(CENTRE);
atmo.moon.position.copy(CENTRE).add(new THREE.Vector3(-38, 70, 46));
const sc = atmo.moon.shadow.camera;
sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 190;
sc.updateProjectionMatrix();
atmo.moon.shadow.mapSize.set(LOWFX ? 2048 : 4096, LOWFX ? 2048 : 4096);
atmo.moon.shadow.bias = -0.0006;
atmo.hemi.intensity = 1.4;
scene.environmentIntensity = 0.7;
scene.background = new THREE.Color(0x06080b);
scene.fog = new THREE.Fog(0x0a0e15, 80, 300);

setStatus('Building the street…');
await new Promise((r) => setTimeout(r, 30));
RECORD.chimneys = [];
const built = buildScene(scene);
const pots = RECORD.chimneys;
RECORD.chimneys = null;
scene.getObjectByName('river').visible = false; // the diorama has its own cut river

setStatus('Loading the film sets…');
const setReport = await loadSets(scene, {
  wrapped: !!window.LH_WRAPPED_ASSETS, shadows: true, envMap: scene.environment,
  procMaterials: { setts: built.M.setts, brickStock: built.M.brickStock, flags: built.M.flags },
}).catch((e) => ({ sets: [], failed: [String(e)] }));
const loadedIds = new Set(setReport.sets.map((s) => s.id));
for (const [id, g] of Object.entries(built.placeholders)) if (loadedIds.has(id)) scene.remove(g);
built.withSets.visible = loadedIds.has('hound-hen');
// the walkable preview hides dressing far from the player; a diorama shows all of it
for (const s of setReport.sets) if (s.detail) s.detail.visible = true;

setStatus('Cutting the block…');
await new Promise((r) => setTimeout(r, 0));
const cut = cutSubtree(scene);

// surface height for the paving ironwork: ray down through what is actually built there
const solidMeshes = [];
scene.traverse((o) => { if (o.isMesh && o.visible && !o.isInstancedMesh && !(o.material?.transparent)) solidMeshes.push(o); });
const ray = new THREE.Raycaster();
const _b = new THREE.Box3();
function surfaceAt(x, z) {
  ray.set(new THREE.Vector3(x, 6, z), new THREE.Vector3(0, -1, 0));
  ray.far = 12;
  const near = solidMeshes.filter((o) => {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    return x >= _b.min.x && x <= _b.max.x && z >= _b.min.z && z <= _b.max.z && _b.min.y < 1;
  });
  const hit = ray.intersectObjects(near, false)[0];
  return hit ? hit.point.y : null;
}

setStatus('Digging the cellars and the sewer…');
await new Promise((r) => setTimeout(r, 0));
const ground = buildGround(scene, built.M, surfaceAt);

const sources = built.lights.filter((l) => !(l.placeholder && loadedIds.has(l.placeholder))).concat(setLightSources(setReport.sets));
const life = new Life(scene, {
  tex: built.T, envMap: scene.environment, lightSources: sources, sets: setReport.sets, lowfx: LOWFX,
  cellarLamps: CELLARS.map((c) => c.lamp).filter((p) => inBlock(p[0], p[1], p[2], -0.3)).slice(0, LOWFX ? 3 : 5),
  pots: pots.filter((c) => !(c.batcher.placeholderId && loadedIds.has(c.batcher.placeholderId))).map((c) => c.p),
});

const scale = scaleFigure(scene, surfaceAt);
scale.visible = params.has('scale');

const { composer, grade, bloomPass } = makeComposer(renderer, scene, camera, { bloom: true });
if (bloomPass) { bloomPass.strength = 0.42; bloomPass.threshold = 0.9; bloomPass.radius = 0.45; }

// three-quarter overhead from the south-east: the river face and the east face toward you
const HOME = { target: new THREE.Vector3(-2, -2, 20), distance: 138, yaw: 0.95, pitch: 0.5 };
const rig = new OrbitRig(camera, canvas, { ...HOME, minDist: 9, maxDist: 230 });

// ---------------------------------------------------------------- UI
const ui = {
  help: document.getElementById('help'),
  scaleBtn: document.getElementById('btn-scale'),
};
const actions = {
  'btn-reset': () => rig.reset(),
  'btn-scale': () => {
    scale.visible = !scale.visible;
    ui.scaleBtn.setAttribute('aria-pressed', String(scale.visible));
    if (scale.visible) rig.setView({ target: scale.position.clone().add(new THREE.Vector3(0, 0.8, 0)), distance: 11, pitch: 0.72, yaw: 0.4 });
  },
  'btn-help': () => { ui.help.hidden = !ui.help.hidden; },
  'help-close': () => { ui.help.hidden = true; },
};
for (const [id, fn] of Object.entries(actions)) document.getElementById(id)?.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
ui.scaleBtn?.setAttribute('aria-pressed', String(scale.visible));
addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') rig.reset();
  if (e.key === 'h' || e.key === '?') actions['btn-help']();
  if (e.key === 'Escape') ui.help.hidden = true;
});

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  // keep the whole block in frame on a tall screen
  camera.fov = w / h < 1 ? 32 / Math.max(0.62, w / h) : 32;
  camera.updateProjectionMatrix();
  grade.uniforms.res.value.set(w, h);
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- loop
let fixedT = null; // set by the capture hook
const clock = new THREE.Clock();
const t0 = performance.now();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  rig.update(dt);
  const t = fixedT ?? (((performance.now() - t0) / 1000) % LOOP);
  life.update(t);
  // depth: the far side of the block hazes into the night
  const d = rig.cur.distance;
  scene.fog.near = d * 0.8;
  scene.fog.far = d * 2.8 + 40;
  grade.uniforms.time.value = t;
  composer.render();
  requestAnimationFrame(frame);
}
document.getElementById('loading').style.display = 'none';
requestAnimationFrame(frame);

// capture and debug hooks (used by the render checks)
window.__dio = {
  THREE, scene, camera, rig, renderer, setReport, cut, life, ground, scale, HOME,
  setTime(t) { fixedT = t; },
  surfaceAt,
  stats() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, lights: life.lights.lights.length, smoke: life.smoke.emitters, sign: !!life.sign, failed: setReport.failed }; },
  ready: true,
};
