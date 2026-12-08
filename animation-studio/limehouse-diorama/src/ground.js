// The ground under the block: strata on every cut face, cellars and pavement vaults,
// the brick sewers, gas and water mains, the river wall's footing and the river bed.
// Every surface is painted by this code on canvases; nothing is loaded.
//
// STATUS: PROPOSAL. A plausible 1880s riverside section for a film diorama, not a survey.
// Depths, sizes and strata are generic London values (made ground over alluvium, Thames
// gravel and London Clay), not measured for Limehouse.
import * as THREE from 'three';
import { rng } from '../../limehouse-street/src/textures.js';
import { barrel, crate, sack, Batcher } from '../../limehouse-street/src/kit.js';
import { BLOCK, NOTCH, cutMaterial } from './block.js';

const PPM = 40;               // canvas pixels per metre on the cut faces
export const RIVER_WALL = 46.7;
export const WATER_Y = -2.6;  // the street preview's film tide
const CAP_Y = -0.31;          // top of the earth under the paving

/** Top of the earth (river bed beyond the wall). */
export function earthTop(z) {
  if (z <= RIVER_WALL) return CAP_Y;
  const t = z - RIVER_WALL;
  if (t < 3.6) return -2.56 - t * 0.09;                  // foreshore under the stairs and campshed
  return -2.88 - Math.min(1, (t - 3.6) / 9) ** 1.2 * 4.1; // shelving into the channel
}

// Outline of the earth, walked so that the outside is on the left (seen from above, +z down).
// The south-west corner is open ground in the street plan (nothing is built there), so the block steps in.
const OUTLINE = [
  [BLOCK.x0, BLOCK.z0], [NOTCH.x0, BLOCK.z0], [NOTCH.x0, NOTCH.z1], [NOTCH.x1, NOTCH.z1], [NOTCH.x1, BLOCK.z0],
  [BLOCK.x1, BLOCK.z0], [BLOCK.x1, BLOCK.z1], [-27, BLOCK.z1], [-27, 24], [-24, 24], [-24, 16], [BLOCK.x0, 16],
];
export const FOOTPRINT = OUTLINE;

// ---------------------------------------------------------------- what is under the street
// Boxes: cellars under buildings (only where a cut shows them) and the vaults under the pavements.
// Tubes run east-west along x: sewers (egg section) and mains (round).
const N_FRONT = -5.5, S_FRONT = 5.5;
export const CELLARS = [
  { id: 'chandlery', x0: -43.7, x1: -37.3, z0: -11.6, z1: N_FRONT, vault: [-5.5, -4.05], stock: 'chandlery', lamp: [-40, -1.3, -8.2] },
  { id: 'tea-warehouse', x0: -44.8, x1: -38.3, z0: S_FRONT, z1: 15.7, vault: [4.05, 5.5], stock: 'tea', lamp: [-41, -1.3, 10] },
  { id: 'hound-hen', x0: -1.24, x1: 5.26, z0: -11.05, z1: N_FRONT, vault: [-5.5, -4.05], stock: 'pub', lamp: [2.4, -1.3, -8.6] },
  { id: 'terrace-n2', x0: 33.2, x1: 39.8, z0: -11.0, z1: N_FRONT, vault: [-5.5, -4.05], stock: 'coal', lamp: [36, -1.3, -8] },
  { id: 'warehouse-se', x0: 36.2, x1: 44, z0: S_FRONT, z1: 15.5, vault: [4.05, 5.5], stock: 'sacks', lamp: [38, -1.3, 10] },
];
const CELLAR_Y = [-2.75, -0.38];

export const TUBES = [
  // sewers: brick egg, invert at y, inner width w and height h
  { id: 'sewer', kind: 'sewer', z: 0.0, y: -4.4, w: 1.05, h: 1.6, x0: BLOCK.x0, x1: BLOCK.x1 },
  { id: 'sewer-dock', kind: 'sewer', z: 27.4, y: -3.9, w: 0.9, h: 1.35, x0: -27, x1: BLOCK.x1 },
  // mains: centre y, radius
  { id: 'gas-n', kind: 'gas', z: -4.65, y: -0.95, r: 0.16, x0: BLOCK.x0, x1: BLOCK.x1 },
  { id: 'water-s', kind: 'water', z: 4.55, y: -1.2, r: 0.13, x0: BLOCK.x0, x1: BLOCK.x1 },
  { id: 'gas-s', kind: 'gas', z: 3.9, y: -0.85, r: 0.11, x0: BLOCK.x0, x1: BLOCK.x1 },
  { id: 'elm', kind: 'elm', z: -2.3, y: -1.15, r: 0.17, x0: BLOCK.x0, x1: BLOCK.x1 },
  { id: 'gas-dock', kind: 'gas', z: 25.6, y: -0.9, r: 0.13, x0: -27, x1: BLOCK.x1 },
  { id: 'water-dock', kind: 'water', z: 29.4, y: -1.15, r: 0.11, x0: -27, x1: BLOCK.x1 },
];

