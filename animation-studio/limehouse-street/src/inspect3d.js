// 360° 3D Victorian Prop Inspector — loads Blender-built GLB props with photographic studio softbox IBL.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASE = new URL('../assets/props/', import.meta.url);

export const PROPS_3D = {
  tankard: {
    file: 'studio_tankard.glb',
    title: 'Pewter Tavern Tankard',
    sub: 'THE HOUND & HEN · 1888 · ONE PINT',
    note: 'Classic 1888 straight-tapered satin pewter pint pot with stepped foot, lathe-turned fillets, and a cast flat-strap handle.',
    initYaw: -0.45,
    initPitch: 0.24,
  },
  lantern: {
    file: 'studio_lantern.glb',
    title: 'Brass Hurricane Ship’s Lantern',
    sub: 'J. MARLOW SHIP CHANDLER · LIMEHOUSE',
    note: 'Stormproof spun-brass deck lantern with twin tubular air-draft pipes, blown-glass bulged globe, wire guard cage, and bail handle.',
    initYaw: 0.35,
    initPitch: 0.14,
  },
  flatiron: {
    file: 'studio_flatiron.glb',
    title: 'Rosie’s Cast-Iron Sad Iron',
    sub: 'ROSIE’S LAUNDRY · JOHANSSON EQUIPMENT',
    note: 'Bevelled cast-iron pressing iron with turned walnut grip, brass ferrules, and a riveted Johansson maker’s plate on the crown.',
    initYaw: 0.65,
    initPitch: 0.38,
  },
  watch: {
    file: 'studio_watch.glb',
    title: 'Engraved Gold Pocket Watch',
    sub: 'PAWNBROKER · TICKET #418',
    note: '18-carat gold hunter pocket watch with porcelain enamel dial, blued-steel hands, domed crystal, and draped gold fob chain.',
    initYaw: 0.12,
    initPitch: 0.08,
  },
};

function makeStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x141822);
  // Warm key softbox, cool fill softbox, overhead strip, and warm rim card so metals gleam realistically
  const panels = [
    { pos: [4, 3.5, 4], rot: [-0.5, 0.7, 0], size: [5, 4], color: new THREE.Color(3.6, 3.0, 2.2) },
    { pos: [-4.5, 2.0, 2.5], rot: [-0.2, -1.0, 0], size: [5, 3.5], color: new THREE.Color(1.4, 1.9, 2.8) },
    { pos: [0, 5.5, 0], rot: [Math.PI / 2, 0, 0], size: [6, 6], color: new THREE.Color(2.2, 2.0, 1.7) },
    { pos: [0, 1.5, -5], rot: [0, 0, 0], size: [6, 3], color: new THREE.Color(2.8, 2.1, 1.2) },
  ];
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide }),
    );
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    env.add(m);
  }
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}

export function createPropInspector() {
  const layer = document.getElementById('studio-layer');
  const canvas = document.getElementById('studio-canvas');
  const titleEl = document.getElementById('studio-title');
  const subEl = document.getElementById('studio-sub');
  const noteEl = document.getElementById('studio-note');
  if (!layer || !canvas) return { isOpen: () => false, open: () => {}, close: () => {}, update: () => {} };

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnv(renderer);
  scene.environmentIntensity = 1.15;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 10);
  camera.position.set(0, 0.02, 0.96);

  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x1c2434, 0.85));
  const key = new THREE.DirectionalLight(0xffe0ad, 2.4);
  key.position.set(1.8, 2.6, 2.4);
  const rim = new THREE.DirectionalLight(0x9bc0f0, 1.4);
  rim.position.set(-2.0, 1.4, -1.8);
  scene.add(key, rim);

  const holder = new THREE.Group();
  holder.position.y = 0.075;
  scene.add(holder);

  const loader = new GLTFLoader();
  const cache = new Map();

  const canSpin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let openState = false;
  let activeKey = null;
  let yaw = 0.35, pitch = 0.2, dist = 0.96, autoSpin = canSpin;
  let dragId = null, lastX = 0, lastY = 0;

  function resize() {
    if (!openState) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  canvas.addEventListener('keydown', (event) => {
    const turn = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!turn) return;
    event.preventDefault();
    autoSpin = false;
    yaw += turn * Math.PI / 8;
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    dragId = e.pointerId;
    lastX = e.clientX; lastY = e.clientY;
    autoSpin = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return;
    yaw += (e.clientX - lastX) * 0.011;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.009, -1.25, 1.25);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    dist = THREE.MathUtils.clamp(dist + e.deltaY * 0.00055, 0.52, 1.45);
  }, { passive: false });

  document.getElementById('btn-zoom-in')?.addEventListener('click', (e) => { e.stopPropagation(); dist = Math.max(0.52, dist - 0.12); });
  document.getElementById('btn-zoom-out')?.addEventListener('click', (e) => { e.stopPropagation(); dist = Math.min(1.45, dist + 0.12); });
  document.getElementById('btn-zoom-reset')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const spec = PROPS_3D[activeKey];
    yaw = spec?.initYaw ?? 0.35;
    pitch = spec?.initPitch ?? 0.2;
    dist = 0.96;
    autoSpin = canSpin;
  });
  document.getElementById('btn-studio-close')?.addEventListener('click', (e) => { e.stopPropagation(); close(); });

  async function loadPropModel(keyId) {
    if (cache.has(keyId)) return cache.get(keyId);
    const spec = PROPS_3D[keyId];
    const gltf = await loader.loadAsync(new URL(spec.file, BASE).href);
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 0.36 / maxDim;
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);
    const scaled = new THREE.Box3().setFromObject(root);
    const center = scaled.getCenter(new THREE.Vector3());
    root.position.sub(center);
    cache.set(keyId, root);
    return root;
  }

  async function open(keyId) {
    const spec = PROPS_3D[keyId];
    if (!spec) return;
    activeKey = keyId;
    if (titleEl) titleEl.textContent = spec.title;
    if (subEl) subEl.textContent = spec.sub;
    if (noteEl) noteEl.textContent = spec.note;
    yaw = spec.initYaw ?? 0.35;
    pitch = spec.initPitch ?? 0.2;
    dist = 0.96;
    autoSpin = canSpin;
    openState = true;
    layer.hidden = false;
    resize();
    while (holder.children.length) holder.remove(holder.children[0]);
    try {
      const model = await loadPropModel(keyId);
      if (activeKey === keyId && openState) holder.add(model);
    } catch (e) {
      if (activeKey === keyId && openState && noteEl) {
        noteEl.textContent = 'This model could not load. ' + spec.note;
      }
    }
  }

  function close() {
    openState = false;
    activeKey = null;
    layer.hidden = true;
  }

  function update(dt) {
    if (!openState) return;
    if (autoSpin) yaw += dt * 0.48;
    holder.rotation.set(pitch, yaw, 0);
    camera.position.z = dist;
    renderer.render(scene, camera);
  }

  return { isOpen: () => openState, open, close, update };
}
