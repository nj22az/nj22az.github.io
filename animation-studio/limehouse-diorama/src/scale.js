// Scale reference: a plain 1.46 m figure (Su's height) with a measuring rod, standing on the
// pavement outside the Hound & Hen. A neutral stand-in, not the character model.
import * as THREE from 'three';

export const SU_HEIGHT = 1.46;

export function scaleFigure(scene, surfaceAt) {
  const x = 0.6, z = -4.75;
  const y = surfaceAt(x, z) ?? 0.12;
  const g = new THREE.Group();
  g.name = 'scale-figure';
  g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.8, emissive: 0x302820, emissiveIntensity: 0.6 });
  const H = SU_HEIGHT;
  // proportions of a girl of 1.46 m: head about 1/6.6 of height
  const head = H / 6.6;
  const add = (geo, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.SphereGeometry(head * 0.5, 16, 12), 0, H - head * 0.5, 0);
  add(new THREE.CylinderGeometry(0.05, 0.06, head * 0.3, 10), 0, H - head - head * 0.1, 0);
  add(new THREE.CylinderGeometry(0.13, 0.26, H * 0.5, 14), 0, H * 0.555 - head * 0.5, 0); // bodice and skirt
  add(new THREE.CylinderGeometry(0.26, 0.28, H * 0.28, 14), 0, H * 0.14 + 0.02, 0);
  for (const s of [-1, 1]) {
    const arm = add(new THREE.CylinderGeometry(0.035, 0.03, H * 0.36, 8), s * 0.19, H * 0.62, 0);
    arm.rotation.z = s * 0.12;
  }
  // measuring rod with a mark every 10 cm and a band at 1.46 m
  const rod = new THREE.Group();
  rod.position.set(0.55, 0, 0);
  g.add(rod);
  const white = new THREE.MeshBasicMaterial({ color: 0xe8e0d0 });
  const red = new THREE.MeshBasicMaterial({ color: 0xb03020 });
  for (let i = 0; i < 15; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.03), i % 2 ? red : white);
    seg.position.y = 0.05 + i * 0.1;
    rod.add(seg);
  }
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
  mark.position.set(-0.13, H, 0);
  rod.add(mark);
  // label
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = 'rgba(10,10,12,0.75)'; c.fillRect(0, 0, 256, 64);
  c.fillStyle = '#ffe2a0'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Su · 1.46 m', 128, 33);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  label.scale.set(0.9, 0.225, 1);
  label.position.set(0.3, H + 0.35, 0);
  label.renderOrder = 20;
  g.add(label);
  scene.add(g);
  return g;
}
