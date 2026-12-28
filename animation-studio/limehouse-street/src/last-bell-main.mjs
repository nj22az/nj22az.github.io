import { createLastBell } from './last-bell-world.mjs?v=r01';
import {createLiveTalkHead} from './live-talk-head.mjs?v=live-head-r05';
// Limehouse Street — Walkable Preview. Entry point.
import * as THREE from 'three';
import { makeMocapReview } from './mocap-review.mjs?v=hound-hair-r01';
import { buildWorld, POIS, ROUTE, SET_TOUR, SPAWN, BUILDINGS, LANE, YARD, BRANCH, DOCK, SPINE, FRONT_N, FRONT_S, RIVER_Z } from './layout.js?v=hound-palm-r04';
import { loadSets, updateSetLOD, setLightSources } from './sets.js';
import { buildScene } from './scene.js?v=bonded-stores-r01';
import {buildBondedNight,lockBondedCamera,setBondedCamera} from './bonded-night.mjs?v=bonded-stores-r01';
import {WASH_CAM} from './side-lane-washing.mjs?v=bonded-stores-r01';
import { setupAtmosphere, LightPool, fogCards, lampHalos, makeComposer } from './atmosphere.js';
import { Player, Input } from './player.js?v=hound-palm-r04';
import { RouteWalker } from './walker.js';
import { loadProps } from './props.js';
import { populate } from './life.js';
import { StreetSound } from './audio.js';
import { loadCharacters } from './characters.js?v=hound-hair-r01';
import { addLivedInDetails } from './livedin.js?v=bonded-stores-r01';
import { makePubDoor, makePubBell } from './pub-swing-door.mjs?v=hound-palm-r04';
import { makeHoundMeet } from './pub-performers.mjs?v=hound-palm-r04';
import { populatePub } from './publife.js?v=hound-palm-r04';
import { createInteractions } from './interact.js?v=live-head-r05';
import { createWeather } from './weather.js';
import { createPropInspector } from './inspect3d.js';
import { createParallelUniverse, startLoadingLore } from './parallel.js';

const params = new URLSearchParams(location.search);
// phones and tablets start in the light profile (no shadows or bloom, 1x pixels, nearer dressing); ?hifx forces full
const COARSE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
const LOWFX = params.has('lowfx') || (COARSE && !params.has('hifx'));
const NOSETS = params.has('nosets');
const DEBUG = params.has('debug');
if (DEBUG) document.body.classList.add('debug');

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOWFX, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(LOWFX ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !LOWFX;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 260);

const status = document.getElementById('loading-status');
const setStatus = (t) => { if (status) status.textContent = t; };
const stopLoadingLore = startLoadingLore(document.getElementById('loading-lore'));

const atmo = setupAtmosphere(scene, renderer);
setStatus('Painting textures and building the street…');
await new Promise((r) => setTimeout(r, 30));
const built = buildScene(scene,{bondedNight:true});

// Film sets imported from the studio's Blender scenes (assets/sets). Any that fail leave their stand-in.
setStatus('Loading the film sets…');
const setReport = NOSETS ? { sets: [], failed: ['disabled by ?nosets'] } : await loadSets(scene, {
  wrapped: !!window.LH_WRAPPED_ASSETS, shadows: !LOWFX, envMap: scene.environment,
  procMaterials: { setts: built.M.setts, brickStock: built.M.brickStock, flags: built.M.flags },
}).catch((e) => ({ sets: [], failed: [String(e)] }));
const loadedIds = new Set(setReport.sets.map((s) => s.id));
for (const [id, g] of Object.entries(built.placeholders)) if (loadedIds.has(id)) scene.remove(g);
built.withSets.visible = loadedIds.has('hound-hen');
const lampSources = built.lights.filter((l) => !(l.placeholder && loadedIds.has(l.placeholder))).concat(setLightSources(setReport.sets));
const bondedArt = buildBondedNight(scene,built.M,LOWFX,{upper:true});
const world = buildWorld(setReport.sets);
const pool = new LightPool(scene, lampSources, LOWFX ? 6 : 12);
const fog = fogCards(scene, built.T.fog, lampSources, LOWFX ? 120 : 320);
lampHalos(scene, built.T.glow, lampSources.filter((l) => l.kind === 'lamp'));
const { composer, grade, bloomPass } = makeComposer(renderer, scene, camera, { bloom: !LOWFX });

