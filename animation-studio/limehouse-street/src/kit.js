// Reusable mesh kit: world-UV boxes, walls with openings, sash windows,
// shopfronts, gas lamps, chimneys, roofs, barrels, crates... plus a static
// batcher that merges everything by material (few draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------- materials
export function makeMaterials(T) {
  const std = (name, set, opts = {}, tile = 1) => {
    const m = new THREE.MeshStandardMaterial({
      map: set?.map || null,
      roughnessMap: set?.roughnessMap || null,
      bumpMap: set?.bumpMap || null,
      bumpScale: opts.bump ?? 1.2,
      roughness: opts.roughness ?? 1,
      metalness: opts.metalness ?? 0,
      color: opts.color ?? 0xffffff,
      envMapIntensity: opts.env ?? 1,
      side: opts.side ?? THREE.FrontSide,
    });
    m.name = name;
    m.userData.tile = tile;
    return m;
  };
  const M = {
    brickYellow: std('brickYellow', T.brickYellow, {}, 1.8),
    brickRed: std('brickRed', T.brickRed, {}, 1.8),
    brickDark: std('brickDark', T.brickDark, {}, 1.8),
    brickStock: std('brickStock', T.brickStock, {}, 1.8),
    setts: std('setts', T.setts, { bump: 2.5, env: 1.6 }, 2),
    flags: std('flags', T.flags, { bump: 1.5, env: 1.3 }, 3),
    plasterCream: std('plasterCream', T.plasterCream, {}, 3),
    plasterGrey: std('plasterGrey', T.plasterGrey, {}, 3),
    plasterWhite: std('plasterWhite', T.plasterWhite, {}, 3),
    planksTar: std('planksTar', T.planksTar, {}, 2),
    deck: std('deck', T.deck, { bump: 2, env: 1.3 }, 2.4),
    floorboards: std('floorboards', T.floorboards, {}, 2.4),
    paintGreen: std('paintGreen', T.paintGreen, {}, 1),
    paintRed: std('paintRed', T.paintRed, {}, 1),
    paintBlue: std('paintBlue', T.paintBlue, {}, 1),
    paintCream: std('paintCream', T.paintCream, {}, 1),
    paintBlack: std('paintBlack', T.paintBlack, {}, 1),
    paintBrown: std('paintBrown', T.paintBrown, {}, 1),
    slate: std('slate', T.slate, { env: 1.4 }, 2),
    timber: std('timber', T.timber, {}, 1.5),
    stone: std('stone', T.flags, { color: 0xb8b0a0, bump: 0.6 }, 1.6),
    granite: std('granite', T.setts, { color: 0x9a9a98 }, 0.8),
    iron: std('iron', null, { color: 0x121314, roughness: 0.45, metalness: 0.85 }),
    brass: std('brass', null, { color: 0x9a7030, roughness: 0.35, metalness: 1 }),
    copper: std('copper', null, { color: 0x8a4a28, roughness: 0.4, metalness: 1 }),
    lead: std('lead', null, { color: 0x2c2e31, roughness: 0.5, metalness: 0.6 }),
    terracotta: std('terracotta', null, { color: 0x6d3420, roughness: 0.9 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x0a0d10, roughness: 0.06, metalness: 0.2, envMapIntensity: 2.2 }),
    lampGlass: new THREE.MeshStandardMaterial({ color: 0xffd8a0, emissive: 0xffa040, emissiveIntensity: 5, roughness: 0.3 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xffc070 }),
    cloth: std('cloth', null, { color: 0xe8e2d0, roughness: 1, side: THREE.DoubleSide }),
    clothGrey: std('clothGrey', null, { color: 0x8a8678, roughness: 1, side: THREE.DoubleSide }),
    velvet: std('velvet', null, { color: 0x4a0a0e, roughness: 0.85, side: THREE.DoubleSide }),
    rope: std('rope', null, { color: 0x5a4a30, roughness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: 0x0b1116, roughness: 0.08, metalness: 0.3, envMapIntensity: 1.6 }),
    oak: std('oak', T.floorboards, { color: 0x8a6a50 }, 1.2),
    mirror: new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.05, metalness: 1 }),
    stoneware: std('stoneware', null, { color: 0x9a7a50, roughness: 0.35 }),
    sack: std('sack', null, { color: 0x6e5c40, roughness: 1 }),
    wood: std('wood', T.planksTar, { color: 0xb08a68 }, 1),
    hay: std('hay', null, { color: 0x7a6436, roughness: 1 }),
  };
  M.glassDark.name = 'glassDark';
  M.lampGlass.name = 'lampGlass';
  M.water.name = 'water';
  M.mirror.name = 'mirror';
  return M;
}