/** Egg section half-width at height t above the invert (0..h), for an inner width w. */
function eggHalf(t, w, h) {
  // narrow invert (radius w/4), wide crown (radius w/2): the classic Victorian egg
  const rt = w / 2, rb = w / 4;
  const yc = h - rt;                // centre of the crown arc
  if (t >= yc) return Math.sqrt(Math.max(0, rt * rt - (t - yc) ** 2));
  if (t <= rb) return Math.sqrt(Math.max(0, rb * rb - (rb - t) ** 2));
  return rb + (rt - rb) * ((t - rb) / (yc - rb));
}
function eggPath(ctx, cx, cy, w, h, s, ring = 0) {
  // cx, cy in px (cy = invert), s = px per metre; ring grows the outline outward
  ctx.beginPath();
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * h;
    const hw = eggHalf(t, w, h) + ring;
    ctx.lineTo(cx + hw * s, cy - (t + (i === n ? ring : 0)) * s + (i === 0 ? ring * s : 0));
  }
  for (let i = n; i >= 0; i--) {
    const t = (i / n) * h;
    const hw = eggHalf(t, w, h) + ring;
    ctx.lineTo(cx - hw * s, cy - (t + (i === n ? ring : 0)) * s + (i === 0 ? ring * s : 0));
  }
  ctx.closePath();
}

// ---------------------------------------------------------------- strata
const LAYERS = [
  { name: 'made ground', top: 0, base: [56, 44, 36], speck: 'rubble' },
  { name: 'alluvium', top: -1.7, base: [86, 80, 68], speck: 'silt' },
  { name: 'Thames gravel', top: -3.7, base: [118, 96, 68], speck: 'gravel' },
  { name: 'London Clay', top: -7.0, base: [70, 82, 88], speck: 'clay' },
];
function layerAt(y, u) {
  // gentle waves on the boundaries so they read as deposits, not paint
  let k = 0;
  for (let i = 1; i < LAYERS.length; i++) {
    const wob = Math.sin(u * 0.37 + i * 2.1) * 0.12 + Math.sin(u * 1.31 + i) * 0.05;
    if (y < LAYERS[i].top + wob) k = i;
  }
  return k;
}

