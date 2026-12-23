// Life on the street: posed and walking figures, a cat, a dog, gulls, chimney smoke and window flicker.
// The figures are simple jointed dolls in dark coats, in keeping with the miniature-film-set look
// (the same family as the wooden third-person doll). PROPOSAL: not character designs, not cast members.
import * as THREE from 'three';

const M = {};
function mats() {
  if (M.coat) return M;
  const std = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  Object.assign(M, {
    coat: std(0x231f1c), coatBrown: std(0x33261c), coatGrey: std(0x3a3a3c), cape: std(0x151b2a), trousers: std(0x1c1b1d),
    skin: std(0x9a7660, 0.7), hat: std(0x111012, 0.6), shawl: std(0x4a2a24), skirt: std(0x2a1f22), apron: std(0x8f8676),
    basket: std(0x6b4f2e), brass: new THREE.MeshStandardMaterial({ color: 0xb08a40, metalness: 0.8, roughness: 0.35 }),
    pole: std(0x2a1d12), dog: std(0x3d2b1e), cat: std(0x1b1715), gull: std(0xd8d6cf, 0.6), gullWing: std(0x8a8e94, 0.6),
    lens: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.6) }),
  });
  return M;
}

function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg);

/** A leg or arm with a hip/shoulder pivot and a knee/elbow pivot. */
function limb(len, r, upperMat, lowerMat = upperMat) {
  const hip = new THREE.Group();
  const up = mesh(new THREE.CapsuleGeometry(r, len * 0.5 - r * 2, 3, 6), upperMat, 0, -len * 0.25, 0);
  const knee = new THREE.Group(); knee.position.y = -len * 0.5;
  const lo = mesh(new THREE.CapsuleGeometry(r * 0.85, len * 0.5 - r * 2, 3, 6), lowerMat, 0, -len * 0.25, 0);
  knee.add(lo); hip.add(up, knee);
  hip.userData.knee = knee;
  return hip;
}

/** kind: man | woman | constable | lamplighter | child */
export function makeFigure(kind = 'man', { hat = 'bowler', coat, scale = 1 } = {}) {
  const m = mats();
  const g = new THREE.Group();
  g.name = 'figure:' + kind;
  const woman = kind === 'woman';
  const coatMat = coat || (kind === 'constable' ? m.cape : m.coat);
  const legL = limb(0.86, 0.06, m.trousers), legR = limb(0.86, 0.06, m.trousers);
  legL.position.set(-0.09, 0.88, 0); legR.position.set(0.09, 0.88, 0);
  g.add(legL, legR);
  if (woman) {
    g.add(mesh(lathe([[0, 0], [0.33, 0.02], [0.3, 0.35], [0.2, 0.9], [0.14, 1.05], [0, 1.05]], 12), m.skirt));
    legL.visible = legR.visible = false; // under the skirt; still animated for the gait
  } else {
    // frock or greatcoat to the knee
    g.add(mesh(lathe([[0, 0.52], [0.24, 0.52], [0.2, 0.9], [0.16, 1.05], [0, 1.05]], 12), coatMat));
  }
  g.add(mesh(lathe([[0, 0], [0.16, 0.02], [0.19, 0.18], [0.2, 0.38], [0.12, 0.47], [0, 0.48]], 12), woman ? m.shawl : coatMat, 0, 1.0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8), m.skin, 0, 1.5, 0));
  const head = mesh(new THREE.SphereGeometry(0.105, 12, 10), m.skin, 0, 1.62, 0);
  head.scale.set(0.92, 1.12, 1);
  g.add(head);
  const top = new THREE.Group(); top.position.y = 1.7; g.add(top);
  if (woman) {
    const sh = mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), m.shawl, 0, -0.06, -0.01);
    top.add(sh);
  } else if (kind === 'constable') {
    top.add(mesh(lathe([[0, 0.24], [0.06, 0.23], [0.11, 0.14], [0.125, 0.02], [0.15, 0.0], [0, 0]], 12), m.cape));
    top.add(mesh(new THREE.SphereGeometry(0.025, 6, 4), m.brass, 0, 0.12, 0.115));
  } else if (hat === 'topper') {
    top.add(mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.2, 12), m.hat, 0, 0.1, 0));
    top.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 14), m.hat, 0, 0.0, 0));
  } else if (hat === 'cap') {
    top.add(mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.06, 12), m.hat, 0, 0.02, -0.01));
    top.add(mesh(new THREE.BoxGeometry(0.16, 0.012, 0.09), m.hat, 0, 0.0, 0.1));
  } else {
    top.add(mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.hat, 0, 0.0, 0));
    top.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 14), m.hat, 0, 0.0, 0));
  }
  const armL = limb(0.68, 0.045, woman ? m.shawl : coatMat, woman ? m.shawl : coatMat);
  const armR = limb(0.68, 0.045, woman ? m.shawl : coatMat, woman ? m.shawl : coatMat);
  armL.position.set(-0.21, 1.42, 0); armR.position.set(0.21, 1.42, 0);
  g.add(armL, armR);
  if (kind === 'constable') {
    // bull's-eye lantern on the belt
    const lan = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 10), m.coatGrey, 0.14, 1.0, 0.16);
    lan.rotation.x = Math.PI / 2;
    g.add(lan, mesh(new THREE.CircleGeometry(0.04, 12), m.lens, 0.14, 1.0, 0.218));
  }
  g.scale.setScalar(scale);
  g.userData = { legL, legR, armL, armR, head, kind, phase: Math.random() * 6 };
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  return g;
}

