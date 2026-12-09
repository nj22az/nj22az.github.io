# The Chisum's engine room in Blender · 9 December 2026

This folder builds three things:

- the engine room and the auxiliary engine room (frames 28 to 78) as one Blender scene,
- the owner's **Johansson** engines as rigged, animated models,
- the machinery drawings JS6-601, 603 and 604, JS7-705 and 707, and JS8-801-2 and 802.

The scene and the drawings read the same layout, `er_layout.py`, so they cannot disagree.

## Axes

The axes are those of the machinery design basis and `ga.py`:

- **x**: metres forward of frame 28. Add 16.8 m for metres from the transom.
- **y**: metres to port.
- **z**: metres above the keel.

## Files

| File | What it does |
|---|---|
| `er_layout.py` | 82 items of equipment, the rooms on the platform, walkways, ladders, lifting rails and exhausts. `check()` keeps the aisles and walkways clear. |
| `jengine.py` | The Johansson JV 12-36 main engine and JL 8-15 generating set. Parametric, with bones and the actions Operate (two crank turns), Explode and Assemble. |
| `er_models.py` | The propulsion train J-PT-P: JRG 44 gear, PTO generator, shafting, brake and stern seal. |
| `er_kit.py` | Pumps, coolers, tanks, skids, valves and gauges. Also ISO 14726 pipes with bands, flanges and hangers, plus handrails, ladders, lamps and signs. |
| `pbr.py` | Procedural PBR materials: worn and oiled paint, edge wear, bevels, lagging, chequer plate and grating. |
| `er_room.py` | Builds the whole scene and renders the views. |
| `er_run.py` | Builds one model to GLB, blend and JSON, with three renders. |
| `er_drawings.py` | Makes the drawing sheets on the yard's A1 sheet, `../../yard/drawings/cadsheet.py`. |
| `wslib.py`, `runner.py`, `m_common.py` | The model library shared with the electrical workshop library. |

## Running

The scripts need Python with `bpy` 5.3. The PyPI package works headless, and Cycles renders on the CPU.

```
python er_run.py J-ME-JV12 OUT [--fast]                     # also J-DG-JL8, J-PT-P
python er_room.py OUT --norender                            # the scene, about 7 minutes
python er_room.py OUT --from-blend [--fast|--mid] [--views=aisle,aer]
python er_drawings.py OUT [RENDER_DIR]                      # SVG, PNG, PDF and the bound set
```

`lines.py` is read from `ferry/blender` and `cadsheet.py` from `ferry/yard/drawings`. To run from another folder, set `CHISUM_FERRY` to the `ferry` folder.