function paintStrata(ctx, W, H, uOff, yTop, seed) {
  // per-pixel-row bands with wobble, then specks per layer
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const r = rng(seed);
  for (let x = 0; x < W; x++) {
    const u = uOff + x / PPM;
    for (let y = 0; y < H; y++) {
      const wy = yTop - y / PPM;
      const k = layerAt(wy, u);
      const L = LAYERS[k];
      const n = (Math.sin(u * 7.1 + wy * 3.3) + Math.sin(u * 2.3 - wy * 11.7) * 0.6) * 4 + (r() - 0.5) * 10;
      const i = (y * W + x) * 4;
      // darker with depth inside a layer, a little weathering near the top of the clay
      const dk = k === 3 ? Math.max(0, 1 - (L.top - wy) / 1.2) * 18 : 0;
      d[i] = L.base[0] + n + dk; d[i + 1] = L.base[1] + n + dk * 0.6; d[i + 2] = L.base[2] + n - dk * 0.3; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // specks
  const area = (W * H) / (PPM * PPM);
  for (let s = 0; s < area * 22; s++) {
    const x = r() * W, y = r() * H;
    const k = layerAt(yTop - y / PPM, uOff + x / PPM);
    const kind = LAYERS[k].speck;
    if (kind === 'rubble') {
      const c = r();
      ctx.fillStyle = c < 0.45 ? `rgb(${120 + r() * 40},${54 + r() * 20},${38})` : c < 0.75 ? `rgb(${30 + r() * 20},${28},${26})` : `rgb(${150 + r() * 50},${140 + r() * 40},${120})`;
      const w = (0.04 + r() * 0.1) * PPM, h = (0.025 + r() * 0.05) * PPM;
      ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.8); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
    } else if (kind === 'gravel') {
      if (r() < 0.6) {
        ctx.fillStyle = `rgb(${170 + r() * 50},${140 + r() * 40},${100 + r() * 40})`;
        ctx.beginPath(); ctx.ellipse(x, y, (0.015 + r() * 0.045) * PPM, (0.012 + r() * 0.03) * PPM, r() * 3, 0, 6.3); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(60,42,24,0.5)`;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    } else if (kind === 'clay') {
      if (r() < 0.08) {
        ctx.strokeStyle = 'rgba(40,48,54,0.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * PPM * 0.6, y + r() * PPM * 0.3); ctx.stroke();
      } else if (r() < 0.2) { ctx.fillStyle = 'rgba(110,96,60,0.5)'; ctx.fillRect(x, y, 2, 2); }
    } else if (r() < 0.3) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(50,44,36,0.5)' : 'rgba(120,112,96,0.45)';
      ctx.fillRect(x, y, 2.5, 1);
    }
  }
  // a dark peat lens in the alluvium, and a band of shells
  ctx.fillStyle = 'rgba(32,26,20,0.65)';
  for (let u = Math.ceil(uOff / 17) * 17; u < uOff + W / PPM; u += 17) {
    const cx = (u - uOff + 4) * PPM, cy = (yTop + 2.6) * PPM;
    ctx.beginPath(); ctx.ellipse(cx, cy, 3.5 * PPM, 0.22 * PPM, 0, 0, 6.3); ctx.fill();
  }
}

/** English-bond brick hatch inside the current path (for walls, vaults and sewer rings). */
function brickFill(ctx, x0, y0, x1, y1, { base = [118, 62, 40], mortar = '#5a4a3c', seed = 1, course = 0.075, brick = 0.225 } = {}) {
  const r = rng(seed);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = mortar;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const ch = course * PPM, bw = brick * PPM;
  let row = 0;
  for (let y = y0; y < y1; y += ch, row++) {
    const off = (row % 2) * bw * 0.5;
    for (let x = x0 - off; x < x1; x += bw) {
      const v = (r() - 0.5) * 30;
      ctx.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.6},${base[2] + v * 0.4})`;
      ctx.fillRect(x + 1, y + 1, bw - 2, ch - 1.5);
    }
  }
  ctx.restore();
}

function stoneFill(ctx, x0, y0, x1, y1, seed = 4) {
  const r = rng(seed);
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#4a4640'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y += 0.32 * PPM) {
    let x = x0 - r() * 0.6 * PPM;
    while (x < x1) {
      const w = (0.5 + r() * 0.5) * PPM;
      const v = r() * 26;
      ctx.fillStyle = `rgb(${118 + v},${114 + v},${104 + v})`;
      ctx.fillRect(x + 1.5, y + 1.5, w - 3, 0.32 * PPM - 3);
      x += w;
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- one cut face
/**
 * A vertical cut face along one outline edge. a, b: [x, z] ends. The outside is on the left.
 * Returns a mesh whose texture is the section drawing: strata with the features cut open.
 */
function makeFace(a, b, seed, { notch = false } = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const alongX = Math.abs(dx) > Math.abs(dz);
  const yTop = 0.02;
  const yBot = BLOCK.y0;
  const W = Math.max(8, Math.round(len * PPM)), H = Math.round((yTop - yBot) * PPM);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const at = (u) => [a[0] + (dx * u) / len, a[1] + (dz * u) / len];
  const px = (u) => u * PPM, py = (y) => (yTop - y) * PPM;
  const uOf = (x, z) => (alongX ? (x - a[0]) / Math.sign(dx) : (z - a[1]) / Math.sign(dz));
  const fixed = alongX ? a[1] : a[0]; // the z (or x) of this face

  paintStrata(ctx, W, H, (alongX ? a[0] : a[1]) * Math.sign(alongX ? dx : dz), yTop, seed);

  // river: water and air above the bed are cut away (the water volume shows there)
  const holes = [];
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i <= 200; i++) {
    const u = (i / 200) * len;
    const [x, z] = at(u);
    ctx.lineTo(px(u), py(earthTop(z)));
  }
  ctx.lineTo(W, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // the river bed: a skin of black Thames mud with a scatter of stones and broken pottery
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const u = (i / 200) * len;
    const [, z] = at(u);
    const y = earthTop(z);
    if (z > RIVER_WALL) ctx.lineTo(px(u), py(y));
  }
  for (let i = 200; i >= 0; i--) {
    const u = (i / 200) * len;
    const [, z] = at(u);
    if (z > RIVER_WALL) ctx.lineTo(px(u), py(earthTop(z) - 0.45));
  }
  ctx.closePath();
  ctx.fillStyle = '#211d1a';
  ctx.fill();
  ctx.restore();

  // river wall footing (x faces only): ashlar from the paving down below the bed, on elm piles
  if (!alongX) {
    const uw = uOf(0, RIVER_WALL);
    if (uw > 0 && uw < len) {
      const s = Math.sign(dz);
      const u0 = Math.min(uw, uw - s * 1.1), u1 = Math.max(uw, uw - s * 1.1);
      ctx.beginPath(); ctx.rect(px(u0), py(-0.3), px(u1 - u0), py(-4.9) - py(-0.3));
      stoneFill(ctx, px(u0), py(-0.3), px(u1), py(-4.9), seed + 7);
      for (let k = 0; k < 4; k++) {
        const uu = u0 + 0.12 + k * 0.28;
        ctx.fillStyle = '#3b2a1c';
        ctx.fillRect(px(uu), py(-4.9), 0.16 * PPM, py(-7.4) - py(-4.9));
      }
    }
  }

  // cellars and vaults cut by this face
  for (const c of CELLARS) {
    const parts = [{ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, y0: CELLAR_Y[0], y1: CELLAR_Y[1] }];
    if (c.vault) parts.push({ x0: c.x0 + 0.6, x1: c.x1 - 0.6, z0: c.vault[0], z1: c.vault[1], y0: -2.35, y1: -0.42, vault: true });
    for (const p of parts) {
      const inside = alongX ? (fixed > p.z0 && fixed < p.z1) : (fixed > p.x0 && fixed < p.x1);
      if (!inside) continue;
      const ua = alongX ? uOf(p.x0, 0) : uOf(0, p.z0), ub = alongX ? uOf(p.x1, 0) : uOf(0, p.z1);
      const u0 = Math.max(0, Math.min(ua, ub)), u1 = Math.min(len, Math.max(ua, ub));
      if (u1 <= u0) continue;
      const wall = 0.34;
      // brick walls and floor around the void
      ctx.beginPath(); ctx.rect(px(u0 - wall), py(p.y1 + 0.05), px(u1 - u0 + 2 * wall), py(p.y0 - 0.3) - py(p.y1 + 0.05));
      brickFill(ctx, px(u0 - wall), py(p.y1 + 0.05), px(u1 + wall), py(p.y0 - 0.3), { seed: seed + 3 });
      holes.push({ u0, u1, y0: p.y0, y1: p.y1, vault: p.vault });
    }
  }

  // tubes: sewers and mains (they run along x, so they show on the faces that cross x)
  for (const t of TUBES) {
    if (!alongX) {
      if (fixed < t.x0 || fixed > t.x1) continue;
      const u = uOf(0, t.z);
      if (u < 0 || u > len) continue;
      if (t.kind === 'sewer') {
        // two rings of brick, the void cut open (the tunnel behind shows)
        eggPath(ctx, px(u), py(t.y), t.w, t.h, PPM, 0.24);
        brickFill(ctx, px(u) - 2 * PPM, py(t.y + t.h + 0.4), px(u) + 2 * PPM, py(t.y - 0.4), { base: [104, 52, 34], seed: seed + 11, course: 0.075, brick: 0.11 });
        eggPath(ctx, px(u), py(t.y), t.w, t.h, PPM, 0.24);
        ctx.strokeStyle = 'rgba(20,14,10,0.7)'; ctx.lineWidth = 2; ctx.stroke();
        holes.push({ egg: t, u });
      } else {
        const R = t.r * PPM;
        const cx = px(u), cy = py(t.y);
        // trench backfill around a main: a lighter, looser ring
        ctx.fillStyle = 'rgba(96,80,62,0.85)';
        ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.4, R * 2.6, R * 2.4, 0, 0, 6.3); ctx.fill();
        if (t.kind === 'elm') {
          ctx.fillStyle = '#4b3420'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.3); ctx.fill();
          ctx.strokeStyle = 'rgba(30,20,12,0.8)'; ctx.lineWidth = 1;
          for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, (R * k) / 4, 0, 6.3); ctx.stroke(); }
          ctx.fillStyle = '#17120e'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, 6.3); ctx.fill();
        } else {
          ctx.fillStyle = '#2a2b2d'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.3); ctx.fill();
          ctx.fillStyle = t.kind === 'water' ? '#20323a' : '#0d0e10';
          ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, 0, 6.3); ctx.fill();
          if (t.kind === 'water') { ctx.fillStyle = 'rgba(90,130,140,0.5)'; ctx.fillRect(cx - R * 0.6, cy - R * 0.55, R * 1.2, 1.5); }
        }
      }
    } else if (notch && t.kind === 'sewer' && Math.abs(fixed - t.z) < t.w / 2) {
      // the notch face runs along the sewer: a long section, crown and invert in brick
      const off = Math.abs(fixed - t.z);
      let lo = 0, hi = t.h;
      for (let s = 0; s <= 1; s += 0.01) { if (eggHalf(s * t.h, t.w, t.h) > off) { lo = s * t.h; break; } }
      for (let s = 1; s >= 0; s -= 0.01) { if (eggHalf(s * t.h, t.w, t.h) > off) { hi = s * t.h; break; } }
      const ua = Math.max(0, uOf(t.x0, 0)), ub = Math.min(len, uOf(t.x1, 0));
      ctx.beginPath(); ctx.rect(px(ua), py(t.y + hi + 0.24), px(ub - ua), py(t.y + lo - 0.24) - py(t.y + hi + 0.24));
      brickFill(ctx, px(ua), py(t.y + hi + 0.24), px(ub), py(t.y + lo - 0.24), { base: [104, 52, 34], seed: seed + 13, course: 0.075, brick: 0.225 });
      holes.push({ u0: ua, u1: ub, y0: t.y + lo, y1: t.y + hi });
    }
  }

  // cut the voids open
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  for (const h of holes) {
    if (h.egg) { eggPath(ctx, px(h.u), py(h.egg.y), h.egg.w, h.egg.h, PPM, 0); ctx.fill(); continue; }
    ctx.beginPath();
    if (h.vault) {
      const mid = (h.u0 + h.u1) / 2, half = (h.u1 - h.u0) / 2;
      const spring = h.y1 - Math.min(half, 0.6);
      ctx.moveTo(px(h.u0), py(h.y0)); ctx.lineTo(px(h.u0), py(spring));
      ctx.ellipse(px(mid), py(spring), half * PPM, (h.y1 - spring) * PPM, 0, Math.PI, 0, false);
      ctx.lineTo(px(h.u1), py(h.y0));
    } else ctx.rect(px(h.u0), py(h.y1), px(h.u1 - h.u0), py(h.y0) - py(h.y1));
    ctx.fill();
  }
  ctx.restore();

  // a crisp light edge along the top of the cut, as on a cut-board model
  ctx.strokeStyle = 'rgba(214,200,172,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const u = (i / 200) * len;
    const [, z] = at(u);
    ctx.lineTo(px(u), py(earthTop(z)) + 1);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.24, roughness: 0.95, alphaTest: 0.5 });
  mat.name = 'cutFace';
  const geo = new THREE.BufferGeometry();
  const P = [a[0], yTop, a[1], b[0], yTop, b[1], b[0], yBot, b[1], a[0], yBot, a[1]];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  // outside on the left of a->b: normal = (dz, 0, -dx) / len
  const nx = dz / len, nz = -dx / len;
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
  // winding: counter-clockwise seen from outside
  const cr = new THREE.Vector3(dx, 0, dz).cross(new THREE.Vector3(0, -1, 0));
  geo.setIndex(cr.x * nx + cr.z * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'face';
  mesh.receiveShadow = false; // the moon's shadows do not reach under the street
  return mesh;
}

