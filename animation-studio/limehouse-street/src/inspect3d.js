// 360° 3D Victorian Prop Inspector (adapted from Johansson World / After the Rain Studio Layer).
import * as THREE from 'three';

export const PROPS_3D = {
  tankard: {
    title: 'Pewter Tavern Tankard',
    sub: 'THE HOUND & HEN · 1888 · ONE PINT',
    note: 'Heavy spun-pewter pint pot with twin belly bands and a curved strap handle, stamped with the VR capacity mark beneath the rim.',
    build: buildTankard,
  },
  lantern: {
    title: 'Brass Hurricane Lantern',
    sub: 'J. MARLOW SHIP CHANDLER · LIMEHOUSE',
    note: 'Stormproof brass-and-glass deck lantern built for Thames barges and foggy riverside stairs.',
    build: buildLantern,
  },
  flatiron: {
    title: 'Rosie’s Cast-Iron Flat Iron',
    sub: 'ROSIE’S LAUNDRY · JOHANSSON EQUIPMENT',
    note: 'Solid stove-heated pressing iron carrying a riveted Johansson brass maker’s plate on the crown.',
    build: buildFlatIron,
  },
  watch: {
    title: 'Engraved Gold Pocket Watch',
    sub: 'PAWNBROKER · TICKET #418',
    note: '18-carat hunter pocket watch with enamel dial, blued-steel hands, and a twisted brass watch chain.',
    build: buildPocketWatch,
  },
};

function buildTankard() {
  const g = new THREE.Group();
  const pewter = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.34, metalness: 0.86 });
  const pewterDark = new THREE.MeshStandardMaterial({ color: 0x6e737a, roughness: 0.42, metalness: 0.82 });
  const foam = new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.78, metalness: 0.02 });
  const pts = [
    [0, -0.14], [0.095, -0.14], [0.105, -0.12], [0.092, -0.10],
    [0.088, -0.02], [0.095, -0.01], [0.086, 0.0],
    [0.082, 0.08], [0.090, 0.09], [0.082, 0.10],
    [0.080, 0.145], [0.088, 0.155], [0.076, 0.155], [0.072, 0.12], [0, 0.12],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), pewter));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.073, 0.025, 24), foam);
  head.position.y = 0.132;
  g.add(head);
  // Curved strap handle
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.082, 0.10, 0),
    new THREE.Vector3(0.165, 0.08, 0),
    new THREE.Vector3(0.172, -0.02, 0),
    new THREE.Vector3(0.135, -0.10, 0),
    new THREE.Vector3(0.090, -0.095, 0),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 10, false), pewterDark));
  g.scale.setScalar(1.35);
  return g;
}

function buildLantern() {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xcfa048, roughness: 0.28, metalness: 0.85 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x7c5a22, roughness: 0.42, metalness: 0.78 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xffe6b8, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.45 });
  const flame = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.08, 24), brass);
  base.position.y = -0.13;
  g.add(base);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), glass);
  globe.scale.set(0.85, 1.25, 0.85);
  globe.position.y = 0.01;
  g.add(globe);
  const wick = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 10), flame);
  wick.position.y = -0.01;
  g.add(wick);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.075, 24), brass);
  cap.position.y = 0.14;
  g.add(cap);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.06, 16), darkBrass);
  chimney.position.y = 0.19;
  g.add(chimney);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6), darkBrass);
    wire.position.set(Math.cos(a) * 0.082, 0.01, Math.sin(a) * 0.082);
    g.add(wire);
  }
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.005, 8, 24, Math.PI), darkBrass);
  bail.position.y = 0.17;
  g.add(bail);
  g.scale.setScalar(1.25);
  return g;
}

function buildFlatIron() {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.56, metalness: 0.74 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a84e, roughness: 0.30, metalness: 0.86 });
  const shape = new THREE.Shape();
  shape.moveTo(-0.085, -0.11);
  shape.lineTo(0.085, -0.11);
  shape.quadraticCurveTo(0.09, 0.04, 0, 0.15);
  shape.quadraticCurveTo(-0.09, 0.04, -0.085, -0.11);
  const soleGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 3 });
  soleGeo.rotateX(-Math.PI / 2);
  soleGeo.translate(0, -0.05, 0);
  g.add(new THREE.Mesh(soleGeo, iron));
  // Arched wrought-iron handle
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, -0.075),
    new THREE.Vector3(0, 0.085, -0.065),
    new THREE.Vector3(0, 0.092, 0.045),
    new THREE.Vector3(0, -0.01, 0.075),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 10, false), iron));
  // Riveted Johansson brass maker's plate on crown
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.006, 0.028), brass);
  plate.position.set(0, -0.006, -0.02);
  g.add(plate);
  g.scale.setScalar(1.45);
  return g;
}