const player = new Player(world, camera, SPAWN);
const reviewShot = params.get('shot');
if(reviewShot==='bonded')setBondedCamera(player);
if(reviewShot==='washing'){
  player.mode='first';player.teleport(WASH_CAM.x,WASH_CAM.z,WASH_CAM.yaw);player.pitch=WASH_CAM.pitch;
}
scene.add(player.pawn);

// people, animals, chimney smoke and window flicker
const life = populate(scene, world, built, { lowfx: LOWFX });
// everyday clutter, braziers, washing lines, rolling handcart, barge & pigeons
const livedIn = addLivedInDetails(scene, world, { lowfx: LOWFX, residentialWashing:true });
// Hound & Hen pub interior life (hearth fire, landlord, regulars, candles, tavern menu)
const pubLife = populatePub(scene, { lowfx: LOWFX, hasPubSet: loadedIds.has('hound-hen'), relight: !params.has('old-pub-light') });
// toggleable 1888 London drizzle & animated puddle ripples
const weather = createWeather(scene, { lowfx: LOWFX });
// 360° 3D Victorian prop studio inspector
const propInspector = createPropInspector();

// Rosie's Laundry Easter egg: authentic Johansson brass equipment plate inside Rosie's Laundry
if (loadedIds.has('laundry-su')) {
  const plateFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.3, metalness: 0.85 }),
  );
  plateFrame.position.set(-16.05, 1.38, -8.35);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.35 });
  new THREE.TextureLoader().load(new URL('../assets/signs/rosies-plate.jpg', import.meta.url).href, (tx) => {
    tx.colorSpace = THREE.SRGBColorSpace;
    plateMat.map = tx;
    plateMat.needsUpdate = true;
  });
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), plateMat);
  plateFace.position.set(-16.05, 1.38, -8.338);
  scene.add(plateFrame, plateFace);
}
// featured characters (Lizzie and Polly) loaded asynchronously from assets/characters/
const characters = loadCharacters(scene, { lowfx: LOWFX });
let mocap = null;
makeMocapReview(characters,player,world,POIS,{controls:params.has('mocap')})
  .then(r=>{mocap=r;}).catch(err=>console.warn('Performer motion unavailable:',err.message));
// procedural street sound (starts on the first gesture; browsers block autoplay)
const sound = new StreetSound();
if (params.has('mute')) sound.enabled = false;

// Blender-built props (local GLB files; the app still runs if they are missing)
setStatus('Loading studio props…');
const propReport = await loadProps(scene, loadedIds).catch((e) => ({ loaded: [], failed: [String(e)] }));

// ---------------------------------------------------------------- UI
const ui = {
  prompt: document.getElementById('prompt'),
  reticle: document.getElementById('reticle'),
  crosshairLayer: document.getElementById('crosshair-layer'),
  thumbstick: document.getElementById('thumbstick'),
  panel: document.getElementById('inspect'),
  panelTitle: document.getElementById('inspect-title'),
  panelBody: document.getElementById('inspect-body'),
  panelStatus: document.getElementById('inspect-status'),
  panelNotes: document.getElementById('inspect-notes'),
  panelNotesBody: document.getElementById('inspect-notes-body'),
  help: document.getElementById('help'),
  map: document.getElementById('minimap'),
  place: document.getElementById('place'),
  lblSound: document.getElementById('lbl-sound'),
  lblCam: document.getElementById('lbl-cam'),
  btnWeather: document.getElementById('btn-weather'),
  topToolbar: document.getElementById('top-toolbar'),
  toast: document.getElementById('toast-pill'),
  cameraLayer: document.getElementById('camera-layer'),
  camGrid: document.getElementById('cam-grid'),
  camFlash: document.getElementById('cam-flash'),
  camBadgeLbl: document.getElementById('cam-badge-lbl'),
};
ui.map.hidden = true;
let lens = 0.0;
let current = null;
let toastTimer = null;
let photoMode = false;
let photoFrozen = false;
let photoFov = 60;
let photoLensLbl = '35mm';
let photoLook = 'gaslight';
let photoLookLbl = 'Gaslight';
let savedPhotoCount = 0;

