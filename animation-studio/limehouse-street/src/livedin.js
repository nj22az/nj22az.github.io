// Lived-in street details for Limehouse Street:
// - Everyday shopfront & kerbside clutter (crates, sacks, casks, milk churns, rope coils, bollards)
// - Watchman's glowing coke braziers with rising embers
// - Overhead washing lines swaying in the breeze
// - A rolling lit handcart gliding slowly through the cobbles and fog
// - A slow-drifting coal barge with navigation lantern on the Thames
// - Pecking street pigeons near the horse trough and coffee rooms
import {buildResidentialWashing} from './side-lane-washing.mjs?v=bonded-stores-r01';
import * as THREE from 'three';
import { PAVE_Y, FRONT_N, FRONT_S } from './layout.js';

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMats() {
  const std = (c, r = 0.85, m = 0.0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  return {
    wood: std(0x4b3826, 0.9),
    woodDark: std(0x2f2318, 0.92),
    woodLight: std(0x695037, 0.86),
    iron: std(0x1f2124, 0.55, 0.72),
    brass: std(0xb99044, 0.34, 0.85),
    burlap: std(0x6f5a3e, 0.95),
    wicker: std(0x7c5e38, 0.92),
    tin: std(0x6c7175, 0.42, 0.68),
    rope: std(0x6d5b3e, 0.95),
    linenA: std(0x9b9282, 0.92),
    linenB: std(0x7c746a, 0.92),
    linenC: std(0x52463d, 0.94),
    tarpaulin: std(0x28302b, 0.94),
    coals: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.72, 0.16) }),
    ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.15, 0.25) }),
    lantern: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.85, 0.72) }),
    portRed: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.32, 0.2) }),
    pigeon: std(0x52565c, 0.75),
    pigeonDark: std(0x2d3136, 0.8),
  };
}

function addBox(parent, w, h, d, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCrate(parent, M, x, y, z, s = 1, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const w = 0.56 * s, h = 0.44 * s, d = 0.42 * s;
  addBox(g, w, h, d, M.wood, 0, 0, 0);
  // top slats & corner battens
  addBox(g, w + 0.02, 0.04 * s, d + 0.02, M.woodDark, 0, h - 0.04 * s, 0);
  addBox(g, w + 0.02, 0.04 * s, d + 0.02, M.woodDark, 0, 0, 0);
  parent.add(g);
  return g;
}

function addBarrel(parent, M, x, y, z, s = 1, tipped = false) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22 * s, 0),
    new THREE.Vector2(0.27 * s, 0.28 * s),
    new THREE.Vector2(0.27 * s, 0.56 * s),
    new THREE.Vector2(0.22 * s, 0.82 * s),
    new THREE.Vector2(0, 0.82 * s),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), M.woodDark);
  body.receiveShadow = true;
  g.add(body);
  for (const hy of [0.14 * s, 0.68 * s]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.255 * s, 0.012 * s, 6, 14), M.iron);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    g.add(hoop);
  }
  if (tipped) {
    g.rotation.z = Math.PI / 2;
    g.position.y += 0.25 * s;
  }
  parent.add(g);
  return g;
}

function addSack(parent, M, x, y, z, s = 1, ry = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 10, 8), M.burlap);
  m.scale.set(0.88, 1.15, 0.78);
  m.position.set(x, y + 0.24 * s, z);
  m.rotation.y = ry;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addMilkChurn(parent, M, x, y, z) {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.09, 0.56),
    new THREE.Vector2(0.11, 0.64),
    new THREE.Vector2(0.0, 0.66),
  ];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), M.tin);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addRopeCoil(parent, M, x, y, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (let i = 0; i < 4; i++) {
    const r = (0.14 + i * 0.045) * s;
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025 * s, 6, 16), M.rope);
    t.rotation.x = Math.PI / 2;
    t.position.y = (0.025 + (i % 2) * 0.01) * s;
    g.add(t);
  }
  parent.add(g);
}

