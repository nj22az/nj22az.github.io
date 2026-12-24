// Character collision for a level, walkable street slice.
// Pure JS (no three.js) so it runs in Node unit tests and in the browser.
//
// Model: the player is a vertical capsule seen from above as a circle of
// radius r. Solids are axis-aligned boxes in plan (x/z), full height.
// Floors are axis-aligned rectangles with a height. A position is only
// valid when it is over a floor and no solid overlaps the circle, and the
// floor height change from the current position is within STEP_UP.
// Anything without a floor (river, voids behind facades) is therefore
// unreachable: the player cannot fall.

export const PLAYER = {
  radius: 0.3,
  eye: 1.58,
  walk: 1.7,
  run: 3.6,
  stepUp: 0.32,
};

export class CollisionWorld {
  constructor() {
    this.solids = [];
    this.motionGates = []; // Small moving obstacles are tested outside the static spatial hash.
    this.floors = [];
    this.fields = [];      // height rasters from imported film sets (checked before rect floors)
    this._hash = null;     // spatial hash of solids, rebuilt when solids change
    this._hashN = -1;
    this._stamp = 0;
  }

  /**
   * Add a height raster {x0, z0, cell, nx, nz, h: Int16Array of centimetres, NONE = -32768}.
   * Where a cell has a height it wins over rectangle floors; empty cells fall back to them.
   */
  addHeightField(f) {
    this.fields.push(f);
    return f;
  }

  _buildHash() {
    const C = 2;
    const map = new Map();
    for (const s of this.solids) {
      s._q = 0;
      for (let i = Math.floor(s.x0 / C); i <= Math.floor(s.x1 / C); i++) {
        for (let j = Math.floor(s.z0 / C); j <= Math.floor(s.z1 / C); j++) {
          const k = i * 73856093 ^ j * 19349663;
          let b = map.get(k);
          if (!b) map.set(k, (b = []));
          b.push(s);
        }
      }
    }
    this._hash = map;
    this._hashN = this.solids.length;
  }