// ---------------------------------------------------------------- geometry helpers
const _v = new THREE.Vector3();

/** Box from two corners with planar UVs in metres / tile (continuous across pieces). */
export function boxGeo(x0, y0, z0, x1, y1, z1, tile = 1) {
  [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];
  [y0, y1] = [Math.min(y0, y1), Math.max(y0, y1)];
  [z0, z1] = [Math.min(z0, z1), Math.max(z0, z1)];
  const P = [], N = [], U = [];
  const quad = (a, b, c, d, n, uv) => {
    for (const [p, q] of [[a, uv(a)], [b, uv(b)], [c, uv(c)], [a, uv(a)], [c, uv(c)], [d, uv(d)]]) {
      P.push(...p); N.push(...n); U.push(q[0] / tile, q[1] / tile);
    }
  };
  const uz = (p) => [p[0], p[1]], ux = (p) => [p[2], p[1]], uy = (p) => [p[0], p[2]];
  // +z
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uz);
  // -z
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], (p) => [-p[0], p[1]]);
  // +x
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], (p) => [-p[2], p[1]]);
  // -x
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], ux);
  // +y
  quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uy);
  // -y
  quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], uy);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/** Collects geometry by material in a transform stack and merges at the end. */
export class Batcher {
  constructor() {
    this.parts = new Map();
    this.stack = [new THREE.Matrix4()];
  }
  get m() { return this.stack[this.stack.length - 1]; }
  push(pos = [0, 0, 0], rotY = 0, scale = 1) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
      new THREE.Vector3(scale, scale, scale),
    );
    this.stack.push(this.m.clone().multiply(local));
  }
  pop() { this.stack.pop(); }
  add(geo, mat, local = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = local ? this.m.clone().multiply(local) : this.m;
    g.applyMatrix4(m);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }
  box(x0, y0, z0, x1, y1, z1, mat) {
    this.add(boxGeo(x0, y0, z0, x1, y1, z1, mat.userData?.tile || 1), mat);
  }
  /** Cylinder/lathe helpers (local pos) */
  cyl(x, y, z, rt, rb, h, mat, seg = 12) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    g.translate(x, y + h / 2, z);
    this.add(g, mat);
  }
  lathe(x, y, z, profile, mat, seg = 16, rotY = 0) {
    const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg);
    g.rotateY(rotY);
    g.translate(x, y, z);
    this.add(g, mat);
  }
  plane(x, y, z, w, h, mat, rotY = 0, rotX = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(rotX);
    g.rotateY(rotY);
    g.translate(x, y, z);
    this.add(g, mat);
  }
  build(root, { shadows = true } = {}) {
    const meshes = [];
    for (const [mat, list] of this.parts) {
      const g = mergeGeometries(list, false);
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.name = 'static:' + (mat.name || 'mat');
      const lit = mat.emissive && mat.emissiveIntensity > 0.5;
      mesh.castShadow = shadows && !lit && mat.transparent !== true;
      mesh.receiveShadow = shadows;
      root.add(mesh);
      meshes.push(mesh);
      for (const x of list) x.dispose();
    }
    this.parts.clear();
    return meshes;
  }
}

// ---------------------------------------------------------------- walls with openings
/**
 * Fill the rectangle [x0,x1]x[y0,y1] at depth z0..z1 minus rectangular openings.
 * openings: [{x0,x1,y0,y1}] in the same frame.
 */
export function wallWithOpenings(B, x0, x1, y0, y1, z0, z1, mat, openings = []) {
  const xs = new Set([x0, x1]);
  for (const o of openings) { xs.add(Math.max(x0, Math.min(x1, o.x0))); xs.add(Math.max(x0, Math.min(x1, o.x1))); }
  const sx = [...xs].sort((a, b) => a - b);
  for (let i = 0; i < sx.length - 1; i++) {
    const a = sx[i], b = sx[i + 1];
    if (b - a < 1e-4) continue;
    const mid = (a + b) / 2;
    const holes = openings.filter((o) => o.x0 < mid && o.x1 > mid).map((o) => [Math.max(y0, o.y0), Math.min(y1, o.y1)]).sort((p, q) => p[0] - q[0]);
    let y = y0;
    for (const [h0, h1] of holes) {
      if (h0 > y + 1e-4) B.box(a, y, z0, b, h0, z1, mat);
      y = Math.max(y, h1);
    }
    if (y1 > y + 1e-4) B.box(a, y, z0, b, y1, z1, mat);
  }
}

