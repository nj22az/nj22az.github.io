"""
The Chisum's engine control room: where everything in it stands and what is on its control console, as plain numbers.

The owner, 9 December 2026: "the control room, Cad it out draw it in cad with a proper PID, it should be as good or even
better built than the bridge".

One file for everything that reads it, as msb_place.py and stern_place.py are: the drawings JS6-602 (the room and its
console, `yard/drawings/ecr_drawing.py`) are made from it before anything is built; the builder (`ecr.py`) stands the room
from it; her register (`systems/ecr.py`) takes its components and their places from it; the page's controls (`ecr.motion`)
are worked out from the same items. Change a thing here and both the sheet and the model follow.

What the room is. The general arrangement (ga.py, revision D) gives it 4.2 by 6.5 m on the engine room platform, 4.0 m
above the keel, to port, frames 35 to 42 (21.0 to 25.2 m from the transom), between the main switchboard room abaft it and
the engine room forward; two windows in its forward wall look over the gears and engines; the door is in its inboard wall,
from the passage on the centreline (steel.py). The machinery design basis (yard/design/machinery-design-basis.md, sections
1.15 and 5) says what was in it when she was built in 1975 and what the refit of the 2010s put in: this file is that,
arranged.

The arrangement, in one breath. **The console stands across the room before the windows**, 0.45 m off the forward wall
(the 0.30 m that JSY-STD-405 keeps clear before a pane, and room for a man to reach its back), in five bays: from the
watchkeeper's left, the alarm annunciator; No. 1 engine (port); propulsion and the control location; No. 2 engine
(starboard); the pumps, with a mimic of what they pump. It is a sit-down console: knee room under the two engine bays,
where the two chairs are; cabinets with doors under the other three. The worked things lie on the desk, the read things
stand in the upstand behind it, which leans back and is no higher than 1.26 m, so that a man standing sees over it through
the windows into the engine room. **On the after bulkhead**, which is the switchboard room's: the cabinet of the alarm and
monitoring system with its battery, the mimic of the electrical plant with the generators' kilowatt meters and breaker
lamps, and the chief's log desk with the maintenance workstation. **On the port side**: a settee under a chart of the
machinery systems, and the air conditioner's room unit. **On the inboard side**, between the door and the console: the fire
detection repeater and water mist release, the telephone exchange, a CO2 extinguisher.

Places are (x to port, metres from the transom, h metres over the platform). The platform is 4.0 m above the keel.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ga

NUMBER = 'JS6-602'
FLOOR = ga.DECKS['platform']                    # the platform, above the keel
DECK_OVER = ga.DECKS['main'] - FLOOR            # the main deck's plating over it: 2.6 m
ROOM = dict(x=(0.9, 7.4), yard=(21.0, ga.fr(42)), clear=2.25)     # the room; `clear`: under the light fittings
X0, X1 = ROOM['x']
A0, A1 = ROOM['yard']
WINDOWS = [(1.6, 3.4), (4.2, 6.0)]              # in the forward wall (steel.py): across, sill 1.0, head 1.9
SILL, HEAD = 1.0, 1.9
DOOR = dict(side='inboard', x=X0, yard=(22.6, 23.4), head=2.0)
# ---- The doors (audit of 10 December 2026, the owner: "it needs water tight doors and ventilation"). The room stands in
# the engine room, a machinery space of category A, below the bulkhead deck: its boundaries are A-60 (SOLAS II-2/9.2.2,
# its tables), and at the owner's word both its doors are hinged watertight doors as well, so that the room is a dry
# citadel round the plant's controls if the engine room floods to the platform. Each: a steel frame round the opening with
# a sill of 0.15 m to step over; a leaf of 55 mm (two skins and mineral wool between: A-60); six dogs worked together from
# a lever each side; a door closer; a limit switch that tells the alarm system and the bridge it is open, and a lamp over
# it outside that is lit while it is. Opening (steel.py) and clear opening (inside the frame), each (yard from, to).
# The second door is the room's second way out (SOLAS II-2/13.4.1.4: from a machinery control room within the machinery
# space, two ways, one of them in continuous fire shelter to a safe place outside it): from the port wall into an A-60
# escape trunk on the port gallery, a ladder up it to a hatch in the main deck, in the engine room entrance's casing.
WT_DOOR = dict(sill=0.15, head=2.00, frame=0.05, proud=0.05, leaf=0.055, over=0.04, open=90, reach=1.3)
ROOM_DOORS = [
    dict(id='ecr-door-main', name='Engine control room, watertight door (A-60)', wall=X0, yard=(22.6, 23.4), clear=(22.65, 23.35),
         opens=-1, hinge='aft', tag='ALM-63', way='to the centreline passage'),
    dict(id='ecr-door-escape', name='Engine control room, escape door (A-60, watertight)', wall=X1, yard=(22.75, 23.55), clear=(22.80, 23.50),
         opens=1, hinge='aft', tag='ALM-64', way='to the escape trunk'),
]
# The escape trunk: steel of 6 mm with 50 mm of mineral wool on its engine room side (A-60), on the port gallery against the
# room's port wall; inside 1.23 by 1.58 m (the 0.8 by 0.8 m the rule asks is the least). Its ladder and the hatch over it
# are spec.LADDERS' 'ladder-ecr-escape'.
TRUNK = dict(x=(X1, 8.70), yard=(22.60, 24.30), wall=0.06, tag='OUT-69')
COVERING = 0.004                                # a vinyl deck covering over the platform's plates, laid 1 mm off them
WINDOW_CLEAR = 0.30                             # JSY-STD-405: nothing within this before a pane

# ---------------------------------------------------------------------------------------------------------------------
# The console
# ---------------------------------------------------------------------------------------------------------------------
# Its section, the same the whole way across (yard, h): the toe recess and plinth, the cabinet's face, the desk's nose, the
# sloping desk, the upstand that leans back, its cap, its back.
CONSOLE = dict(
    x=(1.30, 7.00),                             # across: 0.40 m clear of each side wall, to reach its back
    nose=24.05,                                 # the desk's front edge
    desk=((24.05, 0.80), (24.50, 0.86)),        # the sloping desk: 7.6 degrees, from the nose to the upstand's foot
    up=((24.50, 0.86), (24.68, 1.26)),          # the upstand: leans back 24 degrees
    back=24.75,                                 # its back face: 0.45 m off the forward wall
    face=24.15,                                 # the cabinets' doors, 0.10 m under the desk's nose
    toe=(0.08, 0.06),                           # the plinth's height, and how far it stands in from the doors
    apron=0.70,                                 # the cabinet doors end here; over them the apron to the desk
    knee=24.45,                                 # the back of the knee room under an engine bay
    grab=0.035,                                 # the hand rail along the nose: this far proud of it
)
# The five bays, from the watchkeeper's left (port) to his right; each the x it runs from and to.
BAYS = [
    dict(id='A', name='ALARMS', x=(5.95, 7.00), under='cabinet'),
    dict(id='B', name='No. 1 ENGINE  PORT', x=(4.75, 5.95), under='knee', engine=1),
    dict(id='C', name='PROPULSION', x=(3.55, 4.75), under='cabinet'),
    dict(id='D', name='No. 2 ENGINE  STARBOARD', x=(2.35, 3.55), under='knee', engine=2),
    dict(id='E', name='PUMPS', x=(1.30, 2.35), under='cabinet'),
]


def bay(bid):
    return next(b for b in BAYS if b['id'] == bid)


def u_of(x):
    """A place across the console as its faces measure it: u metres to the watchkeeper's right from the console's port end."""
    return CONSOLE['x'][1] - x


def x_of(u):
    return CONSOLE['x'][1] - u


def bay_u(bid):
    b = bay(bid)
    return u_of(b['x'][1]), u_of(b['x'][0])


# What the faces carry. Each: the face (`desk` or `up`), what it is, an id where it is worked or read on the page, its
# legend, and its place on the face (u metres across from the console's port end, v metres up the face from its near
# edge). The drawing JS6-602 sheet 2 and the builder both read this list; ecr.motion makes the page's controls from it.
ITEMS = []


def item(on, kind, u, v, **kw):
    ITEMS.append(dict(on=on, kind=kind, u=round(u, 4), v=round(v, 4), **kw))


# ---- Bay A: the alarm annunciator (1975, kept at the refit as the back-up of the screens): eighty lamp windows in eight
# groups of ten, each lettered; under them on the desk the buttons that answer it.
ALARM_GROUPS = [
    ('No. 1 ENGINE', ['LO PRESS LOW', 'LO TEMP HIGH', 'JW PRESS LOW', 'JW TEMP HIGH', 'EXH TEMP HIGH', 'OIL MIST', 'OVERSPEED', 'FO LEAK', 'START AIR LOW', 'SHUT DOWN']),
    ('No. 2 ENGINE', ['LO PRESS LOW', 'LO TEMP HIGH', 'JW PRESS LOW', 'JW TEMP HIGH', 'EXH TEMP HIGH', 'OIL MIST', 'OVERSPEED', 'FO LEAK', 'START AIR LOW', 'SHUT DOWN']),
    ('GEARS  CPP', ['GEAR 1 LO PRESS', 'GEAR 2 LO PRESS', 'CLUTCH 1 PRESS', 'CLUTCH 2 PRESS', 'CPP 1 OIL PRESS', 'CPP 2 OIL PRESS', 'PITCH 1 DEVIATION', 'PITCH 2 DEVIATION', 'STERN TUBE LEVEL', 'THRUST BRG TEMP']),
    ('ELECTRICAL', ['BLACKOUT', 'DG1 FAULT', 'DG2 FAULT', 'DG3 FAULT', 'SG FAULT', 'EARTH FAULT 690V', 'EARTH FAULT 440V', 'EARTH FAULT 230V', 'PREF TRIP', 'EG NOT AUTO']),
    ('FUEL', ['FO PRESS LOW', 'VISCOSITY', 'SERVICE TK LOW', 'SETTLING TK LOW', 'LEAK TK HIGH', 'SLUDGE TK HIGH', 'SEPARATOR 1', 'SEPARATOR 2', 'FO FILTER DP', 'QC VALVES SHUT']),
    ('COOLING  LO', ['SW PRESS LOW', 'FW PRESS LOW', 'EXP TK 1 LOW', 'EXP TK 2 LOW', 'LO SUMP 1 LOW', 'LO SUMP 2 LOW', 'LO SEP FAULT', 'SW STRAINER DP', 'HARBOUR VALVE', 'STANDBY STARTED']),
    ('AIR  BILGE', ['START AIR 1 LOW', 'START AIR 2 LOW', 'CONTROL AIR LOW', 'COMPRESSOR FAULT', 'BILGE ER AFT', 'BILGE ER FWD', 'BILGE AER', 'BILGE STEERING', 'OWS 15 PPM', 'BILGE TK HIGH']),
    ('GENERAL', ['FIRE', 'CO2 RELEASED', 'WATER MIST', 'ER FANS STOPPED', 'STEERING GEAR', 'RAMP POWER PACK', 'BOILER', 'AMS FAULT', 'WATCH ALARM', 'ENGINEER CALL']),
]
# The windows that the page lights from the plant itself (ecr.motion): what is low while nothing runs is lit, as it is aboard
# a dead ship until her pumps are started.
LIVE_ALARMS = {('No. 1 ENGINE', 'LO PRESS LOW'): 'ecr-lo-1', ('No. 2 ENGINE', 'LO PRESS LOW'): 'ecr-lo-2', ('FUEL', 'FO PRESS LOW'): 'ecr-fo',
               ('COOLING  LO', 'SW PRESS LOW'): 'ecr-sw', ('COOLING  LO', 'FW PRESS LOW'): 'ecr-fw', ('ELECTRICAL', 'BLACKOUT'): 'ecr-bus'}
ANN = dict(cols=5, w=0.090, h=0.022, gap_u=0.100, gap_v=0.0255)     # a lamp window, and the pitch of the grid
_a0, _a1 = bay_u('A')
for g, (title, lamps) in enumerate(ALARM_GROUPS):
    col0 = 0 if g % 2 == 0 else ANN['cols']
    row0 = (g // 2) * 3
    for k, legend in enumerate(lamps):
        col, row = col0 + k % ANN['cols'], row0 + k // ANN['cols']
        u = _a0 + 0.030 + ANN['gap_u'] * col + ANN['w'] / 2
        v = 0.405 - ANN['gap_v'] * row - (g // 2) * 0.012
        item('up', 'alarm', u, v, group=title, legend=legend, live=LIVE_ALARMS.get((title, legend)))
    item('up', 'title', _a0 + 0.030 + ANN['gap_u'] * col0 + ANN['gap_u'] * ANN['cols'] / 2 - 0.005, 0.405 - ANN['gap_v'] * row0 - (g // 2) * 0.012 + 0.020, legend=title, size=0.007)
item('desk', 'push', _a0 + 0.12, 0.30, id='ecr-horn', legend=('HORN', 'SILENCE'), colour='black')
item('desk', 'push', _a0 + 0.26, 0.30, id='ecr-accept', legend=('ACCEPT',), colour='amber')
item('desk', 'push', _a0 + 0.40, 0.30, id='ecr-reset', legend=('RESET',), colour='black')
item('desk', 'push', _a0 + 0.54, 0.30, id='ecr-lamp-test', legend=('LAMP', 'TEST'), colour='white')
item('desk', 'selector', _a0 + 0.76, 0.28, id='ecr-duty', legend=('DUTY ENGINEER',), positions=('CE', '2E', '3E', 'ETO'))
item('desk', 'push', _a0 + 0.93, 0.30, id='ecr-watch', legend=('WATCH', 'RESET'), colour='green')
item('desk', 'plate', _a0 + 0.52, 0.12, w=0.80, h=0.10, lines=('ALARM: HORN SILENCE, THEN ACCEPT. A LAMP STAYS LIT WHILE ITS FAULT IS THERE.',
                                                                 'RESET CLEARS WHAT IS GONE. NOT ACCEPTED IN 3 MIN: ENGINEER CALL TO ALL CABINS.',
                                                                 'WATCH ALARM: PRESS WATCH RESET EVERY 27 MIN WHILE ALONE IN THE MACHINERY SPACES.'))
# ---- Bays B and D: an engine each, the same on each side. On the upstand from the top: a row of four round gauges (engine
# and turbocharger revolutions, lubricating oil pressure, jacket water temperature: 1975's, kept beside the screens), and the
# operator station's screen (the refit's). On the desk: the pitch lever, the start and stop, the clutch, the emergency stop
# under its cover, the keyboard and tracker ball of the operator station.
ENGINE_GAUGES = [
    dict(id='rpm', legend='ENGINE', unit='rpm', full=750.0, red=660.0, major=150, value='ecr-rpm-{n}'),
    dict(id='tc', legend='TURBO x1000', unit='rpm', full=25.0, red=22.0, major=5, value='ecr-rpm-{n}', per=19.0 / 600.0),
    dict(id='lo', legend='LUB OIL', unit='bar', full=10.0, red=8.0, major=2, value='ecr-lo-{n}', low=3.8),
    dict(id='jw', legend='JACKET WATER', unit='degC', full=120.0, red=90.0, major=20, value='ecr-jw-{n}'),
]
SCREEN = dict(w=0.52, h=0.293, v=0.045)         # an operator station's screen in the upstand: 23.6 in, 16:9; its foot over the upstand's
for b in ('B', 'D'):
    n = bay(b)['engine']
    u0, u1 = bay_u(b)
    mid = (u0 + u1) / 2
    for k, gg in enumerate(ENGINE_GAUGES):
        item('up', 'gauge', u0 + 0.165 + k * 0.29, 0.372, id=f"ecr-g-{gg['id']}-{n}", r=0.042, legend=gg['legend'], scale=gg, engine=n)
    item('up', 'screen', mid, SCREEN['v'] + SCREEN['h'] / 2, id=f'ecr-os-{n}', w=SCREEN['w'], h=SCREEN['h'], page='engine' if n == 1 else 'alarms', engine=n)
    item('up', 'exhaust', u0 + 0.12, 0.19, id=f'ecr-exh-{n}', engine=n)                 # the 1975 exhaust temperature meter with its selector
    item('up', 'rack', u1 - 0.12, 0.19, id=f'ecr-rack-{n}', engine=n)                   # fuel rack position, an edgewise meter
    item('desk', 'lever', mid + 0.33, 0.27, id=f'ecr-lever-{n}', legend=('PITCH',), engine=n)
    item('desk', 'start', u0 + 0.10, 0.34, id=f'ecr-me-{n}', legend=('START',), engine=n)
    item('desk', 'stop', u0 + 0.21, 0.34, id=f'ecr-me-{n}', legend=('STOP',), engine=n)
    item('desk', 'clutch-in', u0 + 0.10, 0.22, id=f'ecr-clutch-{n}', legend=('CLUTCH', 'IN'), engine=n)
    item('desk', 'clutch-out', u0 + 0.21, 0.22, id=f'ecr-clutch-{n}', legend=('CLUTCH', 'OUT'), engine=n)
    item('desk', 'estop', u0 + 0.155, 0.10, id=f'ecr-estop-{n}', legend=('EMERGENCY', 'STOP'), engine=n)
    item('desk', 'keyboard', mid - 0.02, 0.11, id=f'ecr-kb-{n}', w=0.44, h=0.15, engine=n)
    item('desk', 'title', mid, 0.415, legend=bay(b)['name'], size=0.011)
# ---- Bay C: propulsion. Upstand: each shaft's pitch indicator and revolutions, and the engine telegraph's two receivers
# (the bridge's order and the answer), the control location lamps. Desk: the control location key switch, the talkback,
# the automatic and the sound-powered telephones.
_c0, _c1 = bay_u('C')
_cm = (_c0 + _c1) / 2
item('up', 'telegraph', _c0 + 0.20, 0.17, id='ecr-tel-1', r=0.105, legend='No. 1 PORT', shaft=1)
item('up', 'telegraph', _c1 - 0.20, 0.17, id='ecr-tel-2', r=0.105, legend='No. 2 STBD', shaft=2)
item('up', 'pitch', _c0 + 0.13, 0.375, id='ecr-pitch-1', r=0.045, legend='PITCH 1', shaft=1)
item('up', 'shaft', _c0 + 0.38, 0.375, id='ecr-shaft-1', r=0.045, legend='SHAFT 1', shaft=1)
item('up', 'shaft', _c1 - 0.38, 0.375, id='ecr-shaft-2', r=0.045, legend='SHAFT 2', shaft=2)
item('up', 'pitch', _c1 - 0.13, 0.375, id='ecr-pitch-2', r=0.045, legend='PITCH 2', shaft=2)
item('up', 'location', _cm, 0.205, id='ecr-location')         # three lamp windows: BRIDGE, ECR, LOCAL
item('desk', 'key', _cm, 0.30, id='ecr-control', legend=('CONTROL', 'BRIDGE - ECR'))
item('desk', 'talkback', _c0 + 0.22, 0.20, id='ecr-talkback', legend=('TALKBACK',))
item('desk', 'phone', _c0 + 0.12, 0.08, id='ecr-phone', legend=('TELEPHONE',), kind2='auto')
item('desk', 'phone', _c1 - 0.14, 0.08, id='ecr-spt', legend=('SOUND POWERED',), kind2='sound')
item('desk', 'title', _cm, 0.415, legend='PROPULSION', size=0.011)
# ---- Bay E: the pumps. The upstand is a mimic: each system's line in its own colour (ISO 14726), a pump where it stands on the
# line with its running lamp in it, and a pressure gauge on each service line. On the desk a start and a stop for each pump.
PUMPS = [
    # (id, tag, legend, system, which line of the mimic, its place along it)
    ('ecr-p-sw1', 'SW-P1', 'SW 1', 'sw', 0, 0), ('ecr-p-sw2', 'SW-P2', 'SW 2', 'sw', 0, 1),
    ('ecr-p-fw1', 'FW-P1', 'JW 1', 'fw', 1, 0), ('ecr-p-fw2', 'FW-P2', 'JW 2', 'fw', 1, 1),
    ('ecr-p-lo1', 'LO-P1', 'LO 1A', 'lo', 2, 0), ('ecr-p-lo2', 'LO-P2', 'LO 1B', 'lo', 2, 1),
    ('ecr-p-lo3', 'LO-P3', 'LO 2A', 'lo', 3, 0), ('ecr-p-lo4', 'LO-P4', 'LO 2B', 'lo', 3, 1),
    ('ecr-p-fo1', 'FO-BP1', 'FO 1', 'fo', 4, 0), ('ecr-p-fo2', 'FO-BP2', 'FO 2', 'fo', 4, 1),
]
MIMIC_LINES = [
    # (system, legend, the input its gauge reads, full scale, what a running pump holds)
    ('sw', 'SEA WATER', 'ecr-sw', 4.0, 2.4), ('fw', 'JACKET WATER', 'ecr-fw', 6.0, 3.0),
    ('lo', 'LUB OIL No. 1', 'ecr-lo-1', 10.0, 4.5), ('lo', 'LUB OIL No. 2', 'ecr-lo-2', 10.0, 4.5), ('fo', 'FUEL BOOSTER', 'ecr-fo', 16.0, 7.0),
]
_e0, _e1 = bay_u('E')
for row, (sysid, legend, inp, full, hold) in enumerate(MIMIC_LINES):
    v = 0.385 - row * 0.078
    item('up', 'mimic-line', _e0 + 0.03, v, system=sysid, legend=legend, length=_e1 - _e0 - 0.16, row=row)
    item('up', 'line-gauge', _e1 - 0.075, v, id=f'ecr-lg-{row}', r=0.030, value=inp, full=full, legend=legend.split()[0])
for pid, tag, legend, sysid, row, k in PUMPS:
    v = 0.385 - row * 0.078
    item('up', 'pump', _e0 + 0.30 + k * 0.30, v, id=pid, tag=tag, legend=legend, system=sysid)
    col, line = row * 2 + k, 0
    du = _e0 + 0.06 + (col % 5) * 0.195
    dv = 0.34 if col < 5 else 0.18
    item('desk', 'start', du, dv, id=pid, legend=(legend, 'START'), pump=tag)
    item('desk', 'stop', du + 0.085, dv, id=pid, legend=('STOP',), pump=tag)
item('desk', 'estop', _e1 - 0.10, 0.07, id='ecr-fans', legend=('ER FANS', 'STOP'))
item('desk', 'title', (_e0 + _e1) / 2, 0.415, legend='PUMPS', size=0.011)
item('desk', 'title', (_a0 + _a1) / 2, 0.415, legend='ALARMS', size=0.011)

# ---------------------------------------------------------------------------------------------------------------------
# What stands round the walls
# ---------------------------------------------------------------------------------------------------------------------
# Boxes are (x from, x to, yard from, yard to, h from, h to).
AFTER = A0 + 0.005                             # the after bulkhead's face
AMS_CABINET = dict(box=(1.05, 1.85, AFTER, AFTER + 0.60, 0.0, 2.00), tag='ALM-61')
MIMIC = dict(box=(2.30, 5.10, AFTER, AFTER + 0.12, 0.95, 2.05), tag='ELD-66')
PLAN_CHEST = dict(box=(2.45, 3.75, AFTER, AFTER + 0.55, 0.0, 0.78), tag='OUT-62')
LOG_DESK = dict(box=(5.25, 6.65, AFTER, AFTER + 0.72, 0.0, 0.74), tag='OUT-63')
FILING = dict(box=(6.75, 7.35, AFTER, AFTER + 0.60, 0.0, 1.32), tag='OUT-64', drawers=4)
SETTEE = dict(box=(6.78, X1 - 0.005, 21.65, 22.60, 0.0, 0.86), tag='OUT-65', seat=0.45)
CHART = dict(box=(X1 - 0.025, X1 - 0.005, 21.70, 22.55, 1.10, 1.90), tag='OUT-66')
# ---- The room's air (audit of 10 December 2026). Before it, a split unit hung on the port wall and nothing brought air in
# or let it out. Now a packaged air conditioner of its own (HVC-61) stands outside on the port gallery: it draws a fifth
# of its air from the engine room's supply (the fresh air the engine room fans bring down, through a filter and a closing
# flap) and the rest back from the room; it cools it, and blows it in through the port wall along a round duct under the
# deckhead to three diffusers. The return comes back through a grille high in the port wall. The room is held a little
# over the engine room's pressure, so that the engine room's heat and oil mist stay out; the surplus leaves by a pressure
# relief damper over the inboard door. Every duct through the room's A-60 boundary has a fire damper in it, at the wall
# (SOLAS II-2/9.7.3: a duct of more than 0.075 m2 through an A class division), shut by its fusible link, by the fire
# panel or by hand outside; the unit stops with the engine room fans (the ER FANS STOP on the console).
AIRCON = dict(box=(7.80, 8.75, 21.10, 22.25, 0.0, 1.78), tag='HVC-61', kw=7.5, flow=1400, fresh=0.2)
SUPPLY = dict(yard=22.05, h=2.36, r=0.1575, x_end=1.45, diffusers=(6.00, 4.10, 2.20), size=0.42, damper='HVC-62')   # Ø315
RETURN = dict(yard=(21.25, 21.75), h=(2.05, 2.33), damper='HVC-63')          # a grille 500 x 280 in the port wall
RELIEF = dict(yard=(23.58, 23.92), h=(2.14, 2.30), tag='HVC-64')              # in the inboard wall, over the exchange
FIRE_PANEL = dict(box=(X0 + 0.005, X0 + 0.12, 21.75, 22.30, 1.15, 1.75), tag='FIR-61')
MIST_PANEL = dict(box=(X0 + 0.005, X0 + 0.10, 21.80, 22.25, 0.80, 1.08), tag='FIR-62')
EXCHANGE = dict(box=(X0 + 0.005, X0 + 0.22, 23.55, 23.95, 1.40, 1.95), tag='INT-61')
EXTINGUISHER = dict(at=(X0 + 0.11, 23.75), h=(0.25, 0.85), r=0.075, tag='FIR-63')
CLOCK = dict(at=(3.70, AFTER), h=2.12, r=0.14, tag='OUT-67')
CHAIRS = [dict(id='ecr-chair-1', at=(5.35, 23.45), turn=0.0, tag='OUT-68'), dict(id='ecr-chair-2', at=(2.95, 23.45), turn=0.0, tag='OUT-68'),
          dict(id='ecr-chair-3', at=(5.95, 22.15), turn=180.0, tag='OUT-68')]
CHAIR = dict(seat=0.47, back=(0.62, 1.05), r=0.33, base=0.32)
# The electrical mimic: the bars of the main switchboard next door as they are, each source with its breaker lamps (closed
# red, open green, as the board's own are) and its kilowatt meter; worked from the page as the power management would.
MIMIC_SOURCES = [
    dict(id='DG1', tag='GEN-01', legend='DG 1', kw=320, bus='A', u=0.25), dict(id='DG2', tag='GEN-02', legend='DG 2', kw=320, bus='A', u=0.70),
    dict(id='SG1', tag='SG1', legend='SG 1', kw=750, bus='A', u=1.15), dict(id='SG2', tag='SG2', legend='SG 2', kw=750, bus='B', u=1.65),
    dict(id='DG3', tag='GEN-03', legend='DG 3', kw=320, bus='B', u=2.10),
]
MIMIC_FEEDERS = [dict(legend='T1  440 V', bus='A', u=0.48), dict(legend='T2  440 V', bus='B', u=2.33), dict(legend='BOW THRUSTER', bus='B', u=1.88),
                 dict(legend='ESB TIE', bus='A', u=0.93)]
MIMIC_TIE = 1.40                                # the bus tie's place along the bars, from the panel's port end


def wrong():
    """What does not hold of the arrangement as it is given here. An empty list: it can be built."""
    out = []
    c = CONSOLE
    if c['back'] > A1 - WINDOW_CLEAR - 0.05:
        out.append(f"the console's back stands {A1 - c['back']:.2f} m off the forward wall: the windows want {WINDOW_CLEAR:.2f} m clear")
    if c['x'][0] - X0 < 0.39 or X1 - c['x'][1] < 0.39:
        out.append('the console leaves less than 0.39 m at a side wall: its back cannot be reached')
    if c['up'][1][1] > 1.30:
        out.append('the upstand is over 1.30 m: one standing at the desk does not see into the engine room over it')
    for b, nb in zip(BAYS, BAYS[1:]):
        if abs(b['x'][0] - nb['x'][1]) > 1e-6:
            out.append(f"bays {b['id']} and {nb['id']} do not meet")
    if BAYS[0]['x'][1] != c['x'][1] or BAYS[-1]['x'][0] != c['x'][0]:
        out.append('the bays do not fill the console')
    # every item lies on its face and inside its bay's breadth
    dlen = ((c['desk'][1][0] - c['desk'][0][0]) ** 2 + (c['desk'][1][1] - c['desk'][0][1]) ** 2) ** 0.5
    ulen = ((c['up'][1][0] - c['up'][0][0]) ** 2 + (c['up'][1][1] - c['up'][0][1]) ** 2) ** 0.5
    width = c['x'][1] - c['x'][0]
    for q in ITEMS:
        length = dlen if q['on'] == 'desk' else ulen
        if not (0.0 < q['v'] < length) or not (0.0 < q['u'] < width):
            out.append(f"{q['kind']} {q.get('id', q.get('legend'))} lies off its face at u {q['u']:.3f}, v {q['v']:.3f}")
    # the chairs clear the console's nose, the settee and the log desk
    for ch in CHAIRS:
        x, yd = ch['at']
        if yd + CHAIR['r'] > c['nose'] + 0.10:
            out.append(f"{ch['id']} stands into the console")
    for name, bx in (('settee', SETTEE['box']), ('log desk', LOG_DESK['box']), ('filing cabinet', FILING['box']), ('plan chest', PLAN_CHEST['box']),
                     ('AMS cabinet', AMS_CABINET['box'])):
        if bx[0] < X0 or bx[1] > X1 or bx[2] < A0 or bx[3] > A1:
            out.append(f'the {name} is not inside the room')
        if bx[2] < DOOR['yard'][1] and bx[3] > DOOR['yard'][0] and bx[0] < X0 + 0.9:
            out.append(f'the {name} stands in the door\'s swing')
        if bx[5] > ROOM['clear']:
            out.append(f'the {name} reaches the light fittings')
    # the doors' frames stand clear of what is on their walls, and the escape door's landing is clear
    for name, bx in (('settee', SETTEE['box']), ('chart', CHART['box'])):
        d = ROOM_DOORS[1]
        if bx[3] > d['yard'][0] - WT_DOOR['frame'] - 0.06:
            out.append(f"the {name} stands on the escape door's frame")
    # the way to the escape door: a landing in front of it as wide as the door and 0.8 m deep, clear of the console's end
    # (revision A first had the door at yard 23.45 to 24.25, half behind the console's port end: moved aft)
    d = ROOM_DOORS[1]
    if CONSOLE['x'][1] > X1 - 0.8 and CONSOLE['nose'] < d['clear'][1] + 0.3:
        out.append("the console stands in front of the escape door")
    if not (TRUNK['yard'][0] + TRUNK['wall'] < ROOM_DOORS[1]['clear'][0] - 0.05 and ROOM_DOORS[1]['clear'][1] < TRUNK['yard'][1] - TRUNK['wall']):
        out.append('the escape door does not open into the trunk')
    ti = (TRUNK['x'][1] - TRUNK['wall'] - TRUNK['x'][0], TRUNK['yard'][1] - TRUNK['yard'][0] - 2 * TRUNK['wall'])
    if min(ti) < 0.80:
        out.append(f'the escape trunk is {ti[0]:.2f} by {ti[1]:.2f} m inside: the rule asks 0.80 by 0.80')
    if AIRCON['box'][3] > TRUNK['yard'][0] - 0.3:
        out.append('the air conditioner stands in the way into the escape trunk')
    if SUPPLY['h'] - SUPPLY['r'] - 0.02 < WT_DOOR['head'] + 0.15:
        out.append('the supply duct hangs too low')
    return out


if __name__ == '__main__':
    bad = wrong()
    print('the engine control room holds' if not bad else 'NOT: ' + '; '.join(bad))
    print(f'{len(ITEMS)} items on the console; {sum(1 for q in ITEMS if q["kind"] == "alarm")} alarm windows')
