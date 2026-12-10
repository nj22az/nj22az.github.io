#!/usr/bin/env python3
"""
The Chisum's engine control room in her register: the fourth section, beside the bridge's, the stern ramp's and the
accommodation's.

The owner, 9 December 2026: "the control room, Cad it out draw it in cad with a proper PID , it should be as good or even
better built than the bridge". Design record: yard/design/engine-control-room.md. Drawings: JS6-602 (yard/drawings/
ecr_drawing.py), the machinery P&IDs JS7-700 to 704 and JS8-801, and the alarm and monitoring system JS8-862
(yard/drawings/pid_drawing.py).

Every place is read from blender/ecr_place.py, which the builder (blender/ecr.py) and the drawings read too.

What is in the register: the five bays of the console and the AMS cabinet, each with the circuit that feeds it; the
electrical mimic; the room's fire panels, telephone exchange and air conditioning unit; its outfit. Its nets are the
control room's own: the AMS network, the engines' hard-wired safety circuits, the telegraph and the control location, the
pump starters, the main switchboard's signals, the telephones. Where a net goes on to the bridge or into the engine room
its far end is named as elsewhere (`ext:BRG:`, `ext:ER:`), as the bridge names the control room (`ext:ECR:`): the
register's cable ways are a section's own, and the way between the bridge and this room is not yet routed, so the two
ends are not yet joined into one net (yard/design/engine-control-room.md, "What is still open").

Places are (x to port, metres from the transom, metres above the keel), as stern.py has them.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blender'))
import lines as L
import ecr_place as E

K = E.FLOOR                             # the ER platform, above the keel
SECTION = dict(id='ecr', name='Engine control room', rooms={'ecr': 'Engine control room'})
c = E.CONSOLE


def xyz(p):
    """(x, metres from the transom, metres above the keel) → the ship's axes."""
    return [round(p[0], 3), round(L.Y(p[2]), 3), round(L.Z(p[1]), 3)]


def at(x, yard, h):
    """A place in the room: h over the platform."""
    return (round(x, 4), round(yard, 4), round(K + h, 4))


def mid(a, b):
    return (a + b) / 2


def boxc(bx):
    x0, x1, a0, a1, h0, h1 = bx
    return at(mid(x0, x1), mid(a0, a1), mid(h0, h1))


# ---------------------------------------------------------------------------------------------------------------------
# Cable ways: a tray under the deckhead round the room, down the after bulkhead to the AMS cabinet and the mimic, and a
# trunk in the console's back from bay to bay; the cables come in over the door from the centre passage.
# ---------------------------------------------------------------------------------------------------------------------
TRAY = 2.40
_bays = {b['id']: b for b in E.BAYS}
NODES = {
    'ECR-IN': at(E.X0 + 0.05, mid(*E.DOOR['yard']), TRAY),                  # over the door: where every cable comes in
    'TR-AI': at(E.X0 + 0.05, E.A0 + 0.10, TRAY),                            # the tray: after inboard corner,
    'TR-AP': at(E.X1 - 0.05, E.A0 + 0.10, TRAY),                            # after port corner,
    'TR-FP': at(E.X1 - 0.05, c['back'] + 0.05, TRAY),                       # forward port, behind the console,
    'TR-FI': at(E.X0 + 0.05, c['back'] + 0.05, TRAY),                       # forward inboard
    'AMS': at(mid(*E.AMS_CABINET['box'][:2]), E.A0 + 0.10, E.AMS_CABINET['box'][5]),
    'MIMIC': at(mid(*E.MIMIC['box'][:2]), E.A0 + 0.10, E.MIMIC['box'][5]),
    'FIRE': at(E.X0 + 0.05, mid(*E.FIRE_PANEL['box'][2:4]), E.FIRE_PANEL['box'][5]),
    'EXCH': at(E.X0 + 0.05, mid(*E.EXCHANGE['box'][2:4]), E.EXCHANGE['box'][5]),
    'HVC': at(E.X1 - 0.05, mid(*E.RETURN['yard']), TRAY),               # through the port wall by the return grille, to the unit outside
    'ESC': at(E.X1 - 0.05, mid(*E.ROOM_DOORS[1]['yard']), TRAY),        # over the escape door
}
for _b in E.BAYS:                                                           # down behind each bay, into its trunk
    NODES['CON-' + _b['id']] = at(mid(*_b['x']), c['back'] - 0.05, 0.10)
