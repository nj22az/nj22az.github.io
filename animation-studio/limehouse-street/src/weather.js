// Toggleable 1888 London Drizzle & animated cobble puddle ripples (adapted from Johansson World WebRainReview).
import * as THREE from 'three';

export function createWeather(scene, { lowfx = false } = {}) {
  const group = new THREE.Group();
  group.name = 'weather-drizzle';
  group.visible = false;

  // 1. Lightweight falling rain streaks around the player (LineSegments, zero physics cost)
  const count = lowfx ? 180 : 420;
  const positions = new Float32Array(count * 6);
  const speeds = new Float32Array(count);
  const offsets = new Float32Array(count * 3);
  const spanX = 18, spanY = 9, spanZ = 18;

  for (let i = 0; i < count; i++) {
    offsets[i * 3] = (Math.random() - 0.5) * spanX;
    offsets[i * 3 + 1] = Math.random() * spanY;
    offsets[i * 3 + 2] = (Math.random() - 0.5) * spanZ;
    speeds[i] = 7.5 + Math.random() * 4.0;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcfdbf0,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // 2. Expanding puddle ripple rings on the wet street & pavements around the player
  const rippleCount = lowfx ? 14 : 26;
  const ringGeo = new THREE.RingGeometry(0.76, 1.0, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ripples = [];
  for (let i = 0; i < rippleCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd8e2f2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.userData = {
      age: Math.random(),
      life: 0.65 + Math.random() * 0.55,
      ox: (Math.random() - 0.5) * 12,
      oz: (Math.random() - 0.5) * 12,
      maxR: 0.09 + Math.random() * 0.08,
    };
    group.add(m);
    ripples.push(m);
  }

  scene.add(group);
  let drizzle = false;

  function setDrizzle(on) {
    drizzle = !!on;
    group.visible = drizzle;
  }

  function update(dt, player) {
    if (!drizzle) return;
    const px = player ? player.body.x : 0;
    const py = player ? player.body.y : 0;
    const pz = player ? player.body.z : 0;

    // Update rain streaks
    const pos = rainGeo.attributes.position.array;
    const len = 0.34;
    const windX = -0.06;
    for (let i = 0; i < count; i++) {
      let y = offsets[i * 3 + 1] - speeds[i] * dt;
      if (y < 0) y += spanY;
      offsets[i * 3 + 1] = y;
      const x = px + offsets[i * 3];
      const z = pz + offsets[i * 3 + 2];
      const wy = py + y;
      const idx = i * 6;
      pos[idx] = x;
      pos[idx + 1] = wy;
      pos[idx + 2] = z;
      pos[idx + 3] = x + windX;
      pos[idx + 4] = wy - len;
      pos[idx + 5] = z;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // Update puddle ripples
    for (const r of ripples) {
      const u = r.userData;
      u.age += dt / u.life;
      if (u.age >= 1) {
        u.age = 0;
        u.ox = (Math.random() - 0.5) * 12;
        u.oz = (Math.random() - 0.5) * 12;
      }
      const s = 0.02 + u.age * u.maxR;
      r.position.set(px + u.ox, py + 0.015, pz + u.oz);
      r.scale.set(s, 1, s);
      r.material.opacity = (1 - u.age) * 0.24;
    }
  }

  return {
    group,
    get drizzle() { return drizzle; },
    setDrizzle,
    toggle: () => { setDrizzle(!drizzle); return drizzle; },
    update,
  };
}
