// Limehouse Street — world plan as data (metres; +x east, +z south, +y up).
// Pure data + collision derivation, no three.js, so tests can load it in Node.
//
// STATUS of everything in this file: PROPOSAL built by Claude for the walkable
// preview. Nothing here is owner-approved. Names marked PLACEHOLDER are stand-ins
// until art direction supplies the real thing.

import { CollisionWorld } from './physics.js?v=hound-swing-r02';

export const SPINE = { x0: -55, x1: 55 };           // 110 m east-west spine
export const HERO = { x0: -20, x1: 20 };            // 40 m hero street
export const ROAD = { z0: -3.5, z1: 3.5 };          // carriageway (setts)
export const FRONT_N = -5.5;                        // north building line
export const FRONT_S = 5.5;                         // south building line
export const PAVE_Y = 0.12;
export const ROOM_Y = 0.16;
export const WALL = 0.3;

export const LANE = { x0: -5, x1: -1.5, z0: -16, z1: FRONT_N };        // open lane north to the yard
export const YARD = { x0: -16, x1: 8, z0: -30, z1: -16 };               // practice yard
export const BRANCH = { x0: 30, x1: 36, z0: FRONT_S, z1: 24 };          // downstream branch to the river
// The old procedural wharf is replaced by the imported Thames dockside set (assets/sets/dockside_*):
// its street (Narrow Street type) runs east-west at z 24..30.7, its river wall is at z 46.7.
export const DOCK = { x0: -22, x1: 98, z0: 24, wall: 46.7, origin: [-12, 0, 46.7] };
export const RIVER_Z = DOCK.wall;

