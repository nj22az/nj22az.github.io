// Builds the visible Limehouse Street slice from the plan in layout.js.
// Every building is a separable block (its own builder call, own frame),
// assembled from the reusable kit. STATUS: preview proposal, procedural art.
import * as THREE from 'three';
import {
  BUILDINGS, SPINE, ROAD, FRONT_N, FRONT_S, PAVE_Y, ROOM_Y, WALL, LANE, YARD, BRANCH, DOCK, RIVER_Z,
  ROOM_FURNITURE, PROPS_SOLID, LAMPS,
} from './layout.js';
import {
  Batcher, makeMaterials, wallWithOpenings, sashWindow, doorLeaf, shopfront, gasLampPost, wallBracketLamp,
  barrel, crate, sack, bollard, chimney, gableRoof, hangingSign, lanternHead, mulberry,
} from './kit.js';
import { makeTextures, roomCard, signboard, poster, rng } from './textures.js';

export function buildScene(scene,{bondedNight=false}={}) {
  const T = makeTextures();
  const M = makeMaterials(T);
  const B = new Batcher();
  const lights = []; // {x,y,z,intensity,color,range,kind}
  const placeholders = {}; // set id -> Batcher of procedural stand-ins, dropped when the film set loads
  const ctx0 = { placeholders };
  const rand = mulberry(1888);

  // ---- shared emissive/basic materials for cards, signs and posters
  const cards = [];
  for (let i = 0; i < 10; i++) {
    const lit = i < 6;
    const tint = i === 5 ? [0.9, 0.5, 0.45] : [1, 0.62 + (i % 3) * 0.04, 0.3];
    const m = new THREE.MeshBasicMaterial({ map: roomCard({ lit, seed: 11 + i, tint }), color: lit ? new THREE.Color(1.7, 1.6, 1.5) : new THREE.Color(0.5, 0.5, 0.55) });
    m.name = 'card' + i;
    cards.push(m);
  }
  const litCard = () => cards[Math.floor(rand() * 6)];
  const anyCard = () => (rand() < 0.3 ? litCard() : cards[6 + Math.floor(rand() * 4)]);
  const texLoader = new THREE.TextureLoader();
  const signBase = new URL('../assets/signs/', import.meta.url);
  const loadSignArt = (file, mat) => {
    texLoader.load(new URL(file, signBase).href, (tx) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 4;
      mat.map = tx;
      mat.needsUpdate = true;
    });
  };
  const signMat = (text, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ map: signboard(text, o), roughness: 0.62, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 });
    m.name = 'sign:' + text;
    const key = String(text || '').toUpperCase();
    if (key.includes('HOUND & HEN')) loadSignArt('hound-hen-sign.jpg', m);
    else if (key === 'PAWNBROKER') loadSignArt('pawnbroker-sign.jpg', m);
    return m;
  };
  const posterMats = [
    ['LIMEHOUSE', 'GRAND CONCERT', 'EVERY EVENING', 'at Eight o’clock', 'Admission 2d.'],
    ['TO LET', 'ROOMS', 'apply within', 'no dogs'],
    ['STEAM PACKET', 'GRAVESEND', 'daily from the', 'Pier Stairs'],
    ['NOTICE', 'SAILORS', 'beware of crimps', 'and boarding-house', 'runners'],
    ['THE BLACK LANTERN', 'A NEW MUSICAL', 'PLAY', 'nightly'],
    ['PUBLIC NOTICE', '£5 REWARD', 'for information', 'apply at the', 'Police Station'],
    ['SACRED CONCERT', "St Anne's", 'Limehouse', 'Sunday next'],
    ['TO LET', 'STABLING', 'for two horses', 'enquire within'],
    ['PURE TEA', '2/- per lb', 'from the', 'East India Docks'],
    ['LOST', 'a brindle dog', 'answers to', '"Gyp"'],
  ].map((lines, i) => {
    const isNano = i === 4;
    const m = new THREE.MeshStandardMaterial({ map: poster(lines, { seed: 30 + i }), roughness: 0.88, transparent: !isNano, alphaTest: isNano ? 0 : 0.5, side: THREE.DoubleSide });
    if (isNano) loadSignArt('black-lantern-poster.jpg', m);
    m.name = 'poster' + i;
    return m;
  });
  const glassLit = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.6) });
  glassLit.name = 'globeLit';
  const leadedLit = new THREE.MeshBasicMaterial({ map: T.leaded, color: new THREE.Color(1.6, 1.25, 0.95) });
  leadedLit.name = 'leadedLit';

  // ---------------------------------------------------------------- ground
  B.box(SPINE.x0, -0.3, ROAD.z0, SPINE.x1, 0, ROAD.z1, M.setts);
  // gutters + granite kerbs
  for (const [z0, z1] of [[ROAD.z0, ROAD.z0 + 0.25], [ROAD.z1 - 0.25, ROAD.z1]]) B.box(SPINE.x0, -0.33, z0, SPINE.x1, -0.025, z1, M.granite);
  B.box(SPINE.x0, -0.3, ROAD.z0 - 0.3, SPINE.x1, PAVE_Y, ROAD.z0, M.granite);
  B.box(SPINE.x0, -0.3, ROAD.z1, SPINE.x1, PAVE_Y, ROAD.z1 + 0.3, M.granite);
  // pavements (gap where the lane crosses the north pavement is still paved: dropped kerb)
  B.box(SPINE.x0, -0.3, FRONT_N, SPINE.x1, PAVE_Y, ROAD.z0 - 0.3, M.flags);
  B.box(SPINE.x0, -0.3, ROAD.z1 + 0.3, SPINE.x1, PAVE_Y, FRONT_S, M.flags);
  // lane and yard
  B.box(LANE.x0, -0.3, LANE.z0 - 0.5, LANE.x1, 0.02, LANE.z1, M.setts);
  B.box(YARD.x0, -0.3, YARD.z0, YARD.x1, 0.02, YARD.z1, M.flags);
  // branch lane to the river
  B.box(BRANCH.x0, -0.3, FRONT_S, BRANCH.x1, 0.04, BRANCH.z1 + 0.5, M.setts);
  // river (the dockside set brings its own wall, stairs and foreshore; water sits at film tide)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 170), M.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(38, -2.6, RIVER_Z + 82);
  water.receiveShadow = true;
  water.name = 'river';
  scene.add(water);

  // ---------------------------------------------------------------- spine ends and yard walls
  endWall(B, M, SPINE.x0 - 0.6, SPINE.x0, 'w');
  endWall(B, M, SPINE.x1, SPINE.x1 + 0.6, 'e');
  const yw = 3.2;
  B.box(YARD.x0 - WALL, 0, YARD.z0 - WALL, YARD.x1 + WALL, yw, YARD.z0, M.brickStock);
  B.box(YARD.x0 - WALL, 0, YARD.z0, YARD.x0, yw, YARD.z1, M.brickStock);
  B.box(YARD.x1, 0, YARD.z0, YARD.x1 + WALL, yw, YARD.z1, M.brickStock);
  for (const [a, b, c, d] of [[YARD.x0 - 0.4, YARD.z0 - 0.4, YARD.x1 + 0.4, YARD.z0 + 0.05], [YARD.x0 - 0.4, YARD.z0, YARD.x0 + 0.05, YARD.z1], [YARD.x1 - 0.05, YARD.z0, YARD.x1 + 0.4, YARD.z1]]) B.box(a, yw, b, c, yw + 0.12, d, M.stone);
  // the branch meets the dockside street (an end wall stands in if the set is missing: placeholder)
  const pbEnd = placeholder(ctx0, 'dockside');
  pbEnd.box(BRANCH.x0 - 0.5, 0, BRANCH.z1, BRANCH.x1 + 0.5, 3.2, BRANCH.z1 + 0.6, M.brickDark);

  // ---------------------------------------------------------------- buildings
  const backclothMat = new THREE.MeshStandardMaterial({ map: T.backcloth, roughness: 0.95 });
  backclothMat.name = 'backcloth';
  const smoke = [];
  const ctx = { backclothMat, B, M, T, cards, litCard, anyCard, signMat, posterMats, glassLit, leadedLit, lights, rand, scene, placeholders, smoke, recordSmoke: true };
  const upperParts = new Batcher();
  for (const b of BUILDINGS) {
    if (b.set) {
      // procedural stand-in, kept only if the imported film set fails to load
      const main = ctx.B;
      ctx.B = placeholder(ctx, b.set);
      ctx.recordSmoke = false;
      const nl = lights.length;
      buildBuilding(ctx, b);
      ctx.recordSmoke = true;
      for (const l of lights.slice(nl)) l.placeholder = b.set;
      ctx.B = main;
    } else if (b.onlyWithSet) {
      const main = ctx.B;
      ctx.B = upperParts;
      buildBuilding(ctx, b);
      ctx.B = main;
    } else buildBuilding(ctx, b);
  }
  backWindows(ctx);

  // ---------------------------------------------------------------- street furniture and props
  for (const l of LAMPS) {
    if (bondedNight && l.type==='bracket' && l.x===35.6 && l.z===14) continue;
    if (l.type === 'post') {
      const y = groundY(l.x, l.z);
      gasLampPost(B, M, l.x, l.z, y);
      lights.push({ x: l.x, y: y + 3.15, z: l.z, intensity: 7, color: 0xffb060, range: 16, kind: 'lamp' });
    } else {
      const rot = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI }[l.face];
      wallBracketLamp(B, M, l.x, 3.2, l.z, rot);
      const dx = Math.sin(rot) * 0.62, dz = Math.cos(rot) * 0.62;
      lights.push({ x: l.x + dx, y: 3.05, z: l.z + dz, intensity: 6, color: 0xffb060, range: 14, kind: 'lamp' });
    }
  }
  props(ctx);
  streetDressing(ctx);
  tradeSigns(ctx);
  endVistas(ctx);

  // far shore silhouettes, masts in the fog
  farShore(ctx);

  const root = new THREE.Group();
  root.name = 'static';
  B.build(root);
  scene.add(root);
  const stand = {};
  for (const [id, pb] of Object.entries(placeholders)) {
    const g = new THREE.Group();
    g.name = 'placeholder:' + id;
    pb.build(g);
    scene.add(g);
    stand[id] = g;
  }
  const upper = new THREE.Group();
  upper.name = 'with-sets';
  upperParts.build(upper);
  upper.visible = false;
  scene.add(upper);
  return { M, T, lights, root, placeholders: stand, withSets: upper, cards, smoke };
}

function placeholder(ctx, id) {
  return ctx.placeholders[id] || (ctx.placeholders[id] = new Batcher());
}

