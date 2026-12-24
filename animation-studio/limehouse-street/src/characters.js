// Featured characters on Limehouse Street:
// - Lizzie (1888 performer, with the R02 temple groom and opera gloves)
// - Thuan (rigged photoreal AfterTheRain web GLB with Idle/Walk, assets/characters/thuan.glb)
// - Polly (rigged cabaret singer web copy with Idle animation, assets/characters/polly.glb)
import { makeLizzieHairCheck } from './lizzie-hair-check.mjs?v=hound-hair-r01';
import { makePubHandContact } from './pub-hand-contact.mjs?v=hound-palm-r04';
import { makePubActing } from './pub-acting.mjs?v=hound-life-r01';
import { addPhoneFaceFill, makeLizzieWalk } from './lizzie-weighted-walk.mjs?v=lizzie-hair-check-r08';
import {nativeWalkPlant} from './planted-foot.mjs?v=planted-walk-r01';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PAVE_Y } from './layout.js';
import { attachLizzieHair } from './lizzie-spring.mjs?v=hound-hair-r01';

import { applyBodySkin } from './body-skin.mjs';

const BASE = new URL('../assets/characters/', import.meta.url);

export const CHARACTER_SPECS = [
  {
    id: 'lizzie',
    name: 'Lizzie',
    file: 'lizzie-eyes-r01.glb',
    x: 6.2,
    y: PAVE_Y,
    z: -4.15,
    yaw: 0.18,
    targetHeight: 1.68,
    lightColor: 0xffd7a8,
    lightIntensity: 0.78,
    lightOffset: [0.55, 1.95, 1.2],
    animate: true,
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
    patrol: [
      { x: 4.55, z: -4.15, pause: 5.5, restYaw: 0.55 },
      { x: 3.15, z: -4.15, pause: 4.0, restYaw: 0.12 },
      { x: 1.15, z: -4.22, pause: 5.0, restYaw: 0.25 },
      { x: 3.15, z: -4.15, pause: 3.0, restYaw: -0.08 },
    ],
    walkSpeed: 0.85,
  },
  {
    id: 'polly',
    name: 'Polly',
    file: 'polly-groom-r03.glb',
    x: -2.6,
    y: PAVE_Y,
    z: 4.15,
    yaw: Math.PI - 0.16,
    targetHeight: null, // B10 is exported in metres; the feather is not part of body height.
    lightColor: 0xffeadb,
    lightIntensity: 1.95,
    lightOffset: [0.48, 1.84, 1.18],
    animate: true,
  },
];

function makeIrisTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  // Deep steel-blue limbal border
  ctx.fillStyle = '#1b2f45';
  ctx.fillRect(0, 0, 256, 256);
  // Radial grey-blue Swedish iris with delicate warm central flecks
  const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 122);
  g.addColorStop(0.0, '#07090d');
  g.addColorStop(0.32, '#07090d');
  g.addColorStop(0.36, '#395b78');
  g.addColorStop(0.54, '#6087a8');
  g.addColorStop(0.76, '#43678a');
  g.addColorStop(0.92, '#1f354c');
  g.addColorStop(1.0, '#122030');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  // Subtle iris radial fibers
  ctx.strokeStyle = 'rgba(175,208,232,0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 46, 128 + Math.sin(a) * 46);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }
  // Crisp warm gaslight catchlights
  ctx.fillStyle = 'rgba(255,248,232,0.95)';
  ctx.beginPath();
  ctx.arc(98, 92, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,242,216,0.45)';
  ctx.beginPath();
  ctx.arc(154, 152, 6, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function tuneMaterials(root, id, authoredPolly = false) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = false;
    obj.receiveShadow = true;
    obj.frustumCulled = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let mat of mats) {
      if (!mat) continue;
      // Keep eyes bright and skin gently warm in gaslight
      const mn = (mat.name || '').toLowerCase();
      if (id === 'lizzie') {
        if (mn.startsWith('c10 ')) continue; // Authored face, eyes and hair materials.
        const on = (obj.name || '').toLowerCase();
        if (mn.includes('hair') || mn.includes('blonde')) {
          mat.side = THREE.DoubleSide;
          mat.roughness = 0.76;
          mat.metalness = 0;
          if ('specularIntensity' in mat) mat.specularIntensity = 0.32;
          if ('sheen' in mat) mat.sheen = 0;
        } else if (mn.includes('soft peach')) {
          mat.map = null;
          mat.vertexColors = false;
          mat.color.setHex(0xc69278);
          mat.emissive.setHex(0x000000);
          mat.roughness = 0.54;
          if (!new URLSearchParams(location.search).has('original-skin')) applyBodySkin(mat, 'lizzie');
        } else if (mn.includes('stocking')) {
          mat.color.setHex(0x16161d);
          mat.roughness = 0.78;
        } else if (mn.includes('silk jacquard')) {
          mat.color.setHex(0x161a28);
          mat.roughness = 0.4;
          mat.metalness = 0.16;
        } else if (mn.includes('fitted stretch velvet')) {
          mat.side = THREE.DoubleSide;
          mat.color.setHex(0x121218);
          mat.roughness = 0.72;
        } else if (on.includes('iris') || mn.includes('iris')) {
          mat.map = makeIrisTexture();
          mat.emissiveMap = null;
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.vertexColors = false;
          mat.color.setHex(0xffffff);
          mat.roughness = 0.14;
          mat.transparent = false;
          mat.side = THREE.DoubleSide;
          if (!obj.geometry.userData.scaledIris) {
            obj.geometry = obj.geometry.clone();
            obj.geometry.computeBoundingBox();
            const c = obj.geometry.boundingBox.getCenter(new THREE.Vector3());
            obj.geometry.translate(-c.x, -c.y, -c.z);
            obj.geometry.scale(1.12, 1.12, 1.12);
            obj.geometry.translate(c.x, c.y, c.z);
            obj.geometry.userData.scaledIris = true;
          }
        } else if (on.includes('globe') || mn.includes('sclera')) {
          mat.map = null;
          mat.emissiveMap = null;
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.vertexColors = false;
          mat.color.setHex(0xe2dbd2);
          mat.roughness = 0.24;
          mat.transparent = false;
          if (!obj.geometry.userData.recessed) {
            obj.geometry = obj.geometry.clone();
            obj.geometry.computeBoundingBox();
            const c = obj.geometry.boundingBox.getCenter(new THREE.Vector3());
            obj.geometry.translate(-c.x, -c.y, -c.z);
            obj.geometry.scale(0.92, 0.92, 0.92);
            obj.geometry.translate(c.x, c.y, c.z);
            obj.geometry.userData.recessed = true;
          }
        } else if (mn.includes('lash')) {
          mat.emissive.setHex(0x000000);
          mat.color.setHex(0x18100c);
          mat.roughness = 0.65;
        } else if (mn.includes('inner lip') || mn.includes('vermilion')) {
          mat.emissive.setHex(0x000000);
          mat.color.setHex(0xb45c5a);
          mat.roughness = 0.36;
        } else if (mn.includes('eyelid')) {
          mat.emissive.setHex(0x000000);
          mat.color.setHex(0xd8a692);
          mat.roughness = 0.54;
        } else if (mn.includes('reference albedo') || mn.includes('skin   |   neck')) {
          mat.emissiveMap = null;
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.color.setHex(0xfff5ee);
          mat.roughness = 0.52;
        } else if (on.includes('reflection') || mn.includes('reflection')) {
          obj.visible = false;
        } else if (on.includes('catchlight') || mn.includes('catchlight')) {
          obj.visible = false;
        }
      } else if (id === 'polly' && authoredPolly) {
        if (mn.includes('iris') || mn.includes('sclera')) mat.roughness = Math.max(mat.roughness, .29);
      } else if (id === 'polly') {
        const on = (obj.name || '').toLowerCase();
        // Convert MeshPhysicalMaterial -> MeshStandardMaterial so Cycles anisotropy/sheen/ior extensions never emit NaN into UnrealBloomPass
        if (mat.isMeshPhysicalMaterial) {
          const std = new THREE.MeshStandardMaterial({
            name: mat.name,
            color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
            map: mat.map || null,
            normalMap: mat.normalMap || null,
            roughnessMap: mat.roughnessMap || null,
            metalnessMap: mat.metalnessMap || null,
            roughness: Math.max(0.2, Math.min(mat.roughness ?? 0.65, 0.85)),
            metalness: Math.max(0, Math.min(mat.metalness ?? 0, 0.85)),
            side: mat.side,
          });
          if (Array.isArray(obj.material)) {
            const idx = obj.material.indexOf(mat);
            if (idx >= 0) obj.material[idx] = std;
          } else {
            obj.material = std;
          }
          mat = std;
        }
        mat.transparent = false;
        mat.opacity = 1;
        mat.emissiveMap = null;
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        if (mn.includes('warm ivory')) {
          mat.color.setHex(0xdcb49a);
          mat.roughness = 0.50;
          mat.metalness = 0;
        } else if (mn.includes('porcelain') || mn.includes('hand-fitted uv')) {
          mat.color.setHex(0xfff6f0);
          mat.roughness = 0.48;
          mat.metalness = 0;
        } else if (mn.includes('limbus') || mn.includes('iris') || mn.includes('sclera')) {
          mat.color.setHex(0xffffff);
          mat.roughness = 0.18;
          mat.metalness = 0;
        } else if (mn.includes('chestnut roots')) {
          mat.color.setHex(0x3c1108);
          mat.roughness = 0.62;
          mat.metalness = 0;
          mat.side = THREE.DoubleSide;
        } else if (mn.includes('fibre') || on.includes('fibres')) {
          mat.side = THREE.DoubleSide;
          mat.roughness = 0.54;
          mat.metalness = 0.04;
        } else if (mn.includes('plume') && mn.includes('garnet')) {
          mat.color.setHex(0x9e0e18);
          mat.roughness = 0.48;
          mat.metalness = 0.05;
          mat.side = THREE.DoubleSide;
        } else if (mn.includes('plume') && mn.includes('quill')) {
          mat.color.setHex(0x6b181d);
          mat.roughness = 0.42;
        } else if (mn.includes('espresso black') || mn.includes('black calf')) {
          mat.color.setHex(0x141010);
          mat.roughness = 0.36;
          mat.metalness = 0.08;
        } else if (mn.includes('garnet') || mn.includes('lace') || mn.includes('satin') || mn.includes('taffeta') || mn.includes('ivory')) {
          mat.side = THREE.DoubleSide;
          mat.roughness = Math.max(0.22, Math.min(mat.roughness ?? 0.62, 0.72));
        } else {
          mat.roughness = Math.max(0.22, Math.min(mat.roughness ?? 0.75, 0.8));
        }
        // Guard against degenerate zero-length normals on decimated/curve geometry
        const nAttr = obj.geometry?.attributes?.normal;
        if (nAttr && !obj.geometry.userData.checkedNormals) {
          const a = nAttr.array;
          for (let i = 0; i < a.length; i += 3) {
            const len = a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2];
            if (!Number.isFinite(len) || len < 1e-6) {
              a[i] = 0; a[i + 1] = 1; a[i + 2] = 0;
            }
          }
          nAttr.needsUpdate = true;
          obj.geometry.userData.checkedNormals = true;
        }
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
  if (Number.isFinite(targetHeight) && size.y > 0.01 && Number.isFinite(size.y)) {
    const s = targetHeight / size.y;
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
  }
  const scaled = new THREE.Box3().setFromObject(root, targetHeight === null);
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
        let authoredPolly = spec.id === 'polly';
        const gltf = await loader.loadAsync(url).catch((error) => {
          if (authoredPolly) {
            authoredPolly = false;
            console.warn('Updated Polly unavailable. Loading the last published asset.', error);
            return loader.loadAsync(new URL('polly.glb', BASE).href);
          }
          if (spec.id !== 'lizzie') throw error;
          console.warn('Updated Lizzie unavailable. Loading the last published asset.', error);
          return loader.loadAsync(new URL('lizzie-street-l02.glb', BASE).href)
            .catch(() => loader.loadAsync(new URL('lizzie.glb', BASE).href));
        });
        const holder = new THREE.Group();
        holder.name = 'character:' + spec.id;
        holder.position.set(spec.x, spec.y, spec.z);
        holder.rotation.y = spec.yaw;

        const model = gltf.scene;
        tuneMaterials(model, spec.id, authoredPolly);
        if(lowfx)addPhoneFaceFill(model,spec.id);
        const dim = groundAndScale(model, spec.id === 'polly' && !authoredPolly ? 1.70 : spec.targetHeight);
        if (spec.id === 'lizzie') {
          // R07 body scale and horizontal anchor, independent of the groom bounds.
          model.scale.setScalar(1.0077384546861834);
          model.position.set(0, 0, 2.1995105980553467);
          model.updateMatrixWorld(true);
        }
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

        let lizzieHair = null;
        let mixer = null;
        let idleAction = null;
        let walkAction = null;
        if (spec.animate && gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(model);
          const isLizzie = spec.id === 'lizzie';
          const exactIdle = isLizzie && gltf.animations.find(c => c.name === 'Idle');
          const legacy = isLizzie && !exactIdle && gltf.animations.length === 1 &&
            gltf.animations[0].name === 'Animation' && gltf.animations[0].tracks.length === 195 &&
            Math.abs(gltf.animations[0].duration - 239 / 24) < 0.001;
          if (isLizzie && !exactIdle && !legacy) throw new Error('Unexpected Lizzie clips');
          const idleClip = isLizzie ? (exactIdle || gltf.animations[0]) :
            gltf.animations.find((c) => authoredPolly ? /listening beat/i.test(c.name) : /idle/i.test(c.name)) || gltf.animations[0];
          const walkClip = gltf.animations.find((c) => /walk/i.test(c.name)) || null;
          idleAction = mixer.clipAction(idleClip);
          idleAction.play();
          if (isLizzie) {
            if (legacy) idleAction.time = 233 / 24;
            mixer.update(0);
            if (legacy) idleAction.paused = true;
            // Refresh the skinned inverse bind matrices before measuring world-space soles.
            group.updateWorldMatrix(true, false);
            holder.updateMatrixWorld(true);
            const y = new THREE.Box3().setFromObject(model, true).min.y;
            if (Number.isFinite(y)) model.position.y += holder.getWorldPosition(new THREE.Vector3()).y - y;
            model.updateMatrixWorld(true);
            if (exactIdle) lizzieHair = attachLizzieHair(THREE, model);
          }
          if (authoredPolly) {
            mixer.update(0);
            group.updateMatrixWorld(true);
            const sole = new THREE.Box3().setFromObject(model, true).min.y;
            if (Number.isFinite(sole)) model.position.y += holder.getWorldPosition(new THREE.Vector3()).y - sole;
            model.updateMatrixWorld(true);
          }
          if (walkClip && walkClip !== idleClip) {
            walkAction = mixer.clipAction(walkClip);
            walkAction.setEffectiveWeight(0);
            walkAction.play();
          }
          mixers.push(mixer);
        }

        // Gently relax Meshy's wide A-pose arms for Polly so she reads as poised in front of the Concert Room
        const relaxedBones = [];
        if (spec.id === 'polly' && !authoredPolly) {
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

        const actor = {
          spec,
          holder,
          model,
          mixer,
          lizzieHair,
          idleAction,
          walkAction,
          walking: false,
          walkBlend: 0,
          wpIdx: 0,
          wait: spec.patrol?.[0]?.pause || 0,
          key,
          relaxedBones,
          baseY: model.position.y,
          baseYaw: spec.yaw,
          phase: Math.random() * 6.28,
        };
        if(spec.id==='lizzie'||(spec.id==='polly'&&authoredPolly)){
          actor.weightedWalk=makeLizzieWalk(actor);
          if(spec.id==='lizzie')actor.hairCheckRig=makeLizzieHairCheck(actor);
          actor.pubActing=makePubActing(actor);
          actor.pubHandRig=makePubHandContact(actor);
        }
        actors.push(actor);
        report.loaded.push({
          id: spec.id,
          name: spec.name,
          file: spec.id === 'polly' && !authoredPolly ? 'polly.glb' : spec.file,
          height: Number(dim.y.toFixed(2)),
          animations: gltf.animations?.length || 0,
        });
      } catch (err) {
        report.failed.push({ id: spec.id, file: spec.file, error: String(err) });
      }
    }),
  );

  function angleLerp(cur, target, t) {
    const d = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
    return cur + d * Math.min(1, t);
  }

  let elapsed = 0;
  function update(dt, player, pois = null) {
    elapsed += dt;
    const pb = player?.body;
    for (const a of actors) { a.hairCheckRig?.restore(); a.pubHandRig?.restore(); a.pubActing?.restore(); a.nativePlant?.restore(); a.weightedWalk?.restore(); }
    for (const m of mixers) m.update(dt);
    for (const a of actors) {
      if (a.key) {
        a.key.visible = !pb || Math.hypot(pb.x - a.holder.position.x, pb.z - a.holder.position.z) < 16;
      }

      // Live gentle stroll + Idle/Walk crossfade for rigged characters with patrol waypoints (Thuan)
      if (a.spec.patrol?.length) {
        const pts = a.spec.patrol;
        const curWp = pts[a.wpIdx];
        if (a.wait > 0) {
          a.patrolVelocity=0;
          a.wait -= dt;
          a.walking = false;
          // The idle has no turning steps. Holding the last walking heading here
          // preserves the player's planted contact rather than rotating both boots
          // around a stationary root. Look gestures remain in their own actions.
          if (a.wait <= 0) {
            a.wpIdx = (a.wpIdx + 1) % pts.length;
          }
        } else {
          const dx = curWp.x - a.holder.position.x;
          const dz = curWp.z - a.holder.position.z;
          const d = Math.hypot(dx, dz);
          // Polite pause if player is standing right in front of her
          const blocked = pb && Math.hypot(pb.x - a.holder.position.x, pb.z - a.holder.position.z) < 1.15;
          if (d < 0.08001) {
            a.patrolVelocity=0;
            a.walking = false;
            a.wait = curWp.pause || 4.0;
          } else if (blocked) {
            a.patrolVelocity=0;
            a.walking = false;
            // Yield without swivelling both feet. An inspection still uses the
            // existing interaction animation rather than changing the walking rig.
          } else {
            a.walking = true;
            const gap=Math.max(0,d-.08), acceleration=2.65;
            const targetSpeed=Math.min(a.spec.walkSpeed||.85,Math.sqrt(2*acceleration*gap));
            a.patrolVelocity=Math.min(targetSpeed,(a.patrolVelocity||0)+acceleration*dt);
            const step=Math.min(gap,a.patrolVelocity*dt);
            a.holder.position.x += (dx / d) * step;
            a.holder.position.z += (dz / d) * step;
            const moveYaw = Math.atan2(dx, dz);
            a.holder.rotation.y = angleLerp(a.holder.rotation.y, moveYaw, dt * 3.5);
          }
        }
        // Smooth crossfade Idle <-> Walk
        if (a.idleAction && a.walkAction) {
          const target = a.walking ? 1 : 0;
          a.walkBlend += (target - a.walkBlend) * Math.min(1, dt * 4.5);
          a.walkAction.setEffectiveWeight(a.walkBlend);
          a.idleAction.setEffectiveWeight(1 - a.walkBlend);
          if(a.spec.id==='thuan'){
            if(!a.nativePlant)a.nativePlant=nativeWalkPlant(a.model);
            a.nativePlant?.update(a.walkAction.time,a.walkBlend,a.holder.rotation.y,a.walking);
          }
        }
        // Keep Inspect POI glued to her live position
        if (pois) {
          const poi = pois.find((p) => p.id === a.spec.id);
          if (poi) {
            poi.x = a.holder.position.x;
            poi.z = a.holder.position.z;
          }
        }
      }

      if (a.spec.breathe) {
        // Subtle living breath + organic gaze/weight sway
        const s = Math.sin(elapsed * 1.15 + a.phase);
        a.model.scale.y = (a.model.userData.baseScaleY ??= a.model.scale.y) * (1 + s * 0.0045);
        const amp = a.spec.lookAtYawRange ? a.spec.lookAtYawRange[1] : 0.08;
        a.holder.rotation.y = a.baseYaw + Math.sin(elapsed * 0.38 + a.phase) * amp + Math.sin(elapsed * 0.17) * amp * 0.35;
        a.holder.position.y = a.spec.y + Math.sin(elapsed * 0.72 + a.phase) * 0.003;
      }
      if(a.stageWalk) {
        const {distance,weight,moving,social}=a.stageWalk;
        a.weightedWalk?.update(distance,weight,dt,pb,moving,social);
      }
      a.pubActing?.update(dt,a.houndLook);
      a.pubHandRig?.update(a.pubHand);
      a.hairCheckRig?.update(a.hairCheck?.time,a.hairCheck?.weight??0);
      if (a.lizzieHair) a.lizzieHair.update(dt,a.hairCheckRig?.touch??0);
      a.hairCheckRig?.sampleSurface();
      if (a.relaxedBones?.length) {
        // Keep relaxed stance after AnimationMixer writes the clip frame
        const sway = Math.sin(elapsed * 1.15 + a.phase) * 0.03;
        for (const rb of a.relaxedBones) {
          rb.bone.rotation.z = rb.baseZ + rb.dz + (rb.dz > 0 ? sway : -sway);
        }
      }
    }
  }

  return { group, actors, report, ready, update };
}