function showToast(msg, ms = 3200) {
  if (!ui.toast) return;
  ui.toast.textContent = msg;
  ui.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('visible'), ms);
}

const parallel = createParallelUniverse({
  onToast: (msg) => showToast(msg),
  onTeleport: (x, z, yaw) => player.teleport(x, z, yaw),
  onInspect3D: (id) => { closePanel(); ui.help.hidden = true; propInspector.open(id); },
});

const hasHound=loadedIds.has('hound-hen');
const pubDoor=makePubDoor({scene,world,pois:POIS,notify:showToast,enabled:hasHound});
const pubBell=makePubBell(scene,hasHound);
player.onBeforeMove=pubDoor.requestMove;
const hound = makeHoundMeet({scene,world,characters,pois:POIS,notify:showToast,door:pubDoor,enabled:hasHound});
function stepPubDoor(dt){
  pubDoor.update(dt,[{...player.body,r:.30},...characters.actors.map(a=>({x:a.holder.position.x,z:a.holder.position.z,r:.235}))]);
  pubBell.update(dt);
}
const liveTalkHead=createLiveTalkHead(renderer,characters.actors,{lowfx:LOWFX});
const adventure = createLastBell({scene,world,player,pois:POIS,characters,liveTalkHead});
const interact = createInteractions({
  onTalkLine:(id,text)=>liveTalkHead.say(id,text),
  onTalkClose:()=>liveTalkHead.close(),
  onPubMeet: () => { closePanel(); hound.start(); },
  onPubBell: () => { closePanel(); pubBell.press(); hound.start(); },
  onPubHold: () => { closePanel(); pubDoor.toggleHold(player.body); },
  onTeleport: (x, z, yaw) => player.teleport(x, z, yaw),
  onToast: (msg) => showToast(msg),
  onOpenCamera: () => setPhotoMode(true),
  onInspect3D: (id) => { closePanel(); ui.help.hidden = true; propInspector.open(id); },
  onBuyItem: (id) => parallel.buyItem(id),
  onTalk: (id) => parallel.noteCharacterTalk(id),
});

function syncCameraUI() {
  if (ui.camBadgeLbl) ui.camBadgeLbl.textContent = `1888 CAMERA · ${photoLensLbl} · ${photoLookLbl}`;
  document.body.dataset.look = photoMode ? photoLook : '';
  camera.fov = photoMode ? photoFov : 68;
  camera.updateProjectionMatrix();
}

function setPhotoMode(on) {
  photoMode = !!on;
  if (!photoMode) photoFrozen = false;
  if (photoMode) { closePanel(); interact.closeTalk(); parallel.close(); ui.help.hidden = true; }
  if (ui.cameraLayer) ui.cameraLayer.hidden = !photoMode;
  if (ui.topToolbar) ui.topToolbar.hidden = photoMode;
  if (photoMode) ui.map.hidden = true;
  document.getElementById('btn-cam-freeze')?.setAttribute('aria-pressed', String(photoFrozen));
  syncCameraUI();
}

function takePhoto() {
  if (ui.camFlash) {
    ui.camFlash.classList.add('on');
    setTimeout(() => ui.camFlash.classList.remove('on'), 60);
  }
  render(0);
  try {
    const url = canvas.toDataURL('image/png');
    // Save a compact JPEG plate into the persistent 1888 Pocket Album (Johansson World style)
    try {
      const thumb = document.createElement('canvas');
      thumb.width = 480;
      thumb.height = Math.round(480 * (canvas.height / (canvas.width || 1)));
      const tctx = thumb.getContext('2d');
      const filterMap = {
        sepia: 'sepia(0.72) contrast(1.08) brightness(0.96)',
        silver: 'grayscale(1) contrast(1.24) brightness(0.98)',
        plate: 'grayscale(0.82) sepia(0.32) contrast(1.32) brightness(0.92)',
      };
      if (filterMap[photoLook]) tctx.filter = filterMap[photoLook];
      tctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
      parallel.addPhotoPlate({
        dataUrl: thumb.toDataURL('image/jpeg', 0.78),
        place: placeName().replace(/^Limehouse Street — /, ''),
        lens: photoLensLbl,
        look: photoLookLbl,
      });
    } catch {}
    const a = document.createElement('a');
    savedPhotoCount++;
    a.href = url;
    a.download = `limehouse-1888-${photoLook}-${savedPhotoCount}.png`;
    a.click();
    showToast(`Saved plate to 1888 Album (${photoLensLbl} · ${photoLookLbl})`);
  } catch {
    showToast('Photo captured');
  }
}