// Back windows of the south-side blocks, facing the dockside street.
function backWindows(ctx) {
  const { B, M, rand } = ctx;
  for (const b of BUILDINGS) {
    if (b.side !== 'S' || b.front !== FRONT_S || b.front + b.depth < DOCK.z0 - 0.1 || b.set) continue;
    for (let x = b.x0 + 1.1; x < b.x1 - 0.8; x += 2.4 + rand() * 0.6) {
      for (const y of [1.2, 4.1, 7.0]) {
        if (y + 1.6 > b.h - 0.8) continue;
        B.box(x - 0.5, y - 0.1, DOCK.z0 - 0.0, x + 0.5, y, DOCK.z0 + 0.06, M.stone);
        B.plane(x, y + 0.75, DOCK.z0 + 0.01, 0.9, 1.4, rand() < 0.35 ? ctx.litCard() : ctx.cards[6 + Math.floor(rand() * 4)]);
      }
    }
  }
}

export function groundY(x, z) {
  if (z >= FRONT_N && z <= ROAD.z0) return PAVE_Y;
  if (z >= ROAD.z1 && z <= FRONT_S) return PAVE_Y;
  return 0;
}

function endWall(B, M, x0, x1, side) {
  B.box(x0, 0, FRONT_N - 0.6, x1, 5.2, FRONT_S + 0.6, M.brickDark);
  B.box(x0 - 0.1, 5.2, FRONT_N - 0.7, x1 + 0.1, 5.4, FRONT_S + 0.7, M.stone);
  const face = side === 'w' ? x1 + 0.02 : x0 - 0.1;
  // big timber dock gates (closed)
  B.box(face, 0, -3, face + 0.08, 4.2, 3, M.paintBrown);
  for (let z = -2.9; z < 3; z += 0.5) B.box(face + 0.06, 0.1, z, face + 0.12, 4.1, z + 0.04, M.planksTar);
  B.box(face + 0.06, 0.4, -3, face + 0.14, 0.6, 3, M.iron);
  B.box(face + 0.06, 3.6, -3, face + 0.14, 3.8, 3, M.iron);
  for (const z of [-3.3, 3.3]) B.box(face - 0.2, 0, z - 0.35, face + 0.25, 5.6, z + 0.35, M.stone);
}

// ------------------------------------------------------------------ building assembly
function buildBuilding(ctx, b) {
  const { B } = ctx;
  const W = b.x1 - b.x0;
  const rot = b.side === 'N' ? 0 : Math.PI;
  const origin = b.side === 'N' ? [b.x0, 0, b.front] : [b.x1, 0, b.front];
  const toLocalX = (x) => (b.side === 'N' ? x - b.x0 : b.x1 - x);
  const base = 0;
  B.push([origin[0], base, origin[2]], rot);
  const L = { W, D: b.depth, h: b.h, doorX: b.door ? toLocalX(b.door.x) : null, doorW: b.door?.w ?? 1.1, toLocalX };
  const fn = STYLES[b.style];
  fn(ctx, b, L);
  B.pop();
}

/** Body behind the facade, carving out a visitable room on the ground floor when present. */
function body(ctx, b, L, mat, roomH = 3.2) {
  const { B, M } = ctx;
  const { W, D, h } = L;
  if (!b.room) {
    B.box(0, 0, -D, W, h, -WALL, mat);
    return;
  }
  const rd = WALL + b.room.depth;
  B.box(0, 0, -D, W, h, -rd, mat);
  B.box(0, roomH, -rd, W, h, -WALL, mat);
  B.box(0, 0, -rd, WALL, roomH, -WALL, mat);
  B.box(W - WALL, 0, -rd, W, roomH, -WALL, mat);
  // floor, ceiling
  B.box(WALL, -0.2, -rd, W - WALL, ROOM_Y, -0.0, b.style === 'laundry' ? M.flags : M.floorboards);
  B.box(WALL, roomH - 0.08, -rd, W - WALL, roomH, -WALL, M.plasterGrey);
}

function openingsGrid(L, { g, s, n, bays, w = 1.0, hh = 1.6, sill = 0.8 }) {
  const out = [];
  for (let i = 0; i < n; i++) for (const x of bays) out.push({ x0: x - w / 2, x1: x + w / 2, y0: g + i * s + sill, y1: g + i * s + sill + hh });
  return out;
}

function bayPositions(x0, x1, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(x0 + ((x1 - x0) * (i + 0.5)) / n);
  return out;
}

function stringCourses(B, M, W, ys, mat = M.stone) {
  for (const y of ys) B.box(-0.02, y, -0.02, W + 0.02, y + 0.14, 0.06, mat);
}

function cornice(B, M, W, h, mat = M.stone) {
  B.box(-0.06, h - 0.45, -0.05, W + 0.06, h - 0.3, 0.12, mat);
  B.box(-0.1, h - 0.3, -0.05, W + 0.1, h - 0.18, 0.26, mat);
}

function parapet(B, M, W, h, mat, D) {
  B.box(0, h, -0.32, W, h + 0.9, 0.0, mat);
  B.box(-0.05, h + 0.9, -0.38, W + 0.05, h + 1.02, 0.06, M.stone);
  // flat roof lead
  B.box(0, h - 0.05, -D, W, h + 0.15, -0.32, M.lead);
}

function pitchedRoof(ctx, L, { h, D, rise, chim = true, mat }) {
  const { B, M } = ctx;
  gableRoof(B, M, 0, L.W, 0.25, -D - 0.25, h, rise);
  if (chim) {
    const h1 = rise * 0.7 + 1.3, h2 = rise * 0.7 + 1.0 + ctx.rand() * 0.8;
    chimney(B, M, 0.65, h + rise * 0.3, -D / 2, { h: h1, pots: 2 + Math.floor(ctx.rand() * 3), mat: mat || M.brickStock });
    chimney(B, M, L.W - 0.65, h + rise * 0.3, -D / 2, { h: h2, pots: 2 + Math.floor(ctx.rand() * 3), mat: mat || M.brickStock });
    smokeAt(ctx, 0.65, h + rise * 0.3 + h1 + 0.6, -D / 2);
    smokeAt(ctx, L.W - 0.65, h + rise * 0.3 + h2 + 0.6, -D / 2);
  }
}

function drainpipe(B, M, x, h) {
  B.cyl(x, 0.1, 0.09, 0.045, 0.045, h - 0.4, M.iron, 8);
  B.box(x - 0.12, h - 0.45, 0.02, x + 0.12, h - 0.25, 0.2, M.iron);
}

function posterOn(ctx, x, y, i, rotJitter = 0) {
  ctx.B.plane(x, y, 0.012 + rotJitter * 0.001, 0.62, 0.93, ctx.posterMats[i % ctx.posterMats.length]);
}