export function poseFigure(f, pose) {
  const { legL, legR, armL, armR } = f.userData;
  const set = (l, a, k = 0, z = 0) => { l.rotation.set(a, 0, z); l.userData.knee.rotation.x = k; };
  set(legL, 0); set(legR, 0); set(armL, 0.05, 0, 0.06); set(armR, 0.05, 0, -0.06);
  if (pose === 'sit') { set(legL, -1.45, 1.4); set(legR, -1.35, 1.5); set(armL, -0.5, -0.6); set(armR, -0.5, -0.6); }
  if (pose === 'sit-slump') { set(legL, -1.5, 0.2, -0.1); set(legR, -1.4, 0.6, 0.12); set(armL, -0.2, 0, 0.25); set(armR, 0.1, 0, -0.35); f.userData.head.rotation.x = 0.45; }
  if (pose === 'lean') { set(legL, 0.0); set(legR, -0.55, 1.0); set(armL, -0.35, -1.6, 0.2); set(armR, -0.35, -1.6, -0.2); }
  if (pose === 'talk') { set(armR, -0.6, -0.9); }
  if (pose === 'basket') { set(armL, -0.25, -1.3); }
  if (pose === 'reach') { set(armR, -2.6, 0.1, -0.1); set(armL, -1.9, -0.2, 0.15); }
  if (pose === 'hands-back') { set(armL, 0.35, -0.4, 0.25); set(armR, 0.35, -0.4, -0.25); }
  if (pose === 'look-down') { f.userData.head.rotation.x = 0.35; }
}

function walkAnim(f, phase, amt) {
  const { legL, legR, armL, armR } = f.userData;
  const s = Math.sin(phase);
  legL.rotation.x = s * 0.42 * amt; legR.rotation.x = -s * 0.42 * amt;
  legL.userData.knee.rotation.x = Math.max(0, -s) * 0.6 * amt;
  legR.userData.knee.rotation.x = Math.max(0, s) * 0.6 * amt;
  armL.rotation.x = -s * 0.32 * amt; armR.rotation.x = s * 0.32 * amt;
}

