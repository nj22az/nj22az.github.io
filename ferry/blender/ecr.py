"""
The Chisum's engine control room, built from ecr_place.py: the control console across the room before the windows, and
everything round its walls.

The owner, 9 December 2026: "the control room, Cad it out draw it in cad with a proper PID, it should be as good or even
better built than the bridge".

Drawn first: JS6-602 (yard/drawings/ecr_drawing.py), sheets 1 to 3, from the same numbers; the systems it watches and works
are drawn on JS7-701 to 704, JS8-801 and JS8-862 (yard/drawings/pid_drawing.py).

What is built. **The console**: five bays of steel on a plinth, light grey enamel with dark instrument fields, a stainless
grab rail along the desk's nose. Bay A, the alarm annunciator: eighty lamp windows in eight lettered groups, each a lens
over a lamp, and the buttons that answer them. Bays B and D, one engine each: four round gauges (engine and turbocharger
revolutions, lubricating oil pressure, jacket water temperature), the alarm and monitoring system's operator station screen
with its page drawn on it, the 1975 exhaust temperature meter with its cylinder selector, the fuel rack meter; on the desk
the pitch lever in its gate, start and stop, clutch in and out, the emergency stop under a hinged cover, the keyboard and
tracker ball. Bay C: the two engine telegraph receivers (the bridge's order and the answer), each shaft's pitch indicator
and revolutions, the control location lamps and its key switch, the talkback, the automatic telephone and the
sound-powered telephone. Bay E: a mimic of the pumps in their pipes' colours (ISO 14726), a pump symbol where each pump
stands with its running lamp in it and a gauge on each line, and a start and a stop for each pump. **Round the walls**: the
alarm and monitoring system's cabinet with its controllers and battery behind a glazed door; the mimic of the electrical
plant with a kilowatt meter and breaker lamps for each generator; the plan chest; the chief's log desk with the
maintenance workstation; the filing cabinet; a settee under the chart of the systems; the air conditioner's room unit; the
fire detection repeater, the water mist release, the telephone exchange, the CO2 extinguisher; three chairs; the clock; a
vinyl covering on the platform's plates.

**What works on the page** (motion()): the control location key; each engine's start and stop, clutch, emergency stop
(it trips the engine and the clutch) and its cover; each pitch lever, which the pitch indicator, the telegraph's answer
pointer and the shaft follow; the engine telegraph's order (the bridge's, on the bar's keys); ten pumps, each starting and
stopping, its lamps on the desk and on the mimic lit, the pressure in its line climbing on its gauge; engine and
turbocharger revolutions, oil pressure and jacket water temperature climbing as an engine runs; the annunciator's windows
for low oil, sea water, jacket water and fuel pressure, blackout and engine room fans lit from the plant itself, as they
are on a dead ship until her pumps run, and every window by the lamp test; the horn, accept, reset and watch buttons; the
duty engineer selector; the five generator breakers on the electrical mimic, with their lamps and kilowatt meters; the
cabinet doors, the drawers, the chairs, the two handsets.

How it is kept from flickering and floating (JSY-STD-403, the afloat check): what stands on the floor stands into the
vinyl covering, which is let 1 mm into the platform's plates; what hangs on a wall is let 1 mm into it; everything lettered,
every lamp, knob and needle is fine work.

Drawn in the ship's axes (lines.py): x to port, y up from the waterline, z forward from amidships.
"""
import os
import sys
from math import atan2, cos, degrees, hypot, pi, radians, sin

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'systems'))
import ecr_place as E
import stern_gear as G
from shipyard import Part, srgb, tint, component, lettering

F_ = E.FLOOR - 6.6                                 # the platform as stern_gear measures heights: from the main deck
GREY = srgb(0xb9c0bd)                              # the console: light grey enamel, as her switchboards are
FIELD = srgb(0x3a4246)                             # its instrument fields
DESKTOP = srgb(0x2c3236)                           # the desk's working surface: dark laminate
PLINTH = srgb(0x2a2e31)
BLACK, WHITE, RED, CHROME, STEEL = G.BLACK, G.WHITE, G.RED, G.CHROME, srgb(0x9aa3a6)
YELLOW, GREEN_B, AMBER_B = srgb(0xe8c21c), srgb(0x2f8f4f), srgb(0xd99a1e)
SCREEN_BG = srgb(0x0d1418)
VINYL = srgb(0x6f7a72)
WOOD = srgb(0x8a6440)
CLOTH = srgb(0x2f4a63)
LIT = G.LIT
SYS = {'sw': srgb(0x2f8a4a), 'fw': srgb(0x2f62b7), 'lo': srgb(0xd9802a), 'fo': srgb(0x7a4a26), 'air': srgb(0x8f9896)}
SYS_BAND = {'sw': srgb(0xe3c341), 'fw': srgb(0x7a5aa6), 'lo': srgb(0xe3c341), 'fo': srgb(0xe3c341), 'air': srgb(0xb8372b)}
_parts = {}


def part(name, look, **kw):
    if name not in _parts:
        p = Part(name, look, **kw)
        p.group = 'machinery'
        _parts[name] = p
    return _parts[name]


def Q(x, yard, h):
    return G.Q(x, yard, F_ + h)


def box(p, x0, x1, a0, a1, h0, h1, colour, soft=True):
    G.box(p, x0, x1, a0, a1, F_ + h0, F_ + h1, colour, soft)


def tube(p, a, b, r, colour, sides=12, r2=None):
    G.tube(p, (a[0], a[1], F_ + a[2]), (b[0], b[1], F_ + b[2]), r, colour, sides, r2)


class Face:
    """A flat face anywhere in the room: an origin (x, yard, h) and its directions across (`r`), up (`up`) and out of it
    (`n`), each as (x, yard, h). Seen by whoever looks at it, u runs to the right and v up it, d out of it. It answers as
    stern_gear's faces do (at, right, up, out), so their slabs, studs, dials and lettering work on it."""

    def __init__(self, origin, r, up, n, length=1.0):
        self.o, self.r, self.u, self.n, self.len = origin, r, up, n, length
        ship = lambda w: (w[0], w[2], w[1])         # (x, yard, h) → the ship's axes (x, y up, z forward)
        self.right, self.up, self.out = ship(r), ship(up), ship(n)

    def at(self, u, v, d=0.0):
        o, r, w, n = self.o, self.r, self.u, self.n
        return Q(o[0] + r[0] * u + w[0] * v + n[0] * d, o[1] + r[1] * u + w[1] * v + n[1] * d, o[2] + r[2] * u + w[2] * v + n[2] * d)


def console_face(a, b):
    """A face of the console that runs across the room: from its near edge a to its far edge b, each (yard, h). Its u runs
    to the watchkeeper's right (to starboard) from the console's port end."""
    length = hypot(b[0] - a[0], b[1] - a[1])
    ty, th = (b[0] - a[0]) / length, (b[1] - a[1]) / length
    # (its origin is the dark field's surface, which lies FIELD_T over the enamel: what is set on the face stands on the field)
    return Face((E.CONSOLE['x'][1], a[0] - th * FIELD_T, a[1] + ty * FIELD_T), (-1.0, 0.0, 0.0), (0.0, ty, th), (0.0, -th, ty), length)


FIELD_T = 0.003


DESK = console_face(*E.CONSOLE['desk'])
UP = console_face(*E.CONSOLE['up'])
FACES = {'desk': DESK, 'up': UP}
AFT_WALL = lambda x0, h0: Face((x0, E.AFTER, h0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))            # looks forward
PORT_WALL = lambda a0, h0: Face((E.X1 - 0.005, a0, h0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), (-1.0, 0.0, 0.0))     # looks to starboard
IN_WALL = lambda a0, h0: Face((E.X0 + 0.005, a0, h0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0))       # looks to port


def say(p, F, text, height, u, v, d, colour, room, what, least=0.0042, centre=True):
    """A line of lettering that fits where it is put: at `height`, or smaller down to `least` if the room asks it; the
    build stops if even that does not fit (the owner's rule for the stand: no legend runs over what it is engraved on)."""
    h = height
    while lettering(text, h)[2] > room and h > least:
        h *= 0.93
    G.fits(text, h, room, what)
    if centre:
        G.words(p, F, text, h, u, v, d, colour)
    else:
        G.letter(p, text, h, F.at(u, v, d), F.right, F.up, colour, centre=False)
    return h


# =====================================================================================================================
# The room
# =====================================================================================================================
def room():
    deck = part('Engine control room, deck covering', 'Vinyl deck')
    with component('OUT-61'):
        # vinyl over the platform's plates, let 1 mm into them; a dark skirting round the walls
        box(deck, E.X0 + 0.006, E.X1 - 0.006, E.A0 + 0.006, E.A1 - 0.006, -0.001, E.COVERING, VINYL, soft=False)
        skirt = part('Engine control room, skirting', 'Rubber')
        t = 0.008
        for a0, a1, x0, x1 in ((E.A0 + 0.0065, E.A0 + 0.0065 + t, E.X0 + 0.004, E.X1 - 0.004), (E.A1 - 0.004 - t, E.A1 - 0.004, E.X0 + 0.004, E.X1 - 0.004)):
            box(skirt, x0, x1, a0, a1, 0.002, 0.10, PLINTH, soft=False)
        gap = E.WT_DOOR['frame'] + 0.07                     # clear of the doors' frames
        for d, x0 in ((E.ROOM_DOORS[0], E.X0 + 0.004), (E.ROOM_DOORS[1], E.X1 - 0.004 - t)):
            for a0, a1 in ((E.A0 + 0.012, d['yard'][0] - gap), (d['yard'][1] + gap, E.A1 - 0.012)):
                box(skirt, x0, x0 + t, a0, a1, 0.002, 0.10, PLINTH, soft=False)
        # the room's name over the door, inside
        mark = part('Engine control room, signs', 'Marking', fine=True)
        plate = part('Engine control room, sign plates', 'Plastic', fine=True)
        F = IN_WALL(sum(E.DOOR['yard']) / 2, E.DOOR['head'] + 0.17)
        G.slab(plate, F, -0.30, 0.30, 0.0, 0.07, -0.001, 0.002, WHITE)
        say(mark, F, 'ENGINE CONTROL ROOM', 0.030, 0.0, 0.020, 0.0026, BLACK, 0.56, 'the room\'s sign')


# =====================================================================================================================
# The console
# =====================================================================================================================
EDGE = 0.006                                       # the console's folded edges: a 6 mm radius, drawn as a chamfer


def chamfer(pts, which, r):
    """An open outline with the corners at the indices `which` cut back r along both edges: a folded sheet's radius."""
    out = []
    for i, p in enumerate(pts):
        if i in which and 0 < i < len(pts) - 1:
            for q in (pts[i - 1], pts[i + 1]):
                L = hypot(q[0] - p[0], q[1] - p[1])
                pt = (p[0] + (q[0] - p[0]) / L * r, p[1] + (q[1] - p[1]) / L * r)
                out.append(pt)
        else:
            out.append(p)
    return out


def outline(b):
    """The console's section under a bay, as (yard, h), counter-clockwise seen from port: knee room under an engine bay."""
    c = E.CONSOLE
    (n, d0), (dy, d1) = c['desk']
    (uy, u1) = c['up'][1]
    back, face, (toe, toe_in) = c['back'], c['face'], c['toe']
    top = chamfer([(back, u1), (uy, u1), (dy, d1), (n, d0), (n, d0 - 0.045)], (1, 2, 3), EDGE)
    if b['under'] == 'knee':
        return [(c['knee'], 0.0), (back, 0.0)] + top + [(n + 0.05, 0.72), (c['knee'], 0.72)][::-1][::-1]
    return [(face + toe_in, 0.0), (back, 0.0)] + top + [(face, c['apron']), (face, toe), (face + toe_in, toe)]


def console():
    c = E.CONSOLE
    case = part('Engine control console', 'Console paint')
    field = part('Engine control console, instrument fields', 'Console paint')
    top = part('Engine control console, desk top', 'Laminate')
    plinth = part('Engine control console, plinth', 'Rubber')
    rail = part('Engine control console, grab rail', 'Stainless', smooth=True, angle=40)
    for b in E.BAYS:
        x0, x1 = b['x']
        with component(TAG[b['id']]):
            # the bay's carcass: one closed section carried across it, 1 mm short each side of the next bay's
            prof = outline(b)
            if b['under'] == 'knee':
                prof = [(c['knee'], 0.0), (c['back'], 0.0)] + chamfer([(c['back'], c['up'][1][1]), (c['up'][1][0], c['up'][1][1]), c['desk'][1], c['desk'][0],
                                                                        (c['nose'], c['desk'][0][1] - 0.045)], (1, 2, 3), EDGE) + [(c['nose'] + 0.05, 0.72), (c['knee'], 0.72)]
            G.prism(case, [(a, F_ + h) for a, h in prof], x1 - 0.001, x0 + 0.001, GREY)
            u0, u1 = E.u_of(x1), E.u_of(x0)
            # the dark fields of the desk and the upstand, 1 mm proud of the enamel and 12 mm in from the bay's edges
            G.slab(top, DESK, u0 + 0.012, u1 - 0.012, 0.035, DESK.len - 0.012, -FIELD_T - 0.001, 0.0, DESKTOP)
            G.slab(field, UP, u0 + 0.012, u1 - 0.012, 0.012, UP.len - 0.012, -FIELD_T - 0.001, 0.0, FIELD)
            if b['under'] == 'knee':
                # a modesty panel at the back of the knee room, and a foot rest
                box(case, x0 + 0.03, x1 - 0.03, c['knee'] - 0.012, c['knee'] + 0.001, 0.08, 0.70, tint(GREY, 0.9))
                box(plinth, x0 + 0.10, x1 - 0.10, c['knee'] - 0.20, c['knee'], 0.0, 0.035, PLINTH)
            else:
                box(plinth, x0 + 0.002, x1 - 0.002, c['face'] + c['toe'][1] - 0.012, c['face'] + c['toe'][1] + 0.002, -0.003, c['toe'][0], PLINTH, soft=False)
        # the bays' joints: a dark strip in the upstand and the desk
    for b in E.BAYS[1:]:
        u = E.u_of(b['x'][1])
        G.slab(plinth, UP, u - 0.0035, u + 0.0035, 0.004, UP.len - 0.004, -FIELD_T - 0.001, 0.0006, PLINTH)
    # the grab rail along the nose, on a bracket at each bay's joint and at the ends
    ry, rh = c['nose'] - c['grab'], c['desk'][0][1] - 0.018
    xs = [b['x'][1] for b in E.BAYS] + [E.BAYS[-1]['x'][0]]
    with component(TAG['C']):
        tube(rail, (xs[-1] + 0.05, ry, rh), (xs[0] - 0.05, ry, rh), 0.016, CHROME, 18)
        for x in [xs[0] - 0.06, xs[-1] + 0.06] + xs[1:-1]:
            tube(rail, (x, ry, rh), (x, c['nose'] + 0.001, rh), 0.010, CHROME, 10)


def cabinet_doors():
    """Two doors to each cabinet bay, on hinges at its outer edges, with pressed louvres and a quarter-turn lock."""
    c = E.CONSOLE
    for b in E.BAYS:
        if b['under'] != 'cabinet':
            continue
        x0, x1 = b['x']
        mid = (x0 + x1) / 2
        for side, xa, xb in (('l', mid + 0.003, x1 - 0.012), ('r', x0 + 0.012, mid - 0.003)):
            did = f"ecr-door-{b['id'].lower()}-{side}"
            with component(TAG[b['id']]):
                door = part(f"Engine control console, bay {b['id']} door {side}", 'Console paint', mover=did)
                fit = part(f"Engine control console, bay {b['id']} door {side} fittings", 'Plastic', smooth=True, angle=40, mover=did, fine=True)
                f = c['face']
                door.block(Q(xb, f - 0.016, c['toe'][0] + 0.012), Q(xa, f + 0.001, c['apron'] - 0.012), GREY, 0.003)
                for k in range(6):                                                     # louvres, pressed in its upper and lower part
                    for h0 in (0.16, 0.50):
                        hh = h0 + k * 0.016
                        box(fit, xa + 0.05, xb - 0.05, f - 0.019, f - 0.015, hh, hh + 0.007, tint(GREY, 0.7), soft=False)
                hx = (xa + 0.04) if side == 'l' else (xb - 0.04)
                tube(fit, (hx, f - 0.016, 0.42), (hx, f - 0.030, 0.42), 0.014, BLACK, 12)
                hinge_x = xb if side == 'l' else xa
            G_DOORS.append(dict(id=did, name=f"Console bay {b['id']} ({b['name'].title()}), {'left' if side == 'l' else 'right'} door", hinge=hinge_x, side=side,
                                at=(hx, f - 0.03, 0.42), fitting=TAG[b['id']]))


G_DOORS = []
TAG = {'A': 'ALM-62', 'B': 'PRP-61', 'C': 'PRP-62', 'D': 'PRP-63', 'E': 'MCR-61'}