function nearestInspect() {
  const b = player.body;
  const fw = player.forwardVec();
  let best = null, bestScore = Infinity;
  for (const p of POIS) {
    if (p.kind !== 'inspect' || !adventure.eligible(p)) continue;
    const dx = p.x - b.x, dz = p.z - b.z;
    const d = Math.hypot(dx, dz);
    if (d > p.r + 1.2) continue;
    const facing = (dx * fw.x + dz * fw.z) / (d || 1);
    if (d > 1.0 && facing < 0.2) continue;
    // must have a clear line (no inspecting through walls)
    if (world.raycast(b.x, b.z, p.x, p.z, 0) < 0.97 && d > 0.8) continue;
    if(p.id!=='hound-door'&&p.id!=='hound-door-stay'&&!pubDoor.canMove(b.x,b.z,p.x,p.z,.006))continue;
    const score = d - facing - (adventure.handles(p.id) ? .65 : 0);
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best;
}

function inspect() {
  if (adventure.isOpen()) { adventure.close(); return; }
  if (interact.isTalkOpen()) { interact.closeTalk(); return; }
  if (!ui.panel.hidden) { closePanel(); return; }
  const p = current;
  if (!p) return;
  if(p.id==='hound-door'){pubDoor.push(player.body);return;}
  if (adventure.open(p.id) || interact.openTalk(p.id)) return;
  ui.panelTitle.textContent = p.name.replace(/ \((film|street) set r0\d\)$/, '');
  ui.panelBody.textContent = p.desc || p.text;
  ui.panelNotesBody.textContent = p.text;
  ui.panelNotes.open = false;
  ui.panelStatus.textContent = { proposal: 'PROPOSAL · not owner-reviewed', placeholder: 'PLACEHOLDER · stand-in until art supplies it' }[p.status] || p.status;
  ui.panelStatus.dataset.kind = p.status;
  interact.populateInspectActions(p.id);
  ui.panel.hidden = false;
}
function closePanel() { ui.panel.hidden = true; }

const hooks = {
  inspect,
  isModalOpen: () => adventure.isOpen() || !ui.panel.hidden || !ui.help.hidden || interact.isTalkOpen() || propInspector.isOpen() || parallel.isOpen(),
  toggleCam: () => {
    player.mode = player.mode === 'first' ? 'third' : 'first';
    document.body.dataset.cam = player.mode;
    if (ui.lblCam) ui.lblCam.textContent = player.mode === 'first' ? '1st' : '3rd';
    player.camSmooth.set(0, 0, 0);
  },
  reset: () => { player.reset(); closePanel(); interact.closeTalk(); parallel.close(); },
  toggleMap: () => { ui.map.hidden = !ui.map.hidden; },
  toggleHelp: () => { ui.help.hidden = !ui.help.hidden; },
  toggleBag: () => { closePanel(); interact.closeTalk(); ui.help.hidden = true; document.getElementById('lastbell-journal').click(); },
  toggleLens: () => { lens = lens > 0 ? 0 : 0.9; showToast(lens > 0 ? 'Miniature tilt-shift lens on' : 'Miniature lens off'); },
  toggleWeather: () => {
    const on = weather.toggle();
    ui.btnWeather?.setAttribute('aria-pressed', String(on));
    showToast(on ? 'Weather: 1888 London Drizzle' : 'Weather: Thames River Fog');
  },
  togglePhoto: () => setPhotoMode(!photoMode),
  close: () => { adventure.close(); if (propInspector.isOpen()) propInspector.close(); if (photoMode) setPhotoMode(false); closePanel(); interact.closeTalk(); parallel.close(); ui.help.hidden = true; },
  toggleSound: () => {
    if (!sound.ctx) { sound.enabled = true; sound.unlock(); }
    else sound.setEnabled(!sound.enabled);
    syncSoundUI();
  },
};
const soundBtn = document.getElementById('btn-sound');
const soundHint = document.getElementById('sound-hint');
function syncSoundUI() {
  const on = sound.enabled && !!sound.ctx;
  soundBtn?.setAttribute('aria-pressed', String(on));
  if (ui.lblSound) ui.lblSound.textContent = on ? 'Sound on' : 'Sound';
  if (soundHint) soundHint.hidden = on || !sound.enabled;
}
// first gesture starts the soundscape (unless the visitor turned it off)
const wake = (e) => {
  if (e.target?.closest?.('#btn-sound') || (e.key && e.key.toLowerCase() === 'n')) return;
  if (sound.enabled) { sound.unlock(); syncSoundUI(); }
};
for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wake, { passive: true });
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'n') hooks.toggleSound();
  if (k === 'g') hooks.toggleWeather();
  if (k === 'c') hooks.togglePhoto();
  if (k === 'b') hooks.toggleBag();
});
const input = new Input(canvas, player, hooks);