const STYLES = {
  // storeys above an imported ground-floor film set (e.g. the Hound & Hen interior)
  upper(ctx, b, L) {
    const { B, M, rand } = ctx;
    const { W, D, h } = L;
    const y0 = b.base0;
    const brick = M.brickStock;
    const s = 2.9;
    const n = Math.max(1, Math.floor((h - y0 - 0.6) / s));
    const ops = openingsGrid(L, { g: y0, s, n, bays: bayPositions(0.5, W - 0.5, 3), w: 0.95, hh: 1.55, sill: 0.75 });
    wallWithOpenings(B, 0, W, y0, h, -WALL, 0, brick, ops);
    B.box(0, y0, -D, W, h, -WALL, brick);
    for (const o of ops) sashWindow(B, M, o, { card: ctx.anyCard(), frame: M.paintCream });
    B.box(-0.04, y0 - 0.02, -0.02, W + 0.04, y0 + 0.16, 0.1, M.stone);
    if (b.sign && b.id !== 'hound-hen-upper') B.plane(W / 2, y0 + 0.55, 0.012, Math.min(W - 0.6, 5.2), 0.62, ctx.signMat(b.sign, { bg: '#16120e', fg: '#d6b46a' }));
    for (const [a, c] of b.piers || []) B.box(L.toLocalX(a) < L.toLocalX(c) ? L.toLocalX(a) : L.toLocalX(c), 0, -D, Math.max(L.toLocalX(a), L.toLocalX(c)), y0, 0, brick);
    if (b.backFill) B.box(0, 0, -D, W, y0, -b.backFill, brick);
    cornice(B, M, W, h);
    drainpipe(B, M, W - 0.1, h);
    pitchedRoof(ctx, L, { h, D, rise: 2.8 + rand(), mat: brick });
  },

  // plain back premises (seen from the dockside street)
  rear(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    B.box(0, 0, -D, W, h, 0, M.brickDark);
    pitchedRoof(ctx, L, { h, D, rise: 2.2, mat: M.brickDark });
  },

  terrace(ctx, b, L) {
    const { B, M, rand } = ctx;
    const n = Math.max(1, Math.round(L.W / 5));
    const hw = L.W / n;
    const bricks = [M.brickYellow, M.brickStock, M.brickDark, M.brickRed];
    const entryX = b.entry !== undefined ? L.toLocalX(b.entry) : null;
    for (let i = 0; i < n; i++) {
      const x0 = i * hw;
      // houses were built one or two at a time: their fronts do not line up exactly
      const off = rand() * 0.13;
      B.push([0, 0, off]);
      const h = L.h + (rand() - 0.5) * 2.2;
      const hasEntry = entryX !== null && entryX > x0 + 0.8 && entryX < x0 + hw - 0.8;
      const brick = bricks[Math.floor(rand() * bricks.length)];
      const g = 3.2, s = 2.9;
      const storeys = Math.max(1, Math.floor((h - g - 0.6) / s));
      const bays = bayPositions(x0 + 0.3, x0 + hw - 0.3, 2);
      const ops = openingsGrid(L, { g, s, n: storeys, bays, w: 0.95, hh: 1.55, sill: 0.75 });
      const doorX = x0 + (i % 2 ? hw - 0.9 : 0.9);
      if (hasEntry) {
        ops.push({ x0: entryX - 0.68, x1: entryX + 0.68, y0: 0, y1: 2.5 });
      } else if (b.shops) {
        ops.push({ x0: x0 + 0.32, x1: x0 + hw - 0.32, y0: 0, y1: 2.95 });
      } else {
        ops.push({ x0: doorX - 0.5, x1: doorX + 0.5, y0: 0, y1: 2.5 });
        const wx = i % 2 ? x0 + 1.4 : x0 + hw - 1.4;
        ops.push({ x0: wx - 0.6, x1: wx + 0.6, y0: 0.8, y1: 2.5 });
      }
      wallWithOpenings(B, x0, x0 + hw, 0, h, -WALL, 0, brick, ops);
      B.box(x0, 0, -L.D, x0 + hw, h, -WALL, brick);
      for (const o of ops) {
        if (o.y0 === 0) continue;
        const r = rand();
        sashWindow(B, M, o, { card: ctx.anyCard(), style: r < 0.08 ? 'boarded' : 'sash', frame: r < 0.5 ? M.paintCream : M.paintBrown });
      }
      if (hasEntry) {
        coveredEntry(ctx, entryX, L.D);
      } else if (b.shops) {
        const paints = [M.paintGreen, M.paintRed, M.paintBlue, M.paintBrown, M.paintBlack];
        const signs = ['PAWNBROKER', 'CHEESEMONGER', 'COFFEE HOUSE', 'TOBACCONIST'];
        const ph = signs[i % signs.length];
        shopfront(B, M, { x0: x0 + 0.32, x1: x0 + hw - 0.32, h: 3.6, sign: ctx.signMat(ph, { bg: '#1b1410', fg: '#cfb06a', seed: i + 3 }), paint: paints[(i + 2) % paints.length], card: ctx.litCard(), patched: true, seed: 50 + i, doorW: 0.95 });
      } else {
        doorLeaf(B, M, { x0: doorX - 0.5, x1: doorX + 0.5, y0: 0, y1: 2.5 }, { mat: [M.paintGreen, M.paintBlack, M.paintRed, M.paintBlue][i % 4] });
        B.box(doorX - 0.62, 2.5, -0.02, doorX + 0.62, 2.62, 0.08, M.stone);
        // a whitened doorstep (scrubbed with hearthstone every morning)
        if (rand() < 0.6) B.box(doorX - 0.56, 0.0, 0.02, doorX + 0.56, 0.035, 0.27, M.plasterWhite);
      }
      stringCourses(B, M, L.W, [], M.stone);
      B.box(x0, g - 0.1, -0.02, x0 + hw, g + 0.04, 0.05, M.stone);
      if (i < n - 1) drainpipe(B, M, x0 + hw, h);
      if (rand() < 0.6 && !b.shops && !hasEntry) posterOn(ctx, x0 + hw / 2, 1.5, i + 1);
      // own roof
      B.push([x0, 0, 0]);
      gableRoof(B, M, 0, hw, 0.25, -L.D - 0.25, h, 2.6 + rand() * 1.4);
      const cz = -L.D / 2 + (rand() - 0.5), ch = 2.6 + rand() * 1.2;
      chimney(B, M, hw - 0.55, h + 0.8, cz, { h: ch, pots: 2 + Math.floor(rand() * 3), mat: brick });
      smokeAt(ctx, hw - 0.55, h + 0.8 + ch + 0.6, cz);
      B.pop();
      B.pop();
    }
  },

  tenement(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 3.3, s = 2.75, storeys = 3;
    const bays = bayPositions(0.3, W - 0.3, 3);
    const door = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 2.75 };
    const gw = [{ x0: 0.8, x1: 1.9, y0: 0.9, y1: 2.5 }, { x0: W - 1.9, x1: W - 0.8, y0: 0.9, y1: 2.5 }].filter((o) => o.x1 < door.x0 - 0.2 || o.x0 > door.x1 + 0.2);
    const ups = openingsGrid(L, { g, s, n: storeys, bays, w: 0.95, hh: 1.6, sill: 0.7 });
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, M.brickYellow, [door, ...gw, ...ups]);
    body(ctx, b, L, M.brickYellow, 3.0);
    for (const [i, o] of ups.entries()) sashWindow(B, M, o, { card: i === 4 ? 'none' : ctx.anyCard(), style: i === 7 ? 'boarded' : 'sash' });
    for (const o of gw) sashWindow(B, M, o, { card: 'none' });
    // open door: leaf swung inward
    doorLeaf(B, M, door, { mat: M.paintBrown, open: -1.25 });
    B.box(door.x0 - 0.15, door.y1, -0.02, door.x1 + 0.15, door.y1 + 0.2, 0.08, M.stone);
    stringCourses(B, M, W, [g - 0.12, g + s - 0.05]);
    cornice(B, M, W, h);
    drainpipe(B, M, W - 0.1, h);
    pitchedRoof(ctx, L, { h, D, rise: 3.0, mat: M.brickYellow });
    B.pop();
    tenementRoom(ctx, b);
    B.push(b.side === 'N' ? [b.x0, 0, b.front] : [b.x1, 0, b.front], b.side === 'N' ? 0 : Math.PI);
  },

  pub(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 3.0, s = 2.8;
    const door = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 2.35 };
    const win = { x0: 0.75, x1: 3.0, y0: 0.62, y1: 2.15 };
    const win2 = { x0: W - 1.25, x1: W - 0.5, y0: 0.62, y1: 2.15 };
    const ups = openingsGrid(L, { g, s, n: 2, bays: bayPositions(0.4, W - 0.4, 3), w: 1.0, hh: 1.55, sill: 0.7 });
    // ground storey: timber frame with plaster panels; upper storeys rendered
    wallWithOpenings(B, 0, W, 0, g, -WALL, 0, M.plasterCream, [door, win, win2]);
    wallWithOpenings(B, 0, W, g, h, -WALL, 0, M.plasterWhite, ups);
    body(ctx, b, L, M.brickStock, 3.0);
    for (const x of [0.06, 0.62, 3.1, door.x0 - 0.08, door.x1 + 0.08, W - 1.35, W - 0.06]) B.box(x - 0.08, 0, 0, x + 0.08, g, 0.07, M.timber);
    B.box(-0.05, g - 0.62, 0, W + 0.05, g - 0.42, 0.08, M.timber);
    B.box(-0.05, 0.5, 0, W + 0.05, 0.62, 0.09, M.timber);
    B.box(-0.1, g - 0.08, -0.05, W + 0.1, g + 0.12, 0.22, M.timber);
    // fascia name board
    B.plane(W / 2, g - 0.2 + 0.0, 0.225, W - 1.0, 0.26, ctx.signMat(b.sign, { bg: '#20140c', fg: '#e0c070', h: 110 }));
    // leaded windows (lit from inside)
    for (const o of [win, win2]) {
      B.plane((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, -0.15, o.x1 - o.x0, o.y1 - o.y0, ctx.leadedLit);
      B.box(o.x0 - 0.05, o.y0 - 0.08, -0.1, o.x1 + 0.05, o.y0, 0.1, M.timber);
    }
    doorLeaf(B, M, door, { mat: M.paintBrown, open: -0.35, fanlight: false });
    for (const o of ups) sashWindow(B, M, o, { card: ctx.anyCard() });
    cornice(B, M, W, h, M.plasterGrey);
    // hanging sign on bracket (artwork placeholder: lettering only)
    const sign = ctx.signMat('HOUND & HEN', { w: 512, h: 640, bg: '#1d2a20', fg: '#e8c67a', border: true });
    hangingSign(B, M, L.toLocalX(3.2), 3.6, sign, { reach: 1.25, w: 0.85, h: 1.05 });
    pitchedRoof(ctx, L, { h, D, rise: 3.2 });
    // lamp over the door
    wallBracketLamp(B, M, L.doorX + 0.95, 2.7, 0.0, 0);
    B.pop();
    pubRoom(ctx, b);
    B.push([b.x0, 0, b.front], 0);
    ctx.lights.push({ x: b.x0 + L.doorX + 0.95, y: 2.55, z: b.front + 0.62, intensity: 5, color: 0xffb060, range: 10, kind: 'lamp' });
  },

  laundry(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 3.4, s = 2.8;
    const door = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 2.6 };
    const big = { x0: 0.8, x1: door.x0 - 0.5, y0: 0.7, y1: 2.6 };
    const big2 = { x0: door.x1 + 0.5, x1: W - 0.8, y0: 0.7, y1: 2.6 };
    const ups = openingsGrid(L, { g, s, n: 1, bays: bayPositions(0.4, W - 0.4, 4), w: 1.0, hh: 1.5, sill: 0.7 });
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, M.plasterWhite, [door, big, big2, ...ups]);
    body(ctx, b, L, M.brickStock, 3.2);
    for (const o of [big, big2]) sashWindow(B, M, o, { card: 'none', frame: M.paintBlue, lintel: M.timber });
    doorLeaf(B, M, door, { mat: M.paintBlue, open: -1.4 });
    for (const o of ups) sashWindow(B, M, o, { card: ctx.anyCard(), frame: M.paintBlue });
    // fascia sign
    B.box(0.5, g - 0.7, 0, W - 0.5, g - 0.1, 0.12, M.paintBlue);
    B.plane(W / 2, g - 0.4, 0.125, W - 1.4, 0.5, ctx.signMat(b.sign, { bg: '#1a2a44', fg: '#efe6cf', italic: true }));
    // washing poles out of upper windows with hung cloths
    for (const o of ups.slice(0, 3)) {
      const x = (o.x0 + o.x1) / 2;
      B.box(x - 0.03, o.y0 + 0.1, 0, x + 0.03, o.y0 + 0.16, 1.4, M.wood);
      for (let k = 0; k < 2; k++) B.plane(x + (k - 0.5) * 0.06, o.y0 - 0.35, 0.4 + k * 0.55, 0.5, 0.8, k ? M.cloth : M.clothGrey, Math.PI / 2);
    }
    cornice(B, M, W, h, M.plasterGrey);
    pitchedRoof(ctx, L, { h, D, rise: 2.6 });
    B.pop();
    laundryRoom(ctx, b);
    B.push([b.x0, 0, b.front], 0);
  },

  shop(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 3.6, s = 2.8;
    const storeys = Math.floor((h - g - 0.5) / s);
    const ups = openingsGrid(L, { g, s, n: storeys, bays: bayPositions(0.3, W - 0.3, 2), w: 1.0, hh: 1.6, sill: 0.8 });
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, b.id === 'tea' ? M.brickRed : M.brickStock, [{ x0: 0.32, x1: W - 0.32, y0: 0, y1: 2.95 }, ...ups]);
    B.box(0, 0, -D, W, h, -WALL, M.brickStock);
    for (const o of ups) sashWindow(B, M, o, { card: ctx.anyCard() });
    const tea = b.id === 'tea';
    shopfront(B, M, {
      x0: 0, x1: W, h: 3.6, paint: tea ? M.paintRed : M.paintGreen, card: ctx.litCard(), doorX: L.doorX, doorW: L.doorW, patched: !tea, seed: tea ? 9 : 4,
      sign: ctx.signMat(b.sign, { bg: tea ? '#2c0c08' : '#10241a', fg: '#e3c27a' }),
    });
    cornice(B, M, W, h);
    pitchedRoof(ctx, L, { h, D, rise: 2.4 });
    if (!tea) {
      // ship's lantern and rope coil hanging by the chandler door
      lanternHead(B, M, L.doorX + 0.9, 2.1, 0.25);
      B.cyl(L.doorX - 0.9, 1.9, 0.18, 0.02, 0.02, 0.6, M.rope, 5);
    }
  },

  theatre(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 4.2;
    const foyer = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 3.4 };
    const side = [{ x0: 1.4, x1: 3.2, y0: 0.6, y1: 3.0 }, { x0: W - 3.2, x1: W - 1.4, y0: 0.6, y1: 3.0 }];
    const tall = bayPositions(1.2, W - 1.2, 5).map((x) => ({ x0: x - 0.7, x1: x + 0.7, y0: g + 0.8, y1: g + 4.4 }));
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, M.brickDark, [foyer, ...side, ...tall]);
    body(ctx, b, L, M.brickDark, 3.6);
    for (const o of side) sashWindow(B, M, o, { card: ctx.cards[5], frame: M.paintBlack, style: 'arched', lintel: M.stone });
    for (const o of tall) sashWindow(B, M, o, { card: ctx.litCard(), frame: M.paintBlack, style: 'arched', lintel: M.stone });
    // subtle weathered stone stringcourse at first floor and pilasters
    B.box(-0.04, g - 0.08, -0.02, W + 0.04, g + 0.14, 0.12, M.stone);
    for (const x of bayPositions(0, W, 5).map((x) => x - W / 10).concat([W])) B.box(x - 0.22, g, 0, x + 0.22, h - 1.4, 0.14, M.stone);
    // entablature + name
    B.box(-0.1, h - 1.6, -0.05, W + 0.1, h - 0.6, 0.3, M.stone);
    B.plane(W / 2, h - 1.1, 0.305, W - 2, 0.75, ctx.signMat(b.sign, { bg: '#0b0b0c', fg: '#d9b45f', h: 140 }));
    cornice(B, M, W, h + 0.2, M.stone);
    // pediment
    const ped = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(W * 0.6, 0), new THREE.Vector2(W * 0.3, 2.4)]);
    const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.4, bevelEnabled: false });
    pg.translate(W * 0.2, h + 0.1, -0.3);
    B.add(pg, M.stone);
    parapet(B, M, W, h, M.brickDark, D);
    // iron and glass canopy over the entrance
    const c0 = L.doorX - 3.2, c1 = L.doorX + 3.2;
    B.box(c0, 3.75, 0, c1, 3.85, 2.0, M.iron);
    B.box(c0 + 0.05, 3.85, 0.05, c1 - 0.05, 3.88, 1.95, ctx.M.glassDark);
    for (const x of [c0 + 0.2, L.doorX, c1 - 0.2]) {
      const gg = new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5);
      gg.rotateX(Math.atan2(1.9, 1.0));
      gg.translate(x, 4.4, 0.95);
      B.add(gg, M.iron);
    }
    // the black lantern: large iron lantern hung from the canopy front + twin brass entrance sconces
    B.push([L.doorX, 2.55, 1.6], 0, 2.0);
    lanternHead(B, M, 0, 0, 0);
    B.pop();
    B.box(L.doorX - 0.015, 3.9, 1.585, L.doorX + 0.015, 3.75, 1.615, M.iron);
    for (const sx of [L.doorX - 2.2, L.doorX + 2.2]) {
      B.push([sx, 2.25, 0.22], 0, 0.85);
      lanternHead(B, M, 0, 0, 0);
      B.pop();
    }
    for (const [i, x] of [0.85, 3.8, W - 3.8, W - 0.85].entries()) posterOn(ctx, x, 1.45, (4 + i) % 10);
    B.pop();
    foyerRoom(ctx, b, { back: M.paintRed, kiosk: true });
    B.push([b.x0, 0, b.front], 0);
    ctx.lights.push({ x: b.door.x, y: 2.55 + 0.6, z: b.front + 1.6, intensity: 10, color: 0xffa652, range: 15, kind: 'lamp' });
  },

  musichall(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 4.0;
    const doors = bayPositions(1, W - 1, 3).map((x) => ({ x0: x - 0.8, x1: x + 0.8, y0: 0, y1: 2.9 }));
    const arches = bayPositions(1, W - 1, 3).map((x) => ({ x0: x - 1.1, x1: x + 1.1, y0: g + 1.0, y1: g + 4.6 }));
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, M.brickRed, [...doors, ...arches]);
    B.box(0, 0, -D, W, h, -WALL, M.brickRed);
    for (const o of doors) doorLeaf(B, M, o, { mat: M.paintRed, fanlight: true });
    for (const o of arches) sashWindow(B, M, o, { card: ctx.litCard(), frame: M.paintCream, style: 'arched', lintel: M.stone });
    // stone dressings: quoins and band with name
    for (let y = 0; y < h; y += 0.6) for (const x of [0, W - 0.5]) B.box(x - 0.02, y, -0.02, x + (y / 0.6) % 2 * 0.15 + 0.5, y + 0.3, 0.04, M.stone);
    B.box(0.2, g - 0.1, -0.02, W - 0.2, g + 0.8, 0.12, M.stone);
    B.plane(W / 2, g + 0.35, 0.125, W - 1.4, 0.7, ctx.signMat(b.sign, { bg: '#3a0e0b', fg: '#f0d58c', h: 130 }));
    // Dutch gable silhouette
    const gw = W * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-gw / 2, 0);
    s.lineTo(gw / 2, 0);
    s.bezierCurveTo(gw / 2, 1.2, gw / 4, 1.0, gw / 4, 2.0);
    s.lineTo(gw / 6, 3.2);
    s.absarc(0, 3.2, gw / 6, 0, Math.PI, false);
    s.lineTo(-gw / 4, 2.0);
    s.bezierCurveTo(-gw / 4, 1.0, -gw / 2, 1.2, -gw / 2, 0);
    const eg = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: false, curveSegments: 10 });
    eg.translate(W / 2, h, -0.4);
    B.add(eg, M.brickRed);
    B.add(new THREE.CircleGeometry(0.7, 20).translate(W / 2, h + 1.6, 0.06), ctx.cards[0]);
    parapet(B, M, W, h, M.brickRed, D);
    // canopy with gas globes
    B.box(0.6, 3.2, 0, W - 0.6, 3.32, 1.7, M.iron);
    for (let x = 1.0; x < W - 0.6; x += 1.4) B.lathe(x, 3.0, 1.55, [[0, 0], [0.1, 0.05], [0.11, 0.12], [0.08, 0.2], [0, 0.22]], ctx.glassLit, 10);
    for (let i = 0; i < 4; i++) posterOn(ctx, 0.9 + i * (W - 1.8) / 3, 1.5, i);
    ctx.lights.push({ x: (b.x0 + b.x1) / 2, y: 3.0, z: b.front - 1.4, intensity: 6, color: 0xffb070, range: 12, kind: 'lamp' });
  },

  cabaret(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const g = 3.8, s = 3.0;
    const door = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 3.0 };
    const gw = [{ x0: 0.9, x1: 3.6, y0: 0.8, y1: 2.8 }, { x0: W - 3.6, x1: W - 0.9, y0: 0.8, y1: 2.8 }];
    const ups = openingsGrid(L, { g, s, n: 2, bays: bayPositions(0.5, W - 0.5, 4), w: 1.1, hh: 1.9, sill: 0.6 });
    wallWithOpenings(B, 0, W, 0, g, -WALL, 0, M.paintBlack, [door, ...gw]);
    wallWithOpenings(B, 0, W, g, h, -WALL, 0, M.plasterGrey, ups);
    body(ctx, b, L, M.brickDark, 3.4);
    for (const o of gw) sashWindow(B, M, o, { card: ctx.cards[5], frame: M.paintBlack, lintel: null });
    for (const o of ups) sashWindow(B, M, o, { card: ctx.rand() < 0.5 ? ctx.cards[5] : ctx.anyCard(), frame: M.paintBlack, style: 'arched', lintel: M.plasterCream });
    // lacquered ground floor with gilt beads
    for (const y of [0.7, g - 0.2]) B.box(-0.02, y, 0, W + 0.02, y + 0.06, 0.05, M.brass);
    B.box(0.3, g - 0.9, 0, W - 0.3, g - 0.25, 0.14, M.paintBlack);
    B.plane(W / 2, g - 0.57, 0.145, W * 0.55, 0.55, ctx.signMat(b.sign, { bg: '#050605', fg: '#d6b05a', h: 120, italic: true }));
    // canopy with a row of small glowing globes
    const c0 = door.x0 - 1.4, c1 = door.x1 + 1.4;
    B.box(c0, 3.05, 0, c1, 3.15, 1.6, M.iron);
    for (let x = c0 + 0.2; x < c1; x += 0.45) B.lathe(x, 2.92, 1.5, [[0, 0], [0.06, 0.03], [0.065, 0.08], [0, 0.13]], ctx.glassLit, 8);
    cornice(B, M, W, h, M.plasterCream);
    parapet(B, M, W, h, M.brickDark, D);
    B.pop();
    foyerRoom(ctx, b, { back: M.velvet, kiosk: false, red: true });
    B.push([b.x1, 0, b.front], Math.PI);
    ctx.lights.push({ x: b.door.x, y: 2.9, z: b.front - 1.3, intensity: 6, color: 0xff9050, range: 10, kind: 'lamp' });
  },

  warehouse(ctx, b, L) {
    const { B, M, rand } = ctx;
    const { W, D, h } = L;
    const mat = rand() < 0.5 ? M.brickDark : M.brickRed;
    const s = 3.0, g = 0.6;
    const storeys = Math.floor((h - 1.5) / s);
    const cx = W / 2;
    const loads = [];
    for (let i = 0; i < storeys; i++) loads.push({ x0: cx - 0.9, x1: cx + 0.9, y0: g + i * s + (i ? 0.3 : 0), y1: g + i * s + 2.5 });
    const bays = bayPositions(0.4, W - 0.4, Math.max(2, Math.round(W / 2.6))).filter((x) => Math.abs(x - cx) > 1.6);
    const wins = openingsGrid(L, { g: 0, s, n: storeys, bays, w: 0.85, hh: 1.25, sill: 1.3 });
    wallWithOpenings(B, 0, W, 0, h, -WALL, 0, mat, [...loads, ...wins]);
    B.box(0, 0, -D, W, h, -WALL, mat);
    for (const [i, o] of loads.entries()) {
      // timber loading doors, a couple open onto the dark
      const open = i % 2 === 1;
      B.box(o.x0, o.y0, -WALL, o.x1, o.y1, -WALL + 0.02, M.paintBlack);
      if (open) {
        B.push([o.x0, o.y0, 0], -1.4);
        B.box(0, 0, 0, 0.9, o.y1 - o.y0, 0.06, M.paintBrown);
        B.pop();
        B.push([o.x1, o.y0, 0], 1.4 + Math.PI);
        B.box(0, 0, -0.06, 0.9, o.y1 - o.y0, 0, M.paintBrown);
        B.pop();
      } else {
        B.box(o.x0, o.y0, -0.18, o.x1, o.y1, -0.12, M.paintBrown);
        for (let x = o.x0 + 0.05; x < o.x1; x += 0.3) B.box(x, o.y0, -0.12, x + 0.05, o.y1, -0.09, M.planksTar);
      }
      B.box(o.x0 - 0.1, o.y1, -0.05, o.x1 + 0.1, o.y1 + 0.25, 0.05, M.stone);
    }
    for (const o of wins) sashWindow(B, M, o, { card: rand() < 0.15 ? ctx.litCard() : ctx.cards[6 + Math.floor(rand() * 4)], style: 'barred', frame: M.paintBlack, lintel: M.brickDark });
    // hoist beam with pulley and rope
    B.box(cx - 0.12, h - 1.0, -0.4, cx + 0.12, h - 0.75, 1.5, M.timber);
    B.cyl(cx, h - 1.25, 1.3, 0.16, 0.16, 0.08, M.iron, 12);
    B.cyl(cx + 0.15, 3.2, 1.3, 0.02, 0.02, h - 4.45, M.rope, 5);
    // painted lettering band (placeholder names)
    const names = { 'warehouse-nw': 'BONDED WAREHOUSE', 'warehouse-ne': 'GRANARY', 'warehouse-sw': 'TEA WAREHOUSE', 'warehouse-se': 'RIVERSIDE STORES' };
    B.plane(W / 2, h - 2.3, 0.01, Math.min(W - 1, 9), 0.9, ctx.signMat(names[b.id] || 'WAREHOUSE', { bg: '#2a1712', fg: '#cbbf9f', border: false, wear: 1 }));
    // stepped parapet gable
    parapet(B, M, W, h, mat, D);
    B.box(cx - 2.2, h + 0.9, -0.32, cx + 2.2, h + 1.8, 0, mat);
    B.box(cx - 1.1, h + 1.8, -0.32, cx + 1.1, h + 2.6, 0, mat);
    B.box(cx - 2.3, h + 1.8, -0.38, cx + 2.3, h + 1.9, 0.06, M.stone);
    B.box(cx - 1.2, h + 2.6, -0.38, cx + 1.2, h + 2.7, 0.06, M.stone);
    // ground-level plinth and a few crates
    B.box(-0.02, 0, -0.02, W + 0.02, 0.6, 0.05, M.granite);
  },

  shed(ctx, b, L) {
    const { B, M } = ctx;
    const { W, D, h } = L;
    const bay = { x0: L.doorX - L.doorW / 2, x1: L.doorX + L.doorW / 2, y0: 0, y1: 3.3 };
    const w1 = { x0: 1.0, x1: 2.2, y0: 1.2, y1: 2.3 };
    wallWithOpenings(B, 0, W, 0, 4.2, -WALL, 0, M.planksTar, [bay, w1]);
    body(ctx, b, L, M.planksTar, 3.6);
    sashWindow(B, M, w1, { card: ctx.litCard(), frame: M.paintBlack, lintel: M.timber });
    // big sliding door pushed aside
    B.box(bay.x1 + 0.05, 0, 0.05, bay.x1 + 2.0, 3.4, 0.15, M.paintBrown);
    B.box(bay.x0 - 0.2, 3.4, 0.0, bay.x1 + 2.2, 3.55, 0.2, M.iron);
    gableRoof(B, M, 0, W, 0.4, -D - 0.25, 4.2, 2.2);
    B.plane(W / 2, 3.85, 0.01, 4.5, 0.6, ctx.signMat(b.sign, { bg: '#151515', fg: '#d8d0b8', border: false }));
    B.pop();
    shedRoom(ctx, b);
    B.push([b.x0, 0, b.front], 0);
  },
};

