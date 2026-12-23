// Lived-in interior details for The Hound & Hen pub (when the hound-hen film set is loaded):
// - Crackling hearth fire with animated flame tongues, glowing coals, rising embers & warm flicker
// - Landlord standing behind the bar with apron and gentle breathing/sway
// - Two regular patrons (one by the leaded window bench, one warming by the hearth)
// - Table candles in brass saucers, amber pint glasses & warm bar back-glow
// - Hand-lettered chalkboard tavern menu above the fireplace wall
import * as THREE from 'three';
import { makeFigure, poseFigure } from './life.js';

function makeMenuTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181a18';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#6f5534';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, c.width - 18, c.height - 18);
  ctx.fillStyle = '#e7dcc5';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('THE HOUND & HEN', 256, 72);
  ctx.strokeStyle = 'rgba(231,220,197,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 92);
  ctx.lineTo(436, 92);
  ctx.stroke();
  ctx.font = '26px Georgia, serif';
  const rows = [
    ['MILD ALE', '2d'],
    ['OLD PORTER', '2d'],
    ['STOUT', '3d'],
    ['GIN & BITTERS', '3d'],
    ['HOT MEAT PIE', '3d'],
    ['BREAD & CHEESE', '1d'],
  ];
  rows.forEach(([item, price], i) => {
    const y = 142 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillText(item, 80, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 432, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlameTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 92, 2, 32, 74, 48);
  g.addColorStop(0, 'rgba(255,248,200,0.98)');
  g.addColorStop(0.28, 'rgba(255,176,54,0.85)');
  g.addColorStop(0.65, 'rgba(230,78,12,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(32, 76, 22, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

function addCandle(parent, x, y, z, lowfx) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.052, 0.014, 12),
    new THREE.MeshStandardMaterial({ color: 0x9b7938, metalness: 0.8, roughness: 0.35 }),
  );
  saucer.position.y = 0.007;
  g.add(saucer);
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.019, 0.11, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6d7b8, roughness: 0.8 }),
  );
  wax.position.y = 0.065;
  g.add(wax);
  const flame = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: makeFlameTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  );
  flame.position.y = 0.15;
  flame.scale.set(0.055, 0.095, 1);
  g.add(flame);
  let light = null;
  if (!lowfx) {
    light = new THREE.PointLight(0xffa44a, 0.9, 3.2, 2.0);
    light.position.y = 0.22;
    light.castShadow = false;
    g.add(light);
  }
  parent.add(g);
  return { flame, light, phase: Math.random() * 10 };
}

function addHearthFire(parent, x, y, z, lowfx) {
  const g = new THREE.Group();
  g.name = 'pub-hearth-fire';
  g.position.set(x, y, z);

  // glowing ember bed inside grate
  const coals = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.18, 1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.68, 0.12) }),
  );
  coals.scale.set(0.65, 0.42, 1.35);
  coals.position.y = 0.06;
  g.add(coals);

  // soft additive flame sprites replacing geometric cones
  const flames = [];
  const fTex = makeFlameTexture();
  for (const [fx, fz, w, h] of [
    [-0.02, -0.11, 0.22, 0.34],
    [0.02, 0.01, 0.28, 0.44],
    [-0.01, 0.13, 0.2, 0.32],
    [0.0, 0.0, 0.46, 0.38],
  ]) {
    const f = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: fTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }),
    );
    f.position.set(fx, 0.06 + h * 0.45, fz);
    f.scale.set(w, h, 1);
    g.add(f);
    flames.push({ m: f, baseW: w, baseH: h, phase: Math.random() * 6.28 });
  }

  // rising chimney sparks
  const sparks = [];
  const sg = new THREE.SphereGeometry(0.012, 4, 4);
  const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.4, 0.35) });
  for (let i = 0; i < (lowfx ? 4 : 8); i++) {
    const s = new THREE.Mesh(sg, sm);
    s.userData = { t: Math.random() * 2, z: (Math.random() - 0.5) * 0.28, x: (Math.random() - 0.5) * 0.08, spd: 0.55 + Math.random() * 0.45 };
    g.add(s);
    sparks.push(s);
  }

  const light = new THREE.PointLight(0xff7824, lowfx ? 3.2 : 5.0, 9.0, 1.7);
  light.position.set(-0.35, 0.28, 0);
  light.castShadow = false;
  g.add(light);

  parent.add(g);
  return { flames, sparks, light, baseI: light.intensity };
}