for (const [id, fn] of Object.entries({ 'btn-location': hooks.toggleHelp, 'btn-cam': hooks.toggleCam, 'btn-reset': hooks.reset, 'btn-map': hooks.toggleMap, 'btn-help': hooks.toggleHelp, 'inspect-close': closePanel, 'help-close': hooks.toggleHelp, 'btn-weather': hooks.toggleWeather, 'btn-photo': hooks.togglePhoto, 'btn-sound': hooks.toggleSound, 'btn-cam-exit': () => setPhotoMode(false), 'btn-cam-shutter': takePhoto })) {
  document.getElementById(id)?.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
}
document.getElementById('btn-cam-freeze')?.addEventListener('click', (e) => {
  e.stopPropagation();
  photoFrozen = !photoFrozen;
  e.currentTarget.setAttribute('aria-pressed', String(photoFrozen));
});
document.getElementById('btn-cam-grid')?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (ui.camGrid) ui.camGrid.hidden = !ui.camGrid.hidden;
  e.currentTarget.setAttribute('aria-pressed', String(!ui.camGrid?.hidden));
});
document.querySelectorAll('#cam-lenses button').forEach((b) => {
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    photoFov = Number(b.dataset.fov) || 60;
    photoLensLbl = b.dataset.lbl || '35mm';
    document.querySelectorAll('#cam-lenses button').forEach((x) => { x.classList.toggle('amber-pill', x === b); x.classList.toggle('tertiary-pill', x !== b); });
    syncCameraUI();
  });
});
document.querySelectorAll('#cam-looks button').forEach((b) => {
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    photoLook = b.dataset.look || 'gaslight';
    photoLookLbl = b.dataset.lbl || 'Gaslight';
    document.querySelectorAll('#cam-looks button').forEach((x) => { x.classList.toggle('amber-pill', x === b); x.classList.toggle('tertiary-pill', x !== b); });
    syncCameraUI();
  });
});
ui.prompt.addEventListener('click', inspect);

document.querySelectorAll('#props-3d-row button').forEach((b) => {
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    ui.help.hidden = true;
    propInspector.open(b.dataset.prop3d);
  });
});

// teleports
const GOTO = [
  ['Limehouse Street (start)', SPAWN.x, SPAWN.z, SPAWN.yaw],
  ['Practice yard', -4, -23, 0], ["Rosie's Laundry", -15.2, -8.4, Math.PI], ['Tenement threshold', -8.4, -7.6, Math.PI], ['The Hound & Hen entrance', 3.78, -4.34, Math.PI],
  ['Black Lantern foyer', -29, -7.5, Math.PI], ['Music hall', -31, 2.5, 0], ['Fog cabaret', -3, 7.6, 0],
  ['Ship chandlery', -38.6, -7.5, Math.PI], ['Eel and pie house', 9, 7.5, 0], ['Downstream branch', 33, 8, 0],
  ['Dockside street', 33.4, 27.4, 0], ['River stairs', 33.4, 42.5, 0], ['Wharf apron', 56, 43.5, Math.PI / 2],
].filter(([name]) => !({ 'Ship chandlery': 'chandlery', 'Eel and pie house': 'pie-eel', 'Dockside street': 'dockside', 'River stairs': 'dockside', 'Wharf apron': 'dockside' })[name] || loadedIds.has({ 'Ship chandlery': 'chandlery', 'Eel and pie house': 'pie-eel' }[name] || 'dockside'));
const gotoList = document.getElementById('goto');
for (const [name, x, z, yaw] of GOTO) {
  const b = document.createElement('button');
  b.textContent = name;
  b.addEventListener('click', () => { player.teleport(x, z, yaw); ui.help.hidden = true; });
  gotoList.appendChild(b);
}

