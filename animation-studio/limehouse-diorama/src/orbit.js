// Orbit camera for the diorama: drag to orbit a full 360°, wheel or pinch to zoom,
// and a slow automatic orbit that resumes a few seconds after the last input.
// Mouse, pen and touch all go through pointer events; no third-party controls.
import * as THREE from 'three';

export class OrbitRig {
  constructor(camera, dom, { target, distance = 90, minDist = 8, maxDist = 170, yaw = 0.7, pitch = 0.62, idleDelay = 4, autoSpeed = 0.045 } = {}) {
    this.camera = camera;
    this.dom = dom;
    this.target = target.clone();
    this.home = { target: target.clone(), distance, yaw, pitch };
    this.goal = { yaw, pitch, distance, target: target.clone() };
    this.cur = { yaw, pitch, distance, target: target.clone() };
    this.minDist = minDist;
    this.maxDist = maxDist;
    this.minPitch = 0.08;     // just above the street: the cut faces stay readable
    this.maxPitch = 1.42;     // almost straight down
    this.idleDelay = idleDelay;
    this.autoSpeed = autoSpeed; // rad/s
    this.autoWeight = 1;       // eases the auto-orbit in and out
    this.lastInput = -1e9;
    this.clock = performance.now() / 1000;
    this.pointers = new Map();
    this.pinch = null;
    this.paused = false;
    this.bind();
  }

  bind() {
    const d = this.dom;
    d.addEventListener('pointerdown', (e) => {
      d.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, button: e.button });
      if (this.pointers.size === 2) this.startPinch();
      this.touch();
    });
    d.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.pointers.size >= 2) { this.updatePinch(); this.touch(); return; }
      const k = 4.2 / Math.max(400, Math.min(d.clientWidth, d.clientHeight) * 1.4);
      if (p.button === 2 || e.shiftKey) this.panBy(dx, dy);
      else {
        this.goal.yaw -= dx * k;
        this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + dy * k, this.minPitch, this.maxPitch);
      }
      this.touch();
    });
    const end = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      this.touch();
    };
    d.addEventListener('pointerup', end);
    d.addEventListener('pointercancel', end);
    d.addEventListener('contextmenu', (e) => e.preventDefault());
    d.addEventListener('wheel', (e) => {
      e.preventDefault();
      const scale = Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.01 : 0.0018));
      this.zoomBy(scale);
      this.touch();
    }, { passive: false });
    // Safari's own pinch gestures would zoom the page instead of the scene
    for (const t of ['gesturestart', 'gesturechange']) d.addEventListener(t, (e) => e.preventDefault());
  }

  touch() { this.lastInput = this.clock; }

  startPinch() {
    const [a, b] = [...this.pointers.values()];
    this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  updatePinch() {
    if (!this.pinch) { this.startPinch(); return; }
    const [a, b] = [...this.pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (dist > 10) this.zoomBy(this.pinch.d / dist);
    // two fingers moving together turn the block, as one finger does
    const k = 4.2 / Math.max(400, Math.min(this.dom.clientWidth, this.dom.clientHeight) * 1.4);
    this.goal.yaw -= (mx - this.pinch.mx) * k;
    this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + (my - this.pinch.my) * k, this.minPitch, this.maxPitch);
    this.pinch = { d: dist, mx, my };
  }
  zoomBy(s) {
    this.goal.distance = THREE.MathUtils.clamp(this.goal.distance * s, this.minDist, this.maxDist);
    // zooming in drifts the pivot gently toward the street level so close views look into the block
    const t = THREE.MathUtils.smoothstep(this.goal.distance, this.minDist, this.home.distance);
    this.goal.target.y = THREE.MathUtils.lerp(-1.0, this.home.target.y, t);
  }
  panBy(dx, dy) {
    const k = this.cur.distance / 900;
    const yaw = this.cur.yaw;
    this.goal.target.x += (-Math.cos(yaw) * dx - Math.sin(yaw) * dy) * k;
    this.goal.target.z += (Math.sin(yaw) * dx - Math.cos(yaw) * dy) * k;
  }
  reset() {
    this.goal.yaw = this.cur.yaw + wrapAngle(this.home.yaw - this.cur.yaw);
    this.goal.pitch = this.home.pitch;
    this.goal.distance = this.home.distance;
    this.goal.target.copy(this.home.target);
    this.lastInput = this.clock - this.idleDelay;
  }
  /** Set a view immediately (used by the capture script and the view buttons). */
  setView({ yaw, pitch, distance, target }, instant = false) {
    if (yaw !== undefined) this.goal.yaw = yaw;
    if (pitch !== undefined) this.goal.pitch = pitch;
    if (distance !== undefined) this.goal.distance = distance;
    if (target) this.goal.target.copy(target);
    if (instant) { this.cur.yaw = this.goal.yaw; this.cur.pitch = this.goal.pitch; this.cur.distance = this.goal.distance; this.cur.target.copy(this.goal.target); }
    this.touch();
  }

  update(dt) {
    this.clock = performance.now() / 1000; // real time, so slow frames do not delay the idle resume
    const idle = this.clock - this.lastInput > this.idleDelay && this.pointers.size === 0 && !this.paused;
    this.autoWeight += ((idle ? 1 : 0) - this.autoWeight) * Math.min(1, dt * 0.8);
    this.goal.yaw += this.autoSpeed * this.autoWeight * dt;
    const a = 1 - Math.exp(-dt * 7);
    this.cur.yaw += (this.goal.yaw - this.cur.yaw) * a;
    this.cur.pitch += (this.goal.pitch - this.cur.pitch) * a;
    this.cur.distance += (this.goal.distance - this.cur.distance) * (1 - Math.exp(-dt * 5));
    this.cur.target.lerp(this.goal.target, 1 - Math.exp(-dt * 4));
    const { yaw, pitch, distance, target } = this.cur;
    const cp = Math.cos(pitch);
    this.camera.position.set(target.x + Math.sin(yaw) * cp * distance, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * cp * distance);
    this.camera.lookAt(target);
  }
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