// side 'N': building lies north of its front line (front faces south, onto the street)
// side 'S': building lies south of its front line (front faces north)
// room: a visitable interior/threshold behind the door ({depth}); door: {x centre, w}
export const BUILDINGS = [
  // ---------------- north side, west -> east
  { id: 'warehouse-nw', name: 'Bonded warehouse', side: 'N', front: FRONT_N, x0: -55, x1: -44, depth: 10.5, h: 14, style: 'warehouse', status: 'proposal' },
  { id: 'chandler', name: 'Ship chandlery', set: 'chandlery', side: 'N', front: FRONT_N, x0: -44, x1: -37, depth: 10.5, h: 10.5, style: 'shop', sign: 'J. MARLOW · SHIP CHANDLER', signPlaceholder: true, door: { x: -38.6, w: 1.1 }, status: 'placeholder' },
  { id: 'black-lantern', name: 'The Black Lantern (first musical)', side: 'N', front: FRONT_N, x0: -37, x1: -21, depth: 10.5, h: 15, style: 'theatre', sign: 'THE BLACK LANTERN', door: { x: -29, w: 3.2 }, room: { depth: 4.2 }, status: 'proposal' },
  { id: 'laundry', name: "Rosie's Laundry", set: 'laundry-home', thresholds: [[-17.7, -16.8], [-13.2, -12.3]], side: 'N', front: FRONT_N, x0: -21, x1: -12, depth: 10.5, h: 8.6, style: 'laundry', sign: "ROSIE'S LAUNDRY", door: { x: -17.25, w: 1.1 }, room: { depth: 6.0 }, status: 'proposal' },
  { id: 'tenement', name: "Su's home (tenement)", set: 'laundry-home', side: 'N', front: FRONT_N, x0: -12, x1: -5, depth: 10.5, h: 13, style: 'tenement', door: { x: -8.4, w: 1.2 }, room: { depth: 4.6 }, status: 'proposal' },
  { id: 'hound-hen', name: 'The Hound & Hen', set: 'hound-hen', side: 'N', front: FRONT_N, x0: -1.5, x1: 6, depth: 10.5, h: 9.2, style: 'pub', sign: 'THE HOUND & HEN', door: { x: 3.3, w: 1.3 }, room: { depth: 5.2 }, status: 'proposal',
    // with the imported interior: a 0.25 m pier west, 0.75 m pier east, solid behind the room
    setSolids: [[-1.5, -16, -1.24, -5.5], [5.26, -16, 6, -5.5], [-1.5, -16, 6, -11.05]] },
  { id: 'hound-hen-upper', name: 'The Hound & Hen (upper storeys)', onlyWithSet: 'hound-hen', side: 'N', front: FRONT_N, x0: -1.5, x1: 6, depth: 10.5, h: 9.2, base0: 2.9, style: 'upper', sign: 'THE HOUND & HEN', piers: [[-1.5, -1.24], [5.26, 6]], backFill: 5.6, status: 'proposal' },
  { id: 'tea', name: 'Coffee & Dining Rooms', set: 'street-north', side: 'N', front: FRONT_N, x0: 6, x1: 12, depth: 10.5, h: 10, style: 'shop', sign: 'TEA · COFFEE · COCOA', door: { x: 10.6, w: 1.1 }, status: 'placeholder' },
  { id: 'terrace-n1', name: 'Terrace', side: 'N', front: FRONT_N, x0: 12, x1: 22, depth: 10.5, h: 11.5, style: 'terrace', status: 'proposal' },
  { id: 'terrace-n2', entry: 33.2, name: 'Terrace', side: 'N', front: FRONT_N, x0: 22, x1: 40, depth: 10.5, h: 10, style: 'terrace', status: 'proposal' },
  { id: 'warehouse-ne', name: 'Granary warehouse', side: 'N', front: FRONT_N, x0: 40, x1: 55, depth: 10.5, h: 16, style: 'warehouse', status: 'proposal' },

  // ---------------- south side, west -> east
  { id: 'warehouse-sw', name: 'Tea warehouse', side: 'S', front: FRONT_S, x0: -55, x1: -38, depth: 10.5, h: 15, style: 'warehouse', status: 'proposal' },
  { id: 'music-hall', name: 'Music hall', set: 'street-south', side: 'S', front: FRONT_S, x0: -38, x1: -24, depth: 10.5, h: 14, style: 'musichall', sign: 'PALACE OF VARIETIES', signPlaceholder: true, status: 'placeholder' },
  { id: 'terrace-s1', entry: -21.5, name: 'Terrace', side: 'S', front: FRONT_S, x0: -24, x1: -10, depth: 18.5, h: 10.5, style: 'terrace', status: 'proposal' },
  { id: 'fog-cabaret', name: 'Concert room (Fog cabaret)', set: 'street-south', side: 'S', front: FRONT_S, x0: -10, x1: 6, depth: 18.5, h: 11, style: 'cabaret', sign: 'CABARET', signPlaceholder: true, door: { x: -3, w: 2.4 }, room: { depth: 3.6 }, status: 'proposal' },
  // eel and pie house plot (pie-eel-house notes: south side x 6..12, facing north)
  { id: 'pie-plot', name: 'Eel and pie house', set: 'pie-eel', side: 'S', front: FRONT_S, x0: 6, x1: 12, depth: 10.5, h: 9.5, style: 'terrace', shops: true, status: 'placeholder' },
  { id: 'pie-back', name: 'Back premises', side: 'S', front: 17.1, x0: 6, x1: 12, depth: 6.9, h: 8.5, style: 'rear', status: 'proposal' },
  { id: 'shops-s', name: 'Fishmonger', set: 'street-south', side: 'S', front: FRONT_S, x0: 12, x1: 17, depth: 18.5, h: 10, style: 'terrace', shops: true, status: 'proposal' },
  { id: 'shops-s2', name: 'Patched shopfronts', side: 'S', front: FRONT_S, x0: 17, x1: 20, depth: 18.5, h: 10, style: 'terrace', shops: true, status: 'proposal' },
  // backs of the imported street buildings, which are shallower than the plan's plots
  { id: 'concert-back', name: 'Back premises', onlyWithSet: 'street-south', side: 'S', front: 14.2, x0: -10, x1: 4.3, depth: 10.3, h: 8.5, style: 'rear', status: 'proposal' },
  { id: 'fish-back', name: 'Back premises', onlyWithSet: 'street-south', side: 'S', front: 13.2, x0: 12, x1: 17, depth: 10.8, h: 8.5, style: 'rear', status: 'proposal' },
  { id: 'coffee-back', name: 'Back premises', onlyWithSet: 'street-north', side: 'N', front: -13.1, x0: 6, x1: 12, depth: 2.9, h: 7, style: 'rear', status: 'proposal' },
  { id: 'laundry-back', name: 'Back premises', onlyWithSet: 'laundry-home', side: 'N', front: -13.2, x0: -21, x1: -12, depth: 2.8, h: 6, style: 'rear', status: 'proposal' },
  { id: 'concert-east', name: 'Terrace', onlyWithSet: 'street-south', side: 'S', front: FRONT_S, x0: 4.3, x1: 6, depth: 18.5, h: 10, style: 'terrace', status: 'proposal' },
  { id: 'terrace-s2', entry: 22.8, name: 'Terrace', side: 'S', front: FRONT_S, x0: 20, x1: 30, depth: 18.5, h: 9.5, style: 'terrace', status: 'proposal' },
  { id: 'warehouse-se', name: 'Riverside warehouse', side: 'S', front: FRONT_S, x0: 36, x1: 55, depth: 18.5, h: 15, style: 'warehouse', status: 'proposal' },

  // ---------------- closing the imported dockside street (its own north side was outline only)
  { id: 'dock-end-w', name: 'Warehouse', side: 'S', front: DOCK.z0, x0: -27, x1: -21.5, depth: 23, h: 13, style: 'warehouse', status: 'proposal' },
  { id: 'dock-n1', entry: 66.0, name: 'Terrace', side: 'N', front: DOCK.z0, x0: 55, x1: 76, depth: 10, h: 12.5, style: 'terrace', status: 'proposal' },
  { id: 'dock-n2', name: 'Granary', side: 'N', front: DOCK.z0, x0: 76, x1: 98, depth: 10, h: 14, style: 'warehouse', status: 'proposal' },
  { id: 'dock-end-e', name: 'Warehouse', side: 'S', front: DOCK.z0, x0: 97.5, x1: 104, depth: 23, h: 14, style: 'warehouse', status: 'proposal' },
];