NODES['CON-UP-P'] = at(c['x'][1] - 0.05, c['back'] - 0.05, TRAY)
NODES['CON-UP-I'] = at(c['x'][0] + 0.05, c['back'] - 0.05, TRAY)
EDGES = [('ECR-IN', 'TR-AI'), ('ECR-IN', 'TR-FI'), ('TR-AI', 'TR-AP'), ('TR-AP', 'TR-FP'), ('TR-FI', 'CON-UP-I'), ('CON-UP-I', 'CON-UP-P'), ('CON-UP-P', 'TR-FP'),
         ('TR-AI', 'AMS'), ('TR-AI', 'MIMIC'), ('ECR-IN', 'FIRE'), ('ECR-IN', 'EXCH'), ('TR-AP', 'HVC'), ('TR-AP', 'ESC'),
         ('CON-UP-I', 'CON-E'), ('CON-E', 'CON-D'), ('CON-D', 'CON-C'), ('CON-C', 'CON-B'), ('CON-B', 'CON-A'), ('CON-A', 'CON-UP-P')]
ENTRY = {'LB': 'ECR-IN', 'ESB': 'ECR-IN', 'TSB': 'ECR-IN', 'DCB': 'ECR-IN'}

BOARDS = []
# Circuits from the boards elsewhere (the main board's lighting section LB stands in the switchboard room next door; the
# emergency switchboard and its 24 V board in the emergency generator room).
OUTSIDE_CIRCUITS = {
    ('ESB', 'AMS'): dict(name='Alarm and monitoring system: cabinet ALM-61 (its own UPS behind it)', breaker=10, mm2=2.5),
    ('DCB', 'ECR console'): dict(name='Engine control console: lamps, push buttons, telegraph, safety circuits (24 V)', breaker=16, mm2=10),
    ('LB', 'ECR console'): dict(name='Engine control console: operator stations OS-1, OS-2, sockets', breaker=10, mm2=2.5),
    ('TSB', 'ECR communications'): dict(name='Engine control room: telephone exchange, fire and water mist panels', breaker=6, mm2=1.5),
    ('LB', 'ECR air conditioning'): dict(name='Engine control room air conditioning unit', breaker=16, mm2=2.5),
}
CIRCUITS = []
FIRE_RESISTANT = {('ESB', 'AMS'), ('DCB', 'ECR console'), ('TSB', 'ECR communications')}
COMPONENTS = []


def C(id, name, where, what, w=0, use=0.0, by=None, node=None, note=None, basis='yard'):
    COMPONENTS.append(dict(id=id, name=name, room='ecr', at=where, what=what, g=dict(kind='ecr'), w=w, use=use, by=by, alt=None, node=node,
                           survey=None, kks=None, basis=basis, hid=None, box=None, pick=True, note=note, tail=None))


def bay_at(bid):
    b = _bays[bid]
    return at(mid(*b['x']), mid(c['nose'], c['back']), c['desk'][1][1])


TAG = {'A': 'ALM-62', 'B': 'PRP-61', 'C': 'PRP-62', 'D': 'PRP-63', 'E': 'MCR-61'}
C('ALM-62', 'Engine control console, bay A: alarms', bay_at('A'),
  'The alarm bay at the port end of the console: 80 alarm windows in eight groups of ten (each engine, gears and pitch, electrical, fuel, cooling '
  'and lubricating oil, air and bilge, general), red for a shut-down or fire and amber for the rest. Under them on the desk the horn silence, '
  'accept, reset and lamp test, the duty engineer selector and the watch alarm reset. A window flashes until accepted and stays lit while its '
  'fault is there (JS8-862).', w=60, use=0.8, by=('DCB', 'ECR console'), node='CON-A')
C('PRP-61', 'Engine control console, bay B: No. 1 engine (port)', bay_at('B'),
  'Four round gauges (engine and turbocharger revolutions, lubricating oil pressure, jacket water temperature), the operator station OS-1, the '
  'exhaust temperature meter and its selector, the fuel rack indicator; on the desk start and stop, clutch in and out, the emergency stop under '
  'its cover, the pitch lever and the station\'s keyboard. Knee room under it.', w=180, use=0.9, by=('LB', 'ECR console'), node='CON-B')
