# The engine control room

The owner, 9 December 2026: "what more, the control room, Cad it out draw it in cad with a proper PID , it should be as
good or even better built than the bridge". Then: "oh you need to push higher realism".

This is the design record of the Chisum's engine control room (ECR): what it is, where every number comes from, what was
built and drawn, and what is still open. Nothing here is class-approved or construction information.

## Where it is

On the engine room platform (4.0 m above the keel, the main deck 2.6 m over it), to port, frames 35 to 42: 4.2 m fore and
aft (21.0 to 25.2 m from the transom) by 6.5 m across (0.9 to 7.4 m to port), next forward of the main switchboard room.
Its openings are the ones `blender/steel.py` already cuts: two windows in the forward bulkhead over the console
(across 1.6 to 3.4 and 4.2 to 6.0 m, sill 1.0, head 1.9 above the platform), and a door in the inboard wall from the centre
passage (22.6 to 23.4 m, head 2.0). The engine room thread builds the shell round it with the same openings.

## One source

`blender/ecr_place.py` holds every measure: the room, the console's section and its five bays, the 180 things on the
console (each with its face, place and size), the 80 alarm windows and their words, the wall equipment, the chairs. Three
things read it:

| reader | what it makes |
|---|---|
| `blender/ecr.py` | the 3D room in the ship's build (module `ecr`, after `eg_room`): 213 parts, 339 working controls |
| `yard/drawings/ecr_drawing.py` | JS6-602, sheets 1 to 3 |
| `systems/ecr.py` | the register's fourth section: 20 components, 5 circuits, 7 nets |

`ecr_place.wrong()` checks the arrangement holds (nothing within 0.30 m of a pane, nothing over the light fittings, the
console's legends fit their plates); the builder and the drawing refuse to run if it does not.

## The console

The 1975 console is kept and refitted, five bays across the room before the windows, port to starboard:

| bay | tag | what | under |
|---|---|---|---|
| A | ALM-62 | alarms: 80 windows in 8 groups, horn, accept, reset, lamp test, duty selector, watch reset | cabinet |
| B | PRP-61 | No. 1 engine: 4 round gauges, operator station OS-1, exhaust meter, rack, start/stop, clutch, emergency stop, pitch lever | knee room |
| C | PRP-62 | propulsion: two telegraphs, pitch and shaft meters, control location key, talk-back, telephones | cabinet |
| D | PRP-63 | No. 2 engine: as B, OS-2 | knee room |
| E | MCR-61 | pumps: 5 mimic lines, 10 pumps with start/stop and lamps, line gauges, fans emergency stop | cabinet |

Desk 0.80 m at the nose rising 8 degrees, upstand to 1.26 m at 66 degrees: a seated eye at 1.20 m sees over it into the
engine room (JS6-602-1, section B-B). Behind the engineers: the AMS cabinet ALM-61, the electrical mimic ELD-66 over the
plan chest, the log desk, the filing cabinet; to port the settee, the systems chart, the fire and safety plan, the air
conditioning unit; inboard by the door the fire and water mist panels, the telephone exchange, the extinguisher.

Everything on the console works in the viewer: the telegraph's order and answer, the control key, start and stop, clutch,
emergency stops under their covers (they trip engine and clutch), the pitch levers (9 notches) and their needles, the
revolution, oil and water gauges as levels that rise and fall, the ten pump starters with their lamps and line gauges, the
alarm windows (lit while their fault is there: a dead ship starts with LO, SW, FW and FO pressure low lit), horn and
accept, the breakers and kW of the electrical mimic, the cabinet doors, the drawers, the chairs.

## Realism (the owner's "push higher realism")

In the model: the console's folded edges radiused (6 mm), its fields held by countersunk screws every 300 mm, hinges on the
cabinet doors, aluminium makers' plates with rivets and engraved lines, ISO 7010 signs (W012 electricity on every cabinet
door, F001 over the extinguisher, E001 by the door), a framed fire and safety plan; every material is the yard's PBR look
(metalness and roughness). For stills, `ferry/blender/real_render.py` (with `looks.py`) renders in Cycles with a bevel shader on
every edge, a faint noise in the roughness of paint and plastics, area lights under the room's fluorescent fittings, the
engine room's warm light through the windows, AgX tone mapping and a little depth of field.

