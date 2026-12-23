// Street sound: a procedural Web Audio soundscape (no recorded samples, so nothing third-party ships).
// Footsteps by surface, dripping gutters, the Hound & Hen (talk and an out-of-tune piano), the music hall
// crowd, river water at the dockside, a distant foghorn and ship's bell, the church clock, a cab passing
// in the next street, a dog and the gulls. Starts on the first user gesture (browser autoplay rules).
import * as THREE from 'three';

const PUB = { x: 3.3, y: 1.5, z: -6.6, box: [-1.24, -11.0, 5.26, -5.5] };
const MUSIC_HALL = { x: -31, y: 3.0, z: 9.5 };
const TOWER = { x: 79, y: 30, z: -1 };
const RIVER = [{ x: 18, y: 0, z: 48 }, { x: 46, y: 0, z: 48 }, { x: 72, y: 0, z: 48 }];

export class StreetSound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.started = false;
    this.t = 0;
    this.next = {};
    this.stepAcc = 0;
    this.listener = new THREE.Vector3();
    this.cab = null;
    this.pianoT = 0;
    this.pianoBar = 0;
  }

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock() {
    if (!this.enabled) return;
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
    // a short feedback-delay "street echo" for distant sounds
    this.verb = ctx.createGain(); this.verb.gain.value = 0.5;
    const d1 = ctx.createDelay(1), d2 = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    d1.delayTime.value = 0.137; d2.delayTime.value = 0.291; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 1600;
    this.verb.connect(d1); d1.connect(d2); d2.connect(lp); lp.connect(fb); fb.connect(d1); lp.connect(this.master);
    this.noise = { white: this.noiseBuf('white'), brown: this.noiseBuf('brown'), pink: this.noiseBuf('pink') };
    this.bed();
    this.pub();
    this.river();
    const now = 0;
    this.next = { drip: now + 1, horn: now + 14, ship: now + 38, church: now + 22, cab: now + 9, dog: now + 27, gull: now + 3, hall: now + 18 };
    this.started = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else if (this.enabled) this.ctx.resume();
    });
  }

  setEnabled(on) {
    this.enabled = on;
    if (!this.ctx) { if (on) this.unlock(); return; }
    const g = this.master.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.15);
    if (on && this.ctx.state === 'suspended') this.ctx.resume();
  }

  get running() { return !!this.ctx && this.enabled && this.ctx.state === 'running'; }

  // ------------------------------------------------------------ building blocks
  noiseBuf(kind, sec = 4) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = 0.997 * b0 + 0.029591 * w; b1 = 0.985 * b1 + 0.032534 * w; b2 = 0.95 * b2 + 0.048056 * w; d[i] = (b0 + b1 + b2 + w * 0.1) * 0.6; }
    }
    return b;
  }
  src(buf, loop = true) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = loop;
    if (loop) s.loopStart = Math.random() * (buf.duration - 0.5);
    return s;
  }
  panner(p, { ref = 3, max = 80, roll = 1.2, hrtf = true } = {}) {
    const pn = this.ctx.createPanner();
    pn.panningModel = hrtf ? 'HRTF' : 'equalpower';
    pn.distanceModel = 'inverse';
    pn.refDistance = ref; pn.maxDistance = max; pn.rolloffFactor = roll;
    this.place(pn, p);
    pn.connect(this.master);
    return pn;
  }
  place(pn, p) {
    if (pn.positionX) { pn.positionX.value = p.x; pn.positionY.value = p.y; pn.positionZ.value = p.z; }
    else pn.setPosition(p.x, p.y, p.z);
  }
  filter(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  env(g, t, a, peak, dec, hold = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + dec);
  }
  burst(dest, { t = this.ctx.currentTime, type = 'bandpass', f = 1000, q = 1, dur = 0.06, peak = 0.3, kind = 'white' } = {}) {
    const s = this.src(this.noise[kind], false), fl = this.filter(type, f, q), g = this.ctx.createGain();
    s.connect(fl); fl.connect(g); g.connect(dest);
    this.env(g, t, 0.003, peak, dur);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  }
  tone(dest, { t = this.ctx.currentTime, f = 440, f2 = null, dur = 0.5, peak = 0.2, type = 'sine', a = 0.004, glide = 0.1 } = {}) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + glide);
    o.connect(g); g.connect(dest);
    this.env(g, t, a, peak, dur);
    o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }

  // ------------------------------------------------------------ continuous layers
  bed() {
    // low city rumble and wind
    const s = this.src(this.noise.brown), lp = this.filter('lowpass', 220), g = this.ctx.createGain();
    g.gain.value = 0.05;
    s.connect(lp); lp.connect(g); g.connect(this.master); s.start();
    this.bedGain = g;
  }
  pub() {
    const ctx = this.ctx;
    this.pubPan = this.panner(PUB, { ref: 2.2, max: 60, roll: 1.4 });
    this.pubTone = this.filter('lowpass', 1500);
    this.pubTone.connect(this.pubPan);
    this.pubBus = ctx.createGain(); this.pubBus.gain.value = 1; this.pubBus.connect(this.pubTone);
    // murmur: several voices of band-passed pink noise, each swelling and fading
    this.voices = [];
    for (let i = 0; i < 4; i++) {
      const s = this.src(this.noise.pink), bp = this.filter('bandpass', 380 + i * 210, 1.6), g = ctx.createGain();
      g.gain.value = 0.0;
      s.connect(bp); bp.connect(g); g.connect(this.pubBus); s.start();
      this.voices.push({ g, bp, t: Math.random() });
    }
    this.pianoBus = ctx.createGain(); this.pianoBus.gain.value = 0.32; this.pianoBus.connect(this.pubBus);
    this.pianoT = ctx.currentTime + 0.5;
  }
  river() {
    this.waters = RIVER.map((p) => {
      const pan = this.panner(p, { ref: 5, max: 70, roll: 1.3, hrtf: false });
      const s = this.src(this.noise.brown), lp = this.filter('lowpass', 520), g = this.ctx.createGain();
      g.gain.value = 0.32;
      const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      lfo.frequency.value = 0.18 + Math.random() * 0.15; lg.gain.value = 0.22;
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
      s.connect(lp); lp.connect(g); g.connect(pan); s.start();
      return g;
    });
  }

  // ------------------------------------------------------------ the piano: a music-hall waltz, slightly out of tune
  piano(now) {
    const BEAT = 60 / 138;
    const prog = ['C', 'C', 'G7', 'G7', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'A7', 'D7', 'G7', 'C', 'C'];
    const ch = {
      C: [48, [60, 64, 67], [72, 76, 79, 76]], G7: [43, [59, 62, 65], [74, 71, 77, 74]], F: [41, [60, 65, 69], [77, 72, 69, 72]],
      A7: [45, [61, 64, 67], [76, 73, 69, 73]], D7: [50, [60, 62, 66], [74, 72, 69, 66]],
    };
    while (this.pianoT < now + 0.6) {
      const bar = this.pianoBar % prog.length;
      const [bass, chord, mel] = ch[prog[bar]];
      const t = this.pianoT;
      this.key(bass, t, 0.5);
      for (const n of chord) { this.key(n, t + BEAT, 0.22); this.key(n, t + 2 * BEAT, 0.2); }
      const m = mel[(bar * 3) % mel.length], m2 = mel[(bar * 3 + 1) % mel.length];
      if (bar % 2 === 0) this.key(m, t, 0.32, 2.2); else { this.key(m, t, 0.3); this.key(m2, t + 2 * BEAT, 0.28); }
      this.pianoT += 3 * BEAT;
      this.pianoBar++;
      if (this.pianoBar % 32 === 0) this.pianoT += 6; // a pause between numbers
    }
  }
  key(midi, t, vel, len = 1.2) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    for (const [mult, amp, cents] of [[1, 1, 7], [1, 0.8, -9], [2, 0.32, 3], [3, 0.12, -4]]) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = mult === 1 ? 'triangle' : 'sine';
      o.frequency.value = f * mult * Math.pow(2, cents / 1200);
      o.connect(g); g.connect(this.pianoBus);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vel * amp * 0.25, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); o.stop(t + len + 0.05);
    }
  }

  // ------------------------------------------------------------ events
  drip(lx, lz) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const p = { x: lx + (Math.random() - 0.5) * 12, y: 0.2 + Math.random() * 0.4, z: side * (4.6 + Math.random() * 0.8) };
    if (lz > 20) p.z = lz + (Math.random() - 0.5) * 8;
    const pan = this.panner(p, { ref: 1.2, max: 20, roll: 1.6, hrtf: false });
    const f = 1700 + Math.random() * 1700;
    this.tone(pan, { f, f2: f * 0.72, dur: 0.07 + Math.random() * 0.05, peak: 0.05 + Math.random() * 0.06, glide: 0.06 });
    if (Math.random() < 0.3) this.burst(pan, { f: 3200, q: 2, dur: 0.03, peak: 0.03 });
    setTimeout(() => pan.disconnect(), 800);
  }
  foghorn() {
    const t = this.ctx.currentTime;
    const pan = this.panner({ x: 140, y: 8, z: 230 }, { ref: 90, max: 600, roll: 0.6, hrtf: false });
    const lp = this.filter('lowpass', 380), g = this.ctx.createGain();
    lp.connect(g); g.connect(pan); g.connect(this.verb);
    for (const [f, k] of [[92, 1], [69, 0.7]]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const og = this.ctx.createGain(); og.gain.value = k; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 4.6);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.6);
    g.gain.setValueAtTime(0.32, t + 2.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
  }
  bell(p, { f = 520, partials = [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.12]], dur = 3.5, peak = 0.25, t = this.ctx.currentTime, ref = 20 } = {}) {
    const pan = this.panner(p, { ref, max: 500, roll: 0.8, hrtf: false });
    for (const [m, a] of partials) this.tone(pan, { t, f: f * m, dur: dur / Math.sqrt(m), peak: peak * a, a: 0.002 });
    const v = this.ctx.createGain(); v.gain.value = 0.3; pan.connect(v); v.connect(this.verb);
  }
  church() {
    const hours = (new Date().getHours() % 12) || 12;
    const t0 = this.ctx.currentTime;
    for (let i = 0; i < hours; i++) {
      this.bell(TOWER, { t: t0 + i * 2.7, f: 196, dur: 5.5, peak: 0.3, ref: 45, partials: [[0.5, 0.6], [1, 1], [1.19, 0.45], [1.5, 0.35], [2, 0.3], [2.52, 0.18], [3.01, 0.1]] });
    }
  }
  shipBell() {
    const t = this.ctx.currentTime, p = { x: 64, y: 4, z: 86 };
    this.bell(p, { t, f: 880, dur: 1.6, peak: 0.14, ref: 18 });
    this.bell(p, { t: t + 0.42, f: 880, dur: 1.6, peak: 0.13, ref: 18 });
  }
  dog() {
    const p = { x: (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 40), y: 0.5, z: -30 - Math.random() * 30 };
    const pan = this.panner(p, { ref: 14, max: 300, roll: 0.9, hrtf: false });
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = this.ctx.currentTime + i * (0.32 + Math.random() * 0.15);
      const bp = this.filter('bandpass', 950, 2.5); bp.connect(pan);
      this.tone(bp, { t, f: 480, f2: 260, dur: 0.14, peak: 0.5, type: 'sawtooth', glide: 0.12 });
      this.burst(pan, { t, f: 1400, q: 1.5, dur: 0.08, peak: 0.05 });
    }
  }
  gull(p) {
    const pan = this.panner(p, { ref: 8, max: 160, roll: 1, hrtf: false });
    const t = this.ctx.currentTime;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.34;
      const o = this.tone(pan, { t: tt, f: 1250 + Math.random() * 200, f2: 820, dur: 0.26, peak: 0.07, glide: 0.24, type: 'triangle' });
      const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      lfo.frequency.value = 11; lg.gain.value = 45; lfo.connect(lg); lg.connect(o.frequency); lfo.start(tt); lfo.stop(tt + 0.35);
    }
  }
  hallRoar() {
    const pan = this.panner(MUSIC_HALL, { ref: 4, max: 90, roll: 1.2 });
    const s = this.src(this.noise.pink, false), bp = this.filter('bandpass', 700, 0.8), lp = this.filter('lowpass', 1100), g = this.ctx.createGain();
    s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(pan);
    const t = this.ctx.currentTime, d = 3 + Math.random() * 3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.start(t); s.stop(t + d + 0.1);
  }
  startCab() {
    const ctx = this.ctx;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const pan = this.panner({ x: -100 * dir, y: 0.8, z: -38 }, { ref: 6, max: 200, roll: 1.1 });
    const occl = this.filter('lowpass', 1100); occl.connect(pan);
    const rumble = this.src(this.noise.brown), rl = this.filter('lowpass', 160), rg = ctx.createGain();
    rg.gain.value = 0.5; rumble.connect(rl); rl.connect(rg); rg.connect(occl); rumble.start();
    this.cab = { x: -100 * dir, dir, pan, occl, rumble, nextClop: ctx.currentTime, gait: 0 };
  }
  stepCab(dt) {
    const c = this.cab;
    c.x += c.dir * 4.6 * dt;
    this.place(c.pan, { x: c.x, y: 0.8, z: -38 });
    const t = this.ctx.currentTime;
    while (c.nextClop < t + 0.2) {
      // trot: a pair of hoof beats, then a gap
      const f = 900 + Math.random() * 500;
      this.burst(c.occl, { t: c.nextClop, f, q: 3, dur: 0.05, peak: 0.45 });
      this.tone(c.occl, { t: c.nextClop, f: 140, f2: 90, dur: 0.05, peak: 0.25, glide: 0.04 });
      c.nextClop += c.gait++ % 2 ? 0.27 : 0.13;
    }
    if (Math.abs(c.x) > 105) { c.rumble.stop(); setTimeout(() => c.pan.disconnect(), 500); this.cab = null; }
  }
  footstep(surface, run) {
    const d = this.ctx.destination && this.master;
    const v = run ? 1.25 : 1;
    if (surface === 'setts') {
      this.burst(d, { type: 'bandpass', f: 2400 + Math.random() * 600, q: 1.4, dur: 0.045, peak: 0.16 * v });
      this.tone(d, { f: 210, f2: 120, dur: 0.05, peak: 0.07 * v, glide: 0.04 });
    } else if (surface === 'boards') {
      this.burst(d, { type: 'lowpass', f: 700, q: 0.8, dur: 0.08, peak: 0.2 * v, kind: 'brown' });
      this.tone(d, { f: 125, f2: 85, dur: 0.1, peak: 0.16 * v, glide: 0.08 });
    } else if (surface === 'wet') {
      this.burst(d, { type: 'bandpass', f: 1300, q: 0.9, dur: 0.09, peak: 0.12 * v });
    } else {
      this.burst(d, { type: 'bandpass', f: 1050 + Math.random() * 300, q: 1.1, dur: 0.06, peak: 0.13 * v });
      this.tone(d, { f: 160, f2: 100, dur: 0.05, peak: 0.06 * v, glide: 0.04 });
    }
  }

  // ------------------------------------------------------------ per frame
  update(dt, camera, player) {
    if (!this.running) return;
    const ctx = this.ctx, L = ctx.listener, now = ctx.currentTime;
    this.t += dt;
    const p = camera.position;
    const fw = new THREE.Vector3(); camera.getWorldDirection(fw);
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
      L.forwardX.value = fw.x; L.forwardY.value = fw.y; L.forwardZ.value = fw.z;
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else {
      L.setPosition(p.x, p.y, p.z); L.setOrientation(fw.x, fw.y, fw.z, 0, 1, 0);
    }
    const b = player.body;
    const [px0, pz0, px1, pz1] = PUB.box;
    const inPub = b.x > px0 && b.x < px1 && b.z > pz0 && b.z < pz1;
    const indoors = Math.abs(b.z) > 5.6 && b.z < 20 && b.y > 0.13;
    // the pub is muffled from the street, clear once you are through the door
    this.pubTone.frequency.setTargetAtTime(inPub ? 5200 : 1300, now, 0.3);
    this.pubBus.gain.setTargetAtTime(inPub ? 1.6 : 1, now, 0.3);
    this.bedGain.gain.setTargetAtTime(indoors ? 0.02 : 0.05, now, 0.5);
    for (const v of this.voices) {
      v.t -= dt;
      if (v.t <= 0) {
        v.t = 0.25 + Math.random() * 0.9;
        v.g.gain.setTargetAtTime(Math.random() < 0.35 ? 0.0 : 0.06 + Math.random() * 0.12, now, 0.12);
        v.bp.frequency.setTargetAtTime(300 + Math.random() * 1100, now, 0.2);
      }
    }
    this.piano(now);
    // footsteps by surface
    if (player.speed > 0.2) {
      const run = player.input.run;
      this.stepAcc += player.speed * dt;
      const stride = run ? 0.95 : 0.72;
      if (this.stepAcc > stride) {
        this.stepAcc = 0;
        let surf = 'flags';
        if (indoors) surf = 'boards';
        else if ((Math.abs(b.z) < 3.5 && b.x > -55 && b.x < 55) || (b.z > 23.8 && b.z < 31) || (b.x > 30 && b.x < 36 && b.z > 5.5 && b.z < 24)) surf = 'setts';
        else if (b.z > 31) surf = b.y < 0.3 ? 'wet' : 'flags';
        this.footstep(surf, run);
      }
    }
    // timed events
    const N = this.next, T = this.t;
    if (T > N.drip && !inPub) { this.drip(b.x, b.z); N.drip = T + 0.35 + Math.random() * 1.3; }
    if (T > N.horn) { this.foghorn(); N.horn = T + 48 + Math.random() * 40; }
    if (T > N.ship) { this.shipBell(); N.ship = T + 70 + Math.random() * 60; }
    if (T > N.church) { this.church(); N.church = T + 180; }
    if (T > N.dog) { this.dog(); N.dog = T + 35 + Math.random() * 55; }
    if (T > N.hall) { this.hallRoar(); N.hall = T + 25 + Math.random() * 35; }
    if (T > N.gull) {
      if (b.z > 20) this.gull({ x: 35 + Math.random() * 35, y: 6 + Math.random() * 6, z: 52 + Math.random() * 18 });
      N.gull = T + 5 + Math.random() * 10;
    }
    if (!this.cab && T > N.cab) { this.startCab(); N.cab = T + 55 + Math.random() * 55; }
    if (this.cab) this.stepCab(dt);
  }
}