export function populatePub(scene, { lowfx = false, hasPubSet = true } = {}) {
  if (!hasPubSet) return { group: null, update() {} };
  const g = new THREE.Group();
  g.name = 'pub-life';
  scene.add(g);

  // Hearth fire right inside the fireplace grate (matching hound-hen.lights.json fire_glow)
  const fire = addHearthFire(g, 4.46, 0.28, -7.125, lowfx);

  // Warm back-bar amber glow so the bottles and beer pulls sparkle nicely
  const barGlow = new THREE.PointLight(0xffb466, lowfx ? 1.8 : 2.8, 6.5, 1.8);
  barGlow.position.set(1.8, 1.75, -9.85);
  barGlow.castShadow = false;
  g.add(barGlow);

  // Chalkboard tavern menu mounted on the east wall above the fireplace mantle
  const menuMat = new THREE.MeshStandardMaterial({ map: makeMenuTexture(), roughness: 0.72, metalness: 0.02 });
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.76), menuMat);
  menu.position.set(4.52, 1.98, -7.125);
  menu.rotation.y = -Math.PI / 2;
  g.add(menu);

  // Candles in saucers on the window table & near the hearth
  const candles = [
    addCandle(g, 0.35, 0.78, -6.95, lowfx),
    addCandle(g, 4.38, 1.24, -6.72, lowfx),
  ];

  // Landlord behind the bar counter (white apron over dark waistcoat)
  const landlord = makeFigure('man', { hat: 'cap' });
  landlord.position.set(2.45, 0.04, -10.15);
  landlord.rotation.y = 0.08;
  poseFigure(landlord, 'talk');
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.56, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xcbc2b0, roughness: 0.9 }),
  );
  apron.position.set(0, 0.96, 0.215);
  landlord.add(apron);
  g.add(landlord);

  // Regular seated on the bench beneath the leaded window looking out onto Limehouse
  const regular1 = makeFigure('man', { hat: 'bowler' });
  regular1.position.set(-0.35, 0.04, -6.32);
  regular1.rotation.y = Math.PI / 2 + 0.18;
  poseFigure(regular1, 'sit');
  g.add(regular1);

  // Second regular seated near the warm bar end facing the fireplace
  const regular2 = makeFigure('woman');
  regular2.position.set(3.25, 0.04, -6.58);
  regular2.rotation.y = Math.PI / 2 + 0.35;
  poseFigure(regular2, 'sit');
  g.add(regular2);

  function update(dt, time, player) {
    // Distance culling for pub interior lights when walking far down Limehouse Street
    const pb = player?.body;
    const nearPub = !pb || Math.hypot(pb.x - 2.2, pb.z + 8.0) < 14;
    barGlow.visible = nearPub;
    fire.light.visible = nearPub;

    // Crackling hearth fire
    if (nearPub) fire.light.intensity = fire.baseI * (0.86 + Math.sin(time * 11.2) * 0.1 + Math.sin(time * 23.7) * 0.06);
    for (const fl of fire.flames) {
      const s = 0.86 + Math.sin(time * 12.5 + fl.phase) * 0.18 + Math.sin(time * 21.0 + fl.phase) * 0.08;
      fl.m.scale.set(fl.baseW * (0.94 + Math.sin(time * 9 + fl.phase) * 0.08), fl.baseH * s, 1);
      fl.m.position.y = 0.06 + fl.baseH * s * 0.45;
    }
    for (const sp of fire.sparks) {
      const u = sp.userData;
      u.t = (u.t + dt * u.spd) % 1.6;
      const p = u.t / 1.6;
      sp.position.set(u.x + Math.sin(time * 3 + u.t * 4) * 0.04, 0.22 + p * 0.65, u.z + Math.cos(time * 2.5 + u.t * 3) * 0.03);
      sp.scale.setScalar(Math.max(0.01, 1 - p));
    }

    // Flickering table candles
    for (const c of candles) {
      const f = 0.88 + Math.sin(time * 9.8 + c.phase) * 0.12;
      c.flame.scale.set(0.055 * (0.94 + f * 0.08), 0.095 * f, 1);
      if (c.light) {
        c.light.visible = nearPub;
        if (nearPub) c.light.intensity = 0.9 * f;
      }
    }

    // Gentle living idle sway for the landlord behind the bar
    landlord.rotation.y = 0.08 + Math.sin(time * 0.6) * 0.12;
    if (landlord.userData?.armR) {
      landlord.userData.armR.rotation.x = -0.55 + Math.sin(time * 1.4) * 0.08;
    }
  }

  return { group: g, update };
}