// ---------------------------------------------------------------- facade pieces (local frame: facade faces +z, wall face at z=0)
/** Sash window in an opening [x0,x1]x[y0,y1]; card = room card material or null; style 'sash'|'arched'|'barred'|'boarded' */
export function sashWindow(B, M, o, { frame = M.paintCream, card = null, sill = M.stone, style = 'sash', lintel = M.stone, depth = 0.3 } = {}) {
  const { x0, x1, y0, y1 } = o;
  const inset = 0.12;
  const fz = -inset;
  const w = x1 - x0, h = y1 - y0;
  // reveal lining
  B.box(x0, y0, -depth, x0 + 0.02, y1, 0, M.plasterGrey);
  B.box(x1 - 0.02, y0, -depth, x1, y1, 0, M.plasterGrey);
  // sill and lintel
  B.box(x0 - 0.08, y0 - 0.09, -0.1, x1 + 0.08, y0, 0.07, sill);
  if (lintel) B.box(x0 - 0.06, y1, -0.02, x1 + 0.06, y1 + 0.16, 0.03, lintel);
  // room card behind the glass
  if (card === 'none') { /* see-through into a real room */ }
  else if (card) B.plane((x0 + x1) / 2, (y0 + y1) / 2, -depth + 0.02, w, h, card);
  else B.box(x0, y0, -depth, x1, y1, -depth + 0.02, M.paintBlack);
  if (style === 'boarded') {
    for (let i = 0; i < 5; i++) {
      const yy = y0 + (h / 5) * i + 0.03;
      B.box(x0 - 0.05, yy, 0.0, x1 + 0.05, yy + h / 5 - 0.05, 0.04, M.wood);
    }
    return;
  }
  // glass
  B.box(x0, y0, fz - 0.01, x1, y1, fz, M.glassDark);
  // frame + glazing bars (6 over 6)
  const t = 0.05;
  B.box(x0, y0, fz, x0 + t, y1, fz + 0.06, frame);
  B.box(x1 - t, y0, fz, x1, y1, fz + 0.06, frame);
  B.box(x0, y0, fz, x1, y0 + t, fz + 0.06, frame);
  B.box(x0, y1 - t, fz, x1, y1, fz + 0.06, frame);
  B.box(x0, (y0 + y1) / 2 - 0.03, fz, x1, (y0 + y1) / 2 + 0.03, fz + 0.08, frame); // meeting rail
  const bar = 0.022;
  for (const k of [1 / 3, 2 / 3]) B.box(x0 + w * k - bar / 2, y0, fz + 0.01, x0 + w * k + bar / 2, y1, fz + 0.05, frame);
  for (const k of [0.25, 0.75]) B.box(x0, y0 + h * k - bar / 2, fz + 0.01, x1, y0 + h * k + bar / 2, fz + 0.05, frame);
  if (style === 'barred') for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.14) B.cyl(x, y0, 0.03, 0.012, 0.012, h, M.iron, 6);
  if (style === 'arched') {
    // arched head in brick voussoirs, approximated with stepped blocks
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * (i / n), a1 = Math.PI * ((i + 1) / n);
      const r = w / 2 + 0.06;
      const cx = (x0 + x1) / 2;
      const xa = cx - Math.cos(a0) * r, xb = cx - Math.cos(a1) * r;
      const ya = y1 + Math.sin(a0) * r * 0.5, yb = y1 + Math.sin(a1) * r * 0.5;
      B.box(Math.min(xa, xb), Math.min(ya, yb), -0.02, Math.max(xa, xb), Math.max(ya, yb) + 0.14, 0.04, lintel || M.stone);
    }
  }
}