// ---------------------------------------------------------------- minimap
const mm = ui.map.getContext('2d');
const MB = { x0: SPINE.x0 - 2, x1: DOCK.x1 + 2, z0: YARD.z0 - 2, z1: RIVER_Z + 10 };
// set rasters drawn once into an offscreen map layer
const setLayer = document.createElement('canvas');
function paintSetLayer() {
  const W = ui.map.width, H = ui.map.height;
  setLayer.width = W; setLayer.height = H;
  const g = setLayer.getContext('2d');
  const s = Math.min(W / (MB.x1 - MB.x0), H / (MB.z1 - MB.z0));
  for (const f of world.fields) {
    const step = Math.max(1, Math.round(0.5 / f.cell));
    for (let j = 0; j < f.nz; j += step) for (let i = 0; i < f.nx; i += step) {
      const v = f.h[j * f.nx + i];
      if (v === -32768) continue;
      g.fillStyle = v < -100 ? '#2c3a3c' : '#3a3f47';
      g.fillRect((f.x0 + i * f.cell - MB.x0) * s, (f.z0 + j * f.cell - MB.z0) * s, Math.max(1, step * f.cell * s), Math.max(1, step * f.cell * s));
    }
  }
}
function drawMap() {
  const W = ui.map.width, H = ui.map.height;
  const s = Math.min(W / (MB.x1 - MB.x0), H / (MB.z1 - MB.z0));
  const tx = (x) => (x - MB.x0) * s, tz = (z) => (z - MB.z0) * s;
  mm.fillStyle = '#0e1219';
  mm.fillRect(0, 0, W, H);
  mm.fillStyle = '#16303f';
  mm.fillRect(0, tz(RIVER_Z), W, H);
  if (setLayer.width !== W) paintSetLayer();
  mm.drawImage(setLayer, 0, 0);
  mm.fillStyle = '#3a3f47';
  for (const f of world.floors) mm.fillRect(tx(f.x0), tz(f.z0), (f.x1 - f.x0) * s, (f.z1 - f.z0) * s);
  mm.fillStyle = '#7a6a52';
  for (const so of world.solids) if (!so.tag || so.x1 - so.x0 > 0.35 || so.z1 - so.z0 > 0.35) mm.fillRect(tx(so.x0), tz(so.z0), Math.max(1, (so.x1 - so.x0) * s), Math.max(1, (so.z1 - so.z0) * s));
  mm.font = '9px system-ui, sans-serif';
  for (const p of POIS) {
    if (p.kind !== 'place' && !['laundry', 'hound-hen', 'black-lantern', 'fog-cabaret', 'tenement', 'chandlery', 'pie-eel', 'river-stairs'].includes(p.id)) continue;
    mm.fillStyle = '#f0c070';
    mm.beginPath(); mm.arc(tx(p.x), tz(p.z), 2.5, 0, Math.PI * 2); mm.fill();
  }
  // player arrow (screen up = north)
  const px = tx(player.body.x), pz = tz(player.body.z);
  const fw = player.forwardVec();
  mm.save();
  mm.translate(px, pz);
  mm.rotate(Math.atan2(fw.z, fw.x));
  mm.fillStyle = '#ffffff';
  mm.beginPath(); mm.moveTo(7, 0); mm.lineTo(-4, -4); mm.lineTo(-2, 0); mm.lineTo(-4, 4); mm.closePath(); mm.fill();
  mm.restore();
}