def ann_colour(q):
    red = ('SHUT DOWN', 'OIL MIST', 'OVERSPEED', 'BLACKOUT', 'FIRE', 'CO2 RELEASED', 'WATER MIST')
    return 'red' if q['legend'] in red else 'amber'


def items():
    """Everything on the console's two faces (ecr_place.ITEMS)."""
    plate = part('Engine control console, legend plates', 'Plastic', fine=True)
    paint = part('Engine control console, lettering', 'Marking', fine=True)
    dark = part('Engine control console, dark fittings', 'Plastic', smooth=True, angle=40, fine=True)
    steel = part('Engine control console, bright fittings', 'Stainless', smooth=True, angle=40, fine=True)
    face = part('Engine control console, dial faces', 'Plastic', smooth=True, angle=40, fine=True)
    glass = part('Engine control console, dial glasses', 'Dial glass', smooth=True, angle=50, fine=True)
    lens = part('Engine control console, lamp windows', 'Lens', fine=True)
    scr = part('Engine control console, screens', 'Screen', fine=True)

    def bay_of(q):
        x = E.x_of(q['u'])
        return next(b for b in E.BAYS if b['x'][0] - 1e-6 <= x <= b['x'][1] + 1e-6)

    for q in E.ITEMS:
        F = FACES[q['on']]
        u, v = q['u'], q['v']
        k = q['kind']
        with component(TAG[bay_of(q)['id']]):
            if k == 'alarm':
                w, h = E.ANN['w'], E.ANN['h']
                look, lit, dim = LIT[ann_colour(q)]
                G.slab(dark, F, u - w / 2 - 0.0025, u + w / 2 + 0.0025, v - h / 2 - 0.0025, v + h / 2 + 0.0025, 0.0, 0.006, BLACK)
                G.slab(lens, F, u - w / 2, u + w / 2, v - h / 2, v + h / 2, 0.006, 0.0085, srgb(dim))
                test = part(f'Engine control console, lamp test, {ann_colour(q)}', look, mover='ecr-lamp-test', fine=True)
                G.slab(test, F, u - w / 2 + 0.001, u + w / 2 - 0.001, v - h / 2 + 0.001, v + h / 2 - 0.001, 0.00925, 0.00965, srgb(lit))
                live = ALARM_LIVE.get((q['group'], q['legend']))
                if live:
                    glow = part(f"Engine control console, alarm {q['group']} {q['legend']}", look, mover=f"ecr-alarm-{live[0]}", fine=True)
                    G.slab(glow, F, u - w / 2 + 0.001, u + w / 2 - 0.001, v - h / 2 + 0.001, v + h / 2 - 0.001, 0.0087, 0.0092, srgb(lit))
                say(paint, F, q['legend'], 0.0052, u, v - 0.0026, 0.0099, BLACK, w - 0.006, 'an alarm window')
            elif k == 'title':
                say(paint, F, q['legend'], q['size'], u, v, 0.0040, WHITE, 0.9, 'a bay\'s title')
            elif k == 'gauge':
                sc = q['scale']
                full, red = sc['full'], sc['red']
                needle = part(f"Engine control console, {q['id']} needle", 'Plastic', mover=q['id'], fine=True)
                G.dial(F, u, v, q['r'], q['id'], dark, face, paint, glass, needle, title=None, scale=dict(full=full, red=red, sweep=270.0, major=sc['major'], unit=sc['unit']))
                G.legend(plate, paint, F, (q['legend'],), u, v - q['r'] - 0.016, 0.0058)
            elif k == 'screen':
                screen(F, u, v, q, scr)
            elif k == 'exhaust':
                exhaust_meter(F, u, v, q, dark, face, paint, glass, plate, steel)
            elif k == 'rack':
                G.slab(dark, F, u - 0.035, u + 0.035, v - 0.07, v + 0.07, 0.0, 0.014, BLACK)
                G.slab(face, F, u - 0.025, u + 0.025, v - 0.06, v + 0.06, 0.014, 0.0148, WHITE)
                for j in range(11):
                    G.slab(paint, F, u - 0.012, u + (0.004 if j % 5 else 0.012), v - 0.05 + j * 0.01 - 0.0006, v - 0.05 + j * 0.01 + 0.0006, 0.0149, 0.0152, BLACK)
                ptr = part(f"Engine control console, {q['id']} pointer", 'Plastic', mover=f"ecr-rack-{q['engine']}", fine=True)
                G.slab(ptr, F, u + 0.006, u + 0.022, v - 0.051, v - 0.049, 0.0153, 0.0160, RED)
                G.slab(glass, F, u - 0.027, u + 0.027, v - 0.062, v + 0.062, 0.0165, 0.0172, srgb(0xdfe8ea))
                G.legend(plate, paint, F, ('FUEL RACK', '%'), u, v - 0.088, 0.0055)
            elif k == 'telegraph':
                telegraph(F, u, v, q, dark, face, paint, glass, plate, steel)
            elif k in ('pitch', 'shaft'):
                round_meter(F, u, v, q, dark, face, paint, glass, plate)
            elif k == 'location':
                for j, (word, col) in enumerate((('BRIDGE', 'green'), ('ECR', 'green'), ('LOCAL', 'amber'))):
                    lamp_window(F, u + (j - 1) * 0.085, v, 0.070, 0.030, word, col, f"ecr-loc-{word.lower()}" if word != 'LOCAL' else None, dark, lens, paint)
                G.legend(plate, paint, F, ('IN CONTROL',), u, v - 0.034, 0.0058)
            elif k == 'mimic-line':
                mimic_line(F, u, v, q, paint, plate)
            elif k == 'line-gauge':
                needle = part(f"Engine control console, {q['id']} needle", 'Plastic', mover=q['id'], fine=True)
                G.dial(F, u, v, q['r'], q['id'], dark, face, paint, glass, needle, scale=dict(full=q['full'], red=q['full'] * 0.9, sweep=270.0, major=q['full'] / 2, unit='bar'))
            elif k == 'pump':
                pump_symbol(F, u, v, q, dark, paint)
            elif k == 'push':
                G.stud(steel, F, u, v, 0.0, 0.006, 0.016, CHROME, 20)
                cap = part(f"Engine control console, {q['id']} button", 'Plastic', smooth=True, angle=40, mover=f"{q['id']}-button", fine=True)
                col = {'black': BLACK, 'amber': AMBER_B, 'white': srgb(0xe8e4d8), 'green': GREEN_B}[q['colour']]
                cap.tube(F.at(u, v, 0.004), F.at(u, v, 0.0115), 0.0118, colour=col, sides=20)
                G.legend(plate, paint, F, q['legend'], u, v - 0.034, 0.0058)
            elif k in ('start', 'clutch-in'):
                G.stud(steel, F, u, v, 0.0, 0.006, 0.017, CHROME, 20)
                lamp_col = 'green' if k == 'start' else 'amber'
                look, lit, dim = LIT[lamp_col]
                mv = f"{q['id']}-start" if k == 'start' else f"{q['id']}-in"
                cap = part(f"Engine control console, {q['id']} {k} button", 'Lens', smooth=True, angle=40, mover=mv, fine=True)
                cap.tube(F.at(u, v, 0.004), F.at(u, v, 0.0105), 0.0125, colour=srgb(dim), sides=20)
                glow = part(f"Engine control console, {q['id']} {k} lamp", look, mover=f"{q['id']}-lamp", fine=True)
                glow.tube(F.at(u, v, 0.0106), F.at(u, v, 0.0112), 0.0105, colour=srgb(lit), sides=20)
                G.legend(plate, paint, F, q['legend'], u, v + 0.034, 0.0058)
            elif k in ('stop', 'clutch-out'):
                G.stud(steel, F, u, v, 0.0, 0.006, 0.017, CHROME, 20)
                G.stud(dark, F, u, v, 0.004, 0.014, 0.0125, RED if k == 'stop' else BLACK, 20)
                G.legend(plate, paint, F, q['legend'], u, v + 0.034, 0.0058)
            elif k == 'estop':
                G.stud(plate, F, u, v, 0.0, 0.0015, 0.046, YELLOW, 32)
                G.stud(dark, F, u, v, 0.0015, 0.020, 0.019, BLACK, 20)
                cap = part(f"Engine control console, {q['id']} button", 'Plastic', smooth=True, angle=40, mover=f"{q['id']}-button", fine=True)
                cap.tube(F.at(u, v, 0.020), F.at(u, v, 0.026), 0.022, 0.030, colour=RED, sides=28)
                cap.tube(F.at(u, v, 0.026), F.at(u, v, 0.040), 0.030, 0.026, colour=RED, sides=28)
                text = ' '.join(q['legend'])
                G.ring_words(paint, F, text, 0.0056, u, v, 0.0346, 0.0021, BLACK, over=True)
                G.ring_words(paint, F, text, 0.0056, u, v, 0.0402, 0.0021, BLACK, over=False)
                # its cover: a clear hood on a hinge along its far edge, which lifts to a tap
                if 'engine' in q:
                    cov = part(f"Engine control console, {q['id']} cover", 'Clear plastic', mover=f"{q['id']}-cover", fine=True)
                    G.slab(cov, F, u - 0.050, u + 0.050, v - 0.050, v + 0.050, 0.046, 0.049, srgb(0xe8eef0))
                    for s_ in (-1, 1):
                        G.slab(cov, F, u + s_ * 0.050 - 0.0015, u + s_ * 0.050 + 0.0015, v - 0.050, v + 0.050, 0.0016, 0.046, srgb(0xe8eef0))
                    G.slab(cov, F, u - 0.050, u + 0.050, v - 0.0515, v - 0.0485, 0.0016, 0.046, srgb(0xe8eef0))
                    G.stud(steel, F, u - 0.042, v + 0.052, 0.0, 0.048, 0.0035, CHROME, 8)
                    G.stud(steel, F, u + 0.042, v + 0.052, 0.0, 0.048, 0.0035, CHROME, 8)
            elif k == 'lever':
                pitch_lever(F, u, v, q, dark, steel, plate, paint)
            elif k == 'keyboard':
                keyboard(F, u, v, q, dark, paint)
            elif k == 'key':
                G.stud(steel, F, u, v, 0.0, 0.006, 0.020, CHROME, 24)
                G.stud(dark, F, u, v, 0.006, 0.016, 0.014, BLACK, 18)
                key = part('Engine control console, control location key', 'Stainless', smooth=True, angle=40, mover='ecr-control', fine=True)
                G.slab(key, F, u - 0.0022, u + 0.0022, v - 0.005, v + 0.005, 0.016, 0.034, CHROME)
                G.slab(key, F, u - 0.010, u + 0.010, v - 0.004, v + 0.004, 0.034, 0.040, CHROME)
                for word, du in (('BRIDGE', -0.040), ('ECR', 0.040)):
                    G.words(paint, F, word, 0.0060, u + du, v + 0.018, 0.0010, BLACK)
                G.legend(plate, paint, F, q['legend'], u, v - 0.038, 0.0058)
            elif k == 'selector':
                G.stud(steel, F, u, v, 0.0, 0.005, 0.022, CHROME, 24)
                knob = part('Engine control console, duty engineer selector', 'Plastic', smooth=True, angle=40, mover='ecr-duty', fine=True)
                knob.tube(F.at(u, v, 0.005), F.at(u, v, 0.020), 0.016, 0.014, colour=BLACK, sides=20)
                G.slab(knob, F, u - 0.003, u + 0.003, v - 0.016, v + 0.016, 0.020, 0.028, BLACK)
                G.slab(knob, F, u - 0.0012, u + 0.0012, v + 0.004, v + 0.015, 0.028, 0.0285, WHITE)
                for j, word in enumerate(q['positions']):
                    a = radians(-45 + 30 * j)
                    G.words(paint, F, word, 0.0055, u + 0.034 * sin(a), v + 0.034 * cos(a) - 0.003, 0.0010, BLACK)
                G.legend(plate, paint, F, q['legend'], u, v - 0.040, 0.0058)
            elif k == 'plate':
                G.slab(plate, F, u - q['w'] / 2, u + q['w'] / 2, v - q['h'] / 2, v + q['h'] / 2, 0.0, 0.0012, WHITE)
                for j, text in enumerate(q['lines']):
                    say(paint, F, text, 0.0062, u, v + q['h'] / 2 - 0.026 - j * 0.026, 0.0018, BLACK, q['w'] - 0.02, 'the alarm instruction plate')
            elif k == 'talkback':
                G.slab(dark, F, u - 0.07, u + 0.07, v - 0.05, v + 0.05, 0.0, 0.016, srgb(0x2a2f33))
                for j in range(5):
                    G.slab(paint, F, u - 0.06, u - 0.005, v - 0.035 + j * 0.016, v - 0.031 + j * 0.016, 0.0161, 0.0165, BLACK)
                for j, word in enumerate(('BRIDGE', 'STEER', 'RAMP', 'MOOR')):
                    G.stud(steel, F, u + 0.02 + (j % 2) * 0.03, v + 0.02 - (j // 2) * 0.03, 0.016, 0.021, 0.008, srgb(0xd8d4c8), 12)
                    G.words(paint, F, word, 0.0042, u + 0.02 + (j % 2) * 0.03, v + 0.006 - (j // 2) * 0.03, 0.0162, WHITE)
                mic = part('Engine control console, talkback microphone', 'Plastic', smooth=True, angle=50, fine=True)
                base = F.at(u - 0.05, v + 0.03, 0.016)
                tip = F.at(u - 0.05, v + 0.03, 0.20)
                mic.tube(base, tip, 0.004, colour=BLACK, sides=10)
                mic.tube(tip, F.at(u - 0.05, v + 0.003, 0.215), 0.010, colour=BLACK, sides=14)
                G.legend(plate, paint, F, q['legend'], u, v - 0.066, 0.0058)
            elif k == 'phone':
                phone(F, u, v, q, dark, steel, paint, plate)


ALARM_LIVE = {}


def lamp_window(F, u, v, w, h, word, colour, mover, dark, lens, paint):
    look, lit, dim = LIT[colour]
    G.slab(dark, F, u - w / 2 - 0.003, u + w / 2 + 0.003, v - h / 2 - 0.003, v + h / 2 + 0.003, 0.0, 0.006, BLACK)
    G.slab(lens, F, u - w / 2, u + w / 2, v - h / 2, v + h / 2, 0.006, 0.0085, srgb(dim))
    if mover:
        glow = part(f'Engine control console, {word} lamp', look, mover=mover, fine=True)
        G.slab(glow, F, u - w / 2 + 0.001, u + w / 2 - 0.001, v - h / 2 + 0.001, v + h / 2 - 0.001, 0.0087, 0.0092, srgb(lit))
    test = part(f'Engine control console, lamp test, {colour}', look, mover='ecr-lamp-test', fine=True)
    G.slab(test, F, u - w / 2 + 0.001, u + w / 2 - 0.001, v - h / 2 + 0.001, v + h / 2 - 0.001, 0.00925, 0.00965, srgb(lit))
    G.words(paint, F, word, 0.0075, u, v - 0.0037, 0.0099, BLACK)


def screen(F, u, v, q, scr):
    """An operator station's screen let into the upstand: a black bezel, the glass, and its page drawn on it in light."""
    w, h = q['w'], q['h']
    bez = part('Engine control console, screen bezels', 'Plastic', fine=True)
    G.slab(bez, F, u - w / 2 - 0.018, u + w / 2 + 0.018, v - h / 2 - 0.018, v + h / 2 + 0.022, 0.002, 0.008, srgb(0x1a1d20))
    G.slab(scr, F, u - w / 2, u + w / 2, v - h / 2, v + h / 2, 0.008, 0.0105, SCREEN_BG)
    white = part('Engine control console, screen pictures, white', 'Lit white', fine=True)
    green = part('Engine control console, screen pictures, green', 'Lit green', fine=True)
    amber = part('Engine control console, screen pictures, amber', 'Lit amber', fine=True)
    blue = part('Engine control console, screen pictures, blue', 'Lit blue', fine=True)
    red = part('Engine control console, screen pictures, red', 'Lit red', fine=True)
    d = 0.0108
    L = lambda p, a, b, c_, e, col: G.slab(p, F, a, b, c_, e, d - 0.0001 if p is blue else d, d + 0.0002 if p is blue else d + 0.0004, col)
    x0, y0 = u - w / 2, v - h / 2
    # the station's bar along the top: its name, the page, the time
    L(blue, x0 + 0.004, x0 + w - 0.004, y0 + h - 0.022, y0 + h - 0.004, srgb(0x2050a0))
    n = q['engine']
    G.letter(white, f'AMS  OS{n}   ' + ('No. 1 ENGINE  PORT' if q['page'] == 'engine' else 'ALARM LIST'), 0.0085, F.at(x0 + 0.010, y0 + h - 0.017, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
    G.letter(white, '09 DEC  11:42', 0.0080, F.at(x0 + w - 0.085, y0 + h - 0.017, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
    if q['page'] == 'engine':
        # a V12 from above: two banks of six cylinders, each a bar as long as its exhaust temperature, the turbochargers at the
        # after end, the mean and the deviation
        cx, cy = x0 + 0.20, y0 + 0.135
        L(white, cx - 0.12, cx + 0.12, cy - 0.075, cy - 0.073, srgb(0xffffff))
        L(white, cx - 0.12, cx + 0.12, cy + 0.073, cy + 0.075, srgb(0xffffff))
        L(white, cx - 0.12, cx - 0.118, cy - 0.075, cy + 0.075, srgb(0xffffff))
        L(white, cx + 0.118, cx + 0.12, cy - 0.075, cy + 0.075, srgb(0xffffff))
        temps = [372, 368, 381, 375, 366, 379, 370, 374, 369, 385, 371, 377]
        for j, t in enumerate(temps):
            bank, cyl = j // 6, j % 6
            bx = cx - 0.10 + cyl * 0.037
            by = cy + (0.012 if bank == 0 else -0.012)
            length = (t - 300) / 100 * 0.055
            L(green, bx, bx + 0.020, by, by + (length if bank == 0 else -length), srgb(0x3cf058))
            G.letter(white, f'{t}', 0.0055, F.at(bx, by + (0.060 if bank == 0 else -0.068), d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
        for s_ in (-1, 1):
            G.stud(white, F, cx - 0.145, cy + s_ * 0.035, d, d + 0.0004, 0.016, srgb(0xffffff), 20)
            G.stud(blue, F, cx - 0.145, cy + s_ * 0.035, d + 0.0003, d + 0.0005, 0.013, srgb(0x2050a0), 20)
        # the values down the right: each a figure and a short bar
        rows = (('LO PRESS', '4.5 bar'), ('LO TEMP', '63 C'), ('JW OUT', '80 C'), ('CHARGE AIR', '2.6 bar'), ('FO PRESS', '7.4 bar'), ('START AIR', '28 bar'), ('LOAD', '84 %'))
        for j, (name, val) in enumerate(rows):
            yy = y0 + h - 0.045 - j * 0.032
            G.letter(white, name, 0.0068, F.at(x0 + 0.375, yy, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
            G.letter(green, val, 0.0068, F.at(x0 + 0.455, yy, d + 0.0006), F.right, F.up, srgb(0x3cf058), centre=False)
            L(blue, x0 + 0.375, x0 + 0.505, yy - 0.010, yy - 0.006, srgb(0x2050a0))
            G.slab(green, F, x0 + 0.375, x0 + 0.375 + 0.13 * (0.55 + 0.05 * (j % 4)), yy - 0.010, yy - 0.006, d + 0.0002, d + 0.0006, srgb(0x3cf058))
    else:
        rows = (('11:38:02', 'ME2  CHARGE AIR TEMP HIGH  62 C', 'amber', 'ACK'), ('11:21:47', 'SEPARATOR 2  FAULT', 'amber', 'ACK'),
                ('10:54:10', 'BILGE WELL ER AFT  HIGH', 'red', 'RTN'), ('10:12:33', 'DG3  START FAILURE', 'red', 'ACK'),
                ('09:40:05', 'SW STRAINER 1  DIFF PRESS', 'amber', 'RTN'), ('08:15:51', 'CONTROL AIR  LOW', 'amber', 'RTN'),
                ('07:02:19', 'ME1  LO FILTER DIFF PRESS', 'amber', 'RTN'))
        G.letter(white, 'TIME      TEXT                                  STATE', 0.0068, F.at(x0 + 0.012, y0 + h - 0.040, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
        for j, (tm, text, col, st) in enumerate(rows):
            yy = y0 + h - 0.065 - j * 0.028
            p = amber if col == 'amber' else red
            L(p, x0 + 0.006, x0 + 0.012, yy - 0.001, yy + 0.008, srgb(0xffb020) if col == 'amber' else srgb(0xff2412))
            G.letter(white, tm, 0.0068, F.at(x0 + 0.018, yy, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
            G.letter(p, text, 0.0068, F.at(x0 + 0.090, yy, d + 0.0006), F.right, F.up, srgb(0xffb020), centre=False)
            G.letter(white, st, 0.0068, F.at(x0 + w - 0.045, yy, d + 0.0006), F.right, F.up, srgb(0xffffff), centre=False)
    # the soft keys along the foot
    for j in range(8):
        L(blue, x0 + 0.006 + j * 0.064, x0 + 0.064 + j * 0.064, y0 + 0.004, y0 + 0.018, srgb(0x2050a0))


def exhaust_meter(F, u, v, q, dark, face, paint, glass, plate, steel):
    """The 1975 exhaust gas temperature meter: one dial, and a rotary switch beside it that puts any cylinder's or
    turbocharger's thermocouple on it."""
    needle = part(f"Engine control console, {q['id']} needle", 'Plastic', fine=True)
    G.dial(F, u, v + 0.03, 0.038, q['id'], dark, face, paint, glass, needle, bar=370.0, scale=dict(full=600.0, red=450.0, sweep=270.0, major=100, unit='degC'))
    G.stud(steel, F, u, v - 0.050, 0.0, 0.005, 0.018, CHROME, 20)
    knob = part('Engine control console, exhaust selectors', 'Plastic', smooth=True, angle=40, fine=True)
    knob.tube(F.at(u, v - 0.050, 0.005), F.at(u, v - 0.050, 0.019), 0.013, 0.011, colour=BLACK, sides=18)
    G.slab(knob, F, u - 0.0025, u + 0.0025, v - 0.062, v - 0.038, 0.019, 0.025, BLACK)
    for j, word in enumerate(('A1', 'A3', 'A5', 'B2', 'B4', 'B6', 'TC')):
        a = radians(-90 + 30 * j)
        G.words(paint, F, word, 0.0042, u + 0.030 * sin(a), v - 0.050 + 0.030 * cos(a) - 0.002, 0.0010, WHITE)
    G.legend(plate, paint, F, ('EXHAUST',), u, v - 0.092, 0.0055)


def round_meter(F, u, v, q, dark, face, paint, glass, plate):
    """A pitch indicator (zero at the top, ahead clockwise) or a shaft revolution indicator."""
    r = q['r']
    case_ = dark
    G.stud(case_, F, u, v, 0.0, 0.010, r + 0.007, BLACK, 40)
    case_.ring(F.at(u, v, 0.0125), F.out, r + 0.0035, 0.0040, CHROME)
    G.stud(face, F, u, v, 0.0105, 0.0115, r, WHITE, 40)
    d = 0.0119
    if q['kind'] == 'pitch':
        for j in range(-10, 11):
            a = radians(j * 12)
            r0 = r * (0.74 if j % 5 == 0 else 0.84)
            col = GREEN_B if j > 0 else (RED if j < 0 else BLACK)
            for rr in (0,):
                (xa, ya), (xb, yb) = (u + r0 * sin(a), v + r0 * cos(a)), (u + r * 0.95 * sin(a), v + r * 0.95 * cos(a))
                px, py = cos(a) * 0.0009, -sin(a) * 0.0009
                G.patch(dark, F, [(xa - px, ya - py), (xa + px, ya + py), (xb + px, yb + py), (xb - px, yb - py)], d, col)
        G.words(face, F, 'AHEAD', r * 0.15, u + r * 0.45, v - r * 0.55, d, GREEN_B)
        G.words(face, F, 'ASTERN', r * 0.15, u - r * 0.45, v - r * 0.55, d, RED)
        mover, rest = q['id'], 0.0
    else:
        for j in range(0, 13):
            a = radians(-135 + j * 22.5)
            r0 = r * (0.74 if j % 4 == 0 else 0.84)
            (xa, ya), (xb, yb) = (u + r0 * sin(a), v + r0 * cos(a)), (u + r * 0.95 * sin(a), v + r * 0.95 * cos(a))
            px, py = cos(a) * 0.0009, -sin(a) * 0.0009
            G.patch(dark, F, [(xa - px, ya - py), (xa + px, ya + py), (xb + px, yb + py), (xb - px, yb - py)], d, BLACK)
            if j % 4 == 0:
                G.words(face, F, str(j * 25), r * 0.16, u + r * 0.55 * sin(a), v + r * 0.55 * cos(a) - r * 0.08, d, BLACK)
        G.words(face, F, 'rpm', r * 0.14, u, v - r * 0.5, d, BLACK)
        mover, rest = q['id'], -135.0
    needle = part(f"Engine control console, {q['id']} needle", 'Plastic', mover=mover, fine=True)
    a = radians(rest)
    tx, ty = u + r * 0.82 * sin(a), v + r * 0.82 * cos(a)
    bx, by = u - r * 0.2 * sin(a), v - r * 0.2 * cos(a)
    px, py = cos(a) * r * 0.035, -sin(a) * r * 0.035
    G.patch(needle, F, [(bx - px, by - py), (bx + px, by + py), (tx + px * 0.2, ty + py * 0.2), (tx - px * 0.2, ty - py * 0.2)], 0.0142, BLACK)
    G.stud(needle, F, u, v, 0.0125, 0.0155, r * 0.10, BLACK, 16)
    G.stud(glass, F, u, v, 0.0165, 0.0172, r + 0.001, srgb(0xdfe8ea), 40)
    G.legend(plate, paint, F, (q['legend'],), u, v - r - 0.016, 0.0058)


TELEGRAPH = [('FULL', 4), ('HALF', 3), ('SLOW', 2), ('DEAD SLOW', 1), ('STOP', 0), ('DEAD SLOW', -1), ('SLOW', -2), ('HALF', -3), ('FULL', -4)]


def telegraph(F, u, v, q, dark, face, paint, glass, plate, steel):
    """An engine telegraph receiver: a brass-rimmed dial in nine sectors, AHEAD to the right of STOP and ASTERN to the left,
    the bridge's order on the red pointer and the answer, the pitch lever's place, on the black."""
    r = q['r']
    G.stud(dark, F, u, v, 0.0, 0.012, r + 0.012, BLACK, 48)
    dark.ring(F.at(u, v, 0.0145), F.out, r + 0.006, 0.0055, srgb(0xc2a15a))
    G.stud(face, F, u, v, 0.012, 0.013, r, WHITE, 48)
    d = 0.0133
    for word, k in TELEGRAPH:
        a0, a1 = radians(k * 30 - 15), radians(k * 30 + 15)
        a = radians(k * 30)
        col = GREEN_B if k > 0 else (RED if k < 0 else BLACK)
        for aa in (a0, a1):                                                 # the sector's borders
            (xa, ya), (xb, yb) = (u + r * 0.30 * sin(aa), v + r * 0.30 * cos(aa)), (u + r * 0.97 * sin(aa), v + r * 0.97 * cos(aa))
            px, py = cos(aa) * 0.0007, -sin(aa) * 0.0007
            G.patch(dark, F, [(xa - px, ya - py), (xa + px, ya + py), (xb + px, yb + py), (xb - px, yb - py)], d, BLACK)
        # the word upright in its sector, as small as the sector's breadth there asks
        word = word.replace('DEAD SLOW', 'D. SLOW')
        say(paint, F, word, r * 0.085, u + r * 0.70 * sin(a), v + r * 0.70 * cos(a) - r * 0.04, d + 0.0002, col, r * 0.36, 'a telegraph sector', least=0.003)
    G.words(paint, F, 'AHEAD', r * 0.10, u + r * 0.55, v - r * 0.80, d + 0.0002, GREEN_B)
    G.words(paint, F, 'ASTERN', r * 0.10, u - r * 0.55, v - r * 0.80, d + 0.0002, RED)
    for colour, mover, length, dd in ((RED, f"ecr-order-ptr-{q['shaft']}", 0.90, 0.0150), (BLACK, f"ecr-answer-{q['shaft']}", 0.70, 0.0158)):
        ptr = part(f"Engine control console, telegraph {q['shaft']} {'order' if colour == RED else 'answer'} pointer", 'Plastic', mover=mover, fine=True)
        px = r * 0.03
        G.patch(ptr, F, [(u - px, v - r * 0.12), (u + px, v - r * 0.12), (u + px * 0.4, v + r * length), (u - px * 0.4, v + r * length)], dd, colour)
        G.stud(ptr, F, u, v, dd - 0.0005, dd + 0.0006, r * 0.07, colour, 16)
    G.stud(glass, F, u, v, 0.0170, 0.0177, r + 0.002, srgb(0xdfe8ea), 48)
    G.legend(plate, paint, F, ('TELEGRAPH  ' + q['legend'],), u, v - r - 0.022, 0.0058)


def mimic_line(F, u, v, q, paint, plate):
    """A pipe of the pump mimic: a line in the system's colour with its service band, and its name."""
    col, band = SYS[q['system']], SYS_BAND[q['system']]
    line = part('Engine control console, mimic lines', 'Marking', fine=True)
    G.slab(line, F, u, u + q['length'], v - 0.004, v + 0.004, 0.0030, 0.0036, col)
    for j in range(4):
        b0 = u + 0.11 + j * 0.20
        G.slab(line, F, b0, b0 + 0.012, v - 0.004, v + 0.004, 0.0036, 0.0038, band)
    G.slab(line, F, u + q['length'] - 0.012, u + q['length'], v - 0.004, v + 0.035, 0.0030, 0.0036, col)       # up to its gauge
    G.words(paint, F, q['legend'], 0.0058, u + 0.075, v + 0.012, 0.0010, WHITE)


def pump_symbol(F, u, v, q, dark, paint):
    """A pump on the mimic: a circle with the triangle of its delivery, its running lamp in the middle, its tag under."""
    r = 0.020
    G.stud(dark, F, u, v, 0.003, 0.0080, r + 0.003, WHITE, 28)
    G.stud(dark, F, u, v, 0.0080, 0.0085, r, SYS[q['system']], 28)
    look, lit, dim = LIT['green']
    lens = part('Engine control console, lamp windows', 'Lens', fine=True)
    G.stud(lens, F, u, v, 0.0085, 0.0100, r * 0.55, srgb(dim), 20)
    glow = part(f"Engine control console, {q['id']} mimic lamp", look, mover=f"{q['id']}-lamp", fine=True)
    G.stud(glow, F, u, v, 0.0101, 0.0106, r * 0.50, srgb(lit), 20)
    test = part('Engine control console, lamp test, green', look, mover='ecr-lamp-test', fine=True)
    G.stud(test, F, u, v, 0.0107, 0.0111, r * 0.50, srgb(lit), 20)
    G.patch(dark, F, [(u + r * 0.5, v + r * 0.86), (u + r * 1.35, v + r * 0.86), (u + r * 1.35, v + r * 0.3)], 0.0081, WHITE)
    G.words(paint, F, q['tag'], 0.0055, u, v - r - 0.011, 0.0010, WHITE)


def pitch_lever(F, u, v, q, dark, steel, plate, paint):
    """The pitch lever of one shaft in its gate: ten notches ahead, ten astern, a detent at zero; its black grip on a
    stainless arm out of a rubber gaiter. It swings fore and aft about an axis across the console."""
    G.slab(steel, F, u - 0.040, u + 0.040, v - 0.105, v + 0.105, 0.0, 0.003, CHROME)
    G.slab(dark, F, u - 0.007, u + 0.007, v - 0.090, v + 0.090, 0.003, 0.0045, BLACK)
    for j in range(-10, 11):
        vv = v + j * 0.0082
        w = 0.016 if j % 5 == 0 else 0.009
        G.slab(dark, F, u + 0.010, u + 0.010 + w, vv - 0.0006, vv + 0.0006, 0.0030, 0.0034, GREEN_B if j > 0 else (RED if j < 0 else BLACK))
        if j % 5 == 0:
            G.words(paint, F, str(abs(j)), 0.0050, u - 0.022, vv - 0.0025, 0.0032, BLACK)
    G.legend(plate, paint, F, ('AHEAD',), u, v + 0.122, 0.0060)
    G.legend(plate, paint, F, ('ASTERN',), u, v - 0.122, 0.0060)
    lever = part(f"Engine control console, {q['id']}", 'Plastic', smooth=True, angle=40, mover=q['id'], fine=True)
    lever.tube(F.at(u, v, 0.004), F.at(u, v, 0.032), 0.018, 0.009, colour=BLACK, sides=18)
    lever.tube(F.at(u, v, 0.028), F.at(u, v, 0.170), 0.0070, colour=CHROME, sides=12)
    lever.tube(F.at(u, v, 0.160), F.at(u, v, 0.215), 0.019, 0.016, colour=BLACK, sides=20)
    lever.ball(F.at(u, v, 0.215), 0.016, BLACK)
    say(paint, F, f"PITCH {q['engine']}", 0.0075, u + 0.075, v - 0.004, 0.0010, BLACK, 0.06, 'the pitch lever\'s name')


def keyboard(F, u, v, q, dark, paint):
    kb = part('Engine control console, keyboards', 'Plastic', smooth=True, angle=30, fine=True)
    w, h = q['w'], q['h']
    G.slab(kb, F, u - w / 2, u + w / 2 - 0.10, v - h / 2, v + h / 2, 0.0, 0.016, srgb(0x23272a))
    keys = part('Engine control console, keys', 'Plastic', fine=True)
    for row in range(5):
        for col in range(14):
            ku = u - w / 2 + 0.012 + col * 0.0235
            kv = v - h / 2 + 0.014 + row * 0.024
            G.slab(keys, F, ku, ku + 0.019, kv, kv + 0.019, 0.016, 0.022, srgb(0x3a4044))
    G.slab(keys, F, u - w / 2 + 0.06, u - w / 2 + 0.22, v - h / 2 + 0.002, v - h / 2 + 0.012, 0.016, 0.022, srgb(0x3a4044))
    # the tracker ball, in its own housing to the right
    G.slab(kb, F, u + w / 2 - 0.09, u + w / 2, v - h / 2 + 0.02, v + h / 2 - 0.02, 0.0, 0.018, srgb(0x23272a))
    ball = part('Engine control console, tracker balls', 'Plastic', smooth=True, angle=50, fine=True)
    ball.ball(F.at(u + w / 2 - 0.045, v + 0.01, 0.018), 0.020, srgb(0x2f6fb7))
    for s_ in (-1, 1):
        G.slab(keys, F, u + w / 2 - 0.045 + s_ * 0.024 - 0.016, u + w / 2 - 0.045 + s_ * 0.024 + 0.016, v - h / 2 + 0.028, v - h / 2 + 0.048, 0.018, 0.022, srgb(0x3a4044))


def phone(F, u, v, q, dark, steel, paint, plate):
    """A telephone on the desk: the automatic set or the sound-powered one, with its handset in its cradle on a coiled cord."""
    body = part('Engine control console, telephones', 'Plastic', smooth=True, angle=35, fine=True)
    sound = q['kind2'] == 'sound'
    col = srgb(0x2a2f33) if sound else srgb(0xd8d2c2)
    G.slab(body, F, u - 0.07, u + 0.07, v - 0.06, v + 0.06, 0.0, 0.055, col)
    if sound:
        # the crank, at its right side, and the selector of the stations it rings
        crank = part('Engine control console, sound-powered telephone crank', 'Stainless', smooth=True, angle=40, fine=True)
        G.slab(crank, F, u + 0.070, u + 0.078, v - 0.006, v + 0.006, 0.026, 0.034, CHROME)
        G.slab(crank, F, u + 0.078, u + 0.086, v - 0.006, v + 0.040, 0.026, 0.034, CHROME)
        G.stud(crank, F, u + 0.082, v + 0.040, 0.034, 0.055, 0.005, BLACK, 10)
        for j, word in enumerate(('BRIDGE', 'STEERING')):
            G.words(paint, F, word, 0.0045, u - 0.03 + j * 0.06, v - 0.045, 0.0551, WHITE)
    else:
        for j in range(12):
            G.stud(body, F, u - 0.025 + (j % 3) * 0.025, v - 0.045 + (j // 3) * 0.018, 0.055, 0.059, 0.006, srgb(0x5d6a72), 12)
    hs = part(f"Engine control console, {q['id']} handset", 'Plastic', smooth=True, angle=35, mover=f"{q['id']}-handset", fine=True)
    G.slab(hs, F, u + 0.030, u + 0.060, v - 0.055, v + 0.055, 0.055, 0.075, col)
    G.slab(hs, F, u + 0.024, u + 0.066, v + 0.040, v + 0.062, 0.050, 0.080, col)
    G.slab(hs, F, u + 0.024, u + 0.066, v - 0.062, v - 0.040, 0.050, 0.080, col)
    G.legend(plate, paint, F, q['legend'], u, v + 0.075, 0.0056)



# =====================================================================================================================
# Round the walls
# =====================================================================================================================
def ams_cabinet():
    x0, x1, a0, a1, h0, h1 = E.AMS_CABINET['box']
    with component(E.AMS_CABINET['tag']):
        case = part('AMS cabinet', 'Console paint')
        gear = part('AMS cabinet, controllers', 'Plastic', fine=True)
        leds = part('AMS cabinet, lamps', 'Signal green', fine=True)
        paint = part('AMS cabinet, lettering', 'Marking', fine=True)
        t = 0.015
        box(case, x0, x1, a0 - 0.001, a0 + t, h0, h1, GREY)                    # its back, against the bulkhead
        box(case, x0, x0 + t, a0 + t, a1 - 0.02, h0, h1, GREY)
        box(case, x1 - t, x1, a0 + t, a1 - 0.02, h0, h1, GREY)
        box(case, x0 + t, x1 - t, a0 + t, a1 - 0.02, h1 - t, h1, GREY)
        box(case, x0 + t, x1 - t, a0 + t, a1 - 0.02, h0, h0 + 0.10, PLINTH)
        # behind the glazed door: three racks of controllers (I/O modules with lamps), a network switch, the battery and its charger
        for k, hh in enumerate((1.45, 1.05, 0.65)):
            box(gear, x0 + 0.06, x1 - 0.06, a0 + t, a0 + 0.20, hh, hh + 0.30, srgb(0x5d6a72))
            for j in range(12):
                mx = x0 + 0.08 + j * 0.052
                box(gear, mx, mx + 0.044, a0 + 0.20, a0 + 0.24, hh + 0.02, hh + 0.28, srgb(0x2a2f33))
                box(leds, mx + 0.012, mx + 0.022, a0 + 0.2395, a0 + 0.2420, hh + 0.24, hh + 0.25, srgb(0x7dff9b), soft=False)
            G.letter(paint, f'CP{k + 1}  I/O', 0.012, Q(x0 + 0.07, a0 + 0.2405, hh + 0.005), (1, 0, 0), (0, 1, 0), WHITE, centre=False)
        box(gear, x0 + 0.06, x1 - 0.06, a0 + t, a0 + 0.40, 0.12, 0.50, srgb(0x2a2f33))       # UPS and batteries
        G.letter(paint, 'UPS  24 V DC  30 MIN', 0.016, Q((x0 + x1) / 2, a0 + 0.4005, 0.42), (1, 0, 0), (0, 1, 0), WHITE)
        G.letter(paint, 'AMS', 0.045, Q((x0 + x1) / 2, a0 + t + 0.0005, 1.85), (1, 0, 0), (0, 1, 0), BLACK)
    with component(E.AMS_CABINET['tag']):
        door = part('AMS cabinet, door', 'Console paint', mover='ecr-ams-door')
        pane = part('AMS cabinet, door glass', 'Smoked plastic', mover='ecr-ams-door')
        fit = part('AMS cabinet, door fittings', 'Plastic', smooth=True, angle=40, mover='ecr-ams-door', fine=True)
        mark = part('AMS cabinet, door lettering', 'Marking', mover='ecr-ams-door', fine=True)
        f = a1 - 0.02
        box(door, x0 + 0.002, x1 - 0.002, f, f + 0.018, h0 + 0.10, h0 + 0.16, GREY)
        box(door, x0 + 0.002, x1 - 0.002, f, f + 0.018, h1 - 0.06, h1 - 0.002, GREY)
        box(door, x0 + 0.002, x0 + 0.06, f, f + 0.018, h0 + 0.16, h1 - 0.06, GREY)
        box(door, x1 - 0.06, x1 - 0.002, f, f + 0.018, h0 + 0.16, h1 - 0.06, GREY)
        box(pane, x0 + 0.055, x1 - 0.055, f + 0.006, f + 0.012, h0 + 0.155, h1 - 0.055, srgb(0x40484c), soft=False)
        tube(fit, (x1 - 0.035, f + 0.018, 1.0), (x1 - 0.035, f + 0.035, 1.0), 0.012, BLACK, 12)
        G.letter(mark, 'ALARM AND MONITORING SYSTEM', 0.020, Q((x0 + x1) / 2, f + 0.0185, h1 - 0.045), (1, 0, 0), (0, 1, 0), BLACK)
    G_DOORS.append(dict(id='ecr-ams-door', name='AMS cabinet, door', hinge=x0 + 0.002, side='r', at=(x1 - 0.035, f + 0.03, 1.0), fitting=E.AMS_CABINET['tag'],
                        pivot=(x0 + 0.002, f + 0.009), axis_sign=-1.0))


def electrical_mimic():
    """The mimic of the electrical plant on the after bulkhead: the 690 V bars of the main switchboard next door, A red and
    B blue with the tie between, each generator's place on them with its kilowatt meter and two breaker lamps, the feeders."""
    x0, x1, a0, a1, h0, h1 = E.MIMIC['box']
    plate = part('Electrical mimic, legend plates', 'Plastic', fine=True)
    paint = part('Electrical mimic, lettering', 'Marking', fine=True)
    dark = part('Electrical mimic, dark fittings', 'Plastic', smooth=True, angle=40, fine=True)
    face = part('Electrical mimic, dial faces', 'Plastic', smooth=True, angle=40, fine=True)
    glass = part('Electrical mimic, dial glasses', 'Dial glass', smooth=True, angle=50, fine=True)
    lens = part('Electrical mimic, lamp windows', 'Lens', fine=True)
    with component(E.MIMIC['tag']):
        case = part('Electrical mimic', 'Console paint')
        box(case, x0, x1, a0 - 0.001, a1, h0, h1, GREY)
        F = Face((x0, a1, h0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))
        W, H = x1 - x0, h1 - h0
        G.slab(case, F, 0.02, W - 0.02, 0.02, H - 0.02, -0.001, 0.002, FIELD)
        say(paint, F, 'MAIN SWITCHBOARD  690 V  60 Hz  IT', 0.022, W / 2, H - 0.06, 0.0030, WHITE, W - 0.2, 'the mimic\'s title')
        bus_v = H * 0.55
        col = {'A': srgb(0xc2412f), 'B': srgb(0x2f6fb7)}
        G.slab(paint, F, 0.08, E.MIMIC_TIE - 0.06, bus_v - 0.006, bus_v + 0.006, 0.0022, 0.0030, col['A'])
        G.slab(paint, F, E.MIMIC_TIE + 0.06, W - 0.08, bus_v - 0.006, bus_v + 0.006, 0.0022, 0.0030, col['B'])
        G.words(paint, F, 'BUS A', 0.012, 0.15, bus_v + 0.015, 0.0030, WHITE)
        G.words(paint, F, 'BUS B', 0.012, W - 0.15, bus_v + 0.015, 0.0030, WHITE)
        # the bus tie: a breaker square between, closed
        G.slab(dark, F, E.MIMIC_TIE - 0.06, E.MIMIC_TIE + 0.06, bus_v - 0.012, bus_v + 0.012, 0.002, 0.008, srgb(0x1c2022))
        G.words(paint, F, 'BUS TIE', 0.010, E.MIMIC_TIE, bus_v - 0.035, 0.0030, WHITE)
        for s in E.MIMIC_SOURCES:
            u = s['u']
            c = col[s['bus']]
            G.slab(paint, F, u - 0.004, u + 0.004, bus_v + 0.006, bus_v + 0.20, 0.0022, 0.0030, c)
            # the generator: a circle with its name, the kilowatt meter over it
            G.stud(dark, F, u, bus_v + 0.23, 0.002, 0.006, 0.030, c, 28)
            G.stud(dark, F, u, bus_v + 0.23, 0.006, 0.0065, 0.024, FIELD, 28)
            G.words(paint, F, s['legend'], 0.010, u, bus_v + 0.225, 0.0068, WHITE)
            needle = part(f"Electrical mimic, {s['id']} kW needle", 'Plastic', mover=f"ecr-kw-{s['id'].lower()}", fine=True)
            G.dial(F, u, bus_v + 0.36, 0.052, f"kw-{s['id']}", dark, face, paint, glass, needle,
                   scale=dict(full=float(s['kw'] * 1.25 // 50 * 50), red=float(s['kw']), sweep=270.0, major=100 if s['kw'] < 500 else 200, unit='kW'))
            # its breaker: a red lamp closed, a green lamp open, and the push buttons under
            for j, (word, colr, mv, when) in enumerate((('CLOSED', 'red', f"ecr-acb-{s['id'].lower()}-closed", 'on'), ('OPEN', 'green', f"ecr-acb-{s['id'].lower()}-open", 'off'))):
                lamp_window_wall(F, u + (j - 0.5) * 0.070, bus_v + 0.10, word, colr, mv, dark, lens, paint)
            G.legend(plate, paint, F, (f"{s['legend']}  ACB",), u, bus_v - 0.05, 0.0070)
        for fd in E.MIMIC_FEEDERS:
            u = fd['u']
            G.slab(paint, F, u - 0.004, u + 0.004, bus_v - 0.20, bus_v - 0.006, 0.0022, 0.0030, col[fd['bus']])
            G.patch(paint, F, [(u - 0.018, bus_v - 0.20), (u + 0.018, bus_v - 0.20), (u, bus_v - 0.23)], 0.0031, col[fd['bus']])
            G.words(paint, F, fd['legend'], 0.009, u, bus_v - 0.26, 0.0030, WHITE)
        # the power management system's lamps along the foot
        for j, (word, colr) in enumerate((('PMS AUTO', 'green'), ('STANDBY DG READY', 'green'), ('HEAVY CONSUMER', 'amber'), ('PREF TRIP', 'red'), ('SHORE CONN', 'white'))):
            lamp_window_wall(F, 0.30 + j * 0.55, 0.07, word, colr, 'ecr-pms-auto' if j == 0 else None, dark, lens, paint, w=0.10)


def lamp_window_wall(F, u, v, word, colour, mover, dark, lens, paint, w=0.058, h=0.024):
    look, lit, dim = LIT[colour]
    G.slab(dark, F, u - w / 2 - 0.003, u + w / 2 + 0.003, v - h / 2 - 0.003, v + h / 2 + 0.003, 0.002, 0.008, BLACK)
    G.slab(lens, F, u - w / 2, u + w / 2, v - h / 2, v + h / 2, 0.008, 0.0105, srgb(dim))
    if mover:
        glow = part(f'Electrical mimic, {mover} lamp', look, mover=mover, fine=True)
        G.slab(glow, F, u - w / 2 + 0.001, u + w / 2 - 0.001, v - h / 2 + 0.001, v + h / 2 - 0.001, 0.0107, 0.0112, srgb(lit))
    say(paint, F, word, 0.0058, u, v - 0.003, 0.0118, BLACK, w - 0.004, 'a lamp window of the electrical mimic')


def furniture():
    # ---- the plan chest under the mimic
    x0, x1, a0, a1, h0, h1 = E.PLAN_CHEST['box']
    with component(E.PLAN_CHEST['tag']):
        case = part('Engine control room, cabinets', 'Console paint')
        fit = part('Engine control room, cabinet handles', 'Stainless', smooth=True, angle=40)
        box(case, x0, x1, a0 - 0.001, a1, h0, h1, GREY)
        for k in range(4):
            hh = 0.08 + k * 0.17
            box(case, x0 + 0.02, x1 - 0.02, a1, a1 + 0.012, hh, hh + 0.15, tint(GREY, 1.04))
            tube(fit, ((x0 + x1) / 2 - 0.10, a1 + 0.012, hh + 0.12), ((x0 + x1) / 2 + 0.10, a1 + 0.012, hh + 0.12), 0.006, CHROME, 8)
    # ---- the log desk, with the maintenance workstation and the engine room log book
    x0, x1, a0, a1, h0, h1 = E.LOG_DESK['box']
    with component(E.LOG_DESK['tag']):
        wood = part('Engine control room, desk top', 'Laminate')
        case = part('Engine control room, cabinets', 'Console paint')
        box(wood, x0, x1, a0 - 0.001, a1, h1 - 0.03, h1, srgb(0xc9c2b2))
        box(case, x0 + 0.02, x0 + 0.04, a0, a1 - 0.03, 0.0, h1 - 0.03, GREY)               # its port leg panel
        box(case, x1 - 0.45, x1 - 0.02, a0, a1 - 0.03, 0.0, h1 - 0.03, GREY)               # the pedestal of drawers
        box(case, x0 + 0.04, x1 - 0.45, a0, a0 + 0.02, 0.30, h1 - 0.03, GREY)              # modesty panel
        mon = part('Engine control room, workstation', 'Plastic', smooth=True, angle=30, fine=True)
        mx = (x0 + x1) / 2 - 0.10
        box(mon, mx - 0.12, mx + 0.12, a0 + 0.10, a0 + 0.30, h1, h1 + 0.012, srgb(0x23272a))
        box(mon, mx - 0.02, mx + 0.02, a0 + 0.14, a0 + 0.17, h1 + 0.012, h1 + 0.20, srgb(0x23272a))
        box(mon, mx - 0.28, mx + 0.28, a0 + 0.17, a0 + 0.20, h1 + 0.10, h1 + 0.44, srgb(0x1a1d20))
        F = Face((mx - 0.26, a0 + 0.20, h1 + 0.12), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))
        scr = part('Engine control room, workstation screen', 'Lit white', fine=True)
        G.slab(scr, F, 0.0, 0.52, 0.0, 0.30, -0.001, 0.0005, srgb(0xe8eef4))
        blue = part('Engine control console, screen pictures, blue', 'Lit blue', fine=True)
        G.slab(blue, F, 0.0, 0.52, 0.27, 0.30, 0.0005, 0.0009, srgb(0x2050a0))
        paint = part('Engine control room, lettering', 'Marking', fine=True)
        G.letter(paint, 'MAINTENANCE   JOBS DUE THIS WEEK', 0.010, F.at(0.01, 0.278, 0.0010), F.right, F.up, WHITE, centre=False)
        for j, text in enumerate(('ME1  LO FILTER CHANGE        500 h', 'DG2  VALVE CLEARANCES     2000 h', 'SW-P1  MECHANICAL SEAL       YEAR',
                                  'AC1  SERVICE                 1000 h', 'ME2  TC WATER WASH          150 h', 'OWS  15 PPM ALARM TEST       MONTH')):
            G.letter(paint, text, 0.0085, F.at(0.02, 0.235 - j * 0.035, 0.0010), F.right, F.up, BLACK, centre=False)
        box(mon, mx - 0.22, mx + 0.22, a1 - 0.30, a1 - 0.14, h1, h1 + 0.018, srgb(0x23272a))
        book = part('Engine control room, log book', 'Cloth')
        box(book, x0 + 0.08, x0 + 0.40, a1 - 0.34, a1 - 0.08, h1, h1 + 0.025, srgb(0x6b2a22))
        pages = part('Engine control room, log book pages', 'Plastic', fine=True)
        box(pages, x0 + 0.085, x0 + 0.395, a1 - 0.335, a1 - 0.085, h1 + 0.025, h1 + 0.027, srgb(0xf1ece0), soft=False)
        for j in range(10):
            box(paint, x0 + 0.10, x0 + 0.38, a1 - 0.31 + j * 0.022, a1 - 0.309 + j * 0.022, h1 + 0.027, h1 + 0.0275, srgb(0x6f87a0), soft=False)
    with component(E.LOG_DESK['tag']):
        dr = part('Engine control room, log desk drawer', 'Console paint', mover='ecr-desk-drawer')
        fit = part('Engine control room, log desk drawer handle', 'Stainless', smooth=True, angle=40, mover='ecr-desk-drawer')
        for k in range(3):
            hh = 0.05 + k * 0.215
            box(dr if k == 2 else part('Engine control room, cabinets', 'Console paint'), x1 - 0.445, x1 - 0.025, a1 - 0.03, a1 - 0.012, hh, hh + 0.20, tint(GREY, 1.04))
            tube(fit if k == 2 else part('Engine control room, cabinet handles', 'Stainless', smooth=True, angle=40), (x1 - 0.30, a1 - 0.012, hh + 0.16), (x1 - 0.17, a1 - 0.012, hh + 0.16), 0.006, CHROME, 8)
    # ---- the filing cabinet: four drawers, each opens to a tap
    x0, x1, a0, a1, h0, h1 = E.FILING['box']
    with component(E.FILING['tag']):
        case = part('Engine control room, cabinets', 'Console paint')
        box(case, x0, x1, a0 - 0.001, a1 - 0.015, h0, h1, GREY)
        for k in range(E.FILING['drawers']):
            mv = f'ecr-file-{k + 1}'
            dr = part(f'Engine control room, filing drawer {k + 1}', 'Console paint', mover=mv)
            fit = part(f'Engine control room, filing drawer {k + 1} handle', 'Stainless', smooth=True, angle=40, mover=mv)
            paint = part(f'Engine control room, filing drawer {k + 1} label', 'Marking', mover=mv, fine=True)
            hh = 0.03 + k * 0.32
            box(dr, x0 + 0.01, x1 - 0.01, a1 - 0.016, a1, hh, hh + 0.30, tint(GREY, 1.05))
            box(dr, x0 + 0.03, x1 - 0.03, a1 - 0.50, a1 - 0.016, hh + 0.02, hh + 0.26, tint(GREY, 0.95))
            tube(fit, ((x0 + x1) / 2 - 0.08, a1, hh + 0.24), ((x0 + x1) / 2 + 0.08, a1, hh + 0.24), 0.007, CHROME, 8)
            label = ('MANUALS', 'CERTIFICATES', 'DRAWINGS', 'SPARES LISTS')[k]
            box(paint, (x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, a1, a1 + 0.0012, hh + 0.17, hh + 0.20, WHITE, soft=False)
            G.letter(paint, label, 0.010, Q((x0 + x1) / 2, a1 + 0.0016, hh + 0.180), (1, 0, 0), (0, 1, 0), BLACK)
            FILES.append(dict(id=mv, name=f'Filing cabinet, drawer {k + 1} ({label.lower()})', at=((x0 + x1) / 2, a1 + 0.02, hh + 0.2)))
    # ---- the settee and the chart over it
    x0, x1, a0, a1, h0, h1 = E.SETTEE['box']
    with component(E.SETTEE['tag']):
        frame = part('Engine control room, settee frame', 'Console paint')
        cush = part('Engine control room, settee cushions', 'Upholstery', smooth=True, angle=40)
        seat = E.SETTEE['seat']
        box(frame, x0, x1, a0, a1, 0.0, seat - 0.10, PLINTH)
        for a, b in ((a0, a0 + 0.06), (a1 - 0.06, a1)):
            box(frame, x0, x1, a, b, 0.0, 0.62, PLINTH)
        for j in range(2):
            ca, cb = a0 + 0.065 + j * (a1 - a0 - 0.13) / 2, a0 + 0.065 + (j + 1) * (a1 - a0 - 0.13) / 2
            cush.pillow(Q(x0 + 0.01, ca + 0.004, seat - 0.105), Q(x1 - 0.10, cb - 0.004, seat), 0.03, CLOTH)
            cush.pillow(Q(x1 - 0.13, ca + 0.004, seat - 0.02), Q(x1 - 0.001, cb - 0.004, h1), 0.03, CLOTH)
    x0, x1, a0, a1, h0, h1 = E.CHART['box']
    with component(E.CHART['tag']):
        fr = part('Engine control room, chart frame', 'Black anodised')
        board = part('Engine control room, chart', 'Plastic', fine=True)
        box(fr, x0, x1 + 0.001, a0, a1, h0, h1, srgb(0x2a2e31))
        F = PORT_WALL(a0 + 0.03, h0 + 0.03)
        F = Face((x0, a0 + 0.03, h0 + 0.03), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), (-1.0, 0.0, 0.0))
        W, H = a1 - a0 - 0.06, h1 - h0 - 0.06
        G.slab(board, F, 0.0, W, 0.0, H, -0.001, 0.002, srgb(0xf4f1e8))
        paint = part('Engine control room, chart lines', 'Marking', fine=True)
        G.words(paint, F, 'MACHINERY SYSTEMS  JS7-701 TO 704  JS8-801', 0.016, W / 2, H - 0.035, 0.0025, BLACK)
        # a simplified diagram: each system's main as a band of its colour, with pumps and its users
        for j, s in enumerate(('fo', 'lo', 'sw', 'fw', 'air')):
            vv = H - 0.11 - j * 0.12
            G.slab(paint, F, 0.06, W - 0.06, vv - 0.004, vv + 0.004, 0.0021, 0.0026, SYS[s])
            for k in range(5):
                uu = 0.15 + k * (W - 0.30) / 4
                G.stud(paint, F, uu, vv, 0.0021, 0.0027, 0.016, SYS[s], 16)
                G.slab(paint, F, uu - 0.002, uu + 0.002, vv, vv + 0.05, 0.0021, 0.0026, SYS[s])
                G.slab(paint, F, uu - 0.03, uu + 0.03, vv + 0.05, vv + 0.07, 0.0021, 0.0026, srgb(0x8f9896))
            G.words(paint, F, {'fo': 'FUEL OIL', 'lo': 'LUB OIL', 'sw': 'SEA WATER', 'fw': 'JACKET WATER', 'air': 'COMPRESSED AIR'}[s], 0.012, 0.11, vv - 0.025, 0.0027, BLACK)
    # ---- on the inboard wall: fire detection repeater, water mist release, the exchange, the extinguisher
    x0, x1, a0, a1, h0, h1 = E.FIRE_PANEL['box']
    with component(E.FIRE_PANEL['tag']):
        fp = part('Engine control room, fire panels', 'Console paint')
        box(fp, x0 - 0.001, x1, a0, a1, h0, h1, srgb(0xb8372b))
        F = Face((x1, a1, h0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0))
        disp = part('Engine control room, fire panel display', 'Lit green', fine=True)
        G.slab(disp, F, 0.10, a1 - a0 - 0.10, 0.36, 0.48, 0.0, 0.002, srgb(0x9fe0a0))
        paint = part('Engine control room, fire panel lettering', 'Marking', fine=True)
        G.words(paint, F, 'FIRE DETECTION', 0.020, (a1 - a0) / 2, 0.52, 0.0010, WHITE)
        G.words(paint, F, 'REPEATER  LOOP 1-4', 0.012, (a1 - a0) / 2, 0.32, 0.0010, WHITE)
        G.letter(paint, 'NORMAL   NO FIRE   NO FAULT', 0.010, F.at(0.11, 0.41, 0.0025), F.right, F.up, BLACK, centre=False)
        for j in range(6):
            G.stud(paint, F, 0.12 + j * 0.06, 0.20, 0.0, 0.006, 0.010, (srgb(0x3cf058) if j == 0 else srgb(0x5f302b)), 12)
    x0, x1, a0, a1, h0, h1 = E.MIST_PANEL['box']
    with component(E.MIST_PANEL['tag']):
        fp = part('Engine control room, fire panels', 'Console paint')
        box(fp, x0 - 0.001, x1, a0, a1, h0, h1, srgb(0xb8372b))
        F = Face((x1, a1, h0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0))
        paint = part('Engine control room, fire panel lettering', 'Marking', fine=True)
        G.words(paint, F, 'WATER MIST RELEASE', 0.016, (a1 - a0) / 2, 0.22, 0.0010, WHITE)
        gl = part('Engine control room, break glass', 'Clear plastic', fine=True)
        G.slab(gl, F, 0.12, a1 - a0 - 0.12, 0.05, 0.18, 0.0, 0.006, srgb(0xe8eef0))
        G.words(paint, F, 'BREAK GLASS', 0.010, (a1 - a0) / 2, 0.10, 0.0065, BLACK)
    x0, x1, a0, a1, h0, h1 = E.EXCHANGE['box']
    with component(E.EXCHANGE['tag']):
        ex = part('Engine control room, telephone exchange', 'Console paint')
        box(ex, x0 - 0.001, x1, a0, a1, h0, h1, GREY)
        F = Face((x1, a1, h0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0))
        paint = part('Engine control room, lettering', 'Marking', fine=True)
        say(paint, F, 'TELEPHONE EXCHANGE', 0.016, (a1 - a0) / 2, 0.46, 0.0010, BLACK, a1 - a0 - 0.04, 'the exchange\'s label')
        say(paint, F, '24 LINES  230 V  FROM ECB 7', 0.010, (a1 - a0) / 2, 0.42, 0.0010, BLACK, a1 - a0 - 0.04, 'the exchange\'s label')
    with component(E.EXTINGUISHER['tag']):
        x, a = E.EXTINGUISHER['at']
        h0, h1 = E.EXTINGUISHER['h']
        r = E.EXTINGUISHER['r']
        bottle = part('Engine control room, extinguisher', 'Marine enamel', smooth=True, angle=40)
        bottle.lathe(Q(x, a, h0), (0, 1, 0), [(0.0, 0.0), (0.0, r), (h1 - h0 - 0.08, r), (h1 - h0 - 0.02, r * 0.45), (h1 - h0, r * 0.3), (h1 - h0, 0.0)], srgb(0xb8372b))
        fit = part('Engine control room, extinguisher fittings', 'Plastic', smooth=True, angle=40)
        tube(fit, (x, a, h1), (x, a, h1 + 0.05), 0.018, BLACK, 12)
        tube(fit, (x, a, h1 + 0.03), (x + 0.03, a + 0.12, h1 - 0.10), 0.012, BLACK, 12)
        box(fit, E.X0 + 0.004, x - r + 0.002, a - 0.04, a + 0.04, h0 + 0.25, h0 + 0.33, STEEL)          # its bracket
    # ---- the clock over the mimic
    with component(E.CLOCK['tag']):
        x, a = E.CLOCK['at']
        F = Face((x, a - 0.002, E.CLOCK['h']), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))
        ck = part('Engine control room, clock', 'Plastic', smooth=True, angle=40, fine=True)
        r = 0.11
        G.stud(ck, F, 0.0, 0.0, -0.001, 0.035, r + 0.012, BLACK, 40)
        G.stud(ck, F, 0.0, 0.0, 0.035, 0.036, r, WHITE, 40)
        for j in range(12):
            aa = radians(j * 30)
            G.slab(ck, F, r * 0.82 * sin(aa) - 0.003, r * 0.82 * sin(aa) + 0.003, r * 0.82 * cos(aa) - 0.003, r * 0.82 * cos(aa) + 0.003, 0.036, 0.037, BLACK)
        G.patch(ck, F, [(-0.003, -0.01), (0.003, -0.01), (0.002, r * 0.55), (-0.002, r * 0.55)], 0.0372, BLACK)
        hand = radians(126)
        G.patch(ck, F, [(-0.002 * cos(hand), 0.002 * sin(hand)), (0.002 * cos(hand), -0.002 * sin(hand)),
                        (r * 0.75 * sin(hand), r * 0.75 * cos(hand))], 0.0374, BLACK)
        G.stud(ck, F, 0.0, 0.0, 0.036, 0.040, 0.006, RED, 12)


FILES = []


def chairs():
    """The console's two chairs and the log desk's: five arms on castors, a gas column, a seat and a back in blue cloth,
    arms. Each turns on its column to a tap."""
    for ch in E.CHAIRS:
        x, a = ch['at']
        mv = ch['id']
        with component(ch['tag'] if ch['id'] == 'ecr-chair-1' else f"{ch['tag']}"):
            base = part(f'Engine control room, {mv} base', 'Black anodised', smooth=True, angle=40)
            for k in range(5):
                aa = radians(k * 72 + ch['turn'])
                ex, ey = x + 0.30 * sin(aa), a + 0.30 * cos(aa)
                tube(base, (x, a, 0.075), (ex, ey, 0.065), 0.018, srgb(0x2a2e31), 10)
                base.ball(Q(ex, ey, 0.030), 0.030, BLACK)
            tube(base, (x, a, 0.06), (x, a, 0.09), 0.050, srgb(0x2a2e31), 16)
            seat = part(f'Engine control room, {mv} seat', 'Upholstery', smooth=True, angle=40, mover=mv)
            steel = part(f'Engine control room, {mv} column', 'Stainless', smooth=True, angle=40, mover=mv)
            tube(steel, (x, a, 0.09), (x, a, E.CHAIR['seat'] - 0.06), 0.024, CHROME, 14)
            back = -1 if ch['turn'] == 0 else 1
            seat.pillow(Q(x - 0.24, a - 0.23, E.CHAIR['seat'] - 0.07), Q(x + 0.24, a + 0.23, E.CHAIR['seat']), 0.035, CLOTH)
            bk = a + back * 0.25
            seat.pillow(Q(x - 0.22, bk - 0.035, E.CHAIR['back'][0]), Q(x + 0.22, bk + 0.035, E.CHAIR['back'][1]), 0.03, CLOTH)
            tube(steel, (x, bk, E.CHAIR['seat'] - 0.06), (x, bk, E.CHAIR['back'][0] + 0.02), 0.012, CHROME, 10)
            tube(steel, (x, a, E.CHAIR['seat'] - 0.06), (x, bk, E.CHAIR['seat'] - 0.06), 0.012, CHROME, 10)
            for s_ in (-1, 1):
                tube(steel, (x + s_ * 0.25, a, E.CHAIR['seat'] - 0.05), (x + s_ * 0.25, a, E.CHAIR['seat'] + 0.18), 0.010, CHROME, 8)
                seat.pillow(Q(x + s_ * 0.25 - 0.025, a - 0.16, E.CHAIR['seat'] + 0.18), Q(x + s_ * 0.25 + 0.025, a + 0.12, E.CHAIR['seat'] + 0.21), 0.012, BLACK)


# =====================================================================================================================
# What is worked on the page
# =====================================================================================================================
def motion():
    """The control room's controls, worked out from ecr_place.ITEMS: each input with what it is, where it is tapped and
    what it refuses; each mover with the parts it moves."""
    inputs, movers = [], []
    item = lambda kind, **want: next(q for q in E.ITEMS if q['kind'] == kind and all(q.get(k) == v for k, v in want.items()))
    neg = lambda F: [-F.out[0], -F.out[1], -F.out[2]]

    def tap(id, name, fitting, at, above, rest, **kw):
        inputs.append(dict(id=id, name=name, min=0, max=1, step=1, unit='', below='', above=above, rest=rest, auto='tap', fitting=fitting, at=list(at), reach=2.0, **kw))

    def show(id, input, over=0.5, when=None, **kw):
        d = dict(id=id, kind='show', input=input, axis=[0, 1, 0], pivot=[0, 0, 0], ratio=1.0, over=over, **kw)
        if when:
            d['when'] = when
        movers.append(d)

    def level(id, name, fill, top, rate, fall, unit, start=0.0, **kw):
        inputs.append(dict(id=id, name=name, min=start, max=top, step=1, unit=unit, below='', above='', rest='', start=start,
                           level=dict(fill=fill, rate=rate, fall=fall), **kw))

    def needle(id, input, F, u, v, per, **kw):
        movers.append(dict(id=id, kind='turn', input=input, axis=list(F.out), pivot=list(F.at(u, v)), ratio=-per, **kw))

    # ---- the control location key: the bridge or the control room
    q = item('key', id='ecr-control')
    inputs.append(dict(id='ecr-control', name='Control location', min=-45, max=45, step=45, unit='°', below='bridge', above='engine control room', rest='bridge',
                       fitting=TAG['C'], steps=[dict(v=-45, say='the bridge has control'), dict(v=45, say='the engine control room has control')], home=0))
    movers.append(dict(id='ecr-control', kind='turn', input='ecr-control', axis=list(DESK.out), pivot=list(DESK.at(q['u'], q['v'])), ratio=-1.0))
    show('ecr-loc-ecr', 'ecr-control', over=0.0)
    show('ecr-loc-bridge', 'ecr-control', over=0.0, when='off')
    # ---- the telegraph: the bridge's order, on the bar's keys
    inputs.append(dict(id='ecr-order', name='Engine telegraph, the bridge\'s order', min=-4, max=4, step=1, unit='', below='astern', above='ahead', rest='stop',
                       keys=['Astern', 'Stop', 'Ahead'], rate=2.0,
                       stops=[dict(v=v, say=('full', 'half', 'slow', 'dead slow', 'stop', 'dead slow', 'slow', 'half', 'full')[v + 4] + (' astern' if v < 0 else ' ahead' if v > 0 else '')) for v in range(-4, 5)]))
    # ---- each engine
    for n, b in ((1, 'B'), (2, 'D')):
        fit = TAG[b]
        me, clutch, estop, cover, lever = f'ecr-me-{n}', f'ecr-clutch-{n}', f'ecr-estop-{n}', f'ecr-estop-{n}-cover', f'ecr-lever-{n}'
        qs, qx = item('start', id=me), item('estop', id=estop)
        qc = item('clutch-in', id=clutch)
        tap(me, f'No. {n} engine', fit, DESK.at(qs['u'] + 0.05, qs['v'], 0.02), 'running', 'stopped', unless=estop, refused='its emergency stop is pressed: release it first')
        movers.append(dict(id=f'{me}-start', kind='slide', input=me, axis=neg(DESK), pivot=[0, 0, 0], ratio=0.003))
        show(f'{me}-lamp', me)
        tap(clutch, f'No. {n} clutch', fit, DESK.at(qc['u'] + 0.05, qc['v'], 0.02), 'in', 'out', unless=estop, refused='its emergency stop is pressed: release it first')
        movers.append(dict(id=f'{clutch}-in', kind='slide', input=clutch, axis=neg(DESK), pivot=[0, 0, 0], ratio=0.003))
        show(f'{clutch}-lamp', clutch)
        tap(cover, f'No. {n} emergency stop, cover', fit, DESK.at(qx['u'], qx['v'] + 0.03, 0.05), 'lifted', 'down')
        movers.append(dict(id=cover, kind='turn', input=cover, axis=list(DESK.right), pivot=list(DESK.at(qx['u'], qx['v'] + 0.052, 0.048)), ratio=-100.0))
        tap(estop, f'No. {n} engine, emergency stop', fit, DESK.at(qx['u'], qx['v'], 0.04), 'pressed: the engine is stopped and its clutch out', 'released',
            trips=[me, clutch], unless=None)
        inputs[-1].pop('unless')
        movers.append(dict(id=f'{estop}-button', kind='slide', input=estop, axis=neg(DESK), pivot=[0, 0, 0], ratio=0.008))
        # the pitch lever: nine notches; the pitch indicator, the telegraph's answer pointer and the fuel rack follow it
        ql = item('lever', id=lever)
        names = ('full astern', 'half astern', 'slow astern', 'dead slow astern', 'zero pitch', 'dead slow ahead', 'slow ahead', 'half ahead', 'full ahead')
        inputs.append(dict(id=lever, name=f'No. {n} pitch lever', min=-40, max=40, step=10, unit='°', below='astern', above='ahead', rest='zero pitch', fitting=fit,
                           steps=[dict(v=v, say=names[k]) for k, v in enumerate(range(-40, 41, 10))], home=4))
        movers.append(dict(id=lever, kind='turn', input=lever, axis=list(DESK.right), pivot=list(DESK.at(ql['u'], ql['v'], 0.004)), ratio=-1.0))
        qp = item('pitch', id=f'ecr-pitch-{n}')
        needle(f'ecr-pitch-{n}', lever, UP, qp['u'], qp['v'], 3.0)
        qt = item('telegraph', id=f'ecr-tel-{n}')
        needle(f'ecr-answer-{n}', lever, UP, qt['u'], qt['v'], 3.0)
        needle(f'ecr-order-ptr-{n}', 'ecr-order', UP, qt['u'], qt['v'], 30.0)
        # the plant: revolutions while it runs, oil pressure while a pump of its own runs, jacket water warming
        level(f'ecr-rpm-{n}', f'No. {n} engine revolutions', [me], 600.0, 120.0, 60.0, ' rpm')
        level(f'ecr-lo-{n}', f'No. {n} engine, lubricating oil pressure', [f'ecr-p-lo{2 * n - 1}', f'ecr-p-lo{2 * n}'], 4.5, 1.2, 0.6, ' bar')
        level(f'ecr-jw-{n}', f'No. {n} engine, jacket water outlet', [me], 80.0, 0.8, 0.25, ' °C', start=20.0)
        level(f'ecr-shaft-{n}', f'No. {n} shaft revolutions', [clutch], 220.0, 45.0, 30.0, ' rpm')
        for gg in E.ENGINE_GAUGES:
            qg = item('gauge', id=f"ecr-g-{gg['id']}-{n}")
            per = 270.0 / gg['full'] * gg.get('per', 1.0)
            needle(f"ecr-g-{gg['id']}-{n}", gg['value'].format(n=n), UP, qg['u'], qg['v'], per)
        qsft = item('shaft', id=f'ecr-shaft-{n}')
        needle(f'ecr-shaft-{n}', f'ecr-shaft-{n}', UP, qsft['u'], qsft['v'], 270.0 / 300.0)
        qr = item('rack', id=f'ecr-rack-{n}')
        movers.append(dict(id=f'ecr-rack-{n}', kind='slide', input=lever, axis=list(UP.up), pivot=[0, 0, 0], ratio=0.0, map=[[-40, 0.05], [0, 0.03], [40, 0.095]]))
    # ---- the pumps: each started and stopped at the desk; its lamps lit on the desk and on the mimic
    for pid, tag, legend, sysid, row, k in E.PUMPS:
        qs = item('start', id=pid)
        tap(pid, f'Pump {tag} ({legend})', TAG['E'], DESK.at(qs['u'] + 0.04, qs['v'], 0.02), 'running', 'stopped')
        movers.append(dict(id=f'{pid}-start', kind='slide', input=pid, axis=neg(DESK), pivot=[0, 0, 0], ratio=0.003))
        show(f'{pid}-lamp', pid)
    level('ecr-sw', 'Sea water main pressure', ['ecr-p-sw1', 'ecr-p-sw2'], 2.4, 0.8, 0.5, ' bar')
    level('ecr-fw', 'Jacket water pressure', ['ecr-p-fw1', 'ecr-p-fw2'], 3.0, 1.0, 0.5, ' bar')
    level('ecr-fo', 'Fuel booster pressure', ['ecr-p-fo1', 'ecr-p-fo2'], 7.0, 2.0, 1.0, ' bar')
    for row, (sysid, legend, inp, full, hold) in enumerate(E.MIMIC_LINES):
        qg = item('line-gauge', id=f'ecr-lg-{row}')
        needle(f'ecr-lg-{row}', inp, UP, qg['u'], qg['v'], 270.0 / full)
    # ---- the engine room fans' stop, under its cover of yellow
    qf = item('estop', id='ecr-fans')
    tap('ecr-fans', 'Engine room fans, emergency stop', TAG['E'], DESK.at(qf['u'], qf['v'], 0.04), 'pressed: the fans are stopped', 'released')
    movers.append(dict(id='ecr-fans-button', kind='slide', input='ecr-fans', axis=neg(DESK), pivot=[0, 0, 0], ratio=0.008))
    # ---- the annunciator: the windows the plant lights, the lamp test and the buttons
    for (group, legend), (key, inp, over, when) in ALARM_LIVE.items():
        show(f'ecr-alarm-{key}', inp, over=over, when=when)
    for pid, name, spring in (('ecr-lamp-test', 'Lamp test', 2.5), ('ecr-horn', 'Horn silence', 0.6), ('ecr-accept', 'Alarm accept', 0.6), ('ecr-reset', 'Alarm reset', 0.6),
                              ('ecr-watch', 'Watch alarm reset', 0.6)):
        qb = item('push', id=pid)
        tap(pid, name, TAG['A'], DESK.at(qb['u'], qb['v'], 0.02), 'pressed', 'released', spring=spring)
        movers.append(dict(id=f'{pid}-button', kind='slide', input=pid, axis=neg(DESK), pivot=[0, 0, 0], ratio=0.003))
    show('ecr-lamp-test', 'ecr-lamp-test')
    qd = item('selector', id='ecr-duty')
    inputs.append(dict(id='ecr-duty', name='Duty engineer', min=-45, max=45, step=30, unit='°', below='', above='', rest='chief engineer', fitting=TAG['A'],
                       steps=[dict(v=-45 + 30 * j, say=w) for j, w in enumerate(('chief engineer on duty', 'second engineer on duty', 'third engineer on duty', 'electrical officer on duty'))], home=0))
    movers.append(dict(id='ecr-duty', kind='turn', input='ecr-duty', axis=list(DESK.out), pivot=list(DESK.at(qd['u'], qd['v'])), ratio=-1.0))
    # ---- the electrical mimic: each generator's breaker; its lamps and its kilowatt meter; blackout while none is closed
    x0, x1, a0, a1, h0, h1 = E.MIMIC['box']
    MF = Face((x0, a1, h0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))
    bus_v = (h1 - h0) * 0.55
    acbs = []
    for s in E.MIMIC_SOURCES:
        sid = s['id'].lower()
        acb = f'ecr-acb-{sid}'
        acbs.append(acb)
        tap(acb, f"{s['legend']} breaker (power management)", E.MIMIC['tag'], MF.at(s['u'], bus_v + 0.10, 0.02), 'closed', 'open')
        show(f'{acb}-closed', acb)
        show(f'{acb}-open', acb, when='off')
        share = 210.0 if s['kw'] < 500 else 520.0
        level(f'ecr-kw-{sid}', f"{s['legend']} load", [acb], share, share / 3, share / 1.5, ' kW')
        full = float(s['kw'] * 1.25 // 50 * 50)
        needle(f'ecr-kw-{sid}', f'ecr-kw-{sid}', MF, s['u'], bus_v + 0.36, 270.0 / full)
    level('ecr-bus', 'Main switchboard, live', acbs, 1.0, 4.0, 4.0, '')
    show('ecr-pms-auto', 'ecr-bus')
    # ---- doors, drawers, chairs, handsets
    for d in G_DOORS:
        tap(d['id'], d['name'], d['fitting'], Q(*d['at']), 'open', 'shut')
        inputs[-1].update(min=0, max=100, step=1, unit='°')
        sgn = 1.0 if d['side'] == 'r' else -1.0
        if 'pivot' in d:
            movers.append(dict(id=d['id'], kind='turn', input=d['id'], axis=[0, 1, 0], pivot=list(Q(d['pivot'][0], d['pivot'][1], 0.0)), ratio=d['axis_sign']))
        else:
            movers.append(dict(id=d['id'], kind='turn', input=d['id'], axis=[0, 1, 0], pivot=list(Q(d['hinge'], E.CONSOLE['face'] - 0.008, 0.0)), ratio=sgn))
    for f in FILES + [dict(id='ecr-desk-drawer', name='Log desk, drawer', at=(E.LOG_DESK['box'][1] - 0.24, E.LOG_DESK['box'][3], 0.6))]:
        tap(f['id'], f['name'], E.FILING['tag'] if f['id'] != 'ecr-desk-drawer' else E.LOG_DESK['tag'], Q(*f['at']), 'open', 'shut')
        movers.append(dict(id=f['id'], kind='slide', input=f['id'], axis=[0, 0, 1], pivot=[0, 0, 0], ratio=0.38))
    for ch in E.CHAIRS:
        x, a = ch['at']
        tap(ch['id'], 'Chair', ch['tag'], Q(x, a, E.CHAIR['seat']), 'turned', 'square to its desk')
        inputs[-1].update(min=0, max=70, step=1, unit='°')
        movers.append(dict(id=ch['id'], kind='turn', input=ch['id'], axis=[0, 1, 0], pivot=list(Q(x, a, 0.0)), ratio=1.0))
    for pid, name in (('ecr-phone', 'Automatic telephone, handset'), ('ecr-spt', 'Sound-powered telephone, handset')):
        qp = item('phone', id=pid)
        tap(f'{pid}-handset', name, TAG['C'], DESK.at(qp['u'] + 0.045, qp['v'], 0.07), 'lifted', 'in its cradle')
        movers.append(dict(id=f'{pid}-handset', kind='slide', input=f'{pid}-handset', axis=list(DESK.out), pivot=[0, 0, 0], ratio=0.09))
    # ---- the room's two watertight doors: each opens for whoever comes near it on foot (as her other watertight doors
    # do), 90 degrees to the side it opens to; its lamp is lit while it stands open
    D = E.WT_DOOR
    for d in E.ROOM_DOORS:
        mid = sum(d['clear']) / 2
        inputs.append(dict(id=d['id'], name=d['name'], min=0, max=D['open'], step=1, unit='°', below='', above='open', rest='shut',
                           auto='near', at=list(Q(d['wall'], mid, 0.0)), normal=[1, 0, 0], reach=D['reach'], fitting=d['tag']))
        hx, hy = door_hinge(d)
        movers.append(dict(id=d['id'], kind='turn', input=d['id'], axis=[0, 1, 0], pivot=list(Q(hx, hy, 0.0)), ratio=d['opens']))
        show(f"{d['id']}-lamp", d['id'], over=3)
    # ---- built alone, the escape hatch is the control room's to open (with the ship, hull_fittings opens it)
    if _alone():
        import hull_fittings as HF
        l = _ladder()
        x0, x1, ya, yb = SP.hatch_opening(l)
        pivot, axis, ratio = HF.hatch_hinge(l)
        inputs.append(dict(id=l['hatch'], name=l['hatch_name'], min=0, max=100, step=1, unit='°', below='', above='open', rest='shut',
                           auto='near', at=[(x0 + x1) / 2, (l['foot'] + l['head']) / 2, HF.L.Z((ya + yb) / 2)], reach=1.9, height=1.6))
        movers.append(dict(id=l['hatch'], kind='turn', input=l['hatch'], axis=axis, pivot=pivot, ratio=ratio))
    return inputs, movers


def _live():
    """The annunciator's windows lit from the plant: (group, legend) → (key, input, over, when)."""
    out = {}
    for (group, legend), inp in E.LIVE_ALARMS.items():
        over = {'ecr-lo-1': 3.8, 'ecr-lo-2': 3.8, 'ecr-fo': 4.0, 'ecr-sw': 1.2, 'ecr-fw': 1.9, 'ecr-bus': 0.5}[inp]
        out[(group, legend)] = (inp.replace('ecr-', ''), inp, over, 'off')
    out[('GENERAL', 'ER FANS STOPPED')] = ('fans', 'ecr-fans', 0.5, None)
    for n in (1, 2):
        out[(f'No. {n} ENGINE', 'SHUT DOWN')] = (f'estop-{n}', f'ecr-estop-{n}', 0.5, None)
    return out


ALARM_LIVE.update(_live())


# =====================================================================================================================
# The small things that make it real: screws, hinges, makers' plates and the safety signs
# =====================================================================================================================
def tri(p, F, u, v, side, d, colour, down=False):
    """An equilateral triangle on a face, its centre at (u, v), pointing up (or down)."""
    h = side * 0.866
    s_ = -1 if down else 1
    pts = [(u - side / 2, v - s_ * h / 3), (u + side / 2, v - s_ * h / 3), (u, v + s_ * 2 * h / 3)]
    if down:
        pts = pts[::-1]
    p.polygon([F.at(a, b_, d) for a, b_ in pts], colour)


def warning(p, F, u, v, side=0.05, d=0.0):
    """ISO 7010 W012, electricity: a yellow triangle in a black border, the black arrow of lightning."""
    G.slab(p, F, u - side * 0.56, u + side * 0.56, v - side * 0.36, v + side * 0.62, d, d + 0.0006, WHITE)
    tri(p, F, u, v, side, d + 0.0008, BLACK)
    tri(p, F, u, v - side * 0.03, side * 0.78, d + 0.0011, srgb(0xf2c200))
    k = side
    bolt = [(u + 0.10 * k, v + 0.30 * k), (u - 0.08 * k, v + 0.00 * k), (u + 0.02 * k, v + 0.00 * k), (u - 0.10 * k, v - 0.22 * k),
            (u + 0.10 * k, v + 0.04 * k), (u + 0.00 * k, v + 0.04 * k)]
    p.polygon([F.at(a, b_, d + 0.0014) for a, b_ in bolt[::-1]], BLACK)


def nameplate(p, mark, F, u, v, lines, w=0.10, h=0.034, d=0.0):
    """A maker's plate: brushed aluminium, four rivets, its lines engraved black."""
    G.slab(p, F, u - w / 2, u + w / 2, v - h / 2, v + h / 2, d, d + 0.0012, srgb(0xc9cdcf))
    for su in (-1, 1):
        for sv in (-1, 1):
            G.stud(p, F, u + su * (w / 2 - 0.004), v + sv * (h / 2 - 0.004), d + 0.0012, d + 0.0020, 0.0016, srgb(0x8d9497), 8)
    n = len(lines)
    for k, t in enumerate(lines):
        hh = 0.0062 if k == 0 else 0.0045
        say(mark, F, t, hh, u, v + h / 2 - 0.010 - k * (h - 0.012) / max(1, n - 1) * (1 if n > 1 else 0) - (0 if n > 1 else 0.006), d + 0.0013, BLACK, w - 0.012, 'a maker\'s plate', least=0.0030)


def screws(p, F, pts, d=0.0, r=0.0032):
    """Raised countersunk screws, chromed, with a cross-recess cut as a dark slot."""
    for u, v in pts:
        G.stud(p, F, u, v, d, d + 0.0010, r, CHROME, 12, r * 0.7)


def details():
    c = E.CONSOLE
    screw = part('Engine control console, screws', 'Stainless', smooth=True, angle=50, fine=True)
    plate = part('Engine control room, makers\' plates', 'Stainless', fine=True)
    mark = part('Engine control room, plate lettering', 'Marking', fine=True)
    signs = part('Engine control room, safety signs', 'Plastic', fine=True)
    hinge = part('Engine control console, hinges', 'Stainless', smooth=True, angle=40)
    for b in E.BAYS:
        x0, x1 = b['x']
        u0, u1 = E.u_of(x1), E.u_of(x0)
        with component(TAG[b['id']]):
            # the fields are held by screws 20 mm in from their corners and every 300 mm along their long edges
            for F, v0, v1 in ((UP, 0.012, UP.len - 0.012), (DESK, 0.035, DESK.len - 0.012)):
                n = max(1, int((u1 - u0 - 0.064) / 0.30))
                us = [u0 + 0.032 + (u1 - u0 - 0.064) * k / n for k in range(n + 1)]
                screws(screw, F, [(u, v0 + 0.012) for u in us] + [(u, v1 - 0.012) for u in us])
            if b['under'] == 'cabinet':
                f = c['face'] - 0.016
                mid = (x0 + x1) / 2
                for side, xh in (('l', x1 - 0.012), ('r', x0 + 0.012)):
                    for hh in (c['toe'][0] + 0.07, c['apron'] - 0.08):
                        tube(hinge, (xh, f - 0.004, hh - 0.035), (xh, f - 0.004, hh + 0.035), 0.0055, CHROME, 10)
                    did = f"ecr-door-{b['id'].lower()}-{side}"
                    DF = Face((mid, f, 0.0), (-1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, -1.0, 0.0))
                    dp = part(f"Engine control console, bay {b['id']} door {side} plates", 'Plastic', mover=did, fine=True)
                    dm = part(f"Engine control console, bay {b['id']} door {side} plate lettering", 'Marking', mover=did, fine=True)
                    if side == 'l':
                        nameplate(dp, dm, DF, -(x1 - mid) / 2 + 0.006, c['apron'] - 0.065, (TAG[b['id']], 'JOHANSSON SHIPYARD 1975', 'REFIT 2026  440/230 V 60 Hz'), w=0.12, h=0.036)
                    else:
                        warning(dp, DF, (mid - x0) / 2 - 0.006, c['apron'] - 0.075, 0.052)
    # the AMS cabinet's door: its plate and the warning
    x0, x1, a0, a1, h0, h1 = E.AMS_CABINET['box']
    with component(E.AMS_CABINET['tag']):
        dp = part('AMS cabinet, door plates', 'Plastic', mover='ecr-ams-door', fine=True)
        dm = part('AMS cabinet, door plate lettering', 'Marking', mover='ecr-ams-door', fine=True)
        AF = Face(((x0 + x1) / 2, a1 - 0.02 + 0.018, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))
        nameplate(dp, dm, AF, -0.17, h0 + 0.13, ('ALM-61  AMS', 'CONTROLLERS, NETWORK, UPS', '230 V 60 Hz  FROM ESB'), w=0.14, h=0.036)
        warning(dp, AF, 0.20, h0 + 0.13, 0.05)
    # signs on the walls: the extinguisher's, the way out, and the fire and safety plan
    with component('OUT-61'):
        a = E.EXTINGUISHER['at'][1]
        WF = IN_WALL(a, 1.05)
        G.slab(signs, WF, -0.075, 0.075, -0.075, 0.075, 0.0, 0.0015, srgb(0xc8102e))          # ISO 7010 F001, red square
        G.slab(signs, WF, -0.020, 0.012, -0.050, 0.025, 0.0017, 0.0022, WHITE)               # the extinguisher's body
        G.slab(signs, WF, -0.012, 0.004, 0.025, 0.040, 0.0017, 0.0022, WHITE)                # its head
        G.slab(signs, WF, 0.004, 0.040, 0.032, 0.038, 0.0017, 0.0022, WHITE)                 # its hose
        G.slab(signs, WF, 0.030, 0.050, -0.058, 0.026, 0.0017, 0.0022, WHITE)               # the flame beside it
        EF = IN_WALL(E.DOOR['yard'][1] + 0.22, E.DOOR['head'] - 0.05)
        G.slab(signs, EF, -0.15, 0.15, -0.075, 0.075, 0.0, 0.0015, srgb(0x00843d))            # ISO 7010 E001, green
        G.slab(signs, EF, -0.135, -0.005, -0.060, 0.060, 0.0017, 0.0022, WHITE)              # the doorway
        G.slab(signs, EF, -0.120, -0.020, -0.045, 0.045, 0.0024, 0.0028, srgb(0x00843d))
        G.slab(signs, EF, 0.020, 0.110, -0.006, 0.006, 0.0017, 0.0022, WHITE)                # the arrow's shaft
        tri(signs, EF, 0.110, 0.0, 0.045, 0.0023, WHITE, down=False) if False else None
        p_ = [(0.105, 0.030), (0.105, -0.030), (0.140, 0.0)]
        signs.polygon([EF.at(u, v, 0.0023) for u, v in p_], WHITE)
        # the fire and safety plan of the machinery spaces, framed: on the after bulkhead since the escape door took the port wall
        PF = Face((5.95, E.AFTER, 1.55), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, 1.0, 0.0))      # on the after bulkhead, over the log desk
        frame = part('Engine control room, plan frame', 'Varnished wood', smooth=True, angle=40)
        G.slab(frame, PF, -0.32, 0.32, -0.24, 0.24, 0.0, 0.018, WOOD)
        G.slab(signs, PF, -0.30, 0.30, -0.22, 0.22, 0.018, 0.019, srgb(0xf4f2ea))
        for (u_, v_, w_, h_, col) in ((-0.26, -0.05, 0.50, 0.20, srgb(0xd0d6d4)), (-0.24, -0.03, 0.12, 0.16, srgb(0xe7b9b2)), (-0.10, -0.03, 0.10, 0.16, srgb(0xe7b9b2)),
                                      (0.02, -0.03, 0.08, 0.16, srgb(0xb9d2e8)), (0.12, -0.03, 0.10, 0.16, srgb(0xd8e7c4))):
            G.slab(signs, PF, u_, u_ + w_, v_, v_ + h_, 0.0191, 0.0195, col)
        for k in range(9):
            G.slab(signs, PF, -0.25 + k * 0.06, -0.24 + k * 0.06, 0.03, 0.04, 0.0196, 0.0199, srgb(0xc8102e))
        say(mark, PF, 'FIRE AND SAFETY PLAN: MACHINERY SPACES', 0.016, 0.0, 0.18, 0.0196, BLACK, 0.56, 'the plan\'s title')
        say(mark, PF, 'ER PLATFORM 4.0 m  ·  FRAMES 28 TO 64', 0.010, 0.0, -0.17, 0.0196, BLACK, 0.56, 'the plan\'s note')


# =====================================================================================================================
# The doors, the escape trunk and the room's air (the audit of 10 December 2026; ecr_place: WT_DOOR, ROOM_DOORS, TRUNK,
# AIRCON, SUPPLY, RETURN, RELIEF)
# =====================================================================================================================
import spec as SP
DOOR_GREY, DARK, PLATE_GREY = srgb(SP.DOOR_GREY), srgb(SP.DARK_GREY), srgb(SP.FLOOR_PLATE)
CLAD = srgb(0xc4c8c6)                               # the insulation's sheet cladding on the engine room side
ZINC = srgb(0xa9b0b2)                               # galvanised ducts
UNIT = srgb(0xe4e2da)                               # the air conditioner's enamel
AMBER = srgb(0xffb43a)


def tube_(p, a, b, r, colour, sides=16, caps=(True, True)):
    G.tube(p, (a[0], a[1], F_ + a[2]), (b[0], b[1], F_ + b[2]), r, colour, sides, None, caps)


def wall_face(x, s, yard, h):
    """A face on the plane x = const looking toward s (+1 port, -1 starboard): u runs to the viewer's right."""
    return Face((x, yard, h), (0.0, -s, 0.0), (0.0, 0.0, 1.0), (s, 0.0, 0.0))


def door_hinge(d):
    """A room door's hinge line: (x, yard). On its after edge, in the middle of the leaf's thickness."""
    D = E.WT_DOOR
    s = d['opens']
    x = d['wall'] + s * (0.005 + D['proud'] + 0.003 + D['leaf'] / 2)
    return x, d['clear'][0] - D['over'] - 0.025


def doors():
    """
    The room's two doors: A-60 and watertight, hinged. A frame of steel round the opening, standing 50 mm proud of the wall
    each side, with a sill of 0.15 m; the leaf of 55 mm on the side it opens to, against the frame, with a pressed panel,
    six dogs and the lever that works them on each face, two hinges, a door closer; a limit switch on the frame and over
    the door, on its passage side or in the room, a lamp lit while it is open. The leaf, its dogs, levers, closer and
    plates turn together (a mover named as the door).
    """
    D = E.WT_DOOR
    fl, pr = 0.06, D['proud']
    for d in E.ROOM_DOORS:
        w, s = d['wall'], d['opens']
        o0, o1 = d['yard']
        c0, c1 = d['clear']
        sill, head = D['sill'], D['head']
        with component(d['tag']):
            frame = part(f"{d['name']}, frame", 'Machinery paint')
            xa, xb = w - 0.005 - pr, w + 0.005 + pr
            box(frame, xa, xb, o0 - fl, o1 + fl, head, 2.05 + fl, DOOR_GREY)                  # head
            box(frame, xa, xb, o0 - fl, o1 + fl, -0.006, sill, DOOR_GREY)                    # sill
            for a, b in ((o0 - fl + 0.004, c0), (c1, o1 + fl - 0.004)):                    # jambs
                box(frame, xa + 0.003, xb - 0.003, a, b, sill - 0.01, head + 0.01, tint(DOOR_GREY, 0.96))
            # the limit switch on the hinge jamb, high, on the leaf's side, and its cable up the frame
            sw = part(f"{d['name']}, limit switch", 'Plastic', fine=True)
            xs = (xb - 0.004) if s > 0 else (xa + 0.004)
            box(sw, xs, xs + s * 0.045, o0 - fl + 0.008, o0 - fl + 0.050, 1.80, 1.89, srgb(0x5b6266))
            box(sw, xs, xs + s * 0.012, o0 - fl + 0.022, o0 - fl + 0.036, 1.89, 2.05 + fl + 0.10, DARK)
            # ---- the leaf
            hx, hy = door_hinge(d)
            near = w + s * (0.005 + pr + 0.003)
            far = near + s * D['leaf']
            ov = D['over']
            leaf = part(f"{d['name']}, leaf", 'Machinery paint', mover=d['id'])
            gear = part(f"{d['name']}, dogs and levers", 'Shaft steel', smooth=True, angle=40, mover=d['id'])
            plates = part(f"{d['name']}, plates", 'Plastic', mover=d['id'], fine=True)
            marks = part(f"{d['name']}, plate lettering", 'Marking', mover=d['id'], fine=True)
            box(leaf, min(near, far), max(near, far), c0 - ov, c1 + ov, sill - ov, head + ov, DOOR_GREY)
            for face in (far, near):
                t = s if face == far else -s
                a, b = sorted((face - t * 0.003, face + t * 0.012))
                box(leaf, a, b, c0 + 0.07, c1 - 0.07, sill + 0.12, head - 0.12, tint(DOOR_GREY, 1.04))
                # six dogs round the edge, and the lever in the middle of the free edge that works them together
                for yy, sy in ((c0 + 0.015, -1), (c1 - 0.015, 1)):
                    for hh in (sill + 0.22, (sill + head) / 2, head - 0.22):
                        tube_(gear, (face - t * 0.004, yy, hh), (face + t * 0.03, yy, hh), 0.018, STEEL, 10)
                        a, b = sorted((face + t * 0.012, face + t * 0.024))
                        box(gear, a, b, min(yy, yy + sy * 0.075), max(yy, yy + sy * 0.075), hh - 0.014, hh + 0.014, STEEL, soft=False)
                fy = c1 - 0.10
                tube_(gear, (face + t * 0.008, fy, 1.05), (face + t * 0.05, fy, 1.05), 0.022, STEEL, 12)
                G.rod(gear, [(face + t * 0.045, fy, F_ + 1.05), (face + t * 0.06, fy - 0.03, F_ + 1.05), (face + t * 0.06, fy - 0.28, F_ + 1.08)], 0.012, STEEL)
                # its plate: what the door is and how it is to be kept
                F = wall_face(face + t * 0.0115, t, (c0 + c1) / 2, 1.55)
                G.slab(plates, F, -0.17, 0.17, -0.06, 0.07, 0.0, 0.0015, srgb(0x1f5aa6))
                say(marks, F, 'WATERTIGHT DOOR  A-60', 0.024, 0.0, 0.025, 0.0017, WHITE, 0.32, 'the door\'s plate')
                say(marks, F, 'KEEP CLOSED AT SEA', 0.019, 0.0, -0.012, 0.0017, WHITE, 0.32, 'the door\'s plate')
                say(marks, F, d['tag'], 0.014, 0.0, -0.045, 0.0017, WHITE, 0.32, 'the door\'s plate')
            # the hinges: blades from the leaf to the pins, the pins, and the lugs on the frame that carry them
            hinge = part(f"{d['name']}, hinges", 'Shaft steel', smooth=True, angle=40)
            for hh in (sill + 0.30, head - 0.30):
                a, b = sorted((near + s * 0.004, far - s * 0.004))
                box(leaf, a, b, hy - 0.004, c0 - ov + 0.08, hh - 0.035, hh + 0.035, tint(DOOR_GREY, 0.82), soft=False)
                tube_(gear, (hx, hy, hh - 0.05), (hx, hy, hh + 0.05), 0.016, STEEL, 12)
                for lh in (hh - 0.085, hh + 0.055):
                    a, b = sorted((xb if s > 0 else xa, hx + s * 0.018))
                    box(hinge, a, b, hy - 0.04, hy + 0.03, lh, lh + 0.03, tint(DOOR_GREY, 0.8), soft=False)
            # the door closer high on the leaf by the hinges, on the side it opens to
            a, b = sorted((far - s * 0.005, far + s * 0.055))
            box(gear, a, b, c0 + 0.02, c0 + 0.30, head - 0.13, head - 0.06, srgb(0x2e3336))
            # ---- the lamp over it that is lit while it is open: on the passage side for the main door, in the room for the
            # escape door (both on the starboard face of their walls)
            lamp_x = w - 0.005
            lamp = part(f"{d['name']}, open lamp", 'Lit amber', smooth=True, angle=40, mover=f"{d['id']}-lamp", fine=True)
            house = part(f"{d['name']}, lamp housing", 'Plastic', smooth=True, angle=40)
            ly = (o0 + o1) / 2 + 0.30
            tube_(house, (lamp_x + 0.002, ly, 2.30), (lamp_x - 0.05, ly, 2.30), 0.045, DARK, 16)
            tube_(lamp, (lamp_x - 0.05, ly, 2.30), (lamp_x - 0.085, ly, 2.30), 0.036, AMBER, 16)
            cap = part(f"{d['name']}, lamp lens", 'Lens', smooth=True, angle=40)
            tube_(cap, (lamp_x - 0.049, ly, 2.30), (lamp_x - 0.082, ly, 2.30), 0.034, srgb(0xc98a3a), 16)


def escape_trunk():
    """The escape trunk on the port gallery: steel of 6 mm painted inside, 50 mm of mineral wool under sheet cladding on
    the engine room side; a chequer plate floor; an emergency light and the way-out signs inside; its ladder and hatch are
    the ship's (spec.LADDERS, built by hull_fittings; _escape_ladder when the control room is built alone)."""
    T = E.TRUNK
    x0, x1 = T['x']
    a0, a1 = T['yard']
    t = T['wall']
    top = 2.595                                                         # into the main deck's plating, short of its top
    with component(T['tag']):
        steel = part('Escape trunk, walls', 'Machinery paint')
        clad = part('Escape trunk, insulation cladding', 'Stainless')
        floor = part('Escape trunk, floor', 'Floor plate')
        # the outboard wall, and the after and forward walls that run to the control room's wall
        box(steel, x1 - t, x1 - t + 0.008, a0 + 0.005, a1 - 0.005, -0.004, top, DOOR_GREY, soft=False)
        box(clad, x1 - t + 0.005, x1, a0 + 0.003, a1 - 0.003, -0.007, top - 0.002, CLAD, soft=False)
        box(steel, x0, x1 - 0.005, a0 + t - 0.008, a0 + t, -0.004, top, DOOR_GREY, soft=False)          # after wall
        box(clad, x0 + 0.002, x1 - 0.006, a0, a0 + t - 0.005, -0.007, top - 0.002, CLAD, soft=False)
        box(steel, x0, x1 - 0.005, a1 - t, a1 - t + 0.008, -0.004, top, DOOR_GREY, soft=False)          # forward wall
        box(clad, x0 + 0.002, x1 - 0.006, a1 - t + 0.005, a1, -0.007, top - 0.002, CLAD, soft=False)
        box(floor, x0 + 0.006, x1 - t + 0.004, a0 + t - 0.004, a1 - t + 0.004, -0.009, 0.012, PLATE_GREY, soft=False)
        # the cladding's seams and its bands, outside
        seam = part('Escape trunk, cladding bands', 'Stainless', fine=True)
        for hh in (0.6, 1.3, 2.0):
            box(seam, x1 - 0.001, x1 + 0.004, a0 + 0.006, a1 - 0.006, hh, hh + 0.025, tint(CLAD, 0.86), soft=False)
        # the emergency light: high on its after wall, lit by the emergency switchboard (a lamp of its own lit always)
        lt = part('Escape trunk, emergency light', 'Lamp diffuser', smooth=True, angle=40)
        body = part('Escape trunk, emergency light body', 'Plastic', smooth=True, angle=40)
        box(body, 7.85, 8.25, a0 + t - 0.003, a0 + t + 0.07, 2.28, 2.40, srgb(0xeeeeea))
        box(lt, 7.87, 8.23, a0 + t + 0.068, a0 + t + 0.08, 2.295, 2.385, srgb(0xfff5e0), soft=False)
        # signs: inside, the way out and up; outside, keep clear
        signs = part('Escape trunk, signs', 'Plastic', fine=True)
        marks = part('Escape trunk, sign lettering', 'Marking', fine=True)
        F = wall_face(x1 - t + 0.0005, -1, (a0 + a1) / 2, 1.70)
        G.slab(signs, F, -0.28, 0.28, -0.10, 0.10, 0.0, 0.0015, srgb(0x00843d))
        say(marks, F, 'ESCAPE TRUNK', 0.040, 0.0, 0.035, 0.0017, WHITE, 0.52, 'the trunk\'s sign')
        say(marks, F, 'UP TO MAIN DECK', 0.028, 0.0, -0.020, 0.0017, WHITE, 0.52, 'the trunk\'s sign')
        signs.polygon([F.at(u, v, 0.0019) for u, v in ((0.0, -0.045), (-0.030, -0.075), (0.030, -0.075))], WHITE)
        O = wall_face(x1 - 0.0005, 1, (a0 + a1) / 2, 1.55)
        G.slab(signs, O, -0.30, 0.30, -0.08, 0.08, 0.0, 0.0015, srgb(0x00843d))
        say(marks, O, 'ECR ESCAPE TRUNK', 0.036, 0.0, 0.02, 0.0017, WHITE, 0.56, 'the trunk\'s sign outside')
        say(marks, O, 'KEEP CLEAR', 0.026, 0.0, -0.035, 0.0017, WHITE, 0.56, 'the trunk\'s sign outside')


def _alone():
    """Is the control room built without the ship's fittings (a trial, or the rooms file, rooms.sh)? Then it carries its
    own escape ladder and hatch, which the ship's build gives with her other ladders."""
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opt = dict(zip(argv[::2], argv[1::2]))
    return bool(opt.get('--only')) and 'hull_fittings' not in opt['--only'].split(',')


def _ladder():
    return next(l for l in SP.LADDERS if l['id'] == 'ladder-ecr-escape')


def _escape_ladder():
    if not _alone():
        return []
    import hull_fittings as HF
    keep = SP.LADDERS
    SP.LADDERS = (_ladder(),)
    try:
        return HF.ladders()
    finally:
        SP.LADDERS = keep


def ways():
    if not _alone():
        return []
    import hull_fittings as HF
    keep = SP.LADDERS
    SP.LADDERS = (_ladder(),)
    try:
        return HF.ways()
    finally:
        SP.LADDERS = keep


def ventilation():
    """
    The room's air: the packaged air conditioner on the port gallery (HVC-61) with its fresh air hood and filter, its
    condenser's grille, its panel; the supply up from it and in through the port wall at the deckhead, through its fire
    damper (HVC-62), along the room under the deckhead in a round galvanised duct of 315 mm to three square diffusers; the
    return through a grille high in the port wall and its fire damper (HVC-63) down to the unit; the pressure relief
    damper over the inboard door (HVC-64).
    """
    x0, x1, a0, a1, h0, h1 = E.AIRCON['box']
    S_, R_ = E.SUPPLY, E.RETURN
    with component(E.AIRCON['tag']):
        body = part('ECR air conditioner, cabinet', 'Marine enamel')
        base = part('ECR air conditioner, base frame', 'Machinery paint')
        grille = part('ECR air conditioner, grilles', 'Black anodised')
        fit = part('ECR air conditioner, fittings', 'Plastic', smooth=True, angle=40, fine=True)
        box(base, x0 + 0.02, x1 - 0.02, a0 + 0.02, a1 - 0.02, -0.004, 0.08, DARK)
        box(body, x0, x1, a0, a1, 0.08, h1, UNIT)
        # its panels: a seam every 0.45 m along it, screws at their corners
        for k in range(1, 3):
            yy = a0 + k * (a1 - a0) / 3
            box(body, x0 - 0.003, x0 + 0.002, yy - 0.003, yy + 0.003, 0.10, h1 - 0.02, tint(UNIT, 0.8), soft=False)
        # the condenser's discharge grille on its outboard side, which gives its heat to the engine room
        for j in range(14):
            hh = 0.30 + j * 0.075
            box(grille, x1 - 0.004, x1 + 0.012, a0 + 0.10, a1 - 0.10, hh, hh + 0.035, srgb(0x2b2f31), soft=False)
        # the fresh air hood on its after end, low: a louvred hood, the filter behind it, and the closing flap's handle
        box(body, x0 + 0.12, x1 - 0.12, a0 - 0.16, a0 + 0.004, 0.22, 0.82, tint(UNIT, 0.95))
        for j in range(7):
            hh = 0.26 + j * 0.075
            box(grille, x0 + 0.15, x1 - 0.15, a0 - 0.172, a0 - 0.158, hh, hh + 0.04, srgb(0x2b2f31), soft=False)
        tube_(fit, (x0 + 0.06, a0 - 0.05, 0.52), (x0 + 0.06, a0 - 0.05, 0.705), 0.012, RED, 10)
        box(fit, x0 + 0.040, x0 + 0.08, a0 - 0.07, a0 + 0.002, 0.70, 0.72, RED, soft=False)
        # its control panel on the after end, high: a display and the run, stop and fault lamps
        AF = Face(((x0 + x1) / 2, a0 - 0.001, 1.30), (-1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, -1.0, 0.0))
        panel = part('ECR air conditioner, panel', 'Plastic', fine=True)
        marks = part('ECR air conditioner, lettering', 'Marking', fine=True)
        G.slab(panel, AF, -0.22, 0.22, -0.10, 0.20, 0.0, 0.006, srgb(0x2c3236))
        G.slab(panel, AF, -0.18, 0.02, 0.06, 0.16, 0.006, 0.008, srgb(0x9fe0a0))
        for k, col in enumerate((srgb(0x2f8f4f), RED, srgb(0xd99a1e))):
            G.stud(panel, AF, 0.07 + k * 0.05, 0.11, 0.006, 0.018, 0.012, col, 12)
        say(marks, AF, 'HVC-61  ECR AIR CONDITIONING', 0.018, 0.0, -0.035, 0.0075, WHITE, 0.42, 'the unit\'s panel')
        say(marks, AF, f"{E.AIRCON['kw']} kW COOLING  {E.AIRCON['flow']} m3/h  230 V 60 Hz", 0.012, 0.0, -0.07, 0.0075, WHITE, 0.42, 'the unit\'s panel')
        plate = part('ECR air conditioner, plate', 'Stainless', fine=True)
        BF = Face((x0 - 0.001, (a0 + a1) / 2, 1.45), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), (-1.0, 0.0, 0.0))
        nameplate(plate, marks, BF, 0.0, 0.0, ('HVC-61  JOHANSSON SHIPYARD', 'REFIT 2026  R407C  230 V', 'STOPS WITH ER FANS'), w=0.16, h=0.04)
        warning(plate, BF, 0.0, -0.10, 0.05)
    # ---- the supply: up from the unit, in at the port wall under the deckhead, along the room
    r, hs, ys = S_['r'], S_['h'], S_['yard']
    xu = 8.275                                                          # where it rises from the unit
    with component(S_['damper']):
        duct = part('ECR ventilation, ducts', 'Zinc', smooth=True, angle=40)
        tube_(duct, (S_['x_end'], ys, hs), (xu, ys, hs), r, ZINC, 24)
        tube_(duct, (xu, ys, h1 - 0.03), (xu, ys, hs), r, ZINC, 24, caps=(False, True))
        duct.ball(G.Q(xu, ys, F_ + hs), r, ZINC)                         # the elbow
        # the joints: a flange every 1.5 m, and where it passes the wall a steel collar each side
        for xj in (2.9, 4.6, 5.5, 6.9):
            tube_(duct, (xj - 0.012, ys, hs), (xj + 0.012, ys, hs), r + 0.012, tint(ZINC, 0.9), 24)
        for xc in (E.X1 - 0.07, E.X1 + 0.02):
            tube_(duct, (xc, ys, hs), (xc + 0.05, ys, hs), r + 0.022, srgb(0x6f7678), 24)
        # the fire damper outside the wall: its casing, the actuator and the access cover; its plate
        fd = part('ECR ventilation, fire dampers', 'Machinery paint', smooth=True, angle=40)
        act = part('ECR ventilation, damper actuators', 'Plastic', smooth=True, angle=40)
        tube_(fd, (E.X1 + 0.09, ys, hs), (E.X1 + 0.44, ys, hs), r + 0.035, srgb(0x9aa0a2), 24)
        box(act, E.X1 + 0.18, E.X1 + 0.36, ys - 0.07, ys + 0.07, hs + r + 0.03, hs + r + 0.03 + 0.03, srgb(0x2b2f31))
        box(act, E.X1 + 0.20, E.X1 + 0.24, ys + 0.07, ys + 0.10, hs + r + 0.035, hs + r + 0.055, RED)
        # three diffusers hung under it: a neck and a square plate with its rings of louvres
        dif = part('ECR ventilation, diffusers', 'Marine enamel', smooth=True, angle=30)
        hang = part('ECR ventilation, hangers', 'Shaft steel', smooth=True, angle=40)
        sz = S_['size'] / 2
        for xd in S_['diffusers']:
            box(dif, xd - 0.10, xd + 0.10, ys - 0.10, ys + 0.10, hs - r - 0.065, hs - r + 0.02, tint(WHITE, 0.95), soft=False)
            box(dif, xd - sz, xd + sz, ys - sz, ys + sz, hs - r - 0.10, hs - r - 0.06, WHITE)
            louv = part('ECR ventilation, diffuser louvres', 'Plastic', fine=True)
            for j, k in enumerate((0.06, 0.11, 0.16)):
                box(louv, xd - sz + k, xd + sz - k, ys - sz + k, ys + sz - k, hs - r - 0.104 - 0.004 * j, hs - r - 0.098 + 0.003 * j, srgb(0xd8d6ce), soft=False)
        for xh in (1.8, 3.3, 5.0, 6.6):
            tube_(hang, (xh, ys, hs + r - 0.01), (xh, ys, 2.594), 0.006, STEEL, 8)
            box(hang, xh - 0.02, xh + 0.02, ys - r - 0.01, ys + r + 0.01, hs + r - 0.002, hs + r + 0.006, STEEL, soft=False)
    # ---- the return: a grille high in the port wall, through the wall and its damper, down into the unit
    ya, yb = R_['yard']
    ha, hb = R_['h']
    with component(R_['damper']):
        duct = part('ECR ventilation, ducts', 'Zinc', smooth=True, angle=40)
        box(duct, E.X1 - 0.003, 8.29, ya, yb, ha, hb, ZINC, soft=False)
        box(duct, 8.02, 8.30, ya + 0.003, yb - 0.003, h1 - 0.03, hb - 0.008, ZINC, soft=False)
        fd = part('ECR ventilation, fire dampers', 'Machinery paint', smooth=True, angle=40)
        act = part('ECR ventilation, damper actuators', 'Plastic', smooth=True, angle=40)
        box(fd, E.X1 + 0.08, E.X1 + 0.42, ya - 0.03, yb + 0.03, ha - 0.03, hb + 0.03, srgb(0x9aa0a2))
        box(act, E.X1 + 0.16, E.X1 + 0.34, (ya + yb) / 2 - 0.07, (ya + yb) / 2 + 0.07, hb + 0.03, hb + 0.06, srgb(0x2b2f31))
        box(act, E.X1 + 0.18, E.X1 + 0.22, (ya + yb) / 2 + 0.07, (ya + yb) / 2 + 0.10, hb + 0.035, hb + 0.055, RED)
        gr = part('ECR ventilation, grilles', 'Marine enamel')
        bl = part('ECR ventilation, grille blades', 'Plastic', fine=True)
        F = PORT_WALL(ya, ha)
        G.slab(gr, F, 0.0, yb - ya, 0.0, hb - ha, -0.001, 0.012, WHITE)
        for k in range(8):
            v = 0.025 + k * (hb - ha - 0.05) / 7
            G.slab(bl, F, 0.02, yb - ya - 0.02, v - 0.006, v + 0.006, 0.012, 0.016, srgb(0xd8d6ce))
    # ---- the pressure relief damper over the inboard door
    ya, yb = E.RELIEF['yard']
    ha, hb = E.RELIEF['h']
    with component(E.RELIEF['tag']):
        gr = part('ECR ventilation, grilles', 'Marine enamel')
        bl = part('ECR ventilation, grille blades', 'Plastic', fine=True)
        F = IN_WALL(yb, ha)
        G.slab(gr, F, 0.0, yb - ya, 0.0, hb - ha, -0.001, 0.010, WHITE)
        for k in range(5):
            v = 0.02 + k * (hb - ha - 0.04) / 4
            G.slab(bl, F, 0.015, yb - ya - 0.015, v - 0.005, v + 0.005, 0.010, 0.014, srgb(0xd8d6ce))
    # the dampers' plates, on the gallery side
    marks = part('ECR ventilation, plate lettering', 'Marking', fine=True)
    plates = part('ECR ventilation, plates', 'Plastic', fine=True)
    for tag, yy, hh in ((S_['damper'], ys, hs - r - 0.08), (R_['damper'], (R_['yard'][0] + R_['yard'][1]) / 2, R_['h'][0] - 0.08)):
        with component(tag):
            F = wall_face(E.X1 + 0.0045, 1, yy, hh)
            G.slab(plates, F, -0.10, 0.10, -0.025, 0.025, 0.0, 0.0015, srgb(0xc8102e))
            say(marks, F, f'FIRE DAMPER {tag}', 0.016, 0.0, 0.0, 0.0017, WHITE, 0.18, 'the damper\'s plate')

def build():
    bad = E.wrong()
    if bad:
        raise SystemExit('the engine control room is not built: its arrangement does not hold: ' + '; '.join(bad))
    room()
    console()
    cabinet_doors()
    items()
    ams_cabinet()
    electrical_mimic()
    furniture()
    chairs()
    details()
    doors()
    escape_trunk()
    ventilation()
    return list(_parts.values()) + _escape_ladder()
