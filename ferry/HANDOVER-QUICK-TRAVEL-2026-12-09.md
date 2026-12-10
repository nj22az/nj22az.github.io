# Chisum quick travel buttons · 9 December 2026

The owner, 9 December 2026: "I need quick travel buttons in the Chisum".

**What it is.** A new icon on the bar (a paper-plane arrow, `#fn-go`, "Quick travel") opens a panel of buttons, in five
groups: Bridge and officers, Engine department, Cargo, Accommodation, On deck. One press puts one on foot in that place,
from the outside view (it goes aboard first) or while walking; the panel then closes. It is shown in both views. On a
phone the panel scrolls up and down, its buttons are 44 px high, and it fits a 390 px screen.

**Where.** `ferry/app.js`: `QUICK` (the list: each button names the rooms that may stand for it, `deck:space`, the first
found in her file wins), `fillQuick` (called once the model is built), `quickGo`. `ferry/index.html`: the icon `--i-go`,
the rail button, the desk group `data-fn="go"`, its CSS. The old "Go to" list on foot and the bridge / stern ramp
boarding links are untouched.

**Places that are not built yet are left out and appear by themselves after `make.sh`.** The electrical workshop button
points at `machinery:electrical-workshop` and, until that space exists in `ferry/blender/ga.py`, at the engine store
(`machinery:engine-store`), whose inboard half is the decided electrical workshop. No model data was rebuilt.

**Checks.** `ferry/checks/quick.cjs` (new): real clicks on desktop 1280x800 and phone 390x844 with touch; 33 buttons;
from the outside view a press goes aboard into the engine control room; every button puts one inside its room; the
panel fits the phone. Passed. `checks/travel.cjs` passed. `checks/input.cjs` fails one line ("the W key walks ahead",
0.75 m in 1.5 s) here, and fails the same way on unchanged `main`: this container draws without a graphics card.
Not tried: Safari, a physical phone or tablet.

## 10 December 2026: the engine room in one tap

The owner: "Add quick buttons so I can travel to the engine room quickly". Three ways now, each one tap:
- **"Go to the engine room"** under her name in the outside view (`?aboard=engine`), beside the bridge and the stern ramp.
- **An engine icon on the bar** (`#fn-er`, `--i-engine`), in both views: from outside or anywhere on foot, straight to
  the engine room (tank top).
- **The quick travel panel opens with an "Engine room" group**: engine room, platform, ECR, MSB room, auxiliary engine
  room, electrical and engine workshops, shaft space, steering gear, engine room entrance, hydraulic and pump rooms,
  bow thruster room.

"Shaft space" points at `machinery:shaft-space` if a space of that id is built, else at the after passage
(`aft-passage`, the way from the engine room to the steering gear). All targets are spaces of the current data; the new
engine room and ECR furniture from PRs 431/432 shows in them once the owner runs `make.sh` and pushes `ferry/data`.
`ferry/checks/quick.cjs` tests the icon (from outside and from the wheelhouse) and the link: all passed, desktop and phone.

## 10 December 2026, later: smart buttons

The owner: "Didn't you build the control room? Use intelligent buttons only show the buttons I need". Done:
- The quick travel panel now shows only the places for where one is (`areaHere()` in `app.js`, areas in `AREAS`, places
  in `PLACES`). Outside: wheelhouse, engine control room, engine room, stern ramp, car deck, crew mess. In the engine
  room: its nine rooms with the control room first, then Bridge / Crew mess / Car deck. On the bridge: its rooms, then
  Engine control room / Crew mess / Car deck. "All places" opens the full list of 36.
- "Go to the control room" (`?aboard=ecr`) is under her name beside the bridge, engine room and stern ramp.
- The toolbar is trimmed: the separate engine icon is gone (the panel and the link replace it) and on foot the old
  "Go to" list icon is hidden; its select stays in the page for the boarding links and `checks/travel.cjs`.
- The ECR is the space `machinery:ecr` of the current data; its furniture from PR 431 shows after `make.sh`.
`ferry/checks/quick.cjs` rewritten for this: all passed on desktop and phone.

## 10 December 2026: smoother and more dynamic

The owner: "the controls are too clunky ... Can you make it smoother ?", "The UI should be extremely intelligent and
dynamic". In `ferry/app.js` (branch `claude/chisum-smooth-controls`):
- Walking eases in and out (`stepWalk`: `walk.mv`, about a tenth of a second) instead of starting and stopping at once.
- Looking round follows the drag a moment later (`walk.aim`, eased in `stepWalk`); with reduced motion it is direct.
- A jump (quick travel, deck up or down) opens out of a short dip to dark (`arrive()`, `#fade`), not a hard cut.
- Under the room's name on foot: "Next", two or three likely places, a tap each (`NEXT`, `showNext`).
- The bar and the plan fade to faint after 5 s without input on foot (`wake`, `body.idle`); a touch brings them back.
- The rudder and stern ramp icons show on foot only where they are worked (`WORKED_AT`, `showWorked`).
- "How to move" pops up by itself only the first time on a device (`localStorage` `chisum-walk-told`).
Checks: `checks/quick.cjs` all passed. `checks/input.cjs`: "the W key walks ahead" fails in this container (no GPU, also
on main); its line "after the maintenance program ... walks and looks round" failed once and passed once here.