function addBollard(parent, M, x, y, z) {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.09, 0.14),
    new THREE.Vector2(0.075, 0.68),
    new THREE.Vector2(0.105, 0.78),
    new THREE.Vector2(0.075, 0.86),
    new THREE.Vector2(0, 0.88),
  ];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), M.iron);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeGarmentTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 160);
  // Subtle fabric fold shading
  const shade = (x0, x1) => {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#c8c0b4');
    g.addColorStop(0.28, '#e8e0d2');
    g.addColorStop(0.55, '#b6aea2');
    g.addColorStop(0.82, '#dfd7ca');
    g.addColorStop(1, '#aea69a');
    return g;
  };
  ctx.fillStyle = shade(14, 114);
  if (kind === 0) {
    // Shirt / shift with sleeves and uneven hem
    ctx.beginPath();
    ctx.moveTo(42, 8);
    ctx.lineTo(86, 8);
    ctx.lineTo(120, 48);
    ctx.lineTo(106, 68);
    ctx.lineTo(90, 52);
    ctx.lineTo(92, 146);
    ctx.quadraticCurveTo(64, 156, 36, 144);
    ctx.lineTo(38, 52);
    ctx.lineTo(22, 68);
    ctx.lineTo(8, 48);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 1) {
    // Pinned bedsheet with scalloped/windblown bottom
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(116, 8);
    ctx.quadraticCurveTo(122, 82, 110, 148);
    ctx.quadraticCurveTo(84, 138, 64, 152);
    ctx.quadraticCurveTo(40, 140, 16, 146);
    ctx.quadraticCurveTo(6, 78, 12, 8);
    ctx.closePath();
    ctx.fill();
  } else {
    // Apron / skirt tapering slightly with worn bottom hem
    ctx.beginPath();
    ctx.moveTo(32, 8);
    ctx.lineTo(96, 8);
    ctx.lineTo(108, 142);
    ctx.quadraticCurveTo(64, 155, 20, 144);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoftGlowTexture(r, g, b) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, `rgba(255,245,210,0.95)`);
  grad.addColorStop(0.32, `rgba(${r},${g},${b},0.72)`);
  grad.addColorStop(0.7, `rgba(${r},${Math.floor(g * 0.45)},0,0.18)`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function addBrazier(parent, M, x, y, z, lowfx) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // tripod legs
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.72, 6), M.iron);
    leg.position.set(Math.cos(a) * 0.18, 0.34, Math.sin(a) * 0.18);
    leg.rotation.z = Math.cos(a) * 0.18;
    leg.rotation.x = -Math.sin(a) * 0.18;
    g.add(leg);
  }
  // iron basket rings
  for (const [ry, rr] of [[0.52, 0.2], [0.68, 0.23], [0.84, 0.26]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.016, 6, 14), M.iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 5), M.iron);
    bar.position.set(Math.cos(a) * 0.23, 0.68, Math.sin(a) * 0.23);
    g.add(bar);
  }
  // glowing coals + soft additive fire sprite
  const coals = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), M.coals);
  coals.scale.set(1, 0.65, 1);
  coals.position.y = 0.66;
  g.add(coals);
  if (!M.brazierGlowTex) M.brazierGlowTex = makeSoftGlowTexture(255, 130, 32);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.brazierGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.78 }));
  glow.position.set(0, 0.86, 0);
  glow.scale.set(0.62, 0.68, 1);
  g.add(glow);

  const light = new THREE.PointLight(0xff7d2c, lowfx ? 2.4 : 4.2, 10, 1.8);
  light.position.set(0, 0.96, 0);
  light.castShadow = false;
  g.add(light);

  // rising embers
  const emberCount = lowfx ? 6 : 12;
  const embers = [];
  const eg = new THREE.SphereGeometry(0.018, 5, 4);
  for (let i = 0; i < emberCount; i++) {
    const e = new THREE.Mesh(eg, M.ember);
    e.userData = { t: Math.random() * 2.5, r: 0.04 + Math.random() * 0.14, a: Math.random() * 6.28, spd: 0.55 + Math.random() * 0.5 };
    g.add(e);
    embers.push(e);
  }

  parent.add(g);
  return { light, glow, x, z, embers, baseI: light.intensity, phase: Math.random() * 10 };
}