// ------------------------------------------------------------------ rooms (built in world coordinates)
function roomBox(b) {
  const zFront = b.front;
  const s = b.side === 'N' ? -1 : 1;
  const z0 = zFront + s * WALL, z1 = zFront + s * (WALL + b.room.depth);
  return { x0: b.x0 + WALL, x1: b.x1 - WALL, z0: Math.min(z0, z1), z1: Math.max(z0, z1), back: z1, s };
}

function lineWalls(ctx, b, H, lower, upper, dado = 1.0) {
  const { B } = ctx;
  const r = roomBox(b);
  const y0 = ROOM_Y;
  const t = 0.02;
  // back wall + sides, dado below and plaster above
  const faces = [
    [r.x0, r.back - r.s * t, r.x1, r.back],
    [r.x0, r.z0, r.x0 + t, r.z1],
    [r.x1 - t, r.z0, r.x1, r.z1],
  ];
  for (const [a, c, d, e] of faces) {
    B.box(a, y0, c, d, y0 + dado, e, lower);
    B.box(a, y0 + dado, c, d, H, e, upper);
  }
  return { r, y0 };
}

function pubRoom(ctx, b) {
  const { B, M } = ctx;
  const { r, y0 } = lineWalls(ctx, b, 3.0, M.oak, M.plasterCream, 0.95);
  // beams
  for (let x = r.x0 + 0.7; x < r.x1; x += 1.3) B.box(x - 0.1, 2.72, r.z0, x + 0.1, 2.95, r.z1, M.timber);
  const F = Object.fromEntries(ROOM_FURNITURE['hound-hen'].map((f) => [f.tag, f]));
  // bar counter with brass foot rail
  const bar = F.bar;
  B.box(bar.x0, y0, bar.z0, bar.x1, y0 + 1.0, bar.z1, M.oak);
  B.box(bar.x0 - 0.08, y0 + 1.0, bar.z0 - 0.06, bar.x1 + 0.08, y0 + 1.07, bar.z1 + 0.08, M.paintBrown);
  B.box(bar.x0, y0 + 0.16, bar.z1 + 0.14, bar.x1, y0 + 0.2, bar.z1 + 0.18, M.brass);
  // beer engine: Blender prop (assets/props/beer_engine.glb)
  // back counter, mirror, shelves of stoneware
  const bc = F['back-counter'];
  B.box(bc.x0, y0, bc.z0, bc.x1, y0 + 1.0, bc.z1, M.oak);
  B.box(bc.x0 + 0.1, y0 + 1.05, r.back - r.s * 0.04, bc.x1 - 0.1, y0 + 2.4, r.back - r.s * 0.02, M.mirror);
  for (const sy of [1.4, 1.85]) {
    B.box(bc.x0, y0 + sy, bc.z0, bc.x1, y0 + sy + 0.03, bc.z1, M.oak);
    for (let x = bc.x0 + 0.2; x < bc.x1 - 0.1; x += 0.28) {
      const k = Math.floor(x * 7) % 3;
      B.lathe(x, y0 + sy + 0.03, (bc.z0 + bc.z1) / 2, k === 0 ? [[0, 0], [0.05, 0], [0.07, 0.03], [0.08, 0.12], [0.07, 0.2], [0.045, 0.23], [0, 0.23]] : k === 1 ? [[0, 0], [0.045, 0], [0.05, 0.12], [0, 0.12]] : [[0, 0], [0.035, 0], [0.035, 0.16], [0.018, 0.21], [0.015, 0.27], [0, 0.27]], k === 1 ? M.paintBrown : M.stoneware, 10);
    }
  }
  // stools
  for (let x = bar.x0 + 0.5; x < bar.x1; x += 0.9) B.lathe(x, y0, bar.z1 + 0.65, [[0, 0], [0.18, 0], [0.18, 0.03], [0.03, 0.06], [0.03, 0.7], [0.17, 0.72], [0.17, 0.76], [0, 0.76]], M.iron, 10);
  // snug partition and a table by the window
  const sn = F.snug;
  B.box(sn.x0, y0, sn.z0, sn.x1, y0 + 2.0, sn.z1, M.oak);
  B.lathe(r.x0 + 1.4, y0, r.z1 - 0.9, [[0, 0], [0.25, 0], [0.25, 0.03], [0.04, 0.09], [0.04, 0.7], [0.36, 0.7], [0.36, 0.74], [0, 0.74]], M.iron, 14);
  // gas globes
  for (const [x, z] of [[(bar.x0 + bar.x1) / 2, (bar.z0 + bar.z1) / 2], [r.x0 + 1.2, r.z1 - 1.0]]) {
    B.cyl(x, 2.6, z, 0.012, 0.012, 0.35, M.brass, 5);
    B.lathe(x, 2.35, z, [[0, 0], [0.09, 0.03], [0.11, 0.12], [0.08, 0.22], [0, 0.24]], ctx.glassLit, 12);
    ctx.lights.push({ x, y: 2.4, z, intensity: 5, color: 0xffa050, range: 8, kind: 'room' });
  }
}

