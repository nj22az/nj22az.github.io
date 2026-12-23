// Featured characters on Limehouse Street:
// - Lizzie (photoreal Ruta R05 web copy, assets/characters/lizzie.glb)
// - Thuan (rigged candidate upper-face build, assets/characters/thuan.glb)
// - Polly (rigged cabaret singer web copy with Idle animation, assets/characters/polly.glb)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PAVE_Y } from './layout.js';

const BASE = new URL('../assets/characters/', import.meta.url);

export const CHARACTER_SPECS = [
  {
    id: 'lizzie',
    name: 'Lizzie',
    file: 'lizzie.glb',
    x: 6.1,
    y: PAVE_Y,
    z: -4.15,
    yaw: Math.PI / 2 + 0.16,
    targetHeight: 1.66,
    lightColor: 0xffd7a8,
    lightIntensity: 2.2,
    lightOffset: [0.55, 2.05, 0.75],
    breathe: true,
  },
  {
    id: 'thuan',
    name: 'Thuan',
    file: 'thuan.glb',
    x: 4.55,
    y: PAVE_Y,
    z: -4.15,
    yaw: 0.42,
    targetHeight: 1.72,
    lightColor: 0xffd7a8,
    lightIntensity: 2.0,
    lightOffset: [0.45, 2.05, 0.75],
    animate: true,
  },
  {
    id: 'polly',
    name: 'Polly',
    file: 'polly.glb',
    x: -2.6,
    y: PAVE_Y,
    z: 4.15,
    yaw: Math.PI - 0.16,
    targetHeight: 1.70,
    lightColor: 0xffcfa0,
    lightIntensity: 3.0,
    lightOffset: [0.6, 2.2, -0.8],
    animate: true,
  },
];

function tuneMaterials(root, id) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = false;
    obj.receiveShadow = true;
    obj.frustumCulled = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      // Keep eyes bright and skin gently warm in gaslight
      const mn = (mat.name || '').toLowerCase();
      if (id === 'lizzie' && (mn.includes('strip') || mn.includes('blonde') || obj.name === 'Ruta_035')) {
        mat.side = THREE.DoubleSide;
        mat.roughness = 0.58;
        mat.metalness = 0.04;
      } else if (id === 'lizzie' && mn.includes('iris')) {
        mat.roughness = 0.18;
      } else if (id === 'lizzie' && mn.includes('sclera')) {
        mat.roughness = 0.2;
      } else if (id === 'lizzie' && mn.includes('catchlight')) {
        mat.emissive = new THREE.Color(0xfff4df);
        mat.emissiveIntensity = 1.2;
      } else if (id === 'polly') {
        mat.roughness = Math.min(mat.roughness ?? 0.75, 0.8);
      } else if (id === 'thuan') {
        if (mn.includes('iris')) {
          mat.roughness = 0.18;
        } else if (mn.includes('sclera')) {
          mat.roughness = 0.2;
        } else if (mn.includes('catchlight')) {
          mat.emissive = new THREE.Color(0xfff4df);
          mat.emissiveIntensity = 1.2;
        }
      }
      mat.needsUpdate = true;
    }
  });
}

function groundAndScale(root, targetHeight) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  if (size.y > 0.01 && Number.isFinite(size.y)) {
    const s = targetHeight / size.y;
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
  }
  const scaled = new THREE.Box3().setFromObject(root);
  const center = scaled.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= scaled.min.y;
  root.updateMatrixWorld(true);
  return scaled.getSize(new THREE.Vector3());
}

/** Load Lizzie and Polly asynchronously so the street boots immediately even if a file is missing. */
export function loadCharacters(scene, { lowfx = false } = {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const group = new THREE.Group();
  group.name = 'characters';
  scene.add(group);

  const report = { loaded: [], failed: [] };
  const actors = [];
  const mixers = [];

  const ready = Promise.all(
    CHARACTER_SPECS.map(async (spec) => {
      try {
        const url = new URL(spec.file, BASE).href;
        const gltf = await loader.loadAsync(url);
        const holder = new THREE.Group();
        holder.name = 'character:' + spec.id;
        holder.position.set(spec.x, spec.y, spec.z);
        holder.rotation.y = spec.yaw;

        const model = gltf.scene;
        tuneMaterials(model, spec.id);
        const dim = groundAndScale(model, spec.targetHeight);
        holder.add(model);

        // Soft non-shadow gaslight accent so both featured characters read cleanly through street fog
        let key = null;
        if (!lowfx || spec.id === 'polly') {
          key = new THREE.PointLight(spec.lightColor, spec.lightIntensity, 6.5, 1.8);
          key.position.set(spec.lightOffset[0], spec.lightOffset[1], spec.lightOffset[2]);
          key.castShadow = false;
          holder.add(key);
        }

        group.add(holder);

        let mixer = null;
        if (spec.animate && gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(model);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
          mixers.push(mixer);
        }

        // Gently relax Meshy's wide A-pose arms for Polly so she reads as poised in front of the Concert Room
        const relaxedBones = [];
        if (spec.id === 'polly') {
          model.traverse((o) => {
            if (!o.isBone) return;
            const n = (o.name || '').toLowerCase();
            if (n.includes('leftarm') || n.includes('left_arm') || n === 'arm_l') {
              relaxedBones.push({ bone: o, baseZ: o.rotation.z, dz: -0.52 });
            } else if (n.includes('rightarm') || n.includes('right_arm') || n === 'arm_r') {
              relaxedBones.push({ bone: o, baseZ: o.rotation.z, dz: 0.52 });
            }
          });
        }

        actors.push({ spec, holder, model, mixer, key, relaxedBones, baseY: model.position.y, baseYaw: spec.yaw });
        report.loaded.push({
          id: spec.id,
          name: spec.name,
          file: spec.file,
          height: Number(dim.y.toFixed(2)),
          animations: gltf.animations?.length || 0,
        });
      } catch (err) {
        report.failed.push({ id: spec.id, file: spec.file, error: String(err) });
      }
    }),
  );

  let elapsed = 0;
  function update(dt, player) {
    elapsed += dt;
    const pb = player?.body;
    for (const m of mixers) m.update(dt);
    for (const a of actors) {
      if (a.key) {
        a.key.visible = !pb || Math.hypot(pb.x - a.spec.x, pb.z - a.spec.z) < 16;
      }
      if (a.spec.breathe) {
        // Subtle living breath and very slow gaze drift for static photoreal Lizzie
        const s = Math.sin(elapsed * 1.15);
        a.model.scale.y = (a.model.userData.baseScaleY ??= a.model.scale.y) * (1 + s * 0.0035);
        a.holder.rotation.y = a.baseYaw + Math.sin(elapsed * 0.35) * 0.055;
      }
      if (a.relaxedBones?.length) {
        // Keep relaxed stance after AnimationMixer writes the clip frame
        const sway = Math.sin(elapsed * 1.1) * 0.025;
        for (const rb of a.relaxedBones) {
          rb.bone.rotation.z = rb.baseZ + rb.dz + (rb.dz > 0 ? sway : -sway);
        }
      }
    }
  }

  return { group, actors, report, ready, update };
}