// Points of interest: inspection targets and minimap labels.
export const POIS = [
  { id: 'yard', desc: 'A walled yard behind the street, reached by the narrow lane. Washing hangs across it and a plank stage stands at the far end.', name: 'Practice yard', x: -4, z: -24, r: 3.2, kind: 'place', status: 'proposal',
    text: 'Practice yard behind the hero street, reached by the open lane. A raised plank stage with footlights stands in for the doll-on-stage rehearsal space. Proposal: not owner-reviewed.' },
  { id: 'yard-stage', desc: "A rough plank stage with tin footlights. On wet nights the street's musicians rehearse here, out of the landlord's earshot.", name: 'Rehearsal stage', x: -4, z: -27.2, y: 0.9, r: 2.6, kind: 'inspect', status: 'proposal',
    text: 'Plank stage, 6 x 2.4 m, 0.55 m high, with tin footlights. Built for this preview as a nod to the physical doll-on-stage look. Proposal only.' },
  { id: 'laundry', desc: "Rosie's Laundry: the receiving room with its mangle, the ironing room behind, and the wash-house where the copper is kept on the boil.", name: "Rosie's Laundry (film set r01)", x: -17.3, z: -8.2, y: 1.2, r: 2.6, kind: 'inspect', status: 'proposal',
    text: "Imported from the Rosie's Laundry r01 Blender set (night): receiving and mangling room, ironing room, wash-house with copper, and Rosie's house door with its broken step. Built from drawings rev A as approved; the model is not owner-reviewed. Web copy: decimated, materials baked to swatches; the collar stacks, linen piles and woven baskets are left out of the web copy." },
  { id: 'tenement', desc: "Su's home: a whitened step, a purple-brown door, and a front room with a hearth, a table, two cups and a kettle.", name: "Su's home (film set r01)", x: -5.82, z: -7.0, y: 1.2, r: 2.4, kind: 'inspect', status: 'proposal',
    text: "Imported from the Su's home r01 Blender set: whitened step, purple-brown door, the front room with hearth, table, two cups and kettle, and the covered entry to the lodgers' stair. Not owner-reviewed. Web copy: decimated, materials baked to swatches." },
  { id: 'hound-hen', desc: 'The Hound & Hen. Gaslight through the leaded window, sawdust on the boards, and a piano that has not been tuned this year.', name: 'The Hound & Hen', x: 3.3, z: -8.6, y: 1.2, r: 2.6, kind: 'inspect', status: 'proposal',
    text: "Su's pub. Proportions follow the Hound & Hen Blender first-pass script in the studio reference notes (6 x 4.5 m room, timbered front, leaded diamond window, hanging sign). That script is an unreviewed draft, so this is too." },
  { id: 'hound-hen-sign', desc: "The pub's sign on its iron bracket. It creaks when the wind comes up from the river.", name: 'Hound & Hen sign', x: 3.2, z: -4.6, y: 3.2, r: 2.2, kind: 'inspect', status: 'placeholder',
    text: 'Hanging sign on an iron bracket. Lettering only: the painted hound-and-hen artwork is a PLACEHOLDER until art supplies it.' },
  { id: 'black-lantern', desc: 'The Black Lantern, a small theatre with a recessed foyer. Playbills for the new musical are pasted by the doors.', name: 'The Black Lantern', x: -29, z: -7, y: 2.5, r: 3.2, kind: 'inspect', status: 'proposal',
    text: 'The first musical’s house, kept separate from the music-hall facade across the street. Recessed foyer you can step into. Facade design is a proposal.' },
  { id: 'music-hall', desc: 'The Palace of Varieties. On a good night you can hear the band and the gallery from across the street.', name: 'Music hall (street set r01)', x: -31, z: 5.8, y: 2.5, r: 3.2, kind: 'inspect', status: 'proposal',
    text: 'Imported from the Limehouse Street r01 Blender set. Kept separate from the Black Lantern across the street. A proposal, not owner-reviewed.' },
  { id: 'fog-cabaret', desc: 'A pub concert room. Singers come on between the comic turns, and the chairman keeps order with his gavel.', name: 'Concert room (street set r01)', x: -3, z: 7.4, y: 1.5, r: 2.6, kind: 'inspect', status: 'proposal',
    text: 'Imported from the Limehouse Street r01 Blender set: a pub concert room for The Fog Never Gave Him Back. "Cabaret" is not an 1888 word, so the set reads as a concert room; the name is still to be decided. Not owner-reviewed.' },
  { id: 'chandler', desc: "A ship chandler's window: coils of rope, hurricane lamps and tins of tallow for the boats on the river.", name: 'Ship chandler', x: -40.5, z: -6.2, y: 1.6, r: 2.4, kind: 'inspect', status: 'placeholder',
    text: 'Optional chandler front: rope, lamps and tins in the window. "J. Marlow" is a PLACEHOLDER name.' },
  { id: 'tea', desc: 'Coffee and dining rooms. Tea a penny, cocoa a penny, and a hot plate of something for the men off the wharves.', name: 'Coffee & Dining Rooms (street set r01)', x: 9, z: -6.2, y: 1.6, r: 2.4, kind: 'inspect', status: 'proposal',
    text: 'Imported from the Limehouse Street r01 Blender set, with the street furniture and costermongers\' stalls. A proposal, not owner-reviewed.' },
  { id: 'fishmonger', desc: 'An open-fronted fishmonger with a wet stone slab. The ice comes up from the river in the morning.', name: 'Fishmonger (street set r01)', x: 15, z: 4.6, y: 1.2, r: 2.4, kind: 'inspect', status: 'proposal',
    text: 'Imported from the Limehouse Street r01 Blender set: open shop front with the ice slab and wet pavement. A proposal, not owner-reviewed.' },
  // ---- imported film sets (PROPOSAL builds from today's Blender scenes, not owner-reviewed)
  { id: 'chandlery', desc: 'Inside the chandlery: a rope wall, iron hooks, the counter and a little stove. Everything smells of tar.', name: 'Ship chandlery (film set r02)', x: -40.5, z: -8.5, y: 1.4, r: 2.6, kind: 'inspect', status: 'proposal',
    text: 'Imported from the Chandlery r02 Blender set: rope wall, hooks, counter, stove and back shelves. The shopfront design was approved by the studio; the 3D model and dressing are not yet reviewed. "J. Marlow" is a placeholder name. Web copy: decimated, materials baked to swatches.' },
  { id: 'pie-eel', desc: 'The eel and pie house: pies, mash and liquor, and jellied eels in the window. Steam on the glass all evening.', name: 'Eel and pie house (film set r02)', x: 9, z: 8.5, y: 1.2, r: 2.6, kind: 'inspect', status: 'proposal',
    text: 'Imported from PieEel r02 with the Limehouse food props (pies, mash and liquor, jellied eels). Shopfront scheme A as chosen by the studio; the model is not owner-reviewed. "Harkness" is a placeholder name. Web copy: decimated, materials baked to swatches.' },
  { id: 'dockside', desc: 'Narrow Street on the river: a terrace, a barge yard, warehouses, and a public lane down to the river stairs.', name: 'Thames dockside (film set r02)', x: 33.4, z: 27.5, r: 4, kind: 'place', status: 'proposal',
    text: 'Imported from ThamesDockside r02: Narrow Street type terrace, barge yard, public lane to the river stairs, warehouses and the wharf apron. Composite, not a survey; not owner-reviewed.' },
  { id: 'river-stairs', desc: 'Stone steps, then timber treads, down to the foreshore. At low water the causeway runs out to the boats.', name: 'River stairs', x: 33.4, z: 43.2, y: 0.8, r: 2.4, kind: 'inspect', status: 'proposal',
    text: 'Public lane and river stairs (stone top flight, timber treads) down to the foreshore and causeway, from the dockside set. The foreshore is walkable at film tide; the river is not.' },
  { id: 'apron-crane', desc: 'A hand post-crane on the wharf apron. A barge lies alongside, waiting for the morning tide.', name: 'Wharf apron and hand crane', x: 58.5, z: 43, y: 2, r: 3, kind: 'inspect', status: 'proposal',
    text: 'Hand post-crane on the warehouse apron, from the dockside set. Barge alongside the campshed.' },
  { id: 'lizzie', desc: 'Lizzie pauses outside the Hound & Hen in her 1888 boned corset, velvet ribbon, feather fan and high lace-up boots.', name: 'Lizzie', x: 6.2, z: -4.15, y: 1.5, r: 2.2, kind: 'inspect', status: 'proposal',
    text: 'Featured rigged Lizzie character (photoreal build replacing the retired stylized cast figure; 14.02 MB, 65-bone armature, Chorus cabaret animation, silky blonde hair).' },
  { id: 'thuan', desc: 'Thuan stands beside Lizzie beneath the Hound & Hen gaslamp, watching the fog roll east toward the church.', name: 'Thuan', x: 4.55, z: -4.15, y: 1.5, r: 2.2, kind: 'inspect', status: 'proposal',
    text: 'Featured character (rigged Thuan upper-face build, 1.87 MB, 26.8k tris) placed outside the Hound & Hen alongside Lizzie.' },
  { id: 'polly', desc: 'Polly waits outside the Concert Room in her crimson stage dress, listening for the band to strike up.', name: 'Polly', x: -2.6, z: 4.15, y: 1.5, r: 2.2, kind: 'inspect', status: 'proposal',
    text: 'Featured cabaret singer character (rigged Idle animation preserved, textures downscaled to 1024px JPEG for web delivery).' },
];