C('PRP-62', 'Engine control console, bay C: propulsion', bay_at('C'),
  'The two telegraph receivers (the bridge\'s order and the engine room\'s answer), pitch and shaft revolution meters, the control location lamps '
  'and the key that gives control to the bridge or the control room, the talk-back, the automatic and the sound-powered telephone.',
  w=40, use=0.9, by=('DCB', 'ECR console'), node='CON-C')
C('PRP-63', 'Engine control console, bay D: No. 2 engine (starboard)', bay_at('D'),
  'As bay B, for No. 2 engine; its operator station OS-2 usually shows the alarm list.', w=180, use=0.9, by=('LB', 'ECR console'), node='CON-D')
C('MCR-61', 'Engine control console, bay E: pumps', bay_at('E'),
  'A mimic of five lines (sea water, jacket water, the two engines\' lubricating oil, the fuel booster) with the ten pumps on them, each with '
  'its start and stop and its running lamp, a pressure gauge on each line, and the emergency stop of the engine room fans.',
  w=40, use=0.9, by=('DCB', 'ECR console'), node='CON-E')
C('ALM-61', 'Alarm and monitoring system cabinet', boxc(E.AMS_CABINET['box']),
  'Against the after bulkhead, inboard: two redundant controllers, three racks of input and output modules, the network switches and a UPS of '
  '30 minutes behind a glazed door. About 740 signals from five field stations in the machinery spaces (JS8-862).',
  w=500, use=1.0, by=('ESB', 'AMS'), node='AMS', note='A present maker\'s distributed system of the kind, the type to be chosen.')
C('ELD-66', 'Electrical mimic', boxc(E.MIMIC['box']),
  'On the after bulkhead over the plan chest: the main switchboard\'s two buses, the three diesel sets and two shaft generators, each breaker\'s '
  'state in a lamp and its close and open buttons, kW dials, the bus meters and the power management system\'s lamps (JS8-862).',
  w=40, use=1.0, by=('DCB', 'ECR console'), node='MIMIC')
C('FIR-61', 'Fire detection panel, engine control room', boxc(E.FIRE_PANEL['box']),
  'The machinery spaces\' fire detection repeater panel by the door: the loops\' zones, fault and fire lamps, the buzzer. The main panel is on the '
  'bridge.', w=30, use=1.0, by=('TSB', 'ECR communications'), node='FIRE')
C('FIR-62', 'Water mist panel', boxc(E.MIST_PANEL['box']),
  'The local water mist system\'s release panel: a button for each section (engines, generating sets, separators, boiler front).',
  w=15, use=1.0, by=('TSB', 'ECR communications'), node='FIRE')
C('FIR-63', 'Fire extinguisher, CO2 5 kg', at(E.EXTINGUISHER['at'][0], E.EXTINGUISHER['at'][1], mid(*E.EXTINGUISHER['h'])),
  'On its bracket by the door, with the ISO 7010 sign over it: for an electrical fire at the console or the boards.', node='EXCH')
C('INT-61', 'Automatic telephone exchange', boxc(E.EXCHANGE['box']),
  'The ship\'s automatic telephone exchange on the inboard wall: the sets on the bridge, in the cabins, the mess and the galley, and the two '
  'on the console.', w=60, use=1.0, by=('TSB', 'ECR communications'), node='EXCH')
C('HVC-61', 'Air conditioning unit, engine control room', boxc(E.AIRCON['box']),
  'A packaged air conditioner on the port gallery outside the room (7.5 kW of cooling, 1,400 m3/h, a fifth of it fresh air from the engine '
  'room\'s supply through a filter and a closing flap): its condenser gives its heat to the engine room. It keeps the room at 24 degC for the '
  'electronics and a little over the engine room\'s pressure, so that heat and oil mist stay out; it stops with the engine room fans. Replaced '
  'the split unit on the port wall at the audit of 10 December 2026.', w=2600, use=0.6, by=('LB', 'ECR air conditioning'), node='HVC')
C('HVC-62', 'Fire damper, supply to the engine control room', at(E.X1 + 0.26, E.SUPPLY['yard'], E.SUPPLY['h']),
  'In the round supply duct of 315 mm (0.078 m2) where it enters the room through its A-60 port wall (SOLAS II-2/9.7.3): shut by its fusible '
  'link at 72 degC, by the fire panel, or by its lever on the gallery; its position to the AMS. Its 24 V comes from the AMS cabinet.', node='HVC')
