// Player: body state, dual input (WASD + PointerLock/drag look + After the Rain frosted virtual thumbstick), first/third-person camera.
import * as THREE from 'three';
import { PLAYER } from './physics.js?v=hound-swing-r02';

export class Player {
  constructor(world, camera, spawn) {
    this.world = world;
    this.camera = camera;
    this.spawn = spawn;
    this.body = { x: spawn.x, z: spawn.z, y: world.heightAt(spawn.x, spawn.z) };
    this.yaw = spawn.yaw;
    this.pitch = -0.05;
    this.mode = 'first'; // 'first' | 'third'
    this.input = { forward: 0, strafe: 0, turn: 0, run: false };
    this.eyeY = this.body.y + PLAYER.eye;
    this.camDist = 3.2;
    this.camSmooth = new THREE.Vector3();
    this.bob = 0;
    this.speed = 0;
    this.pawn = makePawn();
    this.pawn.visible = false;
  }

  reset() {
    this.teleport(this.spawn.x, this.spawn.z, this.spawn.yaw);
    this.pitch = -0.05;
  }

  teleport(x, z, yaw = this.yaw) {
    const h = this.world.heightAt(x, z);
    if (h === null) throw new Error('teleport target has no floor');
    const p = this.world.resolve(x, z, PLAYER.radius);
    this.body.x = p.x; this.body.z = p.z; this.body.y = this.world.heightAt(p.x, p.z);
    this.yaw = yaw;
    this.eyeY = this.body.y + PLAYER.eye;
    this.camSmooth.set(0, 0, 0);
  }

  forwardVec() { return { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; }

  /** Advance the simulation; the same path is used by keyboard, touch and the autopilot. */
  step(dt) {
    const i = this.input;
    this.yaw -= i.turn * 2.0 * dt;
    let f = i.forward, s = i.strafe;
    const len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; }
    const speed = i.run ? PLAYER.run : PLAYER.walk;
    const fw = this.forwardVec();
    const rx = -fw.z, rz = fw.x; // right vector: (-cos yaw, sin yaw)
    const dx = (fw.x * f + rx * s) * speed * dt;
    const dz = (fw.z * f + rz * s) * speed * dt;
    const px = this.body.x, pz = this.body.z;
    if(dt>0)this.onBeforeMove?.(px,pz,dx/dt,dz/dt);
    this.world.move(this.body, dx, dz);
    const moved = Math.hypot(this.body.x - px, this.body.z - pz);
    this.speed = dt > 0 ? moved / dt : 0;
    this.bob += moved * 2.2;
    const targetEye = this.body.y + PLAYER.eye;
    this.eyeY += (targetEye - this.eyeY) * Math.min(1, dt * 10);
  }

  updateCamera(dt) {
    const cam = this.camera;
    const fw = this.forwardVec();
    if (this.mode === 'first') {
      const bobY = Math.sin(this.bob * 2) * 0.018 * Math.min(1, this.speed / 1.5);
      cam.position.set(this.body.x, this.eyeY + bobY, this.body.z);
      cam.rotation.set(this.pitch, this.yaw + Math.PI, 0, 'YXZ');
      this.pawn.visible = false;
      return;
    }
    this.pawn.visible = true;
    this.pawn.position.set(this.body.x, this.body.y, this.body.z);
    this.pawn.rotation.y = this.yaw;
    animatePawn(this.pawn, this.bob, this.speed);
    const tx = this.body.x, ty = this.body.y + 1.45, tz = this.body.z;
    const pitch = THREE.MathUtils.clamp(this.pitch, -0.6, 0.5);
    const horiz = Math.cos(pitch) * this.camDist;
    let cx = tx - fw.x * horiz, cz = tz - fw.z * horiz;
    const t = this.world.raycast(tx, tz, cx, cz, 0.22);
    const k = Math.max(0.12, t);
    cx = tx + (cx - tx) * k; cz = tz + (cz - tz) * k;
    const cy = ty - Math.sin(pitch) * this.camDist * k + 0.25;
    const want = new THREE.Vector3(cx, cy, cz);
    if (this.camSmooth.lengthSq() === 0) this.camSmooth.copy(want);
    const wantD = Math.hypot(cx - tx, cz - tz), curD = Math.hypot(this.camSmooth.x - tx, this.camSmooth.z - tz);
    const a = wantD < curD ? 1 : Math.min(1, dt * 4);
    this.camSmooth.lerp(want, a);
    cam.position.copy(this.camSmooth);
    cam.lookAt(tx, ty + 0.1, tz);
  }
}

