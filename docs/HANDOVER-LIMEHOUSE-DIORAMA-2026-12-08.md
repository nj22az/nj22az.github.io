# Limehouse cutaway diorama · 8 December 2026

**What:** `animation-studio/limehouse-diorama/`, a 3D diorama of one block of the 1880s Limehouse street at night, cut out of
the ground and floating on a dark background. Asked for by the owner on 8 December 2026 (a rewrite of a "subway cutaway"
prompt for our own world). **Status: PROPOSAL, not owner-reviewed. Not linked from any page; nothing published.**
Branch `claude/project-thread-vfpewb`, no pull request merged. Do not add it to the studio page without the owner's word.

**Run:** `python3 -m http.server 8000` at the repository root, open `/animation-studio/limehouse-diorama/`.
Query flags: `?scale` (show the 1.46 m figure), `?lowfx` / `?hifx` (force the light or full profile), `?capture`.

**How it is built (all code, no downloaded models or images):**
- It imports the walkable street's own modules (`../limehouse-street/src/`): `buildScene` for the procedural street, `loadSets`
  for the seven web GLB film sets (chandlery, Hound & Hen, eel and pie house, laundry and Su's home, street north and south,
  dockside). Two small, harmless hooks were added there: `RECORD.chimneys` in `kit.js` (chimney pots for the smoke) and
  `placeholderId` on placeholder batchers in `scene.js`.
- `src/block.js`: the cut. Renderer clip planes make the box (x -43.2..36.6, z -16.4..60.5, y down to -10.5); per-material
  planes with `clipIntersection` cut the section notch through the Hound & Hen and the north half of the road
  (x 4.6..12, z < 0). Back faces of cut walls are painted a dark poché so sections read solid.
- `src/ground.js`: the cut faces are canvas-painted section drawings (made ground, alluvium, Thames gravel, London Clay,
  river mud) with the voids cut open; cellars with stock (chandlery, tea warehouse, pub, terrace coal cellar, riverside
  warehouse), pavement vaults, coal plates and gully gratings placed on the real surface by raycast, the beer drop, brick egg
  sewers (main street and dockside street) with their flow, gas, water and old elm mains, the river wall footing on piles.
  The south-west corner steps in because nothing is built there in the street plan.
- `src/life.js`: a 48 s seamless loop. Fixed gas lights (no pop while orbiting) with flicker, lamp halos, fog banks in the
  street and over the river, chimney smoke, the Thames surface and its water in section, the Hound & Hen sign lifted out of
  the set GLB and swinging, and a procedural spritsail barge going up river.
- `src/orbit.js`: drag to orbit 360°, wheel or pinch to zoom, shift/right drag to pan, auto-orbit after 4 s idle.
- `src/scale.js`: a plain 1.46 m stand-in (Su's height) with a measuring rod, outside the pub. Not the character model.

**Checked (cloud, Chromium with software GL):** no page errors; all seven sets load; renders from the south-east, north-west,
both cut faces, the notch, the river and the pavement with the scale figure; mouse drag, wheel, pinch and one-finger touch
drag move the camera. **Not checked:** a real iPad or Safari, frame rate on a tablet, the loop watched in motion as video.
Timing and motion are not passed from stills.

**Known and open:** the depths and strata are generic London values, not researched for Limehouse (the owner's rule is research
first: do it before this goes further); the cellars exist only where a cut shows them; the barge is simple; water normals tile
visibly up close; smoke comes only from procedural chimneys, not the film sets' own; the notch reads best from the north-east.

**Rights:** all rights reserved (`NOTICE.md`). Never ship .blend files, build scripts, Drive links or cast dolls here.