// ---------------------------------------------------------------- place label
const PLACES = [
  ['Practice yard', (x, z) => z < YARD.z1 && x > YARD.x0 && x < YARD.x1],
  ['Lane to the yard', (x, z) => x > LANE.x0 && x < LANE.x1 && z < FRONT_N && z >= LANE.z0],
  ['Foreshore', (x, z) => z > DOCK.wall + 0.3],
  ['River stairs and lane', (x, z) => z > DOCK.z0 + 6.7 && x > 31.9 && x < 34.9],
  ['Wharf apron', (x, z) => z > DOCK.wall - 6 && x > 46 && x < 72],
  ['Dockside (Narrow Street)', (x, z) => z > DOCK.z0 - 0.2],
  ['Ship chandlery', (x, z) => x > -44 && x < -37 && z < FRONT_N],
  ['Eel and pie house', (x, z) => x > 6 && x < 12 && z > FRONT_S],
  ['Downstream branch', (x, z) => x > BRANCH.x0 && x < BRANCH.x1 && z > FRONT_S],
  ...BUILDINGS.filter((b) => b.room || b.set).map((b) => [b.name, (x, z) => x > b.x0 && x < b.x1 && (b.side === 'N' ? z < b.front && z > b.front - b.depth : z > b.front && z < b.front + b.depth)]),
  ['Limehouse Street — hero block', (x) => x > -20 && x < 20],
  ['Limehouse Street', () => true],
];
function placeName() {
  const { x, z } = player.body;
  return PLACES.find(([, f]) => f(x, z))[0];
}

// ---------------------------------------------------------------- resize + loop
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  grade.uniforms.res.value.set(w, h);
}
window.addEventListener('resize', resize);
resize();

let autopilot = null;
let lastPlace = '';
let last = performance.now();
let time = 0;
let frames = 0, fpsT = 0, fps = 0;
const fpsEl = document.getElementById('fps');

function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  time += dt;
  if (autopilot) {
    const cmd = autopilot.steer(player.body, dt);
    if (cmd) {
      player.yaw += Math.atan2(Math.sin(cmd.yaw - player.yaw), Math.cos(cmd.yaw - player.yaw)) * Math.min(1, dt * 5);
      player.input.forward = 1; player.input.strafe = 0; player.input.turn = 0; player.input.run = false;
    } else {
      autopilot = null;
      player.input.forward = 0;
    }
  } else {
    input.apply();
    if (adventure.isOpen()) Object.assign(player.input,{forward:0,strafe:0,turn:0,run:false});
  }
  if (!photoFrozen) {
    stepPubDoor(dt);
    player.step(dt);
    life.update(dt, time, player);
    livedIn.update(dt, time, player);
    pubLife.update(dt, time, player);
    mocap?.update(dt, !ui.panel.hidden || !ui.help.hidden || interact.isTalkOpen() || photoMode || parallel.isOpen());
    hound.update(dt,player,!ui.panel.hidden||!ui.help.hidden||interact.isTalkOpen()||photoMode||parallel.isOpen());
    characters.update(dt, player, POIS);
    weather.update(dt, player);
  }
  propInspector.update(dt);
  render(dt);
  sound.update(dt, camera, player);
  frames++; fpsT += dt;
  if (fpsT > 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; if (fpsEl) fpsEl.textContent = fps + ' fps'; }
  requestAnimationFrame(frame);
}

function render(dt = 0.016) {
  renderer.info.reset();
  player.updateCamera(dt);
  lockBondedCamera(player,camera,reviewShot==='bonded' && !photoMode);
  bondedArt.update(time);
  updateSetLOD(setReport.sets, camera.position, LOWFX ? 0.7 : 1, LOWFX ? 28 : 85);
  pool.update(camera.position, dt, time);
  fog.material.uniforms.time.value = time;
  grade.uniforms.time.value = time;
  grade.uniforms.tilt.value += ((player.mode === 'third' ? lens : lens * 0.4) - grade.uniforms.tilt.value) * Math.min(1, dt * 3);
  atmo.moon.position.set(player.body.x - 18, 30, player.body.z + 22);
  atmo.moon.target.position.set(player.body.x, 0, player.body.z);
  current = nearestInspect();
  const modalOpen = adventure.isOpen() || !ui.panel.hidden || !ui.help.hidden || interact.isTalkOpen() || photoMode || propInspector.isOpen() || parallel.isOpen();
  if (ui.crosshairLayer) ui.crosshairLayer.hidden = modalOpen;
  if (ui.thumbstick) ui.thumbstick.hidden = modalOpen;
  if (current && !modalOpen) {
    const cleanName = current.id==='thuan'?'Sue':current.name.replace(/ \((film|street) set r0\d\)$/, '');
    const isCast = ['lizzie', 'thuan', 'polly'].includes(current.id);
    ui.prompt.hidden = false;
    ui.prompt.innerHTML = adventure.label(current.id) ? `<kbd>E</kbd> <span>${adventure.label(current.id)}</span>` : `<kbd>E</kbd> ${current.id==='hound-door' ? 'Push' : isCast ? 'Talk to' : 'Inspect'} <span>${cleanName}</span>`;
    ui.reticle?.classList.add('focused');
  } else {
    ui.prompt.hidden = true;
    ui.reticle?.classList.remove('focused');
  }
  const curPlace = placeName();
  ui.place.textContent = curPlace.replace(/^Limehouse Street — /, '');
  if (curPlace !== lastPlace) {
    lastPlace = curPlace;
    parallel.notePlaceVisit(curPlace);
  }
  if (!ui.map.hidden) drawMap();
  if(interact.isTalkOpen() || adventure.activeCast()){
    liveTalkHead.tick(dt);liveTalkHead.applyInWorld?.();
  }
  composer.render(dt);
}