// The acceptance route: courtyard -> laundry -> pub -> waterfront (now the imported dockside, down to the river stairs).
export const ROUTE = [
  { id: 'start-yard', x: -4, z: -23 },
  { x: -3.25, z: -17 },
  { x: -3.25, z: -6.5 },
  { x: -2.5, z: -6.0 },
  { x: -2.5, z: -4.4 },
  { x: -9, z: -2.5 },
  { x: -17.25, z: -4.2 },
  { id: 'laundry', x: -17.25, z: -7.4 },
  { x: -17.25, z: -4.2 },
  { x: -6, z: -2.5 },
  { x: 3.83, z: -4.4 },
  { x: 3.83, z: -6.6 },
  { id: 'pub', x: 3.5, z: -7.4 },
  { x: 3.83, z: -6.6 },
  { x: 3.83, z: -4.4 },
  { x: 20, z: 1 },
  { x: 33, z: 2.5 },
  { x: 33, z: 22 },
  { x: 33.4, z: 27.4 },
  { id: 'wharf', x: 33.4, z: 43.0 },
];

// Tour of the imported film-set interiors (doorways measured from the collision rasters).
export const SET_TOUR = [
  { x: -36, z: -3.0 },
  { x: -38.72, z: -4.6 },
  { x: -38.72, z: -7.0 },
  { id: 'chandlery', x: -38.72, z: -8.4 },
  { x: -38.72, z: -7.0 },
  { x: -38.72, z: -4.6 },
  { x: -30, z: -2.0 },
  { x: -5.82, z: -3.6 },
  { x: -5.82, z: -5.0 },
  { id: 'su-home', x: -5.82, z: -6.8 },
  { x: -5.82, z: -5.0 },
  { x: -5.82, z: -3.6 },
  { x: 2.0, z: -2.0 },
  { x: 3.83, z: -4.4 },
  { x: 3.83, z: -6.6 },
  { id: 'pub', x: 3.5, z: -7.4 },
  { x: 3.83, z: -6.6 },
  { x: 3.83, z: -4.4 },
  { x: 11.2, z: 2.0 },
  { x: 11.2, z: 4.2 },
  { x: 9.0, z: 4.4 },
  { x: 9.0, z: 5.0 },
  { x: 9.0, z: 7.0 },
  { id: 'pie-eel', x: 9.0, z: 9.0 },
  { x: 9.0, z: 7.0 },
  { x: 9.0, z: 5.0 },
  { x: 33, z: 3.0 },
  { x: 33, z: 22 },
  { id: 'dockside', x: 33.4, z: 27.4 },
  { x: 33.4, z: 43.0 },
];

