# Johansson engines for the Chisum · 9 December 2026

The owner's brand for her machinery: **Johansson Motor Works** builds the engines and **Johansson Electric** builds the alternators. The yard drew both makers' engines for this ship. They follow the envelope and ratings of the machinery design basis (`machinery-design-basis.md`, sections 1.1, 1.2, 2.2 and 2.3), so the arrangement does not move. They are not copies of any real maker's engine.

## The brand look

| Element | Finish |
|---|---|
| Engines, gears, bedplates | Johansson machinery green (sRGB about #6d9a7a, worn and oiled at the edges) |
| Rocker covers, alternators, badges | Johansson navy #0b2a5b, with the raised polished name JOHANSSON on every cover and on the charge air pipe |
| Free end | gear case with a brass maker's plate and a gear-and-bolt badge |
| Guards, lifting eyes, footboard rails | safety yellow |
| Hot surfaces | bare sheet lagging with straps and a HOT label |
| Pipes | ISO 14726 main colour and service band |

## Main engine: Johansson JV 12-36 (ME1 port, ME2 starboard, built handed)

- Four-stroke, trunk piston, 12 cylinders in a 60° V, non-reversing.
- Bore 360 mm, stroke 430 mm. Swept volume 43.8 l a cylinder, 525 l in all.
- 4,410 kW MCR at 600 rpm (bmep 16.8 bar, mean piston speed 8.6 m/s). Service rating 3,750 kW (85 %).
- Rod 950 mm centres; crank radius 215 mm. Six throws at 0/240/120/120/240/0°, with two rods side by side on each pin.
- Even firing every 60°: A1-B1-A5-B5-A3-B3-A6-B6-A2-B2-A4-B4.
- Two turbochargers over the free end, one for each bank, and sea-water charge air coolers under them.
- One injection pump a cylinder. Runs on heavy fuel at 180 cSt; starts and stops on MDO.
- About 6.64 x 3.52 x 3.84 m; about 48 t dry (est.).
- Drives the Johansson JRG 44 reduction gear (600:220 rpm) with clutch and a 940 kVA PTO shaft generator. See JS6-604.

## Generating set: Johansson JL 8-15 with Johansson Electric JA-400 (DG1 to DG3)

- Four-stroke, 8 cylinders in line, turbocharged and charge-air cooled. Bore 150 mm, stroke 165 mm, 23.3 l.
- 400 kW at 1,800 rpm. Alternator 400 kVA, 690 V, 60 Hz. That gives 320 kWe at a power factor of 0.8, which is the design basis's rating.
- Firing order A1-A6-A2-A5-A8-A3-A7-A4.

## The 3D models

The models are `J-ME-JV12`, `J-DG-JL8` and `J-PT-P` (the propulsion train). Each is rigged. The crankshaft, pistons, rods, pushrods, rockers, valves, camshafts, turbocharger rotors and fuel lever are driven by bones from the crank angle.

- **Operate** (frames 1 to 120): two crank revolutions, which is one full four-stroke cycle. Inlet valves are open from 340° to 590° and exhaust valves from 130° to 380°.
- **Explode** and **Assemble**: the engine taken apart and put back together in overhaul order.

Source: `ferry/blender/engine_room/` (`jengine.py`, `er_models.py`).