// ---------------------------------------------------------------- After the Rain Dual Input System
export class Input {
  constructor(el, player, hooks) {
    this.p = player;
    this.keys = new Set();
    this.hooks = hooks;
    this.joy = { x: 0, y: 0 };
    this.stickPointerId = null;
    this.lookPointerId = null;
    this.lookStart = { x: 0, y: 0, t: 0, moved: false };
    this.activePointers = new Map();

    // Keyboard
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => this.keys.clear());

    // Reveal frosted thumbstick on hybrid touch devices on first touch
    window.addEventListener('touchstart', () => document.body.classList.add('has-touch'), { once: true, passive: true });

    // Bottom-Left Frosted Virtual Thumbstick (pointer-captured, identical to After the Rain)
    this.stick = document.getElementById('thumbstick');
    this.knob = document.getElementById('thumbstick-knob');
    if (this.stick && this.knob) {
      this.stick.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.stickPointerId = e.pointerId;
        this.stick.setPointerCapture(e.pointerId);
        this.stick.classList.add('active');
        this.updateStick(e);
      });
      this.stick.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        this.updateStick(e);
      });
      const releaseStick = (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        this.stickPointerId = null;
        this.joy.x = 0;
        this.joy.y = 0;
        this.knob.style.transform = 'translate(0px, 0px)';
        this.stick.classList.remove('active');
      };
      this.stick.addEventListener('pointerup', releaseStick);
      this.stick.addEventListener('pointercancel', releaseStick);
    }

    // Desktop double-click Pointer Lock (Escape exits cleanly)
    el.addEventListener('dblclick', () => {
      if (!this.hooks.isModalOpen?.()) el.requestPointerLock?.();
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === el && !this.hooks.isModalOpen?.()) {
        this.look(e.movementX * 0.72, e.movementY * 0.72);
      }
    });

    // Unified Pointer Drag Look & Quick-Tap Inspect (works identically on mouse, trackpad, iPhone & iPad)
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1 && this.lookPointerId === null) {
        this.lookPointerId = e.pointerId;
        this.lookStart = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      }
    });
    el.addEventListener('pointermove', (e) => {
      const prev = this.activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;
      if (e.pointerId === this.lookPointerId && document.pointerLockElement !== el) {
        if (Math.hypot(e.clientX - this.lookStart.x, e.clientY - this.lookStart.y) > 9) {
          this.lookStart.moved = true;
        }
        if (this.lookStart.moved && !this.hooks.isModalOpen?.()) {
          const sens = e.pointerType === 'touch' ? 1.15 : 0.92;
          this.look(dx * sens, dy * sens);
        }
      }
    });
    const endPointer = (e) => {
      this.activePointers.delete(e.pointerId);
      if (e.pointerId === this.lookPointerId) {
        if (!this.lookStart.moved && (performance.now() - this.lookStart.t) < 320 && !this.hooks.isModalOpen?.()) {
          this.hooks.inspect();
        }
        this.lookPointerId = null;
      }
    };
    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);

    // Wheel adjusts third-person follow distance
    el.addEventListener('wheel', (e) => {
      this.p.camDist = THREE.MathUtils.clamp(this.p.camDist + Math.sign(e.deltaY) * 0.3, 1.8, 5);
    }, { passive: true });
  }

  updateStick(e) {
    const rect = this.stick.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = (e.clientX - cx) / maxR;
    let dy = (e.clientY - cy) / maxR;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    this.joy.x = dx;
    this.joy.y = dy; // down is +y, up is -y (inverted to forward in apply())
    this.knob.style.transform = `translate(${dx * maxR}px, ${dy * maxR}px)`;
  }

  key(e, down) {
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (down) {
      if (k === 'e' || k === 'enter') this.hooks.inspect();
      if (k === 'v') this.hooks.toggleCam();
      if (k === 'r') this.hooks.reset();
      if (k === 'm') this.hooks.toggleMap();
      if (k === 'h' || k === '?') this.hooks.toggleHelp();
      if (k === 't') this.hooks.toggleLens();
      if (k === 'escape') this.hooks.close();
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'q'].includes(k)) {
      e.preventDefault();
      if (down) this.keys.add(k); else this.keys.delete(k);
    }
  }

  look(dx, dy) {
    this.p.yaw -= dx * 0.0042;
    this.p.pitch = THREE.MathUtils.clamp(this.p.pitch - dy * 0.0036, -1.2, 1.1);
  }

  /** Write this frame's intent into player.input (unless the autopilot owns it). */
  apply() {
    const k = this.keys;
    const i = this.p.input;
    let f = 0, s = 0, turn = 0;
    if (k.has('w') || k.has('arrowup')) f += 1;
    if (k.has('s') || k.has('arrowdown')) f -= 1;
    if (k.has('d')) s += 1;
    if (k.has('a')) s -= 1;
    if (k.has('arrowright')) turn += 1;
    if (k.has('arrowleft')) turn -= 1;
    const dz = 0.14;
    const jx = Math.abs(this.joy.x) > dz ? this.joy.x : 0;
    const jy = Math.abs(this.joy.y) > dz ? this.joy.y : 0;
    f += -jy;
    s += jx;
    i.forward = THREE.MathUtils.clamp(f, -1, 1);
    i.strafe = THREE.MathUtils.clamp(s, -1, 1);
    i.turn = turn;
    i.run = k.has('shift') || Math.hypot(this.joy.x, this.joy.y) > 0.90;
  }
}

