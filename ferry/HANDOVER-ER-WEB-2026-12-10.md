# Handover · the engine room and the engine control room in the live 3D Chisum · 10 December 2026

## What the owner asked

- "Didn't you build the control room? Use intelligent buttons only show the buttons I need"
- "Can't you build it ? Don't you remember what it looks like ?"
- Asked whether to wait for a `make.sh` run with the maker's-mark key, the owner chose **"Publish the rooms unmarked"**: the rooms go up as a separate file with the visible notice and the Johansson name on the machinery, without the invisible mark.

## What was done

- `ferry/blender/er_machinery.py` (new): the engine room scene of `ferry/blender/engine_room/` (the two Johansson JV 12-36, the gears and shafting, the three JL 8-15 generating sets, floor plates, footboards, lifting gear, exhausts, piping) landed in her own axes as shipyard parts in the `machinery` group. Internals that cannot be seen (valves, pistons, rods, liners, crankshaft, rotors, gear wheels) are left out. Added to `build.py` after `ecr`.
- `engine_room/wslib.py`: a `WEB` level of detail (fewer segments and bevels, coarser lettering), set by `er_machinery`; the Cycles renders are unchanged.
- `ferry/blender/rooms.sh` (new): builds only `ecr,er_machinery` and assembles `ferry/data/rooms.bin.gz` without the key (586k triangles, 4.1 MB). `assemble.py` now leaves `systems.json` alone when writing any file other than `ferry.bin.gz`; `mark.py` gives an unmarked file a notice that does not claim the invisible mark.
- `app.js`: `addRooms` loads `data/rooms.bin.gz` after her own file and puts its meshes into the decks of the same name, so they lift apart, cut, collide and light with her. Its 68 controls and 110 motions join hers; none of them adds a key to the rail (they come up when tapped where they stand). **It is skipped once her own file has an `ecr-` input**, i.e. after the owner's next `make.sh` (which now builds both rooms into the marked file).
- `offline-files.js`: the new file is saved offline (cache v6).

## Checked

- Rooms-only build and assembly under PyPI bpy; a full ship build with `er_machinery` also completed (7 min) but `zfight`, `afloat`, `windows`, `spans`, `light` and `check.py` were **not** run with it: the owner's next `make.sh` runs them.
- In the browser (swiftshader): rooms load, quick travel lands in the engine room and the ECR, pictures from inside; `checks/quick.cjs` all passed (36 buttons, desktop and phone, no console errors).

## Next

- When the owner runs `make.sh` with the key, the marked file holds both rooms and the page stops reading `rooms.bin.gz`; it can then be deleted.