C('HVC-63', 'Fire damper, return from the engine control room', at(E.X1 + 0.25, mid(*E.RETURN['yard']), mid(*E.RETURN['h'])),
  'In the return duct of 500 x 280 mm (0.14 m2) behind the grille high in the port wall: as HVC-62.', node='HVC')
C('HVC-64', 'Pressure relief damper, engine control room', at(E.X0, mid(*E.RELIEF['yard']), mid(*E.RELIEF['h'])),
  'Over the inboard door: a weighted flap that lets the room\'s surplus air out to the centre passage and shuts against the other way; in a '
  'steel sleeve with an A-60 rated closure (its opening is under 0.075 m2).', node='EXCH')
for _d in E.ROOM_DOORS:
    C(_d['tag'], _d['name'], at(_d['wall'], mid(*_d['yard']), 1.0),
      f"Hinged, A-60 and watertight, {_d['way']}: a clear opening of 0.70 by 1.85 m over a sill of 0.15 m, six dogs worked from a lever each "
      'side, a door closer, a limit switch that tells the alarm system and the bridge it is open, and a lamp over it lit while it is '
      '(24 V from the AMS cabinet).', node='ECR-IN' if _d['tag'] == 'ALM-63' else 'ESC')
C('OUT-69', 'Escape trunk, engine control room', at(mid(*E.TRUNK['x']), mid(*E.TRUNK['yard']), 1.3),
  'The control room\'s second way out (SOLAS II-2/13.4.1.4): an A-60 trunk on the port gallery, 1.23 by 1.58 m inside, a ladder to a hatch in '
  'the main deck inside the engine room entrance\'s casing; its emergency light (on the emergency lighting of the machinery spaces), '
  'the way-out signs.', node='ESC')
for _tag, _bx, _name, _what in (
        ('OUT-62', E.PLAN_CHEST['box'], 'Plan chest', 'Drawings of the machinery, in five drawers, against the after bulkhead under the mimic.'),
        ('OUT-63', E.LOG_DESK['box'], 'Log desk', 'The engine room log, a workstation screen and its drawer, against the after bulkhead.'),
        ('OUT-64', E.FILING['box'], 'Filing cabinet', 'Four drawers: certificates, makers\' instructions, the oil record book.'),
        ('OUT-65', E.SETTEE['box'], 'Settee', 'Along the port wall, aft.'),
        ('OUT-66', E.CHART['box'], 'Chart of the machinery systems', 'Over the settee: the fuel, cooling, air and bilge systems in one picture.')):
    C(_tag, _name, boxc(_bx), _what, node='TR-AP' if _tag in ('OUT-65', 'OUT-66', 'OUT-64') else 'TR-AI')
C('OUT-67', 'Clock', at(E.CLOCK['at'][0], E.CLOCK['at'][1], E.CLOCK['h']), 'The control room\'s clock, on the after bulkhead over the mimic.', node='MIMIC')
C('OUT-68', 'Chairs, engine control console', at(E.CHAIRS[0]['at'][0], E.CHAIRS[0]['at'][1], E.CHAIR['seat']),
  'Three swivel chairs on five-star bases, one before each engine bay and one at the alarm bay.', node='CON-B')
C('OUT-61', 'Engine control room', at(mid(E.X0, E.X1), mid(E.A0, E.A1), 0.0),
  'The room itself, on the ER platform to port, frames 35 to 42: 4.2 m by 6.5 m, 2.6 m to the main deck over it. Steel walls insulated to A-60, '
  'two hinged A-60 watertight doors (from the centre passage, and to the escape trunk), two windows over the console into the engine room, vinyl on the deck, the fire and safety plan '
  'and the ISO 7010 signs.', node='ECR-IN')