/** Panelled door leaf in an opening; open = angle in radians (swings inward). */
export function doorLeaf(B, M, o, { mat = M.paintGreen, open = 0, depth = 0.3, fanlight = true } = {}) {
  const { x0, x1, y0, y1 } = o;
  const w = x1 - x0;
  const top = fanlight ? y1 - 0.45 : y1;
  // frame
  B.box(x0, y0, -0.1, x0 + 0.06, y1, -0.02, M.paintCream);
  B.box(x1 - 0.06, y0, -0.1, x1, y1, -0.02, M.paintCream);
  if (fanlight) {
    B.box(x0, top, -0.1, x1, top + 0.07, -0.02, M.paintCream);
    B.box(x0 + 0.06, top + 0.07, -0.08, x1 - 0.06, y1, -0.07, M.glassDark);
  }
  B.push([x0 + 0.06, y0, -0.12], open);
  const lw = w - 0.12, lh = top - y0;
  B.box(0, 0, -0.05, lw, lh, 0, mat);
  // raised panels
  for (const [px0, py0, px1, py1] of [[0.1, 0.12, lw / 2 - 0.05, lh * 0.42], [lw / 2 + 0.05, 0.12, lw - 0.1, lh * 0.42], [0.1, lh * 0.5, lw / 2 - 0.05, lh - 0.12], [lw / 2 + 0.05, lh * 0.5, lw - 0.1, lh - 0.12]]) {
    B.box(px0, py0, 0, px1, py1, 0.018, mat);
  }
  B.cyl(lw - 0.1, lh * 0.48, 0.04, 0.03, 0.03, 0.02, M.brass, 8);
  B.pop();
  // threshold step
  B.box(x0 - 0.1, y0 - 0.16, -depth, x1 + 0.1, y0, 0.25, M.stone);
}

/** Victorian shopfront filling [x0,x1] x [0,h] on the facade plane. */
export function shopfront(B, M, { x0, x1, h = 3.6, sign = null, paint = M.paintGreen, card = null, doorX = null, doorW = 1.0, patched = false, seed = 1 }) {
  const w = x1 - x0;
  const fasciaY0 = h - 0.65;
  // pilasters with consoles
  for (const px of [x0, x1 - 0.32]) {
    B.box(px, 0, 0, px + 0.32, h, 0.14, paint);
    B.box(px - 0.03, fasciaY0 - 0.05, 0.1, px + 0.35, h + 0.05, 0.32, paint);
  }
  // fascia board + cornice
  B.box(x0 + 0.32, fasciaY0, 0, x1 - 0.32, h, 0.2, paint);
  B.box(x0 - 0.05, h, -0.02, x1 + 0.05, h + 0.12, 0.38, M.paintBlack);
  if (sign) B.plane((x0 + x1) / 2, fasciaY0 + 0.32, 0.205, w - 0.9, 0.5, sign);
  // stallriser
  B.box(x0 + 0.32, 0, -0.02, x1 - 0.32, 0.62, 0.08, paint);
  B.box(x0 + 0.3, 0.62, -0.05, x1 - 0.3, 0.7, 0.12, M.paintBlack);
  // door bay
  const dx = doorX ?? x1 - 0.32 - doorW / 2 - 0.05;
  const d0 = dx - doorW / 2, d1 = dx + doorW / 2;
  doorLeaf(B, M, { x0: d0, x1: d1, y0: 0.02, y1: fasciaY0 - 0.02 }, { mat: paint, fanlight: true, depth: 0.3 });
  // display windows (left and right of the door)
  const panes = [[x0 + 0.32, d0 - 0.06], [d1 + 0.06, x1 - 0.32]].filter(([a, b]) => b - a > 0.3);
  const r = mulberry(seed);
  for (const [a, b] of panes) {
    // back card (goods lit by a lamp)
    if (card) B.plane((a + b) / 2, (0.7 + fasciaY0) / 2, -0.27, b - a, fasciaY0 - 0.7, card);
    B.box(a, 0.7, -0.08, b, fasciaY0, -0.07, M.glassDark);
    const n = Math.max(1, Math.round((b - a) / 0.8));
    for (let i = 0; i <= n; i++) {
      const xx = a + ((b - a) * i) / n;
      B.box(xx - 0.03, 0.7, -0.08, xx + 0.03, fasciaY0, 0.0, paint);
    }
    B.box(a, fasciaY0 - 0.42, -0.08, b, fasciaY0 - 0.36, 0.0, paint); // transom bar
    if (patched && r() < 0.7) {
      // a pane boarded up with mismatched planks and a tin patch
      const i = Math.floor(r() * n);
      const pa = a + ((b - a) * i) / n, pb = a + ((b - a) * (i + 1)) / n;
      for (let k = 0; k < 4; k++) {
        const yy = 0.75 + k * ((fasciaY0 - 0.42 - 0.75) / 4);
        B.box(pa + 0.02, yy, 0.0, pb - 0.02, yy + (fasciaY0 - 1.2) / 4 - 0.04, 0.035, k % 2 ? M.wood : M.planksTar);
      }
    }
  }
  // sun blind box and a stray bill
  B.box(x0 + 0.3, fasciaY0 - 0.1, 0.2, x1 - 0.3, fasciaY0, 0.34, M.paintBlack);
}