// Start on the north pavement outside the coffee rooms, looking west along the lamps towards the Hound & Hen.
// (yaw follows atan2(dx, dz): 0 looks south, -PI/2 looks west.) The practice yard is still on the Go to list.
export const SPAWN = { x: 10.6, z: -4.0, yaw: -Math.PI / 2 - 0.06 };

/** z range [a,b] measured inward from a building's front line. */
export function depthToZ(b, a, c) {
  const s = b.side === 'N' ? -1 : 1;
  const z0 = b.front + s * a;
  const z1 = b.front + s * c;
  return [Math.min(z0, z1), Math.max(z0, z1)];
}

/** Build the collision world (solids + floors) from the plan. */
export function buildCollision(loaded = new Set()) {
  const w = new CollisionWorld();
  // floors
  w.addFloor(SPINE.x0, ROAD.z0, SPINE.x1, ROAD.z1, 0, 'road');
  w.addFloor(SPINE.x0, FRONT_N, SPINE.x1, ROAD.z0, PAVE_Y, 'pavement-n');
  w.addFloor(SPINE.x0, ROAD.z1, SPINE.x1, FRONT_S, PAVE_Y, 'pavement-s');
  w.addFloor(LANE.x0, LANE.z0 - 0.5, LANE.x1, LANE.z1, 0.02, 'lane');
  w.addFloor(YARD.x0, YARD.z0, YARD.x1, YARD.z1, 0.02, 'yard');
  w.addFloor(BRANCH.x0, BRANCH.z0, BRANCH.x1, BRANCH.z1 + 0.5, 0.04, 'branch');

  // ends of the spine
  w.addSolid(SPINE.x0 - 0.6, FRONT_N, SPINE.x0, FRONT_S, 'west-end');
  w.addSolid(SPINE.x1, FRONT_N, SPINE.x1 + 0.6, FRONT_S, 'east-end');
  // yard walls (south side is formed by building backs, open at the lane)
  w.addSolid(YARD.x0 - WALL, YARD.z0 - WALL, YARD.x1 + WALL, YARD.z0, 'yard-wall-n');
  w.addSolid(YARD.x0 - WALL, YARD.z0, YARD.x0, YARD.z1, 'yard-wall-w');
  w.addSolid(YARD.x1, YARD.z0, YARD.x1 + WALL, YARD.z1, 'yard-wall-e');
  // without the dockside set the branch ends at a wall
  if (!loaded.has('dockside')) w.addSolid(BRANCH.x0, BRANCH.z1, BRANCH.x1, BRANCH.z1 + 0.6, 'branch-end');

  for (const b of BUILDINGS) {
    if (b.onlyWithSet && !loaded.has(b.onlyWithSet)) continue;
    if (b.set && loaded.has(b.set)) {
      for (const [x0, z0, x1, z1] of b.setSolids || []) w.addSolid(x0, z0, x1, z1, b.id + ':set');
      // door thresholds the set's floor raster leaves open (sills between pavement and shop floor)
      for (const [x0, x1] of b.thresholds || []) {
        const [z0, z1] = depthToZ(b, -0.05, 0.6);
        w.addFloor(x0, z0, x1, z1, 0.2, b.id + ':threshold');
      }
      continue;
    }
    if (b.style === 'upper') continue;
    addBuildingSolids(w, b);
  }
  for (const p of PROPS_SOLID) w.addSolid(p.x - p.hx, p.z - p.hz, p.x + p.hx, p.z + p.hz, p.tag);
  return w;
}