// ---------------------------------------------------------------- 3D parts behind the faces
function canvasTex(w, h, draw, repeat = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function brickTex(base, lime = 0) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.beginPath(); ctx.rect(0, 0, w, h);
    const keep = PPM;
    brickFill(ctx, 0, 0, w, h, { base, seed: 5, course: (0.075 * w) / 1.6 / keep, brick: (0.225 * w) / 1.6 / keep });
    if (lime) {
      ctx.fillStyle = `rgba(200,192,170,${lime})`; ctx.fillRect(0, 0, w, h);
      const r = rng(9);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(60,50,40,${0.05 + r() * 0.1})`; ctx.fillRect(r() * w, r() * h, 4 + r() * 30, 2 + r() * 20); }
    }
  });
}

/** Cellars: open boxes seen from inside, with their stock. */
function buildCellars(group, M, mats) {
  const B = new Batcher();
  for (const c of CELLARS) {
    const parts = [{ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, y0: CELLAR_Y[0], y1: CELLAR_Y[1] }];
    if (c.vault) parts.push({ x0: c.x0 + 0.6, x1: c.x1 - 0.6, z0: c.vault[0], z1: c.vault[1], y0: -2.35, y1: -0.42, vault: true });
    for (const p of parts) {
      const w = p.x1 - p.x0, h = p.y1 - p.y0, d = p.z1 - p.z0;
      const g = new THREE.BoxGeometry(w, h, d);
      // per-face materials: +x -x +y -y +z -z -> walls, ceiling, floor
      const uv = g.attributes.uv;
      const pos = g.attributes.position;
      const nor = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const x = pos.getX(i) + w / 2, y = pos.getY(i) + h / 2, z = pos.getZ(i) + d / 2;
        const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
        if (n[0] > 0.5) uv.setXY(i, z / 1.6, y / 1.6);
        else if (n[1] > 0.5) uv.setXY(i, x / 1.6, z / 1.6);
        else uv.setXY(i, x / 1.6, y / 1.6);
      }
      g.translate((p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2);
      const mesh = new THREE.Mesh(g, [mats.cellarWall, mats.cellarWall, mats.cellarCeil, mats.cellarFloor, mats.cellarWall, mats.cellarWall]);
      mesh.receiveShadow = true;
      mesh.name = 'cellar:' + c.id;
      group.add(mesh);
    }
    stock(B, M, c);
  }
  const root = new THREE.Group();
  root.name = 'cellar-stock';
  B.build(root, { shadows: false });
  group.add(root);
}

function stock(B, M, c) {
  const r = rng(c.x0 * 100 + 7);
  const y = CELLAR_Y[0];
  const cx = (c.x0 + c.x1) / 2;
  if (c.stock === 'pub') {
    // hogsheads and kilderkins on a timber stillage along the back wall; a skid from the beer drop
    B.box(c.x0 + 0.3, y, c.z0 + 0.25, c.x1 - 0.3, y + 0.35, c.z0 + 1.1, M.timber);
    for (let x = c.x0 + 0.7; x < c.x1 - 0.5; x += 0.85) barrel(B, M, x, y + 0.35, c.z0 + 0.68, 1.05);
    for (let x = c.x0 + 0.6; x < c.x1 - 2.6; x += 0.7) barrel(B, M, x, y, c.z1 - 1.4 - r() * 0.3, 0.75);
    for (let i = 0; i < 3; i++) crate(B, M, c.x1 - 1.2, y + i * 0.34, c.z0 + 2.2, 0.62, 0.32, 0.45, 0.1 * i);
    // skid: two timber rails from the pavement flaps down to the floor
    const dy = -0.45 - y, dz = 2.4;
    const g = new THREE.BoxGeometry(0.09, 0.09, Math.hypot(dy, dz));
    g.rotateX(Math.atan2(dy, dz));
    for (const dx of [-0.32, 0.32]) {
      const gg = g.clone();
      gg.translate(3.4 + dx, (y - 0.45) / 2, -4.8 - dz / 2);
      B.add(gg, M.timber);
    }
    // gas service from the main to a meter on the front wall
    B.box(4.9, -0.95, -5.55, 5.0, -0.86, -4.65, M.iron);
    B.box(4.85, -1.35, -5.75, 5.15, -0.85, -5.55, M.iron);
  } else if (c.stock === 'chandlery') {
    for (let i = 0; i < 6; i++) {
      const g = new THREE.TorusGeometry(0.34 + r() * 0.08, 0.13, 6, 16);
      g.rotateX(Math.PI / 2);
      g.translate(c.x0 + 0.8 + (i % 3) * 0.95, y + 0.13 + Math.floor(i / 3) * 0.26, c.z0 + 0.9);
      B.add(g, M.rope);
    }
    for (let x = c.x0 + 3.6; x < c.x1 - 0.5; x += 0.72) barrel(B, M, x, y, c.z0 + 0.7, 0.85);
    for (let i = 0; i < 4; i++) crate(B, M, cx - 1 + i * 0.8, y, c.z1 - 1.6, 0.7, 0.5, 0.55, r() * 0.3);
    // anchor chain flaked on the floor
    for (let i = 0; i < 14; i++) B.box(c.x0 + 0.6 + i * 0.12, y, c.z1 - 2.6 + (i % 2) * 0.05, c.x0 + 0.7 + i * 0.12, y + 0.06, c.z1 - 2.1, M.iron);
  } else if (c.stock === 'tea') {
    for (let x = c.x0 + 0.6; x < c.x1 - 0.5; x += 0.62) {
      for (let z = c.z0 + 1.0; z < c.z1 - 0.6; z += 0.62) {
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) crate(B, M, x, y + k * 0.55, z, 0.52, 0.52, 0.52, 0);
      }
    }
  } else if (c.stock === 'coal') {
    // coal heap under the vault's hole, firewood and a copper
    const g = new THREE.ConeGeometry(1.3, 1.1, 12);
    g.scale(1, 1, 0.9);
    g.translate(cx, y + 0.55, c.z1 - 0.4);
    B.add(g, M.lead);
    for (let i = 0; i < 9; i++) B.box(c.x0 + 0.4, y + i * 0.09, c.z0 + 0.4, c.x0 + 1.4, y + i * 0.09 + 0.08, c.z0 + 0.9, M.timber);
    barrel(B, M, c.x1 - 0.7, y, c.z0 + 0.8, 0.8);
  } else if (c.stock === 'sacks') {
    for (let x = c.x0 + 0.6; x < c.x1 - 0.6; x += 0.7) for (let z = c.z0 + 1; z < c.z1 - 1; z += 1.1) for (let k = 0; k < 2 + Math.floor(r() * 3); k++) sack(B, M, x, y + k * 0.3, z, r() * 0.6);
  }
}

/** Sewer tunnels: the inside of the egg, brick, with the flow along the invert. */
function buildTubes(group, mats) {
  for (const t of TUBES) {
    if (t.kind !== 'sewer') continue;
    const n = 36;
    const prof = [];
    for (let i = 0; i <= n; i++) prof.push([eggHalf((i / n) * t.h, t.w, t.h), (i / n) * t.h]);
    // ring of the egg in the y-z plane, swept along x
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(new THREE.Vector2(-prof[i][0], prof[i][1]));
    for (let i = n; i >= 0; i--) pts.push(new THREE.Vector2(prof[i][0], prof[i][1]));
    const len = t.x1 - t.x0 + 0.4;
    const pos = [], uv = [], idx = [];
    const segs = Math.ceil(len / 1.5);
    for (let s = 0; s <= segs; s++) {
      const x = t.x0 - 0.2 + (len * s) / segs;
      let acc = 0;
      for (let i = 0; i < pts.length; i++) {
        if (i) acc += pts[i].distanceTo(pts[i - 1]);
        pos.push(x, t.y + pts[i].y, t.z + pts[i].x);
        uv.push(x / 1.2, acc / 1.2);
      }
    }
    const m = pts.length;
    for (let s = 0; s < segs; s++) for (let i = 0; i < m - 1; i++) {
      const a = s * m + i, b = a + 1, c = a + m, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const tube = new THREE.Mesh(g, mats.sewer);
    tube.name = 'sewer:' + t.id;
    group.add(tube);
    // the flow: a strip in the invert that the life module animates
    const fw = eggHalf(0.24, t.w, t.h) * 2;
    const fg = new THREE.PlaneGeometry(len, fw);
    fg.rotateX(-Math.PI / 2);
    fg.translate((t.x0 + t.x1) / 2, t.y + 0.24, t.z);
    const flow = new THREE.Mesh(fg, mats.flow);
    flow.name = 'flow:' + t.id;
    group.add(flow);
  }
}

/** Top of the earth (under the paving, and the river bed) and the base underneath. */
function buildCap(group, mats) {
  const shape = new THREE.Shape(OUTLINE.map(([x, z]) => new THREE.Vector2(x, z)));
  // base slab underside
  const base = new THREE.ShapeGeometry(shape);
  base.rotateX(Math.PI / 2);
  base.translate(0, BLOCK.y0, 0);
  const bm = new THREE.Mesh(base, mats.base);
  bm.name = 'base';
  group.add(bm);
  // a grid over the footprint at the earth top (river bed profile beyond the wall)
  const xs = [], zs = [];
  for (let x = BLOCK.x0; x <= BLOCK.x1 + 0.01; x += 1) xs.push(Math.min(x, BLOCK.x1));
  for (let z = BLOCK.z0; z <= BLOCK.z1 + 0.01; z += 0.5) zs.push(Math.min(z, BLOCK.z1));
  const pos = [], idx = [];
  const id = (i, j) => j * xs.length + i;
  for (const z of zs) for (const x of xs) pos.push(x, earthTop(z) - 0.002, z);
  const inside = (x, z) => pointIn(x, z);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (!inside(cx, cz)) continue;
    idx.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const cap = new THREE.Mesh(g, mats.bed);
  cap.name = 'earth-top';
  cap.receiveShadow = true;
  group.add(cap);
}

function pointIn(x, z) {
  let c = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, zi] = OUTLINE[i], [xj, zj] = OUTLINE[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Coal holes and gully gratings in the paving, and the beer drop flaps at the pub. */
function buildPavingIron(group, M, surfaceAt) {
  const B = new Batcher();
  // every plate sits on the surface actually built there (sets and kit differ by a few cm)
  const disc = (x, z, r = 0.17) => {
    const y = surfaceAt(x, z);
    if (y === null || y < 0.05 || y > 0.2) return; // only on a pavement
    B.cyl(x, y, z, r, r, 0.008, M.iron, 16);
  };
  // a coal plate for every house frontage along both pavements
  for (let x = BLOCK.x0 + 1.6; x < BLOCK.x1 - 0.5; x += 3.4) {
    if (x > NOTCH.x0 - 0.3 && x < NOTCH.x1 + 0.3) continue;
    if (x > -5.4 && x < -1.1) continue; // the lane mouth
    disc(x, -4.75);
    disc(x + 1.2, 4.75);
  }
  // gully gratings at the kerbs, over the drains to the sewer
  for (let x = BLOCK.x0 + 6; x < BLOCK.x1; x += 15) {
    for (const z of [-3.62, 3.62]) {
      if (x > NOTCH.x0 - 0.5 && x < NOTCH.x1 + 0.5 && z < 0) continue;
      const y = surfaceAt(x, z);
      if (y === null || Math.abs(y) > 0.06) continue;
      B.box(x - 0.35, y - 0.01, z - 0.13, x + 0.35, y + 0.006, z + 0.13, M.iron);
    }
  }
  // the Hound & Hen's beer drop: two iron-bound timber flaps in the pavement
  const yd = surfaceAt(3.4, -4.8) ?? 0.12;
  B.box(2.95, yd - 0.01, -5.3, 3.85, yd + 0.012, -4.35, M.timber);
  B.box(3.39, yd, -5.3, 3.41, yd + 0.016, -4.35, M.iron);
  const root = new THREE.Group();
  root.name = 'paving-iron';
  B.build(root, { shadows: false });
  group.add(root);
}

export function buildGround(scene, M, surfaceAt) {
  const group = new THREE.Group();
  group.name = 'ground';
  const mats = {
    cellarWall: new THREE.MeshStandardMaterial({ map: brickTex([120, 84, 60], 0.45), roughness: 1, side: THREE.BackSide, emissive: 0x3a2a1a, emissiveIntensity: 0.25 }),
    cellarCeil: new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#2a1e14'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a3624'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 14, h); }), roughness: 1, side: THREE.BackSide }),
    cellarFloor: new THREE.MeshStandardMaterial({ map: brickTex([90, 72, 58]), roughness: 0.9, side: THREE.BackSide }),
    sewer: new THREE.MeshStandardMaterial({ map: brickTex([110, 56, 38]), roughness: 0.55, side: THREE.DoubleSide, emissive: 0x1c1410, emissiveIntensity: 0.5 }),
    flow: new THREE.MeshStandardMaterial({ color: 0x3a3424, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide }),
    base: new THREE.MeshBasicMaterial({ color: 0x0c0b0a }),
    bed: new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 1 }),
  };
  for (const m of Object.values(mats)) m.name = m.name || 'ground';
  // faces: outline edges, split where the notch opens the north edge
  for (let i = 0; i < OUTLINE.length; i++) {
    const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
    const isNotch = (a[0] === NOTCH.x0 && b[0] === NOTCH.x0) || (a[0] === NOTCH.x1 && b[0] === NOTCH.x1) || (a[1] === NOTCH.z1 && b[1] === NOTCH.z1);
    group.add(makeFace(a, b, 31 + i * 7, { notch: isNotch }));
  }
  buildCellars(group, M, mats);
  buildTubes(group, mats);
  buildCap(group, mats);
  buildPavingIron(group, M, surfaceAt);
  // ground parts take the notch cut too (their own faces already sit on it)
  group.traverse((o) => {
    if (!o.isMesh || o.name === 'face') return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) cutMaterial(m, { poche: false });
  });
  scene.add(group);
  return { group, mats };
}
