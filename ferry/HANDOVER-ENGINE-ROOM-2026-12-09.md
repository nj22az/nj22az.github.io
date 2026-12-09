# Handover · the Chisum's engine room, Johansson engines · 9 December 2026

## What the owner asked

- "Then I need you to draw a CAD PID of the Main Engine room, and make Johansson Brand engines, and build it in Blender after"
- Then: "oh you need to push higher realism"
- From earlier work: rooms must be traversable, with no clutter on the floor.

## State

- **Merged and published on the owner's word of 9 December 2026** ("Can you merge to the online version on my website"): PR #432, branch `claude/chisum-engine-room`. It went in after the engine control room PR #431, which was merged as `646c7cb`. That PR brought `cadsheet.py`, the P&IDs JS7-700 to 704 and JS8-801.
- `ferry/data` was not regenerated. The 3D engine room is not part of the ship's web model, so the live site shows the drawings and the register only. The web model changes only when the owner runs `make.sh` with the maker's-mark key.

**Drawings.** Ten sheets are in `ferry/yard/drawings/`, all revision 0 and dated 9 December 2026. They are made by `ferry/blender/engine_room/er_drawings.py`.

| Sheet | Contents |
|---|---|
| JS6-601-1 | Machinery arrangement, lower level |
| JS6-601-2 | Machinery arrangement, platform |
| JS6-601-3 | Machinery arrangement, sections A-A and B-B |
| JS6-603-1 | Main engine, Johansson JV 12-36 |
| JS6-603-2 | Generating set, Johansson JL 8-15 |
| JS6-604 | Shafting, JRG 44 gear and CP propeller (tags 711 to 729) |
| JS7-705 | Exhaust gas system (tags 8xx) |
| JS7-707 | Steam, feed and condensate (tags 9xx) |
| JS8-801-2 | Ballast and heeling system (tags 11xx) |
| JS8-802 | Fire main, water mist and CO2 (tags 10xx) |

**Register.** The document register has updated rows for JS6-601, 603, 604, JS7-705 and JS8-802, and new rows for JS7-707 and JS8-801-2.

**Engines.** The Johansson engines are described in `ferry/yard/design/johansson-engines.md`.

**Source.** The source is in `ferry/blender/engine_room/`. See its README.

## The split with the engine control room work

The ECR work (PR #431) owns JS6-602, JS7-700 to 704, JS8-801 (bilge) and JS8-862. This work owns the sheets above.

The gear, pitch and stern tube oil strip has moved from JS7-702 to JS6-604. The 7xx alarms there use the console's names on the GEARS CPP window.

## Checks actually run

- `er_layout.check()` reports no violations.
- All ten sheets were generated. Each was looked at as a PNG.
- The engines were built and rendered at 1400 x 1000 with 40 samples: assembled, exploded, and the operate cutaway.
- The JV 12-36 firing order was checked against its crank throws, with an even 60° interval.
- The scene was built with 753 objects and 1.45 M triangles. It was rendered in six views.

**Not done:**

- The scene is not wired into the ship's web model (`ferry/app.js` and `make.sh`), so no page check was run.
- The shaft alignment and torsional vibration calculations are not done.
- The CO2 quantity on JS8-802 is an estimate. JS8-803 is still owed.

## Outside the repository

The 3D models (GLB and blend), the renders and the bound PDF are in the owner's Google Drive. They are in a subfolder of "Electrical Workshop – drawings & 3D library" named "Chisum – engine room and Johansson engines".

## Next

1. If wanted, wire the engine room into the web model. That needs a size budget, because the scene has 1.45 M triangles.
2. Alignment and torsional vibration calculations, JS6-605.
3. CO2 calculation, JS8-803.