# ---------------------------------------------------------------------------------------------------------------------
# Nets
# ---------------------------------------------------------------------------------------------------------------------
NETS = [
    dict(id='AMS-NET', name='Alarm and monitoring network', medium='Two redundant Ethernet rings, screened', hub='ALM-61', out='ECR-IN', kind='bus',
         text='The AMS cabinet to its operator stations in bays B and D, the alarm bay, the electrical mimic, and out to the five field stations '
              'in the machinery spaces and the bridge\'s operator station and alarm extension.',
         members=[('ALM-61', 'node', 'controllers'), ('PRP-61', 'node', 'OS-1'), ('PRP-63', 'node', 'OS-2'), ('ALM-62', 'listens', 'the 80 windows'),
                  ('ELD-66', 'node', 'PMS gateway'), ('ext:ER:Field stations FS-1 to FS-5', 'talks', 'about 740 signals'),
                  ('ext:BRG:Alarm extension and AMS station on the bridge', 'listens', 'group alarms, engineer call')]),
    dict(id='ESS', name='Engine safety systems, hard-wired', medium='24 V, one pair to each stop and lamp, fire-resistant cable', hub='PRP-62', out='ECR-IN',
         text='The emergency stops in bays B and D and on the bridge, wired to each engine\'s own safety system without the AMS; the shut-down '
              'lamps back. Overspeed, oil pressure, jacket water temperature and oil mist trip the engine there.',
         members=[('PRP-62', 'node', ''), ('PRP-61', 'talks', 'No. 1 emergency stop'), ('PRP-63', 'talks', 'No. 2 emergency stop'),
                  ('ext:ER:Engine safety systems ESS-1, ESS-2 at the engines', 'listens', 'stop; shut-down lamps back'),
                  ('ext:BRG:Emergency stops on the bridge console', 'talks', '')]),
    dict(id='TELEGRAPH', name='Engine telegraph and control location', medium='24 V, screened multicore', hub='PRP-62', out='ECR-IN',
         text='The bridge\'s order to the receivers in bay C and the answer back; the control location key, its lamps at both ends.',
         members=[('PRP-62', 'node', 'answer, location'), ('ext:BRG:Engine telegraph transmitters and control location panel', 'talks', 'order')]),
    dict(id='PUMP-CTL', name='Pump starters, remote control', medium='24 V control, one multicore to each group starter board', hub='MCR-61', out='ECR-IN',
         text='Start and stop from bay E to the starters of the ten pumps on the mimic (GSP1, GSP2 and the main board\'s 440 V section), running '
              'and tripped back; the fans\' emergency stop.',
         members=[('MCR-61', 'node', ''), ('ext:ER:Group starter boards GSP1, GSP2 and the 440 V section', 'listens', 'start, stop; running back')]),
    dict(id='MSB-SIG', name='Main switchboard signals', medium='4-20 mA and contacts, screened multicore; the PMS by its bus', hub='ELD-66', out='ECR-IN',
         text='Bus voltage and frequency, each generator\'s kW, each breaker\'s state, close and open commands through the synchroniser, PMS state, '
              'preferential trips, earth faults (JS8-862).',
         members=[('ELD-66', 'node', ''), ('ALM-61', 'listens', 'events, alarms'), ('ext:ER:Main switchboard and power management system', 'talks', '')]),
    dict(id='ECR-PHONE', name='Telephones of the control room', medium='Telephone pairs', hub='INT-61', out='ECR-IN',
         text='The exchange to the console\'s automatic telephone; the sound-powered telephone on its own pair to the bridge and the steering gear room.',
         members=[('INT-61', 'node', ''), ('PRP-62', 'node', 'automatic and sound-powered sets'),
                  ('ext:BRG:Telephones and sound-powered telephone on the bridge', 'node', '')]),
    dict(id='ECR-FIRE', name='Fire detection and water mist, engine control room', medium='Fire-resistant loop cable', hub='FIR-61', out='ECR-IN',
         text='The repeater panel and the water mist panel on the machinery spaces\' loop; the main panel is on the bridge.',
         members=[('FIR-61', 'node', ''), ('FIR-62', 'node', ''), ('ext:BRG:Fire detection panel', 'node', 'the loop')]),
    dict(id='ECR-DOORS', name='Doors and dampers, engine control room', medium='24 V, a pair to each switch, fire-resistant cable', hub='ALM-61', out='ECR-IN',
         text='The limit switches of the two watertight doors and the position switches of the two fire dampers into the AMS, which shows them on '
              'its screens and passes the doors to the bridge\'s watertight door panel; the fire panel shuts the dampers.',
         members=[('ALM-61', 'node', 'inputs'), ('ALM-63', 'talks', 'open, shut'), ('ALM-64', 'talks', 'open, shut'),
                  ('HVC-62', 'talks', 'open, shut'), ('HVC-63', 'talks', 'open, shut'), ('FIR-61', 'talks', 'shut the dampers'),
                  ('ext:BRG:Watertight door panel', 'listens', 'the two doors')]),
]
PIPES = []