/** Walks a figure along waypoints; waits when the player is in the way or near a hidden reset point. */
class Walker {
  constructor(fig, pts, { speed = 1.1, pingpong = true, pauses = {}, hideAt = null } = {}) {
    Object.assign(this, { fig, pts, speed, pingpong, pauses, hideAt });
    this.i = 1; this.dir = 1; this.wait = 0; this.phase = 0;
    fig.position.set(pts[0][0], 0, pts[0][1]);
  }
  update(dt, ctx) {
    const f = this.fig;
    if (this.wait > 0) { this.wait -= dt; walkAnim(f, this.phase, 0); return; }
    const [tx, tz] = this.pts[this.i];
    const dx = tx - f.position.x, dz = tz - f.position.z, d = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    let dy = yaw - f.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    f.rotation.y += dy * Math.min(1, dt * 4);
    // polite: stop for the player standing in the way
    const pb = ctx.player.body;
    const ahead = ((pb.x - f.position.x) * Math.sin(f.rotation.y) + (pb.z - f.position.z) * Math.cos(f.rotation.y));
    if (Math.hypot(pb.x - f.position.x, pb.z - f.position.z) < 1.1 && ahead > 0) { walkAnim(f, this.phase, 0.0); return; }
    if (d < 0.08) {
      const key = this.i + (this.dir > 0 ? '+' : '-');
      if (this.pauses[this.i]) this.wait = this.pauses[this.i] * (0.7 + Math.random() * 0.6);
      if (this.hideAt !== null && this.i === this.pts.length - 1) {
        // reset to the start out of the player's sight
        const [sx, sz] = this.pts[0];
        if (Math.hypot(pb.x - sx, pb.z - sz) > 22 && Math.hypot(pb.x - f.position.x, pb.z - f.position.z) > 22) {
          f.position.set(sx, 0, sz); this.i = 1; return;
        }
        this.wait = 2; return;
      }
      void key;
      if (this.i === this.pts.length - 1 && this.pingpong) this.dir = -1;
      else if (this.i === 0) this.dir = 1;
      this.i = Math.max(0, Math.min(this.pts.length - 1, this.i + this.dir));
      if (!this.pingpong && this.i === this.pts.length - 1 && this.hideAt === null) this.i = 0;
      return;
    }
    const step = Math.min(d, this.speed * dt);
    f.position.x += (dx / d) * step; f.position.z += (dz / d) * step;
    this.phase += step * 3.4;
    walkAnim(f, this.phase, 1);
  }
}

function makeDog() {
  const m = mats();
  const g = new THREE.Group(); g.name = 'dog';
  const body = mesh(new THREE.CapsuleGeometry(0.12, 0.42, 4, 8), m.dog, 0, 0.42, 0); body.rotation.x = Math.PI / 2; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.55, 0.32); g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), m.dog));
  const snout = mesh(new THREE.CapsuleGeometry(0.045, 0.09, 3, 6), m.dog, 0, -0.03, 0.11); snout.rotation.x = Math.PI / 2; head.add(snout);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.035, 0.08, 4), m.dog, s * 0.055, 0.09, -0.02); e.rotation.z = -s * 0.3; head.add(e); }
  const tail = mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.28, 5), m.dog, 0, 0.52, -0.36); tail.rotation.x = -0.9; g.add(tail);
  const legs = [];
  for (const [x, z] of [[-0.08, 0.2], [0.08, 0.2], [-0.08, -0.2], [0.08, -0.2]]) {
    const p = new THREE.Group(); p.position.set(x, 0.36, z);
    p.add(mesh(new THREE.CapsuleGeometry(0.03, 0.26, 3, 5), m.dog, 0, -0.17, 0)); g.add(p); legs.push(p);
  }
  g.userData = { legs, head, tail };
  return g;
}

function makeCat() {
  const m = mats();
  const g = new THREE.Group(); g.name = 'cat';
  g.add(mesh(lathe([[0, 0], [0.09, 0.01], [0.1, 0.08], [0.07, 0.2], [0.05, 0.25], [0, 0.26]], 10), m.cat));
  const head = new THREE.Group(); head.position.set(0, 0.3, 0.02); g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), m.cat));
  for (const s of [-1, 1]) head.add(mesh(new THREE.ConeGeometry(0.022, 0.05, 4), m.cat, s * 0.035, 0.055, 0));
  const tail = mesh(new THREE.TorusGeometry(0.11, 0.014, 4, 10, Math.PI * 1.1), m.cat, 0.02, 0.02, -0.02);
  tail.rotation.x = Math.PI / 2; g.add(tail);
  g.userData = { head, tail };
  return g;
}

function makeGull() {
  const m = mats();
  const g = new THREE.Group(); g.name = 'gull';
  const body = mesh(new THREE.CapsuleGeometry(0.05, 0.16, 3, 6), m.gull); body.rotation.x = Math.PI / 2; g.add(body);
  g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), m.gull, 0, 0.03, 0.12));
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.03, 0.02, 0);
    const blade = mesh(new THREE.BoxGeometry(0.34, 0.01, 0.12), m.gullWing, s * 0.17, 0, 0); w.add(blade);
    g.add(w); wings.push({ w, s });
  }
  g.userData = { wings };
  return g;
}