## The P&IDs

`yard/drawings/cadsheet.py` is the yard's A1 CAD sheet (ISO 7200 title block, zones, revision block, first-angle symbol) and
its P&ID symbols (ISO 14617 and ISA 5.1; pipe colours to ISO 14726). `pid_drawing.py` draws:

| sheet | system | lines | instruments |
|---|---|---|---|
| JS7-700 | symbols, letters, colours, numbering | | |
| JS7-701 | fuel oil: bunkers, settling, separators, day tank, booster unit, engines, diesel to the sets | FO-01 to 20 | 101 to 191 |
| JS7-702 | lubricating oil, both engines; gear oil and pitch oil strip | LO-01 to 12 | 211 to 271 |
| JS7-703 | sea water and jacket fresh water | SW-01 to 08, FW-01 to 06 | 301 to 424 |
| JS7-704 | starting, working and control air | AIR-01 to 07 | 501 to 507 |
| JS8-801 | bilge and oily water | BG-01 to 08 | 601 to 623 |
| JS8-862 | AMS: stations, network, field stations, ESS, MSB signals, the 80 windows, alarm states | | |

Every line number and figure is the machinery design basis's section 3. Every alarm on a sheet is named with the words on
its window in bay A, and the script stops if a sheet names a window the console does not have. The engines are named as the
engine room thread renamed them: Johansson JV12-36 (main) and JL8-15 (generating sets).

Shared with the engine room thread (9 December 2026): this thread keeps JS7-700 to 704, JS8-801 and JS8-862; that thread
draws JS6-604 shafting and CPP (tags 7xx), JS7-705 exhaust (8xx), JS7-707 steam (9xx), JS8-801-2 ballast and JS8-802 fire
(10xx) with the same `cadsheet.py`.

## The register

`systems/ecr.py`: the five bays, the AMS cabinet, the mimic, the fire panels, the exchange, the air conditioning unit and
the outfit (OUT-61 to 68). New subsystem MCR (machinery control). Circuits from the boards elsewhere: ESB "AMS" (10 A,
2.5 mm², fire-resistant), DCB "ECR console" (24 V, 16 A, 10 mm²: 6 mm² lost 6.7 %), LB "ECR console" (operator stations),
TSB "ECR communications", LB "ECR air conditioning". Nets: AMS-NET, ESS (hard-wired), TELEGRAPH, PUMP-CTL, MSB-SIG,
ECR-PHONE, ECR-FIRE. `register.py` holds.

## Checks run

The full ship build with the ECR (`build.py`): all solids outward, 339 motions each with its parts. Then, on the build's part
file, `zfight.py` (no faces of hers in one plane: three pairs the first run found were fixed), `afloat.py` (nothing afloat),
`windows.py` (nothing over a window), `spans.py` (every run carried), `check.py` (all but the maker's mark, which needs the
owner's key: the owner's `make.sh` signs it). The generated files under `ferry/data/` are not committed: `make.sh` makes them.

## What is still open

- The bridge's nets name this room as elsewhere (`ext:ECR:`), and this room's name the bridge (`ext:BRG:`). Joining them
  into one net needs the cable way between the two sections routed (the register's ways are a section's own).
- The engine room around the room, the MSB room aft of it, and the machinery the P&IDs draw are the engine room thread's.
- The AMS's maker and type, the console's makers, and the alarm set points are the yard's estimates.
- JS7-702's gear and pitch oil strip becomes a reference to JS6-604 once that sheet exists.