function laundryRoom(ctx, b) {
  const { B, M } = ctx;
  const { r, y0 } = lineWalls(ctx, b, 3.2, M.plasterGrey, M.plasterWhite, 1.1);
  const F = Object.fromEntries(ROOM_FURNITURE.laundry.map((f) => [f.tag, f]));
  // copper and mangle are Blender props (assets/props/laundry_copper.glb, mangle.glb) placed by props.js
  // folding table with linen stacks
  const t = F.table;
  B.box(t.x0, y0 + 0.82, t.z0, t.x1, y0 + 0.88, t.z1, M.wood);
  for (const [x, z] of [[t.x0 + 0.05, t.z0 + 0.05], [t.x1 - 0.1, t.z0 + 0.05], [t.x0 + 0.05, t.z1 - 0.1], [t.x1 - 0.1, t.z1 - 0.1]]) B.box(x, y0, z, x + 0.05, y0 + 0.82, z + 0.05, M.wood);
  for (let i = 0; i < 4; i++) B.box(t.x0 + 0.15 + i * 0.45, y0 + 0.88, t.z0 + 0.15, t.x0 + 0.5 + i * 0.45, y0 + 0.88 + 0.08 + (i % 2) * 0.08, t.z1 - 0.15, i % 2 ? M.cloth : M.clothGrey);
  // drying lines across the room with hung sheets
  for (let k = 0; k < 3; k++) {
    const z = r.z1 - 1.3 - k * 1.4;
    B.box(r.x0, 2.6, z - 0.006, r.x1, 2.612, z + 0.006, M.rope);
    for (let x = r.x0 + 0.6; x < r.x1 - 0.6; x += 1.3 + (k % 2) * 0.3) B.plane(x, 2.1, z, 0.9 + ((x * 3) % 0.4), 1.0, (x + k) % 2 > 1 ? M.cloth : M.clothGrey);
  }
  // wash tubs
  for (const x of [r.x0 + 2.4, r.x0 + 3.2]) B.lathe(x, y0, r.back - r.s * 0.6, [[0, 0], [0.3, 0], [0.36, 0.45], [0.34, 0.45], [0.28, 0.04], [0, 0.04]], M.wood, 16);
  ctx.lights.push({ x: (r.x0 + r.x1) / 2, y: 2.7, z: (r.z0 + r.z1) / 2, intensity: 5, color: 0xffb070, range: 9, kind: 'room' });
  B.lathe((r.x0 + r.x1) / 2, 2.55, (r.z0 + r.z1) / 2, [[0, 0], [0.08, 0.03], [0.1, 0.12], [0.07, 0.2], [0, 0.22]], ctx.glassLit, 12);
}