// ---------------------------------------------------------------- props (world or local frame)
export function gasLampPost(B, M, x, z, y = 0) {
  B.push([x, y, z]);
  B.lathe(0, 0, 0, [[0, 0], [0.16, 0], [0.16, 0.08], [0.12, 0.12], [0.1, 0.45], [0.075, 0.55], [0.055, 0.7], [0.05, 2.75], [0.07, 2.8], [0.07, 2.88], [0, 2.88]], M.iron, 12);
  B.box(-0.32, 2.62, -0.025, 0.32, 2.66, 0.025, M.iron); // ladder bar
  lanternHead(B, M, 0, 2.88, 0);
  B.pop();
}

export function lanternHead(B, M, x, y, z) {
  // tapered 4-sided lantern: base, glazed body, cap, finial
  B.lathe(x, y, z, [[0, 0], [0.1, 0], [0.13, 0.05], [0, 0.05]], M.iron, 4, Math.PI / 4);
  B.lathe(x, y + 0.05, z, [[0.13, 0], [0.19, 0.42], [0, 0.42]], M.lampGlass, 4, Math.PI / 4);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const g = new THREE.CylinderGeometry(0.012, 0.012, 0.44, 4);
    g.rotateZ(Math.atan2(0.06, 0.42) * 1);
    g.rotateY(-a + Math.PI / 2);
    g.translate(x + Math.cos(a) * 0.16, y + 0.27, z + Math.sin(a) * 0.16);
    B.add(g, M.iron);
  }
  B.lathe(x, y + 0.46, z, [[0, 0.22], [0.24, 0], [0.22, -0.02], [0, -0.02]], M.iron, 4, Math.PI / 4);
  B.lathe(x, y + 0.66, z, [[0, 0], [0.04, 0], [0.02, 0.1], [0, 0.12]], M.iron, 8);
}

export function wallBracketLamp(B, M, x, y, z, rotY) {
  B.push([x, y, z], rotY);
  B.box(-0.08, -0.3, 0, 0.08, 0.3, 0.04, M.iron);
  const g = new THREE.TorusGeometry(0.3, 0.018, 6, 12, Math.PI / 2);
  g.rotateY(Math.PI / 2);
  g.translate(0, 0, 0.32);
  B.add(g, M.iron);
  B.box(-0.02, 0.28, 0, 0.02, 0.32, 0.62, M.iron);
  lanternHead(B, M, 0, -0.32, 0.62);
  B.pop();
}

export function barrel(B, M, x, y, z, s = 1) {
  B.push([x, y, z], 0, s);
  const prof = [[0, 0], [0.27, 0], [0.31, 0.2], [0.33, 0.42], [0.31, 0.64], [0.27, 0.84], [0, 0.84]];
  B.lathe(0, 0, 0, prof, M.wood, 14);
  for (const yy of [0.08, 0.3, 0.54, 0.76]) {
    const r = yy < 0.42 ? 0.27 + (yy / 0.42) * 0.06 : 0.33 - ((yy - 0.42) / 0.42) * 0.06;
    const g = new THREE.TorusGeometry(r + 0.006, 0.012, 4, 18);
    g.rotateX(Math.PI / 2);
    g.translate(0, yy, 0);
    B.add(g, M.iron);
  }
  B.pop();
}

export function crate(B, M, x, y, z, w = 0.7, h = 0.6, d = 0.6, rotY = 0) {
  B.push([x, y, z], rotY);
  B.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, M.wood);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(sx * w / 2 - 0.03 * sx - 0.03, 0, sz * d / 2 - 0.03 * sz - 0.03, sx * w / 2 - 0.03 * sx + 0.03, h, sz * d / 2 - 0.03 * sz + 0.03, M.planksTar);
  B.box(-w / 2 - 0.01, h * 0.45, -d / 2 - 0.01, w / 2 + 0.01, h * 0.55, d / 2 + 0.01, M.planksTar);
  B.pop();
}