function addBuildingSolids(w, b) {
  const [fz0, fz1] = depthToZ(b, 0, b.depth);
  if (!b.room) {
    w.addSolid(b.x0, fz0, b.x1, fz1, b.id);
    return;
  }
  const d = b.door;
  const [wz0, wz1] = depthToZ(b, 0, WALL);
  // front wall pieces either side of the door
  w.addSolid(b.x0, wz0, d.x - d.w / 2, wz1, b.id + ':front-w');
  w.addSolid(d.x + d.w / 2, wz0, b.x1, wz1, b.id + ':front-e');
  // side walls
  const [rz0, rz1] = depthToZ(b, 0, WALL + b.room.depth);
  w.addSolid(b.x0, rz0, b.x0 + WALL, rz1, b.id + ':side-w');
  w.addSolid(b.x1 - WALL, rz0, b.x1, rz1, b.id + ':side-e');
  // back: rest of the building
  const [bz0, bz1] = depthToZ(b, WALL + b.room.depth, b.depth);
  w.addSolid(b.x0, bz0, b.x1, bz1, b.id + ':back');
  // room floor (slight threshold step)
  const [iz0, iz1] = depthToZ(b, 0, WALL + b.room.depth);
  w.addFloor(b.x0 + WALL, iz0, b.x1 - WALL, iz1, ROOM_Y, b.id + ':room');
  for (const f of ROOM_FURNITURE[b.id] || []) w.addSolid(f.x0, f.z0, f.x1, f.z1, b.id + ':' + f.tag);
}