function tenementRoom(ctx, b) {
  const { B, M } = ctx;
  const { r, y0 } = lineWalls(ctx, b, 3.0, M.paintRed, M.plasterCream, 1.0);
  const F = Object.fromEntries(ROOM_FURNITURE.tenement.map((f) => [f.tag, f]));
  // fireplace with mantel on the back wall
  const hrt = F.hearth;
  B.box(hrt.x0, y0, hrt.z0, hrt.x1, y0 + 1.3, hrt.z1, M.plasterCream);
  B.box(hrt.x0 + 0.6, y0, hrt.z1 - 0.01, hrt.x1 - 0.6, y0 + 0.85, hrt.z1 + 0.005, M.paintBlack);
  B.box(hrt.x0 - 0.1, y0 + 1.3, hrt.z0, hrt.x1 + 0.1, y0 + 1.38, hrt.z1 + 0.12, M.paintBrown);
  B.cyl((hrt.x0 + hrt.x1) / 2, y0 + 1.38, (hrt.z0 + hrt.z1) / 2, 0.02, 0.03, 0.18, M.brass, 8);
  B.lathe((hrt.x0 + hrt.x1) / 2, y0 + 1.56, (hrt.z0 + hrt.z1) / 2, [[0, 0], [0.012, 0], [0.012, 0.05], [0, 0.05]], ctx.glassLit, 6);
  // kettle on the hob
  B.lathe(hrt.x0 + 0.95, y0 + 0.4, hrt.z1 + 0.15, [[0, 0], [0.12, 0], [0.14, 0.08], [0.12, 0.17], [0.04, 0.2], [0, 0.22]], M.iron, 12);
  // table with two cups and a chair
  const t = F.table;
  B.box(t.x0, y0 + 0.72, t.z0, t.x1, y0 + 0.76, t.z1, M.paintCream);
  for (const [x, z] of [[t.x0, t.z0], [t.x1 - 0.05, t.z0], [t.x0, t.z1 - 0.05], [t.x1 - 0.05, t.z1 - 0.05]]) B.box(x, y0, z, x + 0.05, y0 + 0.72, z + 0.05, M.paintCream);
  for (const dx of [0.3, 0.65]) B.lathe(t.x0 + dx, y0 + 0.76, (t.z0 + t.z1) / 2, [[0, 0], [0.035, 0], [0.045, 0.06], [0, 0.06]], M.paintCream, 10);
  B.box(t.x0 - 0.5, y0 + 0.43, t.z0 + 0.05, t.x0 - 0.1, y0 + 0.47, t.z1 - 0.05, M.paintBrown);
  // hall floor runner
  B.box(b.door.x - 0.4, y0 + 0.005, r.z0 + 0.2, b.door.x + 0.4, y0 + 0.012, r.z1 - 0.8, M.velvet);
  ctx.lights.push({ x: (hrt.x0 + hrt.x1) / 2, y: y0 + 1.7, z: hrt.z1 + 0.6, intensity: 3.2, color: 0xff9a40, range: 7, kind: 'room' });
}

function foyerRoom(ctx, b, { back, kiosk, red }) {
  const { B, M } = ctx;
  const { r, y0 } = lineWalls(ctx, b, 3.6, M.paintBlack, red ? M.velvet : M.plasterCream, 1.1);
  // double doors at the back (closed): the hall itself is not built
  const cx = b.door.x;
  B.box(cx - 1.0, y0, r.back - r.s * 0.06, cx + 1.0, y0 + 2.6, r.back - r.s * 0.03, back);
  B.box(cx - 0.02, y0, r.back - r.s * 0.08, cx + 0.02, y0 + 2.6, r.back - r.s * 0.05, M.brass);
  // mirrors / posters on the side walls
  for (const x of [r.x0 + 0.03, r.x1 - 0.03]) {
    B.push([x, 0, (r.z0 + r.z1) / 2], x < cx ? Math.PI / 2 : -Math.PI / 2);
    B.plane(0, 1.6, 0.005, 0.62, 0.93, ctx.posterMats[4]);
    B.plane(1.1, 1.6, 0.005, 0.62, 0.93, ctx.posterMats[0]);
    B.pop();
  }
  if (kiosk) {
    const kx = r.x0 + 1.2;
    B.box(kx - 0.7, y0, r.back - r.s * 1.0, kx + 0.7, y0 + 1.1, r.back - r.s * 0.05, M.paintRed);
    B.box(kx - 0.7, y0 + 1.1, r.back - r.s * 1.0, kx + 0.7, y0 + 2.3, r.back - r.s * 0.98, M.glassDark);
  }
  B.box(r.x0, y0 + 0.002, r.z0, r.x1, y0 + 0.01, r.z1, red ? M.velvet : M.paintRed);
  ctx.lights.push({ x: cx, y: 3.0, z: (r.z0 + r.z1) / 2, intensity: 4, color: red ? 0xff6040 : 0xffa050, range: 7, kind: 'room' });
  B.lathe(cx, 3.05, (r.z0 + r.z1) / 2, [[0, 0], [0.12, 0.03], [0.14, 0.12], [0.1, 0.22], [0, 0.24]], ctx.glassLit, 12);
}

function shedRoom(ctx, b) {
  const { B, M } = ctx;
  const { r, y0 } = lineWalls(ctx, b, 3.6, M.planksTar, M.planksTar, 1.0);
  for (let i = 0; i < 7; i++) sack(B, M, r.x0 + 0.6 + (i % 4) * 0.55, y0, r.z0 + 0.5 + Math.floor(i / 4) * 0.5, i);
  for (let i = 0; i < 3; i++) barrel(B, M, r.x1 - 0.6 - i * 0.7, y0, r.z0 + 0.6);
  crate(B, M, r.x1 - 0.8, y0, r.z1 - 1.6, 0.9, 0.7, 0.8, 0.2);
  crate(B, M, r.x1 - 0.8, y0 + 0.7, r.z1 - 1.6, 0.7, 0.5, 0.6, -0.3);
  ctx.lights.push({ x: (r.x0 + r.x1) / 2, y: 2.9, z: (r.z0 + r.z1) / 2, intensity: 9, color: 0xffa860, range: 10, kind: 'room' });
  ctx.lights.push({ x: 47.2, y: 2.2, z: 28.4, intensity: 5, color: 0xffb070, range: 6, kind: 'room' });
  lanternHead(B, M, 47.2, 1.95, 28.0);
  B.cyl((r.x0 + r.x1) / 2, 3.0, (r.z0 + r.z1) / 2, 0.01, 0.01, 0.6, M.iron, 4);
  lanternHead(B, M, (r.x0 + r.x1) / 2, 2.55, (r.z0 + r.z1) / 2);
}

// ------------------------------------------------------------------ props
function props(ctx) {
  const { B, M, rand } = ctx;
  const P = Object.fromEntries(PROPS_SOLID.map((p) => [p.tag, p]));
  // rehearsal stage in the yard
  const st = P.stage;
  const sx0 = st.x - st.hx, sx1 = st.x + st.hx, sz0 = st.z - st.hz, sz1 = st.z + st.hz;
  B.box(sx0, 0, sz0, sx1, 0.55, sz1, M.deck);
  B.box(sx0, 0, sz1 - 0.02, sx1, 0.5, sz1 + 0.02, M.paintBlack);
  for (let x = sx0 + 0.3; x < sx1; x += 0.6) {
    B.box(x - 0.1, 0.55, sz1 - 0.2, x + 0.1, 0.68, sz1 - 0.05, M.iron);
    B.box(x - 0.08, 0.6, sz1 - 0.1, x + 0.08, 0.66, sz1 - 0.06, ctx.glassLit);
  }
  // backcloth flat on battens
  B.box(sx0 + 0.2, 0.55, sz0 + 0.05, sx1 - 0.2, 3.4, sz0 + 0.1, M.clothGrey);
  B.plane(st.x, 1.975, sz0 + 0.105, sx1 - sx0 - 0.4, 2.85, ctx.backclothMat);
  for (const x of [sx0 + 0.2, sx1 - 0.3]) B.box(x, 0.55, sz0 + 0.1, x + 0.1, 3.5, sz0 + 0.2, M.timber);
  ctx.lights.push({ x: st.x, y: 1.0, z: sz1 + 0.6, intensity: 3, color: 0xffb070, range: 7, kind: 'room' });
  // lit and dark windows on the backs of the hero-block buildings, overlooking the yard
  for (let x = YARD.x0 + 1.2; x < YARD.x1 - 0.5; x += 2.3) {
    if (x > LANE.x0 - 0.6 && x < LANE.x1 + 0.6) continue;
    for (const y of [4.3, 7.0]) {
      B.box(x - 0.5, y - 0.1, YARD.z1 - 0.06, x + 0.5, y, YARD.z1 + 0.0, M.stone);
      B.plane(x, y + 0.75, YARD.z1 - 0.01, 0.9, 1.4, rand() < 0.45 ? ctx.litCard() : ctx.cards[6 + Math.floor(rand() * 4)], Math.PI);
    }
  }
  // washing line across the yard
  B.box(YARD.x0 + 0.3, 2.5, -18.5, -7.5, 2.51, -18.49, M.rope);
  for (let x = YARD.x0 + 1.2; x < -8.2; x += 1.4 + rand() * 0.6) B.plane(x, 2.15, -18.5, 0.5 + rand() * 0.3, 0.6 + rand() * 0.25, rand() < 0.5 ? M.cloth : M.clothGrey);
  // pump
  const pu = P.pump;
  B.lathe(pu.x, 0, pu.z, [[0, 0], [0.22, 0], [0.18, 0.2], [0.14, 0.3], [0.13, 1.3], [0.16, 1.35], [0.12, 1.45], [0, 1.5]], M.paintGreen, 12);
  B.box(pu.x - 0.03, 1.0, pu.z, pu.x + 0.03, 1.06, pu.z + 0.45, M.iron);
  B.box(pu.x - 0.35, 0, pu.z + 0.3, pu.x + 0.35, 0.35, pu.z + 0.8, M.stone);
  const ps = P['pump-street'];
  B.lathe(ps.x, PAVE_Y, ps.z, [[0, 0], [0.2, 0], [0.16, 0.2], [0.12, 0.3], [0.11, 1.2], [0.14, 1.25], [0.1, 1.35], [0, 1.4]], M.paintGreen, 12);
  // yard crates and a ladder
  const cy = P['crates-yard'];
  crate(B, M, cy.x - 0.5, 0, cy.z, 0.9, 0.7, 0.8, 0.1);
  crate(B, M, cy.x + 0.6, 0, cy.z + 0.1, 0.8, 0.6, 0.7, -0.2);
  crate(B, M, cy.x - 0.4, 0.7, cy.z, 0.7, 0.5, 0.6, 0.4);
  // barrels outside the pub
  const bp = P['barrels-pub'];
  barrel(B, M, bp.x - 0.15, PAVE_Y, bp.z - 0.1, 0.9);
  barrel(B, M, bp.x + 0.2, PAVE_Y, bp.z + 0.15, 0.85);
  // costermonger's cart on the road
  const ca = P.cart;
  B.push([ca.x, 0, ca.z], 0.08);
  B.box(-1.4, 0.75, -0.7, 1.2, 0.85, 0.7, M.wood);
  for (const z of [-0.72, 0.72]) B.box(-1.4, 0.85, z - 0.03, 1.2, 1.15, z + 0.03, M.wood);
  for (const z of [-0.78, 0.78]) {
    const g = new THREE.TorusGeometry(0.55, 0.04, 6, 16);
    g.translate(0, 0.58, z);
    B.add(g, M.paintRed);
    const hub = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8);
    hub.rotateX(Math.PI / 2);
    hub.translate(0, 0.58, z);
    B.add(hub, M.iron);
    for (let k = 0; k < 6; k++) {
      const sp = new THREE.CylinderGeometry(0.015, 0.015, 1.06, 4);
      sp.rotateZ((k * Math.PI) / 6);
      sp.translate(0, 0.58, z);
      B.add(sp, M.wood);
    }
  }
  for (const z of [-0.5, 0.5]) B.box(1.2, 0.78, z - 0.03, 2.6, 0.83, z + 0.03, M.wood);
  for (let i = 0; i < 5; i++) sack(B, M, -1.1 + i * 0.5, 0.85, (i % 2 - 0.5) * 0.5, i);
  B.pop();
  // rubbish and texture: sacks and crates along the street
  for (const [x, z] of [[-46, -4.9], [-21.6, -4.9], [12.4, -5.0], [23, 5.0], [-11.5, 5.0]]) {
    crate(B, M, x, PAVE_Y, z, 0.7, 0.55, 0.55, rand());
    if (rand() < 0.6) sack(B, M, x + 0.6, PAVE_Y, z, rand() * 3);
  }
}