/** Chimney smoke and kitchen steam: instanced camera-facing puffs that rise, drift east and fade. */
function smoke(scene, tex, emitters, perEmitter) {
  const count = emitters.length * perEmitter;
  if (!count) return null;
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { map: { value: tex }, time: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 sData; // x,y,z emitter, w: seed
      attribute vec4 sKind; // life, rise, size, alpha
      attribute vec3 sTint;
      uniform float time;
      varying vec2 vUv; varying float vA; varying vec3 vTint;
      void main() {
        vUv = uv;
        float life = sKind.x;
        float age = fract(time / life + sData.w);
        vec3 c = sData.xyz;
        c.y += age * sKind.y;
        c.x += age * age * 2.4 + sin(time * 0.6 + sData.w * 30.0) * 0.25 * age;
        c.z += sin(time * 0.4 + sData.w * 17.0) * 0.3 * age;
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        float s = sKind.z * (0.35 + age * 1.6);
        mv.xy += position.xy * s;
        vA = sKind.w * smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.55, 1.0, age));
        vTint = sTint;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying float vA; varying vec3 vTint;
      void main() {
        float a = texture2D(map, vUv).a * vA;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vTint, a);
        #include <colorspace_fragment>
      }`,
  });
  const im = new THREE.InstancedMesh(geo, mat, count);
  im.frustumCulled = false;
  im.renderOrder = 9;
  const data = new Float32Array(count * 4), kind = new Float32Array(count * 4), tint = new Float32Array(count * 3);
  let i = 0;
  for (const e of emitters) {
    for (let k = 0; k < perEmitter; k++, i++) {
      data.set([e.x, e.y, e.z, k / perEmitter + Math.random() * 0.1], i * 4);
      if (e.kind === 'steam') { kind.set([3.2, 1.8, 0.55, 0.32], i * 4); tint.set([0.62, 0.58, 0.54], i * 3); }
      else { kind.set([11, 6.5, 0.9, 0.26], i * 4); tint.set([0.16, 0.15, 0.15], i * 3); }
    }
  }
  geo.setAttribute('sData', new THREE.InstancedBufferAttribute(data, 4));
  geo.setAttribute('sKind', new THREE.InstancedBufferAttribute(kind, 4));
  geo.setAttribute('sTint', new THREE.InstancedBufferAttribute(tint, 3));
  im.name = 'smoke';
  scene.add(im);
  return im;
}

/**
 * Populate the street. world: CollisionWorld (heights + solids), built: buildScene() result.
 * Returns { update(dt, time, player), figures } and adds solids for the standing figures.
 */
export function populate(scene, world, built, { lowfx = false } = {}) {
  const live = new THREE.Group(); live.name = 'life'; scene.add(live);
  const yAt = (x, z) => world.heightAt(x, z) ?? 0;
  const statics = [];
  const place = (f, x, z, yaw, pose, solid = true) => {
    f.position.set(x, yAt(x, z), z); f.rotation.y = yaw; poseFigure(f, pose); live.add(f);
    if (solid && world.penetration(x, z, 0.22) === 0) world.addSolid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 'figure');
    statics.push(f);
    return f;
  };
  // yaw follows atan2(dx, dz): 0 faces south (+z), PI faces north, PI/2 east, -PI/2 west
  // the lamplighter at his lamp in front of the music hall, pole raised to the burner
  const ll = place(makeFigure('man', { hat: 'cap', coat: mats().coatBrown }), -25.55, 4.3, 0.75, 'reach');
  const pole = mesh(new THREE.CylinderGeometry(0.014, 0.018, 2.5, 6), mats().pole, 0.24, 2.55, 0.18);
  pole.rotation.x = -0.32; pole.rotation.z = -0.1; ll.add(pole);
  // two neighbours talking under the lamp outside the patched shopfronts
  place(makeFigure('woman'), 19.35, 4.35, Math.PI / 2 + 0.25, 'basket');
  place(makeFigure('man', { hat: 'bowler', coat: mats().coatGrey }), 20.45, 4.3, -Math.PI / 2 - 0.2, 'talk');
  // a man leaning on the west corner of the pub front (clear of Lizzie)
  place(makeFigure('man', { hat: 'cap' }), -0.8, -5.12, 0.15, 'lean');
  // a woman with her basket at the fishmonger's slab
  place(makeFigure('woman'), 16.3, 4.55, 0.0, 'basket');
  // a sailor watching the river from the top of the stairs
  place(makeFigure('man', { hat: 'cap', coat: mats().cape }), 34.25, 40.4, 0.15, 'hands-back');
  // a drunk asleep against the bonded warehouse
  place(makeFigure('man', { hat: 'bowler', coat: mats().coatBrown }), -50.6, -5.12, 0.0, 'sit-slump');
  // a child sitting on the kerb
  place(makeFigure('child', { hat: 'cap', scale: 0.68 }), -11.2, -3.98, 0.0, 'sit');
  // a woman in a doorway on the dockside
  place(makeFigure('woman'), 58.2, 24.6, 0.0, 'look-down');

  // walkers
  const walkers = [];
  const pc = makeFigure('constable'); live.add(pc); poseFigure(pc, 'hands-back');
  walkers.push(new Walker(pc, [[-15, -4.45], [5.6, -4.45], [6.3, -3.95], [7.4, -3.95], [8.1, -4.35], [38, -4.35]], { speed: 0.95, pauses: { 0: 6, 5: 7, 2: 2 } }));
  const nw = makeFigure('man', { hat: 'topper' }); live.add(nw);
  walkers.push(new Walker(nw, [[-3.25, -15.5], [-3.25, -6.2], [-2.6, -3.0], [1.8, 3.9], [12.8, 3.85], [15.0, 3.75], [18.2, 3.7], [21.8, 3.7], [29.6, 4.0], [33.0, 6.5], [33.0, 21.5]], { speed: 1.25, pingpong: false, hideAt: true }));
  if (!lowfx) {
    const ww = makeFigure('woman'); live.add(ww);
    walkers.push(new Walker(ww, [[-44, 4.3], [-36, 4.35], [-26.4, 3.75], [-24.4, 3.75], [-17.8, 3.45], [-14.4, 3.45], [-9, 4.3]], { speed: 0.85, pauses: { 0: 9, 6: 9 } }));
  }

  // animals
  const cat = makeCat(); cat.position.set(-16.55, yAt(-16.55, -5.32), -5.32); cat.rotation.y = 0.3; live.add(cat);
  const dog = makeDog(); live.add(dog);
  const dogS = { x: -8, z: 1.2, tx: 2, tz: -1, wait: 0, phase: 0 };
  dog.position.set(dogS.x, 0, dogS.z);
  const gulls = [];
  for (const [x, z] of [[40.5, 46.55], [44.2, 46.5], [52.6, 46.55], [58.4, 46.5]]) {
    const h = world.heightAt(x, z);
    if (h === null) continue;
    const gl = makeGull(); gl.position.set(x, h, z); gl.rotation.y = Math.PI + (Math.random() - 0.5);
    for (const { w, s } of gl.userData.wings) w.rotation.z = s * 1.25;
    live.add(gl); gulls.push({ g: gl, perched: true });
  }
  for (let i = 0; i < 3; i++) {
    const gl = makeGull(); live.add(gl);
    gulls.push({ g: gl, perched: false, r: 9 + i * 3, a: i * 2.1, h: 8 + i * 1.5, w: 0.28 + i * 0.05, cx: 47 + i * 4, cz: 63 });
  }

  // smoke from a share of the chimneys, steam from the eel and pie house and the laundry copper
  const emitters = (built.smoke || []).filter((_, i) => i % (lowfx ? 4 : 2) === 0);
  emitters.push({ x: 9.4, y: 2.4, z: 5.2, kind: 'steam' }, { x: 8.4, y: 2.6, z: 5.25, kind: 'steam' }, { x: -19.8, y: 9.4, z: -11.2, kind: 'steam' });
  const sm = smoke(scene, built.T.fog, emitters, lowfx ? 4 : 7);

  const cards = (built.cards || []).slice(0, 6);
  const base = cards.map((c) => c.color.clone());

  function pushPlayer(player) {
    const b = player.body;
    for (const w of walkers) {
      const f = w.fig, dx = b.x - f.position.x, dz = b.z - f.position.z, d = Math.hypot(dx, dz);
      if (d < 0.5 && d > 1e-4) {
        const nx = f.position.x + (dx / d) * 0.5, nz = f.position.z + (dz / d) * 0.5;
        if (world.penetration(nx, nz, 0.3) === 0 && world.heightAt(nx, nz) !== null) { b.x = nx; b.z = nz; }
      }
    }
  }

  return {
    group: live,
    figures: [...statics, ...walkers.map((w) => w.fig)],
    update(dt, time, player) {
      const ctx = { player };
      for (const w of walkers) {
        w.update(dt, ctx);
        w.fig.position.y = yAt(w.fig.position.x, w.fig.position.z);
      }
      pushPlayer(player);
      // breathing / small shifts of weight for the standing figures
      for (const [i, f] of statics.entries()) f.userData.head.rotation.y = Math.sin(time * 0.3 + i * 1.7) * 0.25;
      // the cat watches you when you come close
      const b = player.body;
      const cd = Math.hypot(b.x - cat.position.x, b.z - cat.position.z);
      const want = cd < 5 ? Math.atan2(b.x - cat.position.x, b.z - cat.position.z) - cat.rotation.y : Math.sin(time * 0.2) * 0.6;
      cat.userData.head.rotation.y += (Math.atan2(Math.sin(want), Math.cos(want)) - cat.userData.head.rotation.y) * Math.min(1, dt * 3);
      cat.userData.tail.rotation.z = Math.sin(time * 1.3) * 0.25;
      // the dog wanders the carriageway near you, stopping to sniff
      if (dogS.wait > 0) {
        dogS.wait -= dt;
        dog.userData.head.rotation.x = 0.5 + Math.sin(time * 6) * 0.08;
        for (const l of dog.userData.legs) l.rotation.x *= 0.8;
      } else {
        const dx = dogS.tx - dogS.x, dz = dogS.tz - dogS.z, d = Math.hypot(dx, dz);
        if (d < 0.15) {
          dogS.wait = 1.5 + Math.random() * 4.5;
          dogS.tx = THREE.MathUtils.clamp(b.x + (Math.random() - 0.5) * 30, -42, 42);
          dogS.tz = (Math.random() - 0.5) * 5.4;
        } else {
          const st = Math.min(d, 1.5 * dt);
          dogS.x += (dx / d) * st; dogS.z += (dz / d) * st;
          let dy = Math.atan2(dx, dz) - dog.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          dog.rotation.y += dy * Math.min(1, dt * 5);
          dogS.phase += st * 9;
          const L = dog.userData.legs;
          L[0].rotation.x = L[3].rotation.x = Math.sin(dogS.phase) * 0.6;
          L[1].rotation.x = L[2].rotation.x = -Math.sin(dogS.phase) * 0.6;
          dog.userData.head.rotation.x = 0;
        }
      }
      dog.position.set(dogS.x, 0, dogS.z);
      dog.userData.tail.rotation.z = Math.sin(time * 9) * 0.4;
      // gulls
      for (const q of gulls) {
        if (q.perched) { q.g.rotation.y += Math.sin(time * 0.7 + q.g.position.x) * 0.002; continue; }
        q.a += q.w * dt;
        q.g.position.set(q.cx + Math.cos(q.a) * q.r, q.h + Math.sin(q.a * 2) * 0.6, q.cz + Math.sin(q.a) * q.r);
        q.g.rotation.y = -q.a; q.g.rotation.z = 0.25;
        const flap = Math.sin(time * 7 + q.r) * 0.5;
        for (const { w, s } of q.g.userData.wings) w.rotation.z = s * flap;
      }
      if (sm) sm.material.uniforms.time.value = time;
      // lit windows: each card material breathes a little, like gas and candle light behind glass
      for (const [i, c] of cards.entries()) {
        const f = 1 + 0.045 * Math.sin(time * (1.3 + i * 0.37) + i) + 0.025 * Math.sin(time * (7.1 + i) + i * 2.3);
        c.color.copy(base[i]).multiplyScalar(f);
      }
    },
  };
}