// Furniture that blocks movement inside rooms (absolute coords). Visual builders reuse these.
export const ROOM_FURNITURE = {
  'hound-hen': [
    { tag: 'bar', x0: 1.9, z0: -10.4, x1: 4.9, z1: -9.6 },
    { tag: 'back-counter', x0: 1.6, z0: -11.0, x1: 5.7, z1: -10.6 },
    { tag: 'snug', x0: -1.2, z0: -8.0, x1: 0.6, z1: -7.8 },
  ],
  laundry: [
    { tag: 'copper', x0: -20.6, z0: -11.6, x1: -19.2, z1: -10.4 },
    { tag: 'mangle', x0: -13.4, z0: -10.2, x1: -12.4, z1: -9.0 },
    { tag: 'table', x0: -17.6, z0: -11.6, x1: -15.6, z1: -10.8 },
  ],
  tenement: [
    { tag: 'hearth', x0: -9.8, z0: -10.4, x1: -7.0, z1: -10.0 },
    { tag: 'table', x0: -8.9, z0: -9.3, x1: -7.9, z1: -8.7 },
  ],
};

// Free-standing props that block (lamp posts are added by the scene from LAMPS).
export const PROPS_SOLID = [
  // yard
  { tag: 'stage', x: -4, z: -27.6, hx: 3.0, hz: 1.2 },
  { tag: 'pump', x: 4.5, z: -19, hx: 0.3, hz: 0.3 },
  { tag: 'crates-yard', x: -13.6, z: -27.8, hx: 1.2, hz: 0.8 },
  // street
  { tag: 'barrels-pub', x: 6.6, z: -4.6, hx: 0.45, hz: 0.45 },
  { tag: 'cart', x: -44, z: 2.0, hx: 1.6, hz: 0.8 },
  { tag: 'pump-street', x: 14, z: 4.5, hx: 0.25, hz: 0.25 },
  { tag: 'horse-trough', x: -16.2, z: 3.78, hx: 1.05, hz: 0.30 },

];