function farShore(ctx) {
  const { B, M, rand } = ctx;
  // dark warehouses across the river (seen through fog), with a few lit windows
  for (let x = -40; x < 90; x += 6 + rand() * 6) {
    const h = 8 + rand() * 12, w = 5 + rand() * 6;
    B.box(x, -1.3, 120, x + w, h, 128, M.brickDark);
    for (let i = 0; i < 3; i++) if (rand() < 0.5) B.plane(x + 0.8 + rand() * (w - 1.6), 2 + rand() * (h - 4), 119.98, 0.6, 0.9, ctx.cards[Math.floor(rand() * 6)], Math.PI);
  }
  // ship masts in the stream
  for (let i = 0; i < 6; i++) {
    const x = 10 + i * 9 + rand() * 4, z = 60 + rand() * 30;
    B.cyl(x, -1.3, z, 0.15, 0.22, 16 + rand() * 8, M.timber, 6);
    B.box(x - 3, 9 + rand() * 4, z - 0.06, x + 3, 9.15 + rand() * 4, z + 0.06, M.timber);
    B.box(x - 6, -1.3, z - 2, x + 6, 0.8, z + 2, M.planksTar);
  }
}


// ------------------------------------------------------------------ life helpers, dressing, signs and vistas
/** Record a chimney-pot position (local to the current Batcher frame) for the smoke particles. */
function smokeAt(ctx, x, y, z) {
  if (!ctx.recordSmoke || !ctx.smoke) return;
  const v = new THREE.Vector3(x, y, z).applyMatrix4(ctx.B.m);
  ctx.smoke.push({ x: v.x, y: v.y, z: v.z, kind: 'smoke' });
}

/** A covered entry to a court behind the terrace: dark passage, a far lit window, a locked iron gate. */
function coveredEntry(ctx, x, D) {
  const { B, M } = ctx;
  const w = 0.68, h = 2.5, depth = Math.min(D - 0.6, 4.2);
  B.box(x - w - 0.12, 0, -depth, x - w, h, -WALL, M.brickDark);
  B.box(x + w, 0, -depth, x + w + 0.12, h, -WALL, M.brickDark);
  B.box(x - w, h, -depth, x + w, h + 0.15, -WALL, M.brickDark);
  B.box(x - w, -0.05, -depth, x + w, 0.03, 0, M.flags);
  B.box(x - w, 0, -depth - 0.05, x + w, h, -depth, M.paintBlack);
  // a lit window across the court, glimpsed through the passage
  B.plane(x + 0.15, 1.35, -depth + 0.02, 0.55, 0.75, ctx.litCard());
  // stone arch lintel and keystone
  B.box(x - w - 0.14, h, -0.02, x + w + 0.14, h + 0.22, 0.06, M.stone);
  B.box(x - 0.12, h - 0.05, -0.02, x + 0.12, h + 0.3, 0.09, M.stone);
  // iron gate (closed) set just inside the arch
  for (let gx = x - w + 0.08; gx < x + w - 0.04; gx += 0.12) B.cyl(gx, 0.02, -0.16, 0.011, 0.011, 2.0, M.iron, 5);
  for (const yy of [0.12, 1.0, 1.95]) B.box(x - w + 0.03, yy, -0.18, x + w - 0.03, yy + 0.04, -0.14, M.iron);
  posterOn(ctx, x - w - 0.55, 1.45, 5 + Math.floor(ctx.rand() * 5));
}

function blobTexture(seed, { size = 128, n = 9, dark = false, straw = false } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const r = rng(seed);
  if (straw) {
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = `rgba(${110 + r() * 40},${95 + r() * 30},${60 + r() * 20},${0.35 + r() * 0.4})`;
      x.lineWidth = 1 + r() * 1.5;
      const cx = size * (0.2 + r() * 0.6), cy = size * (0.2 + r() * 0.6), a = r() * Math.PI, l = 8 + r() * 22;
      x.beginPath(); x.moveTo(cx - Math.cos(a) * l, cy - Math.sin(a) * l); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke();
    }
    for (let i = 0; i < 4; i++) {
      x.fillStyle = `rgba(${45 + r() * 20},${32 + r() * 12},${18},0.95)`;
      x.beginPath(); x.ellipse(size * (0.3 + r() * 0.4), size * (0.3 + r() * 0.4), 5 + r() * 7, 4 + r() * 5, r() * 3, 0, Math.PI * 2); x.fill();
    }
  } else {
    for (let i = 0; i < n; i++) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.save();
      x.translate(size * (0.3 + r() * 0.4), size * (0.3 + r() * 0.4));
      x.rotate(r() * Math.PI);
      x.scale(size * (0.12 + r() * 0.2), size * (0.06 + r() * 0.12));
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill();
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = dark ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  return t;
}