function addWashingLine(parent, M, x0, z0, x1, z1, y, rand) {
  const g = new THREE.Group();
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const segs = 12;
  const pts = [];
  const sag = 0.42 + rand() * 0.25;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(new THREE.Vector3(x0 + dx * t, y - Math.sin(t * Math.PI) * sag, z0 + dz * t));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.012, 4, false), M.rope));

  const yaw = Math.atan2(dx, dz) + Math.PI / 2;
  const cloths = [];
  const garmentTex = M.garmentTex || (M.garmentTex = [makeGarmentTexture(0), makeGarmentTexture(1), makeGarmentTexture(2)]);
  const tints = [0x9b9282, 0x7c746a, 0x5c4f45];
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const t = 0.14 + (i / (n - 1)) * 0.72;
    const p = curve.getPoint(t);
    const cw = 0.56 + rand() * 0.42;
    const ch = 0.72 + rand() * 0.52;
    const pivot = new THREE.Group();
    pivot.position.copy(p);
    pivot.rotation.y = yaw;
    const geo = new THREE.PlaneGeometry(cw, ch, 2, 3);
    geo.translate(0, -ch / 2 + 0.05, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: tints[Math.floor(rand() * tints.length)],
      map: garmentTex[i % garmentTex.length],
      alphaTest: 0.35,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    pivot.add(new THREE.Mesh(geo, mat));
    g.add(pivot);
    cloths.push({ pivot, phase: rand() * 6.28, amp: 0.08 + rand() * 0.09, spd: 1.0 + rand() * 0.7 });
  }
  parent.add(g);
  return cloths;
}

function makeHandcart(M) {
  const g = new THREE.Group();
  g.name = 'handcart';
  // deck
  addBox(g, 1.02, 0.08, 1.65, M.wood, 0, 0.52, 0);
  // side rails
  addBox(g, 0.06, 0.34, 1.65, M.woodDark, -0.48, 0.6, 0);
  addBox(g, 0.06, 0.34, 1.65, M.woodDark, 0.48, 0.6, 0);
  addBox(g, 0.96, 0.34, 0.06, M.woodDark, 0, 0.6, -0.8);
  // pushing shafts pointing forward (+z)
  addBox(g, 0.06, 0.06, 0.72, M.woodDark, -0.36, 0.64, 1.12);
  addBox(g, 0.06, 0.06, 0.72, M.woodDark, 0.36, 0.64, 1.12);
  addBox(g, 0.78, 0.05, 0.05, M.woodDark, 0, 0.66, 1.44);
  // cargo crates + burlap sack + tarp
  addCrate(g, M, -0.18, 0.6, -0.35, 0.85, 0.06);
  addCrate(g, M, 0.2, 0.6, -0.2, 0.78, -0.1);
  addCrate(g, M, -0.02, 0.95, -0.28, 0.72, 0.14);
  addSack(g, M, 0.18, 0.6, 0.42, 0.85, 0.4);
  addBox(g, 0.72, 0.12, 0.6, M.tarpaulin, -0.15, 0.6, 0.35, 0.15);

  // spoked wheels
  const wheels = [];
  for (const sx of [-0.58, 0.58]) {
    const w = new THREE.Group();
    w.position.set(sx, 0.48, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 6, 18), M.iron);
    rim.rotation.y = Math.PI / 2;
    w.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.12, 8), M.woodDark);
    hub.rotation.z = Math.PI / 2;
    w.add(hub);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 5), M.woodDark);
      sp.rotation.x = (i * Math.PI) / 6;
      w.add(sp);
    }
    g.add(w);
    wheels.push(w);
  }

  // hanging brass carriage lantern on front corner
  const lan = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.14), M.brass);
  lan.position.set(0.48, 1.05, 0.86);
  g.add(lan);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.lantern);
  bulb.position.set(0.48, 1.05, 0.92);
  g.add(bulb);
  const light = new THREE.PointLight(0xffbe70, 2.8, 7.5, 1.8);
  light.position.set(0.48, 1.1, 1.02);
  light.castShadow = false;
  g.add(light);

  return { group: g, wheels, light };
}

function makeBarge(M) {
  const g = new THREE.Group();
  g.name = 'thames-barge';
  // dark coal-barge hull
  addBox(g, 11.5, 1.15, 3.2, M.woodDark, 0, -0.35, 0);
  // coal heap
  const heap = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), M.iron);
  heap.scale.set(2.4, 0.48, 0.72);
  heap.position.set(0.6, 0.82, 0);
  g.add(heap);
  // wheelhouse / cabin
  addBox(g, 2.1, 1.35, 1.9, M.wood, -4.0, 0.78, 0);
  addBox(g, 2.3, 0.12, 2.1, M.woodDark, -4.0, 2.13, 0);
  // short funnel + red port lantern
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.4, 8), M.iron);
  st.position.set(-3.2, 2.55, 0.25);
  g.add(st);
  const nav = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M.portRed);
  nav.position.set(5.6, 1.25, -1.45);
  g.add(nav);
  const cab = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.35), M.lantern);
  cab.position.set(-3.6, 1.45, -0.96);
  cab.rotation.y = Math.PI;
  g.add(cab);
  return g;
}