// Gas lamps: posts on pavements and yard, brackets on walls (bracket = no post solid).
export const LAMPS = [
  ...[-48, -33, -18, -3, 12, 27, 42].map((x) => ({ x, z: FRONT_N + 0.55 + 1.3, type: 'post' })),
  ...[-40, -25, -10, 5, 20, 34.5].map((x) => ({ x: x === 34.5 ? 29.2 : x, z: FRONT_S - 0.55, type: 'post' })),
  { x: -1.75, z: -12, type: 'bracket', face: 'e' },
  { x: -12, z: -17.2, type: 'post' },
  { x: -8.5, z: -16.0, type: 'bracket', face: 'n' },
  { x: 6, z: -28.6, type: 'post' },
  { x: 35.6, z: 14, type: 'bracket', face: 'w' },
  // either side of the dock gates that close each end of the street
  { x: SPINE.x1 - 0.22, z: -4.1, type: 'bracket', face: 'w' },
  { x: SPINE.x1 - 0.22, z: 4.1, type: 'bracket', face: 'w' },
  { x: SPINE.x0 + 0.02, z: -4.1, type: 'bracket', face: 'e' },
  { x: SPINE.x0 + 0.02, z: 4.1, type: 'bracket', face: 'e' },
];

export function lampSolids(w) {
  for (const l of LAMPS) if (l.type === 'post') w.addSolid(l.x - 0.14, l.z - 0.14, l.x + 0.14, l.z + 0.14, 'lamp');
}

/** Collision world. `sets` = loaded film sets ({id, collision}) whose rasters and solids join the plan. */
export function buildWorld(sets = []) {
  const w = buildCollision(new Set(sets.map((s) => s.id)));
  lampSolids(w);
  for (const s of sets) addSetCollision(w, s.id, s.collision);
  return w;
}

export function decodeHeights(b64) {
  const bin = typeof atob === 'function' ? Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) : new Uint8Array(Buffer.from(b64, 'base64'));
  return new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2);
}

export function addSetCollision(w, id, c) {
  w.addHeightField({ id, x0: c.x0, z0: c.z0, cell: c.cell, nx: c.nx, nz: c.nz, h: decodeHeights(c.heights_cm_b64) });
  for (const [x0, z0, x1, z1] of c.solids) w.addSolid(x0, z0, x1, z1, id);
}