export function sack(B, M, x, y, z, rotY = 0) {
  B.push([x, y, z], rotY);
  B.lathe(0, 0, 0, [[0, 0], [0.22, 0.02], [0.26, 0.15], [0.22, 0.38], [0.1, 0.5], [0.04, 0.56], [0, 0.56]], M.sack, 8);
  B.pop();
}

export function bollard(B, M, x, y, z) {
  B.lathe(x, y, z, [[0, 0], [0.15, 0], [0.13, 0.5], [0.17, 0.56], [0.17, 0.62], [0.1, 0.7], [0, 0.72]], M.iron, 12);
}

// Optional recorder (the cutaway diorama reads chimney pots to place its smoke). Null = off.
export const RECORD = { chimneys: null };

export function chimney(B, M, x, y, z, { w = 1.2, d = 0.7, h = 1.6, pots = 3, mat = M.brickStock } = {}) {
  if (RECORD.chimneys) {
    for (let i = 0; i < pots; i++) RECORD.chimneys.push({ p: new THREE.Vector3(x - w / 2 + (w / pots) * (i + 0.5), y + h + 0.55, z).applyMatrix4(B.m), batcher: B });
  }
  B.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, mat);
  B.box(x - w / 2 - 0.06, y + h - 0.12, z - d / 2 - 0.06, x + w / 2 + 0.06, y + h, z + d / 2 + 0.06, M.stone);
  for (let i = 0; i < pots; i++) {
    const px = x - w / 2 + (w / pots) * (i + 0.5);
    B.lathe(px, y + h, z, [[0, 0], [0.13, 0], [0.12, 0.15], [0.1, 0.45], [0.12, 0.5], [0.12, 0.55], [0, 0.55]], M.terracotta, 8);
  }
}

/** Gabled roof along local x over [x0,x1] x [zFront, zBack] starting at y, pitch rise. */
export function gableRoof(B, M, x0, x1, zf, zb, y, rise, mat = M.slate) {
  const d = Math.abs(zb - zf);
  const zm = (zf + zb) / 2;
  const half = d / 2 + 0.25;
  const len = Math.hypot(half, rise);
  const ang = Math.atan2(rise, half);
  for (const s of [1, -1]) {
    const g = boxGeo(x0 - 0.2, -0.06, 0, x1 + 0.2, 0.06, len, mat.userData.tile);
    g.rotateX(-ang * s);
    if (s < 0) g.rotateY(Math.PI), g.translate(x0 + x1, 0, 0);
    g.translate(0, y + rise, zm);
    B.add(g, mat);
  }
  // ridge tiles
  B.box(x0 - 0.2, y + rise - 0.02, zm - 0.07, x1 + 0.2, y + rise + 0.1, zm + 0.07, M.terracotta);
  // gable infill (triangles) so the roof void is closed
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const xx of [x0, x1]) {
    const g = new THREE.ShapeGeometry(tri);
    g.rotateY(Math.PI / 2);
    g.translate(xx, y, zm);
    B.add(g, M.brickDark);
    const g2 = g.clone();
    g2.rotateY(0);
    const idx = g2.index ? g2.toNonIndexed() : g2;
    // flip normals for the other face
    const pos = idx.attributes.position;
    const arr = pos.array;
    for (let i = 0; i < arr.length; i += 9) {
      for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t; }
    }
    idx.computeVertexNormals();
    B.add(idx, M.brickDark);
  }
}

/** Hanging pub sign board on an iron bracket projecting from a wall (local frame). */
export function hangingSign(B, M, x, y, signMat, { reach = 1.1, w = 0.8, h = 1.0 } = {}) {
  B.box(x - 0.03, y, 0, x + 0.03, y + 0.06, reach + 0.1, M.iron);
  const g = new THREE.CylinderGeometry(0.015, 0.015, Math.hypot(reach * 0.7, 0.5), 5);
  g.rotateX(Math.atan2(reach * 0.7, 0.5));
  g.translate(x, y - 0.25, reach * 0.35);
  B.add(g, M.iron);
  B.box(x - 0.012, y - 0.08 - h, reach - w / 2 - 0.03, x + 0.012, y - 0.08, reach + w / 2 + 0.03, M.paintBlack);
  B.push([x, y - 0.08 - h / 2, reach], Math.PI / 2);
  B.plane(0, 0, 0.014, w, h - 0.06, signMat);
  B.plane(0, 0, -0.014, w, h - 0.06, signMat, Math.PI);
  B.pop();
}

export function mulberry(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export { _v };
