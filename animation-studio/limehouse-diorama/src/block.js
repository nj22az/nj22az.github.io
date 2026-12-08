// The block: where the diorama is cut, and how cut surfaces look.
// Metres, the street's own frame: +x east, +z south (toward the river), +y up.
import * as THREE from 'three';

// The cut. West edge just takes in the chandlery, east edge the river stairs lane,
// north edge runs behind the north row, south edge stands in the Thames.
export const BLOCK = { x0: -43.2, x1: 36.6, z0: -16.4, z1: 60.5, y0: -10.5, top: 24 };

// Section notch through the Hound & Hen and the north half of the street, so the pub's
// cellar, the pavement vault, the mains and the sewer can be seen from the north-east.
export const NOTCH = { x0: 4.6, x1: 12.0, z1: -0.02 };

// cut masonry and timber seen edge-on: very dark, since the AgX grade lifts dark values a lot
export const POCHE = new THREE.Color(0x0a0706);

// The clip planes sit 1 cm outside the cut faces (and the notch 1 cm inside its faces),
// so a face drawn exactly on the cut is never clipped by its own plane.
const E = 0.01;
const _planes = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -(BLOCK.x0 - E)),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), BLOCK.x1 + E),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), -(BLOCK.z0 - E)),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), BLOCK.z1 + E),
  new THREE.Plane(new THREE.Vector3(0, 1, 0), -(BLOCK.y0 - E)),
];
// With clipIntersection a fragment is cut only when it is on the clipped side of all three:
// that is the notch box (x0 < x < x1, z < z1).
const _notch = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -(NOTCH.x0 + E)),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), NOTCH.x1 - E),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), NOTCH.z1 - E),
].map((p) => p.negate());

export function globalPlanes() { return _planes; }
export function notchPlanes() { return _notch; }

/** True when the point lies inside the kept volume. */
export function inBlock(x, y, z, pad = 0) {
  if (x < BLOCK.x0 - pad || x > BLOCK.x1 + pad || z < BLOCK.z0 - pad || z > BLOCK.z1 + pad || y < BLOCK.y0 - pad) return false;
  if (x > NOTCH.x0 + pad && x < NOTCH.x1 - pad && z < NOTCH.z1 - pad) return false;
  return true;
}

/** True when an axis-aligned box overlaps the kept volume at all. */
export function boxTouchesBlock(b) {
  if (b.max.x < BLOCK.x0 || b.min.x > BLOCK.x1 || b.max.z < BLOCK.z0 || b.min.z > BLOCK.z1 || b.max.y < BLOCK.y0) return false;
  if (b.min.x > NOTCH.x0 && b.max.x < NOTCH.x1 && b.max.z < NOTCH.z1) return false;
  return true;
}

const patched = new WeakSet();
/**
 * Make a material cut-aware: the notch planes, both faces drawn, and back faces (the inside
 * of a wall seen through the cut) painted as a flat poché so a section reads as solid.
 */
export function cutMaterial(m, { poche = true } = {}) {
  if (!m || patched.has(m) || m.isShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial) return;
  patched.add(m);
  m.clippingPlanes = _notch;
  m.clipIntersection = true;
  m.clipShadows = true;
  if (!poche || m.transparent) { m.needsUpdate = true; return; }
  m.side = THREE.DoubleSide;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uPoche = { value: POCHE };
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 uPoche;\nvoid main() {')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  if (!gl_FrontFacing) gl_FragColor = vec4(uPoche, 1.0);');
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|cut';
  m.needsUpdate = true;
}

/** Walk a subtree: hide what lies wholly outside the block and patch the rest. */
export function cutSubtree(root, opts) {
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  let hidden = 0, kept = 0;
  root.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    if (o.isMesh && o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (!o.isInstancedMesh && !boxTouchesBlock(box)) { o.visible = false; hidden++; return; }
    }
    kept++;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) cutMaterial(m, opts);
  });
  return { hidden, kept };
}