document.getElementById('btn-walk')?.addEventListener('click', () => {
  player.teleport(ROUTE[0].x, ROUTE[0].z, 0);
  autopilot = new RouteWalker(ROUTE);
  ui.help.hidden = true;
});

stopLoadingLore();
document.body.classList.add('ready');
document.getElementById('loading')?.remove();
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
setTimeout(() => document.getElementById('badge')?.classList.add('quiet'), 6000);
syncSoundUI();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // The legacy walkable preview owns its optional cache; the adventure loads its own versioned entry directly.
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- test / review hooks
window.__LH = {
  ready: true,
  scene, camera, _sets: setReport.sets, world, player, POIS, ROUTE, SET_TOUR, propReport, life, sound, characters, parallel, setReport: { loaded: [...loadedIds], failed: setReport.failed, lowfx: LOWFX },
  adventure: { state:adventure.state, targets:adventure.links.map(({id,x,y,z})=>({id,x,y,z})) },
  pubDoor: () => ({swing:pubDoor.debug(),bell:pubBell.debug()}),
  hound: () => hound.debug(),
  mocap: id => mocap?.debug(id) ?? null,
  ...(DEBUG?{talkHead:()=>liveTalkHead.debug()}:{}),
  renderInfo: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
  get state() { return { x: player.body.x, y: player.body.y, z: player.body.z, yaw: player.yaw, pitch: player.pitch, mode: player.mode, place: placeName(), prompt: current?.id || null, panelOpen: !ui.panel.hidden, fps, cam: { x: camera.position.x, y: camera.position.y, z: camera.position.z } }; },
  teleport: (x, z, yaw) => player.teleport(x, z, yaw),
  setView: (yaw, pitch) => { player.yaw = yaw; player.pitch = pitch; },
  setMode: (m) => { player.mode = m; player.camSmooth.set(0, 0, 0); },
  setLens: (v) => { lens = v; grade.uniforms.tilt.value = v; },
  renderNow: () => { life.update(1 / 30, time, player); livedIn.update(1 / 30, time, player); pubLife.update(1 / 30, time, player); characters.update(1 / 30, player, POIS); render(1 / 30); render(1 / 30); },
  /** Walk the acceptance route through Player.step (the same code path as the keys), fixed dt, no rendering. */
  walkRoute(route = ROUTE, dt = 1 / 60, maxTime = 400) {
    player.teleport(route[0].x, route[0].z, 0);
    const w = new RouteWalker(route);
    let t = 0, maxPen = 0, voids = 0, crossed = 0, minY = Infinity;
    while (t < maxTime) {
      const cmd = w.steer(player.body, dt);
      if (!cmd) break;
      player.yaw = cmd.yaw;
      Object.assign(player.input, { forward: 1, strafe: 0, turn: 0, run: true });
      const px = player.body.x, pz = player.body.z;
      stepPubDoor(dt);
      player.step(dt);
      maxPen = Math.max(maxPen, world.penetration(player.body.x, player.body.z, 0.3));
      if (world.heightAt(player.body.x, player.body.z) === null) voids++;
      if (!world.segmentClear(px, pz, player.body.x, player.body.z)) crossed++;
      minY = Math.min(minY, player.body.y);
      t += dt;
    }
    Object.assign(player.input, { forward: 0, run: false });
    return { done: w.done, failed: w.failed, reached: w.reached, time: t, maxPen, voids, crossed, minY };
  },
};