function makePigeon(M) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), M.pigeon);
  body.scale.set(0.75, 0.72, 1.25);
  body.position.y = 0.08;
  g.add(body);
  const head = new THREE.Group();
  head.position.set(0, 0.125, 0.085);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 5), M.pigeonDark));
  g.add(head);
  g.userData.head = head;
  return g;
}

export function addLivedInDetails(scene, world, { lowfx = false, residentialWashing=false } = {}) {
  const rand = mulberry32(18881223);
  const M = makeMats();
  const group = new THREE.Group();
  group.name = 'lived-in';
  scene.add(group);

  // ---- cast-iron kerb bollards (hero block edges & river branch mouth)
  for (const [x, z] of [
    [-22.5, -3.72], [-12.5, -3.72], [-5.2, -3.72], [11.8, -3.72], [22.4, -3.72],
    [-23.5, 3.72], [-9.6, 3.72], [12.4, 3.72], [29.4, 3.72], [36.4, 3.72],
    [30.2, 8.2], [35.8, 8.2], [30.2, 16.0], [35.8, 16.0],
  ]) {
    addBollard(group, M, x, PAVE_Y, z);
  }

  // ---- shopfront & kerbside clutter (kept flush against walls/corners, clear of doors & featured actors)
  // Coffee & Dining Rooms east corner (clear of spawn at 10.6,-4.0 and Lizzie at 6.1,-4.15)
  addCrate(group, M, 12.15, PAVE_Y, -5.12, 0.9, 0.08);
  addMilkChurn(group, M, 11.65, PAVE_Y, -5.15);
  addMilkChurn(group, M, 11.9, PAVE_Y, -5.1);

  // Hound & Hen west side
  addBarrel(group, M, -1.25, PAVE_Y, -4.95, 0.96);
  addCrate(group, M, -0.55, PAVE_Y, -5.18, 0.78, -0.14);

  // Chandler & west terrace
  addRopeCoil(group, M, -37.6, PAVE_Y, -4.85, 1.0);
  addBarrel(group, M, -37.0, PAVE_Y, -5.05, 0.95);
  addCrate(group, M, -36.3, PAVE_Y, -5.12, 0.92, 0.22);

  // Rosie's Laundry outside edge
  addCrate(group, M, -19.8, PAVE_Y, -5.08, 0.9, 0.05);
  addSack(group, M, -19.2, PAVE_Y, -5.12, 0.95, 0.3);

  // Fishmonger & Eel and Pie House south side
  addCrate(group, M, 13.8, PAVE_Y, 5.05, 0.88, -0.06);
  addBarrel(group, M, 13.1, PAVE_Y, 4.98, 0.92);
  addSack(group, M, 17.6, PAVE_Y, 5.08, 0.9, -0.22);
  addCrate(group, M, 10.2, PAVE_Y, 5.02, 0.85, 0.12);

  // Pawnbroker / patched shopfronts east
  addBarrel(group, M, 23.2, PAVE_Y, 5.02, 0.96, false);
  addCrate(group, M, 23.9, PAVE_Y, 5.08, 0.85, 0.18);
  addCrate(group, M, 23.85, PAVE_Y + 0.37, 5.08, 0.68, -0.22);

  // Dockside apron / warehouse clutter
  addRopeCoil(group, M, 39.2, 0.02, 43.2, 1.35);
  addBarrel(group, M, 40.2, 0.02, 43.8, 1.05);
  addBarrel(group, M, 40.8, 0.02, 43.5, 1.0, true);
  addSack(group, M, 42.2, 0.02, 43.6, 1.15, 0.5);
  addSack(group, M, 42.7, 0.02, 43.4, 1.05, -0.4);
  addCrate(group, M, 43.4, 0.02, 43.8, 1.1, 0.08);

  // ---- watchman's glowing coke braziers
  const braziers = [
    addBrazier(group, M, -33.5, 0.0, 2.8, lowfx),
    addBrazier(group, M, 30.8, PAVE_Y, 6.2, lowfx),
  ];

  // ---- overhead washing lines swaying above the street & lane
  const cloths = [
    ...addWashingLine(group, M, -14.8, FRONT_N + 0.1, -14.8, FRONT_S - 0.1, 6.5, rand),
    ...addWashingLine(group, M, 23.6, FRONT_N + 0.1, 23.6, FRONT_S - 0.1, 6.7, rand),
  ];
  let washUpdate=null;
  if(residentialWashing){
    // Preserve the seeded draws of the retired installation so unrelated props stay put.
    rand();const count=4+Math.floor(rand()*3);
    for(let i=0;i<count*6;i++)rand();
    washUpdate=buildResidentialWashing(group,{lowfx});
  }else cloths.push(...addWashingLine(group,M,30.1,14.5,35.9,14.5,5.8,rand));

  // ---- passing lit handcart on the cobbles (moves slowly east -> west and loops out of fog)
  const cart = makeHandcart(M);
  cart.group.position.set(22, 0, 0.85);
  cart.group.rotation.y = -Math.PI / 2;
  group.add(cart.group);

  // ---- slow-drifting coal barge on the Thames beyond the river stairs
  const barge = makeBarge(M);
  barge.position.set(28, -1.65, 54.0);
  group.add(barge);

  // ---- pecking street pigeons
  const pigeons = [];
  const pSpots = [
    [-15.2, 3.35], [-14.85, 3.65], [-15.65, 3.2],
    [11.2, -3.15], [11.6, -2.95],
  ];
  for (const [x, z] of pSpots) {
    const p = makePigeon(M);
    const y = world.heightAt(x, z) ?? 0;
    p.position.set(x, y, z);
    p.rotation.y = rand() * Math.PI * 2;
    group.add(p);
    pigeons.push({ g: p, baseY: y, phase: rand() * 6.28, hop: 0 });
  }

  let t = 0;
  function update(dt, time, player) {
    t = time;
    // handcart rolling gently west along the cobbles (cull light when far)
    const speed = 0.72;
    cart.group.position.x -= speed * dt;
    if (cart.group.position.x < -52) cart.group.position.x = 48;
    for (const w of cart.wheels) w.rotation.x += (speed * dt) / 0.46;
    const pb = player?.body;
    const cartNear = !pb || Math.hypot(pb.x - cart.group.position.x, pb.z - cart.group.position.z) < 22;
    cart.light.visible = cartNear;
    if (cartNear) cart.light.intensity = 2.6 + Math.sin(t * 7.3) * 0.28 + Math.sin(t * 17.1) * 0.14;

    // barge drifting quietly on the Thames
    barge.position.x += 0.35 * dt;
    if (barge.position.x > 68) barge.position.x = -12;
    barge.position.y = -1.65 + Math.sin(t * 0.9) * 0.05;
    barge.rotation.z = Math.sin(t * 0.7) * 0.012;

    // braziers flickering + rising embers + distance light culling
    for (const b of braziers) {
      const pulse = 0.88 + Math.sin(t * 9.5 + b.phase) * 0.1 + Math.sin(t * 21.3 + b.phase) * 0.06;
      const near = !pb || Math.hypot(pb.x - b.x, pb.z - b.z) < 18;
      b.light.visible = near;
      if (near) b.light.intensity = b.baseI * pulse;
      if (b.glow) {
        b.glow.material.opacity = 0.68 * pulse;
        b.glow.scale.set(0.58 + pulse * 0.08, 0.62 + pulse * 0.12, 1);
      }
      for (const e of b.embers) {
        const u = e.userData;
        u.t = (u.t + dt * u.spd) % 2.4;
        const p = u.t / 2.4;
        e.position.set(Math.cos(u.a + t * 1.4) * u.r * (0.6 + p), 0.74 + p * 1.65, Math.sin(u.a + t * 1.4) * u.r * (0.6 + p));
        e.scale.setScalar(Math.max(0.01, 1 - p));
      }
    }

    washUpdate?.(t);
    // washing lines swaying in the breeze
    for (const c of cloths) {
      c.pivot.rotation.x = Math.sin(t * c.spd + c.phase) * c.amp;
    }

    // pigeons pecking & hopping lightly if player steps very close
    for (const pg of pigeons) {
      pg.g.userData.head.rotation.x = Math.max(0, Math.sin(t * 3.8 + pg.phase)) * 0.65;
      if (pb && Math.hypot(pb.x - pg.g.position.x, pb.z - pg.g.position.z) < 1.9) {
        pg.hop = Math.min(1, pg.hop + dt * 6);
      } else {
        pg.hop = Math.max(0, pg.hop - dt * 3);
      }
      pg.g.position.y = pg.baseY + Math.abs(Math.sin(t * 10 + pg.phase)) * 0.14 * pg.hop;
    }
  }

  return { group, update };
}