// ---------------------------------------------------------------- placeholder pawn
function makePawn() {
  const wood = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.55 });
  const joint = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.5 });
  const g = new THREE.Group();
  g.name = 'pawn-placeholder';
  const part = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; return m; };
  const torso = part(new THREE.LatheGeometry([[0, 0], [0.13, 0.02], [0.16, 0.2], [0.13, 0.36], [0.17, 0.5], [0.06, 0.58], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 14), wood, 0.85);
  g.add(torso);
  const head = part(new THREE.SphereGeometry(0.11, 16, 12), wood, 1.6);
  head.scale.set(0.9, 1.15, 1);
  g.add(head);
  g.add(part(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 8), joint, 1.47));
  const limb = (len, r) => {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(r, len * 0.5 - r, 4, 8), wood);
    upper.position.y = -len * 0.25;
    upper.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 8, 6), joint);
    knee.position.y = -len * 0.5;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.85, len * 0.5 - r, 4, 8), wood);
    lower.position.y = -len * 0.75;
    lower.castShadow = true;
    pivot.add(upper, knee, lower);
    return pivot;
  };
  const legL = limb(0.86, 0.055), legR = limb(0.86, 0.055);
  legL.position.set(-0.08, 0.88, 0); legR.position.set(0.08, 0.88, 0);
  const armL = limb(0.66, 0.04), armR = limb(0.66, 0.04);
  armL.position.set(-0.2, 1.36, 0); armR.position.set(0.2, 1.36, 0);
  g.add(legL, legR, armL, armR);
  g.userData = { legL, legR, armL, armR };
  return g;
}

function animatePawn(p, phase, speed) {
  const a = Math.min(1, speed / 2) * 0.5;
  const s = Math.sin(phase * 2.2);
  const { legL, legR, armL, armR } = p.userData;
  legL.rotation.x = s * a; legR.rotation.x = -s * a;
  armL.rotation.x = -s * a * 0.8; armR.rotation.x = s * a * 0.8;
}