function buildPocketWatch() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xdcb152, roughness: 0.24, metalness: 0.90 });
  const enamel = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.22, metalness: 0.04 });
  const blueSteel = new THREE.MeshStandardMaterial({ color: 0x1e2e4c, roughness: 0.3, metalness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 36), gold);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.095, 32), enamel);
  dial.position.z = 0.017;
  g.add(dial);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.005, i % 3 === 0 ? 0.018 : 0.011, 0.002), blueSteel);
    tick.position.set(Math.sin(a) * 0.080, Math.cos(a) * 0.080, 0.018);
    tick.rotation.z = -a;
    g.add(tick);
  }
  const hr = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.048, 0.003), blueSteel);
  hr.position.set(0.014, 0.014, 0.020); hr.rotation.z = -0.8;
  const mn = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.068, 0.003), blueSteel);
  mn.position.set(-0.008, 0.026, 0.021); mn.rotation.z = 0.3;
  g.add(hr, mn);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.026, 16), gold);
  crown.position.y = 0.122;
  g.add(crown);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 8, 20), gold);
  bow.position.y = 0.145;
  g.add(bow);
  g.scale.setScalar(1.35);
  return g;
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 10);
  camera.position.set(0, 0.02, 1.05);

  scene.add(new THREE.HemisphereLight(0xfff0d6, 0x263042, 1.35));
  const key = new THREE.DirectionalLight(0xffdca0, 2.6);
  key.position.set(1.5, 2.2, 2.2);
  const fill = new THREE.DirectionalLight(0x9ab8e4, 1.6);
  fill.position.set(-1.8, 0.8, 1.6);
  const rim = new THREE.DirectionalLight(0xffc078, 1.5);
  rim.position.set(0.2, 1.6, -2.0);
  scene.add(key, fill, rim);

  const holder = new THREE.Group();
  holder.position.y = 0.075;
  scene.add(holder);

  let openState = false;
  let yaw = 0.4, pitch = 0.22, dist = 1.05, autoSpin = true;
  let dragId = null, lastX = 0, lastY = 0;

  function resize() {
    if (!openState) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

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
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.009, -1.2, 1.2);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    dist = THREE.MathUtils.clamp(dist + e.deltaY * 0.0006, 0.48, 1.45);
  }, { passive: false });

  document.getElementById('btn-zoom-in')?.addEventListener('click', (e) => { e.stopPropagation(); dist = Math.max(0.48, dist - 0.14); });
  document.getElementById('btn-zoom-out')?.addEventListener('click', (e) => { e.stopPropagation(); dist = Math.min(1.45, dist + 0.14); });
  document.getElementById('btn-zoom-reset')?.addEventListener('click', (e) => { e.stopPropagation(); yaw = 0.4; pitch = 0.22; dist = 1.05; autoSpin = true; });
  document.getElementById('btn-studio-close')?.addEventListener('click', (e) => { e.stopPropagation(); close(); });

  function open(keyId) {
    const spec = PROPS_3D[keyId];
    if (!spec) return;
    while (holder.children.length) holder.remove(holder.children[0]);
    holder.add(spec.build());
    if (titleEl) titleEl.textContent = spec.title;
    if (subEl) subEl.textContent = spec.sub;
    if (noteEl) noteEl.textContent = spec.note;
    yaw = 0.4; pitch = 0.22; dist = 1.05; autoSpin = true;
    openState = true;
    layer.hidden = false;
    resize();
  }

  function close() {
    openState = false;
    layer.hidden = true;
  }

  function update(dt) {
    if (!openState) return;
    if (autoSpin) yaw += dt * 0.55;
    holder.rotation.set(pitch, yaw, 0);
    camera.position.z = dist;
    renderer.render(scene, camera);
  }

  return { isOpen: () => openState, open, close, update };
}
