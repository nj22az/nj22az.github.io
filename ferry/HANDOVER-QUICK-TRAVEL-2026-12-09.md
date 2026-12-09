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