/** Things underfoot: gully gratings, coal-hole covers, puddles, straw and dung, a horse trough. */
function streetDressing(ctx) {
  const { B, M, rand } = ctx;
  // gully gratings in both gutters
  for (let x = -51; x < 52; x += 11 + rand() * 3) {
    for (const z of [ROAD.z0 + 0.125, ROAD.z1 - 0.125]) {
      B.box(x - 0.24, -0.03, z - 0.13, x + 0.24, -0.012, z + 0.13, M.iron);
      for (let k = -2; k <= 2; k++) B.box(x + k * 0.085 - 0.02, -0.0125, z - 0.1, x + k * 0.085 + 0.02, -0.011, z + 0.1, M.paintBlack);
    }
  }
  // coal-hole covers in the pavement outside the procedural terraces
  for (const b of BUILDINGS) {
    if (b.set || b.onlyWithSet || (b.front !== FRONT_N && b.front !== FRONT_S) || !['terrace', 'tenement'].includes(b.style) || b.shops) continue;
    const z = b.front + (b.side === 'N' ? 0.62 : -0.62);
    for (let x = b.x0 + 1.6; x < b.x1 - 0.8; x += 4.6 + rand() * 1.4) {
      if (LAMPS.some((l) => Math.hypot(l.x - x, l.z - z) < 0.7) || (b.entry !== undefined && Math.abs(b.entry - x) < 1)) continue;
      B.cyl(x, PAVE_Y, z, 0.2, 0.2, 0.009, M.iron, 16);
      B.cyl(x, PAVE_Y, z, 0.23, 0.23, 0.004, M.granite, 16);
    }
  }
  // horse trough at the kerb
  const tr = PROPS_SOLID.find((p) => p.tag === 'horse-trough');
  if (tr) {
    const x0 = tr.x - tr.hx, x1 = tr.x + tr.hx, z0 = tr.z - tr.hz, z1 = tr.z + tr.hz;
    B.box(x0, PAVE_Y, z0, x1, PAVE_Y + 0.62, z0 + 0.1, M.granite);
    B.box(x0, PAVE_Y, z1 - 0.1, x1, PAVE_Y + 0.62, z1, M.granite);
    B.box(x0, PAVE_Y, z0, x0 + 0.1, PAVE_Y + 0.62, z1, M.granite);
    B.box(x1 - 0.1, PAVE_Y, z0, x1, PAVE_Y + 0.62, z1, M.granite);
    B.box(x0 + 0.1, PAVE_Y, z0 + 0.1, x1 - 0.1, PAVE_Y + 0.12, z1 - 0.1, M.granite);
    B.box(x0 + 0.1, PAVE_Y + 0.5, z0 + 0.1, x1 - 0.1, PAVE_Y + 0.52, z1 - 0.1, M.water);
    B.box(x0 - 0.05, PAVE_Y + 0.62, z0 - 0.05, x1 + 0.05, PAVE_Y + 0.68, z1 + 0.05, M.stone);
  }
  // puddles (mirror-smooth water picks up the gas lamps) and straw and dung on the setts
  const puddle = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.03, metalness: 0.0, transparent: true, depthWrite: false, alphaMap: blobTexture(71, { dark: true }), envMapIntensity: 1.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  puddle.name = 'puddle';
  const straw = new THREE.MeshStandardMaterial({ map: blobTexture(83, { straw: true }), roughness: 1, alphaTest: 0.35, transparent: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  straw.name = 'straw';
  const flat = (x, y, z, w, d, mat, rot) => {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.rotateY(rot); g.translate(x, y, z); B.add(g, mat);
  };
  for (let i = 0; i < 22; i++) {
    const onPave = rand() < 0.3;
    const x = -52 + rand() * 104;
    const z = onPave ? (rand() < 0.5 ? -1 : 1) * (4.0 + rand() * 1.0) : (rand() - 0.5) * 6.2;
    flat(x, (onPave ? PAVE_Y : 0) + 0.004, z, 0.9 + rand() * 1.6, 0.6 + rand() * 1.1, puddle, rand() * Math.PI);
  }
  // puddles at the foot of the lane and in the yard
  flat(-3.2, 0.024, -8.5, 1.4, 0.9, puddle, 0.4);
  flat(-6.5, 0.024, -20.5, 2.2, 1.2, puddle, 1.1);
  for (let i = 0; i < 16; i++) flat(-50 + rand() * 100, 0.006, (rand() - 0.5) * 2.6, 0.45 + rand() * 0.4, 0.45 + rand() * 0.4, straw, rand() * Math.PI);
}

/** Hanging trade signs on brackets, a pawnbroker's three balls and a barber's pole. */
function tradeSigns(ctx) {
  const { B, M } = ctx;
  const at = (x, front, side, fn) => { B.push([x, 0, front], side === 'N' ? 0 : Math.PI); fn(); B.pop(); };
  const board = (text, o = {}) => ctx.signMat(text, { w: 512, h: 384, bg: o.bg || '#1b1a16', fg: o.fg || '#d9bf80', border: true, wear: 0.9, seed: o.seed || 5 });
  // north side (fronts face south)
  at(15.4, FRONT_N, 'N', () => hangingSign(B, M, 0, 3.55, board('BOOTS · SHOES', { seed: 7 }), { reach: 1.0, w: 0.72, h: 0.56 }));
  at(24.6, FRONT_N, 'N', () => hangingSign(B, M, 0, 3.55, board('GOOD BEDS 4d', { seed: 9, bg: '#20160f' }), { reach: 1.05, w: 0.78, h: 0.58 }));
  at(36.2, FRONT_N, 'N', () => hangingSign(B, M, 0, 3.4, board('MANGLING DONE HERE', { seed: 11, bg: '#152019' }), { reach: 0.95, w: 0.8, h: 0.52 }));
  at(61.5, DOCK.z0, 'N', () => hangingSign(B, M, 0, 3.5, board("SAILORS' HOME", { seed: 13, bg: '#141c27' }), { reach: 1.05, w: 0.82, h: 0.6 }));
  // south side (fronts face north)
  at(25.9, FRONT_S, 'S', () => hangingSign(B, M, 0, 3.5, board("SEAMEN'S OUTFITTER", { seed: 15, bg: '#1d1713' }), { reach: 1.0, w: 0.86, h: 0.56 }));
  // pawnbroker's three golden balls mounted above the fascia sign
  at(18.5, FRONT_S, 'S', () => {
    B.box(-0.035, 4.55, 0, 0.035, 4.62, 1.26, M.iron);
    B.box(-0.3, 4.3, 1.16, 0.3, 4.34, 1.2, M.iron);
    for (const [bx, by] of [[-0.22, 3.88], [0.22, 3.88], [0, 3.56]]) {
      B.cyl(bx, by + 0.12, 1.18, 0.006, 0.006, 4.3 - by - 0.12, M.iron, 4);
      const g = new THREE.SphereGeometry(0.12, 14, 10); g.translate(bx, by, 1.18); B.add(g, M.brass);
    }
  });
  // barber's pole
  const stripes = document.createElement('canvas'); stripes.width = 64; stripes.height = 256;
  const sx = stripes.getContext('2d');
  for (let y = -64; y < 320; y += 48) {
    sx.fillStyle = '#e8e2d2'; sx.fillRect(0, 0, 0, 0);
    sx.save(); sx.translate(0, y); sx.transform(1, 0.55, 0, 1, 0, 0);
    sx.fillStyle = '#e9e3d4'; sx.fillRect(0, 0, 64, 24); sx.fillStyle = '#8f1d18'; sx.fillRect(0, 24, 64, 24);
    sx.restore();
  }
  const poleTex = new THREE.CanvasTexture(stripes); poleTex.colorSpace = THREE.SRGBColorSpace; poleTex.wrapS = poleTex.wrapT = THREE.RepeatWrapping;
  const poleMat = new THREE.MeshStandardMaterial({ map: poleTex, roughness: 0.5 });
  poleMat.name = 'barber-pole';
  at(27.6, FRONT_S, 'S', () => {
    B.box(-0.04, 2.15, 0, 0.04, 2.21, 0.42, M.iron);
    B.box(-0.04, 3.25, 0, 0.04, 3.31, 0.42, M.iron);
    B.cyl(0, 2.1, 0.42, 0.065, 0.065, 1.25, poleMat, 12);
    B.lathe(0, 3.35, 0.42, [[0, 0], [0.08, 0], [0.06, 0.1], [0, 0.14]], M.brass, 10);
  });
}

/** Close each end of the street with something real: St Anne's tower in the fog to the east, dock masts to the west. */
function endVistas(ctx) {
  const { B, M, rand } = ctx;
  // posters on the end walls beside the dock gates
  for (const [x, rot] of [[SPINE.x1 - 0.012, -Math.PI / 2], [SPINE.x0 + 0.012, Math.PI / 2]]) {
    for (const [z, k] of [[-4.55, 6], [-5.15, 8], [4.35, 7], [5.0, 9]]) B.plane(x, 1.55 + rand() * 0.2, z, 0.58, 0.88, ctx.posterMats[k % ctx.posterMats.length], rot);
  }
  // ---- east: a Hawksmoor-style church tower beyond the gates (St Anne's, Limehouse, is the local landmark)
  const tx = 80, tz = -0.5;
  B.box(56, -0.4, -26, 112, 0, 24, M.setts);
  B.box(tx - 3.6, 0, tz - 3.6, tx + 3.6, 23, tz + 3.6, M.stone);
  for (const y of [8, 15.5, 23]) B.box(tx - 3.85, y - 0.35, tz - 3.85, tx + 3.85, y, tz + 3.85, M.stone);
  // round-headed belfry openings on the face towards the street, and the clock below them
  B.box(tx - 2.9, 23, tz - 2.9, tx + 2.9, 31, tz + 2.9, M.stone);
  for (const oz of [-1.2, 1.2]) B.box(tx - 2.95, 24.6, tz + oz - 0.45, tx - 2.85, 29.2, tz + oz + 0.45, M.paintBlack);
  const clockMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.85) });
  clockMat.name = 'tower-clock';
  { const cg = new THREE.CircleGeometry(1.2, 32); cg.rotateY(-Math.PI / 2); cg.translate(tx - 3.62, 19.6, tz); B.add(cg, clockMat); }
  { const rg = new THREE.TorusGeometry(1.25, 0.08, 6, 32); rg.rotateY(Math.PI / 2); rg.translate(tx - 3.63, 19.6, tz); B.add(rg, M.paintBlack); }
  const h = new Date().getHours() % 12, mi = new Date().getMinutes();
  for (const [ang, len, wd] of [[((h + mi / 60) / 12) * Math.PI * 2, 0.62, 0.09], [(mi / 60) * Math.PI * 2, 0.95, 0.06]]) {
    const g = new THREE.BoxGeometry(0.03, len, wd); g.translate(0, len / 2, 0); g.rotateX(-ang); g.translate(tx - 3.66, 19.6, tz); B.add(g, M.paintBlack);
  }
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(tx + cx * 2.7, 31, tz + cz * 2.7, 0.18, 0.32, 3.4, M.stone, 6);
  B.cyl(tx, 31, tz, 2.0, 2.3, 6.5, M.stone, 8);
  B.cyl(tx, 37.5, tz, 1.25, 1.45, 3.2, M.stone, 8);
  const cap = new THREE.ConeGeometry(1.35, 2.6, 8); cap.translate(tx, 42.0, tz); B.add(cap, M.lead);
  B.cyl(tx, 43.3, tz, 0.06, 0.08, 2.4, M.iron, 6);
  // the nave behind, and a churchyard wall
  B.box(tx + 3.6, 0, tz - 6, tx + 28, 14, tz + 6, M.stone);
  gableRoof(B, M, tx + 3.6, tx + 28, tz + 6.2, tz - 6.2, 14, 4.5);
  B.box(60, 0, -18, 60.4, 2.2, 18, M.brickDark);
  ctx.lights.push({ x: tx - 4.6, y: 19.6, z: tz, intensity: 2.5, color: 0xffd8a0, range: 9, kind: 'room' });
  // ---- warm gaslight fascia washes for dim hero-block storefronts & dockside terrace
  for (const l of [
    { x: 9.2, y: 3.1, z: -4.1, intensity: 6.5, color: 0xffc072, range: 10, kind: 'room' },   // Marlow's Coffee & Dining Rooms
    { x: -16.5, y: 2.9, z: -4.1, intensity: 6.0, color: 0xffbe74, range: 10, kind: 'room' }, // Rosie's Laundry
    { x: -6.2, y: 2.8, z: -4.1, intensity: 5.5, color: 0xffba6e, range: 9, kind: 'room' },   // Su's Home
    { x: 15.0, y: 3.0, z: 4.1, intensity: 6.5, color: 0xffc680, range: 10, kind: 'room' },   // T. Whittle Fishmonger
    { x: -29.0, y: 3.5, z: 4.1, intensity: 7.5, color: 0xffb866, range: 12, kind: 'room' },  // Music Hall arches
    { x: 31.4, y: 3.0, z: 24.5, intensity: 5.0, color: 0xffba72, range: 10, kind: 'room' },  // Dockside terrace
  ]) ctx.lights.push(l);
  // ---- west: the dock basin beyond the gates, with ships' masts and a warehouse crane
  const basin = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), M.water);
  basin.rotation.x = -Math.PI / 2; basin.position.set(-102, -1.6, 0); basin.name = 'dock-basin';
  ctx.scene.add(basin);
  B.box(-60, -2, -40, -56, 0, 40, M.granite);
  for (let i = 0; i < 5; i++) {
    const x = -66 - i * 7 - rand() * 3, z = -7 + rand() * 14, hh = 22 + rand() * 9;
    B.cyl(x, -1.6, z, 0.16, 0.26, hh, M.timber, 6);
    for (const k of [0.55, 0.75, 0.9]) B.box(x - 4.5 * (1.1 - k), -1.6 + hh * k, z - 0.07, x + 4.5 * (1.1 - k), -1.4 + hh * k, z + 0.07, M.timber);
    B.box(x - 7, -1.6, z - 2.2, x + 7, 1.2, z + 2.2, M.planksTar);
  }
  B.box(-78, 0, -30, -61, 19, -12, M.brickDark);
  B.cyl(-62, 0, -10.5, 0.35, 0.45, 17, M.timber, 6);
  const jib = new THREE.BoxGeometry(0.3, 0.3, 11); jib.rotateX(-0.55); jib.translate(-62, 19, -6.4); B.add(jib, M.timber);
}
