// Lived-in interior details for The Hound & Hen pub (when the hound-hen film set is loaded):
// - Crackling hearth fire with animated flame tongues, glowing coals, rising embers & warm flicker
// - Landlord standing behind the bar with apron and gentle breathing/sway
// - Two regular patrons (one by the leaded window bench, one warming by the hearth)
// - Table candles in brass saucers, amber pint glasses & warm bar back-glow
// - Hand-lettered chalkboard tavern menu above the fireplace wall
import * as THREE from 'three';

function makeMenuTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 576;
  const ctx = c.getContext('2d');
  // Dusty slate base with chalk smudge patches
  ctx.fillStyle = '#171918';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 160; i++) {
    const sx = (i * 97) % c.width;
    const sy = (i * 53) % c.height;
    ctx.fillStyle = `rgba(215,212,204,${0.015 + (i % 5) * 0.008})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 18 + (i % 40), 10 + (i % 24), (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bevelled dark oak frame
  ctx.strokeStyle = '#4e3922';
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, c.width - 34, c.height - 34);
  ctx.strokeStyle = '#785a36';
  ctx.lineWidth = 6;
  ctx.strokeRect(34, 34, c.width - 68, c.height - 68);
  // Subtle inner chalk border
  ctx.strokeStyle = 'rgba(232,220,194,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, c.width - 112, c.height - 112);

  ctx.fillStyle = '#ece2cc';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE HOUND & HEN', 384, 124);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = '#d7c39a';
  ctx.fillText('Fine Ales, Spirits & Hot Suppers', 384, 162);
  ctx.strokeStyle = 'rgba(231,220,197,0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(116, 184);
  ctx.lineTo(652, 184);
  ctx.stroke();
  ctx.font = '36px Georgia, serif';
  const rows = [
    ['MILD ALE', '2d'],
    ['OLD PORTER', '2d'],
    ['STOUT', '3d'],
    ['GIN & BITTERS', '3d'],
    ['HOT MEAT PIE', '3d'],
    ['BREAD & CHEESE', '1d'],
  ];
  rows.forEach(([item, price], i) => {
    const y = 244 + i * 48;
    ctx.fillStyle = '#e7dcc5';
    ctx.textAlign = 'left';
    ctx.fillText(item, 114, y);
    ctx.fillStyle = '#e0c68c';
    ctx.textAlign = 'right';
    ctx.fillText(price, 654, y);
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

export function populatePub(scene, { lowfx = false, hasPubSet = true, relight = true } = {}) {
  if (!hasPubSet) return { group: null, update() {} };
  const g = new THREE.Group();
  g.name = 'pub-life';
  scene.add(g);

  // Hearth fire right inside the fireplace grate (matching hound-hen.lights.json fire_glow)
  const fire = addHearthFire(g, 4.46, 0.28, -7.125, lowfx);

  // Warm back-bar amber glow so the bottles and beer pulls sparkle nicely
  const barGlow = new THREE.PointLight(0xffb466, (lowfx ? 1.8 : 2.8)*(relight?.86:1), 6.5, 1.8);
  barGlow.position.set(1.8, 1.75, -9.85);
  barGlow.castShadow = false;
  g.add(barGlow);

  // Non-shadowing bounced gaslight; scoped to the saloon so the street retains its existing look.
  const ceilingBounce=new THREE.PointLight(0xffe6c6,lowfx?12.4:14.5,4.7,2);
  ceilingBounce.position.set(2.75,2.12,-7.55);ceilingBounce.castShadow=false;g.add(ceilingBounce);
  const backBounce=new THREE.PointLight(0xf4ddc5,lowfx?8.6:10.1,3.8,2);
  backBounce.position.set(.60,1.94,-8.56);backBounce.castShadow=false;g.add(backBounce);

  // Chalkboard tavern menu mounted on the east wall above the fireplace mantle (Nano Banana art with canvas fallback)
  const menuMat = new THREE.MeshStandardMaterial({ map: makeMenuTexture(), roughness: 0.72, metalness: 0.02 });
  new THREE.TextureLoader().load(new URL('../assets/signs/pub-menu.jpg', import.meta.url).href, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    menuMat.map = tx;
    menuMat.needsUpdate = true;
  });
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.76), menuMat);
  menu.position.set(4.52, 1.98, -7.125);
  menu.rotation.y = -Math.PI / 2;
  g.add(menu);

  // Candles in saucers on the window table & near the hearth
  const candles = [
    addCandle(g, 0.35, 0.78, -6.95, lowfx),
    addCandle(g, 4.38, 1.24, -6.72, lowfx),
  ];

  // Authentic Thames-side Victorian pub exterior (Prospect of Whitby inspired):
  // glossy black panelled timber front, gold trim rules, white Georgian mullion windows,
  // swan-neck sign lamps, iron flower boxes on the cornice, stone pediment, and tall portrait hanging sign
  const exterior = addPubExterior(g, lowfx);

  function update(dt, time, player) {
    // Distance culling for pub interior & exterior lights when walking far down Limehouse Street
    const pb = player?.body;
    const nearPub = !pb || Math.hypot(pb.x - 2.2, pb.z + 8.0) < 14;
    const nearExt = !pb || Math.hypot(pb.x - 2.2, pb.z + 4.5) < 26;
    barGlow.visible = nearPub;
    fire.light.visible = nearPub;
    const withinRoom=!pb||(pb.x>-1.2&&pb.x<5.2&&pb.z<-5.05&&pb.z>-11.1);
    ceilingBounce.visible=backBounce.visible=relight&&withinRoom;
    for (const l of exterior.lights) l.visible = nearExt;
    if (exterior.swing) {
      exterior.swing.rotation.z = Math.sin(time * 1.15) * 0.032 + Math.sin(time * 2.6) * 0.012;
    }

    // Crackling hearth fire
    if (nearPub) fire.light.intensity = fire.baseI * (relight?.66:1) * (0.86 + Math.sin(time * 11.2) * 0.1 + Math.sin(time * 23.7) * 0.06);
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

  }

  const setRelight=on=>{relight=on;barGlow.intensity=(lowfx?1.8:2.8)*(on?.86:1);};
  return { group: g, update, setRelight };
}

function makeEtchedTransomTexture(text, sub) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#3a220c');
  bg.addColorStop(0.5, '#7c4b18');
  bg.addColorStop(1, '#2d1808');
  x.fillStyle = bg;
  x.fillRect(0, 0, 512, 128);
  x.strokeStyle = 'rgba(255, 224, 150, 0.78)';
  x.lineWidth = 4;
  x.strokeRect(10, 10, 492, 108);
  x.fillStyle = '#fff0c8';
  x.font = 'bold 42px Georgia, serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, sub ? 52 : 66);
  if (sub) {
    x.fillStyle = '#f2cc84';
    x.font = 'italic 22px Georgia, serif';
    x.fillText(sub, 256, 92);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addPubExterior(parent, lowfx) {
  const ext = new THREE.Group();
  ext.name = 'hound-hen-exterior';
  const Z = -4.87;
  const texLoader = new THREE.TextureLoader();
  const signBase = new URL('../assets/signs/', import.meta.url);

  // Materials matching a historic Thames-side London pub (glossy black timber, gold rules, white Georgian glazing bars, aged stone, iron)
  const blackGloss = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.34, metalness: 0.12 });
  const blackPanel = new THREE.MeshStandardMaterial({ color: 0x191c20, roughness: 0.44, metalness: 0.08 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xcfa44e, roughness: 0.30, metalness: 0.78 });
  const whitePaint = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.48, metalness: 0.02 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.84, metalness: 0.02 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.45, metalness: 0.76 });
  const enamelShade = new THREE.MeshStandardMaterial({ color: 0x8f9499, roughness: 0.32, metalness: 0.65 });
  const glassGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.85) });
  const warmPane = new THREE.MeshStandardMaterial({ color: 0x2a180a, roughness: 0.14, metalness: 0.1, emissive: new THREE.Color(0x3a1c08), emissiveIntensity: 0.75 });
  const haloTex = makeFlameTexture();

  const box = (w, h, d, x, y, z, mat, target = ext) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    target.add(m);
    return m;
  };

  // 1. Glossy charcoal-black panelled timber lower front & recessed wainscoting (doorway clear: x = 3.22..4.42)
  box(4.46, 0.28, 0.11, 0.99, 0.26, Z + 0.04, blackGloss); // lower plinth
  box(0.84, 0.28, 0.11, 4.84, 0.26, Z + 0.04, blackGloss);
  box(4.44, 0.56, 0.08, 0.99, 0.68, Z + 0.025, blackGloss);
  // Moulded recessed timber panels beneath window & center bay
  for (const px of [-0.30, 0.45, 1.20, 2.34]) {
    box(0.62, 0.34, 0.095, px, 0.64, Z + 0.032, blackPanel);
    box(0.66, 0.02, 0.10, px, 0.82, Z + 0.035, goldTrim);
  }
  // Center bay between left window (1.42) and doorway (3.22): glossy black timber with second Georgian bow-style multi-pane window!
  box(1.62, 2.02, 0.06, 2.34, 1.88, Z + 0.015, blackGloss);
  box(1.34, 1.38, 0.04, 2.34, 1.62, Z + 0.045, warmPane); // warm tavern window glow

  // 2. White-painted multi-pane Georgian pub windows (left real window -0.48..1.38 + center pub window 1.68..3.00)
  const addGeorgianWindow = (x0, x1, y0, y1, cols, rows) => {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const wz = Z + 0.075;
    box(w + 0.12, 0.07, 0.12, cx, y0, wz, whitePaint); // sill
    box(w + 0.12, 0.07, 0.10, cx, y1, wz, whitePaint); // head
    box(0.06, h, 0.10, x0, cy, wz, whitePaint);        // left jamb
    box(0.06, h, 0.10, x1, cy, wz, whitePaint);        // right jamb
    for (let i = 1; i < cols; i++) {
      box(0.028, h - 0.06, 0.05, x0 + (w * i) / cols, cy, wz + 0.01, whitePaint);
    }
    for (let j = 1; j < rows; j++) {
      box(w - 0.06, 0.028, 0.05, cx, y0 + (h * j) / rows, wz + 0.01, whitePaint);
    }
  };
  addGeorgianWindow(-0.48, 1.38, 0.90, 2.26, 6, 4);
  addGeorgianWindow(1.68, 3.00, 0.94, 2.26, 4, 4);

  // 3. Fluted glossy black pilasters with gold necking rules framing the pub front
  for (const px of [-1.14, 1.52, 3.16, 5.14]) {
    box(0.24, 0.42, 0.16, px, 0.33, Z + 0.06, blackGloss);
    box(0.20, 2.30, 0.14, px, 1.68, Z + 0.055, blackGloss);
    box(0.04, 2.08, 0.155, px, 1.68, Z + 0.06, blackPanel);
    box(0.26, 0.16, 0.18, px, 2.84, Z + 0.07, blackGloss);
    box(0.28, 0.032, 0.19, px, 2.74, Z + 0.075, goldTrim);
  }
  // Small framed menu board on the far-left pilaster (just like Prospect of Whitby)
  box(0.28, 0.36, 0.04, -1.14, 1.48, Z + 0.13, goldTrim);
  box(0.23, 0.31, 0.045, -1.14, 1.48, Z + 0.135, whitePaint);

  // 4. Doorway architrave & glowing etched-glass SALOON BAR transom above pub door (x = 3.24..4.42)
  box(0.11, 2.66, 0.13, 3.25, 1.48, Z + 0.05, blackGloss);
  box(0.11, 2.66, 0.13, 4.43, 1.48, Z + 0.05, blackGloss);
  box(1.30, 0.09, 0.14, 3.84, 2.30, Z + 0.055, blackGloss);
  const transomMat = new THREE.MeshBasicMaterial({ map: makeEtchedTransomTexture('SALOON BAR', null) });
  const transom = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.34), transomMat);
  transom.position.set(3.84, 2.52, Z + 0.06);
  ext.add(transom);

  // 5. Iconic Prospect-of-Whitby style glossy black & gold fascia entablature ("THE HOUND & HEN")
  box(6.62, 0.88, 0.22, 2.00, 3.38, Z + 0.09, blackGloss);  // deep fascia box
  box(6.78, 0.16, 0.42, 2.00, 3.88, Z + 0.18, blackGloss);  // projecting top cornice
  box(6.66, 0.032, 0.24, 2.00, 3.76, Z + 0.19, goldTrim);   // upper gold fascia rule
  box(6.66, 0.032, 0.24, 2.00, 2.98, Z + 0.19, goldTrim);   // lower gold fascia rule
  box(6.70, 0.10, 0.28, 2.00, 2.92, Z + 0.12, blackGloss);  // lower architrave

  // Nano Banana "THE HOUND & HEN" fascia signboard recessed inside the gold rules
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.08 });
  texLoader.load(new URL('hound-hen-sign.jpg', signBase).href, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    fasciaMat.map = tx;
    fasciaMat.needsUpdate = true;
  });
  const fasciaPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.18, 0.72), fasciaMat);
  fasciaPlane.position.set(2.00, 3.37, Z + 0.205);
  ext.add(fasciaPlane);

  // 6. Three curved swan-neck enamel sign lamps shining warm cones onto "THE HOUND & HEN"
  for (const lx of [0.10, 2.00, 3.90]) {
    box(0.03, 0.22, 0.03, lx, 4.02, Z + 0.36, iron);        // vertical stem
    box(0.03, 0.03, 0.46, lx, 4.12, Z + 0.56, iron);        // forward neck
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.10, 14), enamelShade);
    shade.position.set(lx, 4.04, Z + 0.76);
    ext.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), glassGlow);
    bulb.position.set(lx, 3.97, Z + 0.76);
    ext.add(bulb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, color: 0xffcc80, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.position.set(lx, 3.94, Z + 0.77);
    halo.scale.set(0.30, 0.30, 1);
    ext.add(halo);
  }

  // 7. Wrought-iron window-box railings overflowing with warm blooms & ivy along the cornice (under the 3 upper windows!)
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e381d, roughness: 0.85 });
  const bloomMats = [
    new THREE.MeshStandardMaterial({ color: 0xe6b830, roughness: 0.75 }), // warm gold marigold
    new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.75 }), // crimson geranium
    new THREE.MeshStandardMaterial({ color: 0xe87a30, roughness: 0.75 }), // burnt orange
  ];
  for (const fx of [0.25, 2.25, 4.25]) {
    // Iron planter railing
    box(1.42, 0.22, 0.28, fx, 4.08, Z + 0.22, iron);
    for (let k = -3; k <= 3; k++) box(0.02, 0.30, 0.02, fx + k * 0.20, 4.16, Z + 0.35, iron);
    box(1.44, 0.025, 0.025, fx, 4.30, Z + 0.35, iron);
    // Lush foliage + flower clusters
    for (let i = 0; i < 11; i++) {
      const ox = (i / 10 - 0.5) * 1.24;
      const oy = 4.22 + ((i * 7) % 3) * 0.07;
      const oz = Z + 0.24 + ((i * 5) % 3) * 0.06;
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), leafMat);
      tuft.position.set(fx + ox, oy, oz);
      ext.add(tuft);
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), bloomMats[i % bloomMats.length]);
      fl.position.set(fx + ox * 0.95, oy + 0.08, oz + 0.07);
      ext.add(fl);
    }
  }

  // 8. Classical stone triangular pediment & corbels crowning the center upper sash window (y ≈ 5.85)
  box(1.36, 0.14, 0.24, 2.25, 5.72, Z + 0.08, stone);
  box(0.16, 1.56, 0.14, 1.66, 4.92, Z + 0.05, stone);
  box(0.16, 1.56, 0.14, 2.84, 4.92, Z + 0.05, stone);
  const pedShape = new THREE.Shape([new THREE.Vector2(-0.72, 0), new THREE.Vector2(0.72, 0), new THREE.Vector2(0, 0.42)]);
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.22, bevelEnabled: false });
  const pedMesh = new THREE.Mesh(pedGeo, stone);
  pedMesh.position.set(2.25, 5.79, Z - 0.02);
  ext.add(pedMesh);

  // 9. Tall portrait hanging pub sign on heavy projecting bracket at first-floor level (x = 0.95, y = 5.45)
  const bx = 0.95, by = 5.65;
  box(0.08, 0.88, 0.10, bx, by - 0.22, Z + 0.05, blackGloss); // timber wall bracket
  box(0.06, 0.07, 1.24, bx, by + 0.16, Z + 0.62, iron);       // heavy projecting arm
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.86), iron);
  brace.position.set(bx, by - 0.16, Z + 0.36);
  brace.rotation.x = -0.68;
  ext.add(brace);
  // Dedicated gooseneck lamp right over the hanging pub sign
  box(0.025, 0.025, 0.42, bx, by + 0.34, Z + 0.76, iron);
  const signBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glassGlow);
  signBulb.position.set(bx, by + 0.28, Z + 0.95);
  ext.add(signBulb);

  const swing = new THREE.Group();
  swing.position.set(bx, by + 0.14, Z + 0.82);
  for (const rz of [-0.30, 0.30]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), iron);
    rod.position.set(0, -0.08, rz);
    swing.add(rod);
  }
  // Tall portrait frame (1.28 m tall × 0.92 m wide, just like Prospect of Whitby!)
  const hangFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 0.94), blackGloss);
  hangFrame.position.set(0, -0.78, 0);
  swing.add(hangFrame);
  const hangTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.20, 0.86), goldTrim);
  hangTrim.position.set(0, -0.78, 0);
  swing.add(hangTrim);
  const hangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.05 });
  texLoader.load(new URL('hound-hen-hanging.jpg', signBase).href, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    hangMat.map = tx;
    hangMat.needsUpdate = true;
  });
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.14), hangMat);
    p.position.set(side * 0.048, -0.78, 0);
    p.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    swing.add(p);
  }
  ext.add(swing);

  // 10. Warm gaslight lights washing the fascia sign, portrait hanging sign & doorway (distance-culled)
  const lights = [];
  const fasciaLight = new THREE.PointLight(0xffc270, lowfx ? 5.0 : 8.5, 11.0, 1.45);
  fasciaLight.position.set(2.00, 3.85, Z + 1.25);
  fasciaLight.castShadow = false;
  ext.add(fasciaLight);
  lights.push(fasciaLight);

  if (!lowfx) {
    const doorLight = new THREE.PointLight(0xffae56, 5.5, 8.5, 1.55);
    doorLight.position.set(3.84, 2.35, Z + 0.95);
    doorLight.castShadow = false;
    ext.add(doorLight);
    lights.push(doorLight);
  }

  parent.add(ext);
  return { group: ext, swing, lights };
}