  /** Solids whose boxes may touch the rectangle. */
  near(x0, z0, x1, z1) {
    if (this._hashN !== this.solids.length) this._buildHash();
    const C = 2;
    const out = [];
    const st = ++this._stamp;
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) {
      for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) {
        const b = this._hash.get(i * 73856093 ^ j * 19349663);
        if (!b) continue;
        for (const s of b) {
          if (s._q === st) continue;
          s._q = st;
          out.push(s);
        }
      }
    }
    return out;
  }

  addSolid(x0, z0, x1, z1, tag = '') {
    const s = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), tag };
    this.solids.push(s);
    return s;
  }

  addFloor(x0, z0, x1, z1, y = 0, tag = '') {
    const f = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y, tag };
    this.floors.push(f);
    return f;
  }

  /** Highest floor under the point, or null when there is no floor (void / water). */
  heightAt(x, z) {
    for (const f of this.fields) {
      const i = Math.floor((x - f.x0) / f.cell), j = Math.floor((z - f.z0) / f.cell);
      if (i < 0 || j < 0 || i >= f.nx || j >= f.nz) continue;
      const v = f.h[j * f.nx + i];
      if (v !== -32768) return v / 100;
    }
    let h = null;
    for (const f of this.floors) {
      if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) {
        if (h === null || f.y > h) h = f.y;
      }
    }
    return h;
  }

  /** Deepest overlap between a circle and any solid (0 when free). */
  penetration(x, z, r) {
    let worst = 0;
    for (const s of this.near(x - r, z - r, x + r, z + r)) {
      const d = circleBoxOverlap(x, z, r, s);
      if (d > worst) worst = d;
    }
    return worst;
  }

  /** Push a circle out of all solids. Returns {x, z}. */
  resolve(x, z, r, iterations = 4) {
    for (let it = 0; it < iterations; it++) {
      let moved = false;
      for (const s of this.near(x - r, z - r, x + r, z + r)) {
        // quick reject
        if (x + r < s.x0 || x - r > s.x1 || z + r < s.z0 || z - r > s.z1) continue;
        const cx = clamp(x, s.x0, s.x1);
        const cz = clamp(z, s.z0, s.z1);
        let dx = x - cx;
        let dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 > r * r) continue;
        if (d2 > 1e-12) {
          const d = Math.sqrt(d2);
          const push = r - d + 1e-5;
          x += (dx / d) * push;
          z += (dz / d) * push;
        } else {
          // centre inside the box: leave by the nearest face
          const exits = [
            [s.x0 - r - x, 0], [s.x1 + r - x, 0],
            [0, s.z0 - r - z], [0, s.z1 + r - z],
          ];
          exits.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          x += exits[0][0];
          z += exits[0][1];
        }
        moved = true;
      }
      if (!moved) break;
    }
    return { x, z };
  }

  /**
   * Move a body {x, y, z} by (dx, dz), sliding along walls, never leaving a floor,
   * never stepping up more than stepUp, never tunnelling (sub-stepped).
   */
  move(body, dx, dz, r = PLAYER.radius, stepUp = PLAYER.stepUp) {
    const len = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(len / (r * 0.45)));
    const sx = dx / steps;
    const sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      if (!this._tryStep(body, sx, sz, r, stepUp)) {
        // slide: try each axis on its own
        const okX = this._tryStep(body, sx, 0, r, stepUp);
        const okZ = this._tryStep(body, 0, sz, r, stepUp);
        if (!okX && !okZ) break;
      }
    }
    return body;
  }

  _tryStep(body, sx, sz, r, stepUp) {
    if (sx === 0 && sz === 0) return false;
    const p = this.resolve(body.x + sx, body.z + sz, r);
    // resolution must not throw us further than the step plus the radius
    if (Math.hypot(p.x - body.x, p.z - body.z) > Math.hypot(sx, sz) + r) return false;
    if (this.penetration(p.x, p.z, r) > 1e-3) return false;
    // the floor must support the whole footprint: test centre and four rim points
    const h = this.supportHeight(p.x, p.z, r * 0.7);
    if (h === null) return false;
    if (h - body.y > stepUp) return false;
    if (!this.segmentClear(body.x, body.z, p.x, p.z)) return false;
    if(this.motionGates.some(g=>!g(body.x,body.z,p.x,p.z,r)))return false;
    body.x = p.x;
    body.z = p.z;
    body.y = h;
    return true;
  }

  /** Floor height under the centre, provided every rim sample also has a floor. */
  supportHeight(x, z, rr) {
    const c = this.heightAt(x, z);
    if (c === null) return null;
    for (const [ox, oz] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr]]) {
      if (this.heightAt(x + ox, z + oz) === null) return null;
    }
    return c;
  }

  /** True when the straight segment between two centres crosses no solid. */
  segmentClear(x0, z0, x1, z1) {
    return this.raycast(x0, z0, x1, z1, 0) >= 1;
  }

  /**
   * 2D ray vs boxes (expanded by pad). Returns the smallest t in [0,1] where the
   * segment enters a box, or 1 when clear. Used for camera collision and tests.
   */
  raycast(x0, z0, x1, z1, pad = 0) {
    let best = 1;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const cand = Math.abs(dx) + Math.abs(dz) > 60 ? this.solids
      : this.near(Math.min(x0, x1) - pad, Math.min(z0, z1) - pad, Math.max(x0, x1) + pad, Math.max(z0, z1) + pad);
    for (const s of cand) {
      const t = segBox(x0, z0, dx, dz, s.x0 - pad, s.z0 - pad, s.x1 + pad, s.z1 + pad);
      if (t !== null && t < best) best = t;
    }
    return best;
  }

  /** Which solid (if any) contains a point. */
  solidAt(x, z) {
    return this.near(x, z, x, z).find((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) || null;
  }
}

export function circleBoxOverlap(x, z, r, s) {
  const cx = clamp(x, s.x0, s.x1);
  const cz = clamp(z, s.z0, s.z1);
  const dx = x - cx;
  const dz = z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return 0;
  if (d2 > 1e-12) return r - Math.sqrt(d2);
  // centre inside
  return r + Math.min(x - s.x0, s.x1 - x, z - s.z0, s.z1 - z);
}

function segBox(x0, z0, dx, dz, bx0, bz0, bx1, bz1) {
  let tmin = 0;
  let tmax = 1;
  for (const [o, d, lo, hi] of [[x0, dx, bx0, bx1], [z0, dz, bz0, bz1]]) {
    if (Math.abs(d) < 1e-12) {
      if (o <= lo || o >= hi) return null;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  // starting inside counts as a hit at 0 only if we are strictly inside
  return tmin;
}

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
