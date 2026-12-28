#!/usr/bin/env python3
"""
JS6-602, the engine control room: drawn from the numbers it is built from (ferry/blender/ecr_place.py), the same file the
3D model (ecr.py) reads, so the drawing, the model and the register cannot disagree.

    python3 ferry/yard/drawings/ecr_drawing.py [--png DIR]    writes, beside this file:
        JS6-602-1-engine-control-room-arrangement.svg   plan, transverse section looking forward, longitudinal section, equipment list
        JS6-602-2-engine-control-console.svg            the console: its desk and upstand unfolded bay by bay, its section, its bays
        JS6-602-3-engine-control-room-walls.svg         the four walls in elevation
        JS6-602-4-engine-control-room-doors-escape-ventilation.svg   the two watertight A-60 doors, the escape trunk and its
                                                        ladder, the air conditioning and its ducts and dampers; the audit

The owner, 9 December 2026: "the control room, Cad it out draw it in cad with a proper PID, it should be as good or even
better built than the bridge". 10 December 2026: "Audit the engine control room and it needs water tight doors and
ventilation" (sheet 4, revision A).
"""
import os
import sys
from math import cos, radians, sin

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'blender'))
import cadsheet as C
from cadsheet import FAINT, INK, PAPER, RED, Sheet

import ecr_place as E
import spec as SP
import ga

bad = E.wrong()
if bad:
    raise SystemExit('JS6-602 is not drawn: the room does not hold: ' + '; '.join(bad))

DATE = '10 December 2026'
NAMES = ['JS6-602-1-engine-control-room-arrangement', 'JS6-602-2-engine-control-console', 'JS6-602-3-engine-control-room-walls',
         'JS6-602-4-engine-control-room-doors-escape-ventilation']
c = E.CONSOLE
X0, X1, A0, A1 = E.X0, E.X1, E.A0, E.A1
STEEL = '#5d6a72'
CONSOLE_FILL, WALLBOX, FURN = '#e3e6e2', '#eef0ec', '#f1ece0'

# The equipment list: one number for each thing in the room, used by the balloons on every sheet.
EQUIP = [
    (1, 'ALM-62', 'Console bay A: alarm bay', '80 alarm windows in 8 groups; horn, accept, reset, lamp test, duty selector, watch reset'),
    (2, 'PRP-61', 'Console bay B: No. 1 engine (port)', 'gauges, OS-1 screen, exhaust meter, rack, start, stop, clutch, emergency stop, pitch lever'),
    (3, 'PRP-62', 'Console bay C: propulsion', 'telegraphs, pitch and shaft meters, control location key, talk-back, telephones'),
    (4, 'PRP-63', 'Console bay D: No. 2 engine (starboard)', 'as bay B; OS-2 screen'),
    (5, 'MCR-61', 'Console bay E: pumps', 'mimic of 5 systems, 10 pump starters, 5 line gauges, fans emergency stop'),
    (6, 'ALM-61', 'AMS cabinet', 'controllers, network, UPS 30 min; glazed door'),
    (7, 'ELD-66', 'Electrical mimic', 'buses A and B, 5 generators, breakers, kW, PMS'),
    (8, 'OUT-62', 'Plan chest', 'drawings of the machinery'),
    (9, 'OUT-63', 'Log desk', 'workstation screen, log book, drawer'),
    (10, 'OUT-64', 'Filing cabinet', '4 drawers'),
    (11, 'OUT-65', 'Settee', ''),
    (12, 'OUT-66', 'Chart of the machinery systems', 'over the settee'),
    (13, 'HVC-61', 'Air conditioning unit, package', 'on the port gallery outside the room; 7.5 kW, 1400 m3/h (sheet 4)'),
    (14, 'FIR-61', 'Fire detection panel', ''),
    (15, 'FIR-62', 'Water mist panel', 'release buttons'),
    (16, 'INT-61', 'Automatic telephone exchange', ''),
    (17, 'FIR-63', 'Fire extinguisher, CO2 5 kg', 'with its ISO 7010 sign'),
    (18, 'OUT-67', 'Clock', ''),
    (19, 'OUT-68', 'Chairs, swivel (3)', ''),
    (20, 'OUT-61', 'Room: vinyl deck covering, skirting, signs, fire and safety plan', ''),
    (21, 'ALM-63', 'Main door, watertight A-60', 'hinged, opens out to the centre passage; dogs, indicator to the AMS and bridge'),
    (22, 'ALM-64', 'Escape door, watertight A-60', 'hinged, opens out into the escape trunk'),
    (23, 'OUT-69', 'Escape trunk and ladder', 'A-60 trunk on the port gallery; ladder and hatch to the main deck'),
    (24, 'HVC-62', 'Fire damper, supply', 'in the port wall, outside; with actuator'),
    (25, 'HVC-63', 'Fire damper, return', 'in the port wall, outside; grille 500 x 280'),
    (26, 'HVC-64', 'Pressure relief damper', 'over the main door; weighted flaps, closes on fire'),
    (27, '', 'Supply duct and diffusers', 'Ø315 galvanised under the deckhead; 3 diffusers 420 x 420'),
]
NUM = {t: n for n, t, _, _ in EQUIP if t}


# ============================================================================================ sheet 1: arrangement
def arrangement(png):
    s = Sheet('JS6-602', '1', '4', 'Engine control room: arrangement', 'Plan on the ER platform (4.0 m above the keel), section looking forward, section looking to port. Frames 35 to 42, port side', '1:25', revision='A', date=DATE)
    k = 40.0                                     # 1:25: 40 mm on the paper to the metre
    PX0, PY0 = 70.0, 78.0                        # the plan's corner: yard 21.0 (aft) at the left, x 7.4 (port) at the top
    px = lambda yard: PX0 + (yard - A0) * k
    py = lambda x: PY0 + (X1 - x) * k
    s.text(PX0, PY0 - 44, 'PLAN ON THE PLATFORM, LOOKING DOWN', 3.2, weight='700')
    s.text(PX0, PY0 - 39, 'forward to the right, port at the top', 2.2, c=FAINT)
    # walls: 10 mm plate and 50 mm insulation with its lining
    t = 0.06 * k
    s.rect(px(A0) - t, py(X1) - t, px(A1) + t, py(X0) + t, 'heavy', INK, '#d9ddd8')
    s.rect(px(A0), py(X1), px(A1), py(X0), 'medium', INK, '#fbfaf5')
    s.hatch(px(A0) - t, py(X1) - t, px(A1) + t, py(X1), 2.0)
    s.hatch(px(A0) - t, py(X0), px(A1) + t, py(X0) + t, 2.0)
    s.hatch(px(A0) - t, py(X1), px(A0), py(X0), 2.0)
    s.hatch(px(A1), py(X1), px(A1) + t, py(X0), 2.0)
    s.rect(px(A0), py(X1), px(A1), py(X0), 'medium', INK)
    # windows in the forward wall
    for w0, w1 in E.WINDOWS:
        s.rect(px(A1) - 0.5, py(w1), px(A1) + t + 0.5, py(w0), 'fine', INK, PAPER)
        s.line(px(A1) + t / 2, py(w1), px(A1) + t / 2, py(w0), 'medium', '#2f62b7')
    # the two doors, watertight and A-60, both opening out of the room: the main door into the centre passage, the escape
    # door into its trunk on the port gallery (the trunk and the gallery are on sheet 4)
    for d in E.ROOM_DOORS:
        d0, d1 = d['yard']
        inb = d['wall'] == X0
        wy0, wy1 = (py(X0), py(X0) + t) if inb else (py(X1) - t, py(X1))
        s.rect(px(d0), wy0 - 0.5, px(d1), wy1 + 0.5, 'fine', PAPER, PAPER)
        s.rect(px(d0), wy0, px(d0) + 0.05 * k, wy1, 'fine', INK, STEEL)
        s.rect(px(d1) - 0.05 * k, wy0, px(d1), wy1, 'fine', INK, STEEL)
        out = wy1 if inb else wy0
        sg = 1 if inb else -1                     # the leaf swings out of the room
        L_ = (d['clear'][1] - d['clear'][0]) * k
        hx = px(d['clear'][0])
        s.line(hx, out, hx, out + sg * L_, 'thick')
        s.arc(hx, out, L_, 0 if inb else -90, 90 if inb else 0, 'thin', INK, dash='hidden')
    d0, d1 = E.ROOM_DOORS[0]['yard']
    s.text(px(d0) - 3, py(X0) + t + 6, 'WT DOOR 0.70 x 1.85 CLEAR, A-60', 2.0, 'end', c=FAINT)
    s.text(px(d0) - 3, py(X0) + t + 9, 'opens out to the centre passage', 2.0, 'end', c=FAINT)
    d0, d1 = E.ROOM_DOORS[1]['yard']
    s.text(px(d1) + 3, py(X1) + 5, 'ESCAPE DOOR, WT, A-60:', 2.0, c=FAINT)
    s.text(px(d1) + 3, py(X1) + 8, 'to the trunk (sheet 4)', 2.0, c=FAINT)
    # the supply duct and its diffusers, under the deckhead (hidden), the return and relief grilles
    S_ = E.SUPPLY
    s.rect(px(S_['yard'] - S_['r']), py(X1), px(S_['yard'] + S_['r']), py(S_['x_end']), 'thin', FAINT, 'none', 'hidden')
    for xd in S_['diffusers']:
        h_ = S_['size'] / 2
        s.rect(px(S_['yard'] - h_), py(xd + h_), px(S_['yard'] + h_), py(xd - h_), 'thin', FAINT, 'none', 'hidden')
        s.line(px(S_['yard'] - h_), py(xd + h_), px(S_['yard'] + h_), py(xd - h_), 'thin', FAINT)
        s.line(px(S_['yard'] - h_), py(xd - h_), px(S_['yard'] + h_), py(xd + h_), 'thin', FAINT)
    ra, rb = E.RETURN['yard']
    s.rect(px(ra), py(X1), px(rb), py(X1) + 0.08 * k, 'fine', INK, '#dfe6ee')
    ra, rb = E.RELIEF['yard']
    s.rect(px(ra), py(X0) - 0.08 * k, px(rb), py(X0), 'fine', INK, '#dfe6ee')
    # the console, bay by bay
    for b in E.BAYS:
        x0, x1 = b['x']
        s.rect(px(c['nose']), py(x1), px(c['back']), py(x0), 'medium', INK, CONSOLE_FILL)
        s.line(px(c['desk'][1][0]), py(x1), px(c['desk'][1][0]), py(x0), 'thin', FAINT)
        s.text(px(c['nose']) - 4, py((x0 + x1) / 2) + 1, b['id'], 3.2, 'middle', '700')
        if b['under'] == 'knee':
            s.rect(px(c['nose']), py(x1) + 2, px(c['knee']), py(x0) - 2, 'thin', FAINT, 'none', 'hidden')
    s.line(px(c['nose'] - c['grab']), py(c['x'][1] + 0.06), px(c['nose'] - c['grab']), py(c['x'][0] - 0.06), 'medium', STEEL)
    # things on the walls and the floor
    def furn(bx, tag, fill=WALLBOX, dash=None, label=None):
        x0, x1, a0, a1 = bx[:4]
        s.rect(px(a0), py(x1), px(a1), py(x0), 'fine', INK, fill, dash)
        n = NUM[tag]
        return (px((a0 + a1) / 2), py((x0 + x1) / 2), n)
    marks = [furn(E.AMS_CABINET['box'], 'ALM-61'), furn(E.PLAN_CHEST['box'], 'OUT-62', FURN), furn(E.LOG_DESK['box'], 'OUT-63', FURN),
             furn(E.FILING['box'], 'OUT-64', FURN), furn(E.SETTEE['box'], 'OUT-65', '#d8e0e8'), furn(E.CHART['box'], 'OUT-66', 'none', 'hidden'),
             furn(E.FIRE_PANEL['box'], 'FIR-61'), furn(E.MIST_PANEL['box'], 'FIR-62'),
             furn(E.EXCHANGE['box'], 'INT-61'), furn(E.MIMIC['box'], 'ELD-66', 'none', 'hidden')]
    ex, ea = E.EXTINGUISHER['at']
    s.circle(px(ea), py(ex), E.EXTINGUISHER['r'] * k, 'fine', RED, '#f6e7e2')
    marks.append((px(ea), py(ex), NUM['FIR-63']))
    for ch in E.CHAIRS:
        cx, ca = ch['at']
        s.circle(px(ca), py(cx), E.CHAIR['r'] * k, 'fine', INK, '#dfe6ee')
        s.circle(px(ca), py(cx), 0.05 * k, 'thin', INK)
    marks.append((px(E.CHAIRS[0]['at'][1]), py(E.CHAIRS[0]['at'][0]), NUM['OUT-68']))
    cx, ca = E.CLOCK['at']
    marks.append((px(A0) + 2, py(cx), NUM['OUT-67']))
    for d in E.ROOM_DOORS:
        marks.append((px(sum(d['yard']) / 2), py(d['wall']), NUM[d['tag']]))
    marks.append((px(sum(E.RETURN['yard']) / 2), py(X1) + 1, NUM['HVC-63']))
    marks.append((px(sum(E.RELIEF['yard']) / 2), py(X0) - 1, NUM['HVC-64']))
    marks.append((px(E.SUPPLY['yard']), py(E.SUPPLY['diffusers'][0]), 27))
    # balloons: placed outside the room, round it
    for b in E.BAYS:
        marks.append((px(c['back']) - 3, py(sum(b['x']) / 2), NUM[{'A': 'ALM-62', 'B': 'PRP-61', 'C': 'PRP-62', 'D': 'PRP-63', 'E': 'MCR-61'}[b['id']]]))
    top, bot = py(X1) - t - 12, py(X0) + t + 18
    for (tx, ty, n) in marks:
        if ty < (py(X1) + py(X0)) / 2:
            bx_, by_ = tx, top - (n % 2) * 7
        else:
            bx_, by_ = tx, bot + (n % 2) * 7
        s.balloon(bx_, by_, n, tx, ty)
    # dimensions
    s.dim(px(A0), py(X1) - t, px(A1), py(X1) - t, 30, f'{(A1 - A0) * 1000:.0f}')
    s.dim(px(A1) + t, py(X1), px(A1) + t, py(X0), 18, f'{(X1 - X0) * 1000:.0f}')
    s.dim(px(c['nose']), py(X0) + t, px(c['back']), py(X0) + t, -34, f"{(c['back'] - c['nose']) * 1000:.0f}")
    s.dim(px(c['back']), py(X0) + t, px(A1), py(X0) + t, -34, f"{(A1 - c['back']) * 1000:.0f}")
    s.dim(px(A0), py(X0) + t, px(c['nose']), py(X0) + t, -34, f"{(c['nose'] - A0) * 1000:.0f}")
    s.dim(px(A1) + t, py(c['x'][1]), px(A1) + t, py(c['x'][0]), 34, f"{(c['x'][1] - c['x'][0]) * 1000:.0f}")
    for w0, w1 in E.WINDOWS:
        s.dim(px(A1) + t, py(w1), px(A1) + t, py(w0), 8, f'{(w1 - w0) * 1000:.0f}', size=2.0)
    s.text(px(A1) + t + 52, py(X1) + 3, 'FWD', 2.6, weight='700')
    s.arrow(px(A1) + t + 62, py(X1) + 2, 0, 3)
    s.text(px(A0) - 6, py(X1) - 2, 'Fr 35', 2.2, 'end', c=FAINT)
    s.text(px(A1) + 3, py(X1) - t - 3, 'Fr 42', 2.2, c=FAINT)
    s.text(px(A0) + 2, py(X1) - t - 4, 'MSB ROOM AFT (JS8-865)', 2.0, c=FAINT) if False else None
    s.text(px(A0) - 6, py(X0) + 3, 'CENTRE PASSAGE, x 0.9', 2.0, 'end', c=FAINT)
    s.text(px(A0) - 6, py(X1) + 3, 'SHIP\'S SIDE, PORT', 2.0, 'end', c=FAINT) if False else None
    s.text(px(A1) + t + 4, py(X0) + 12, 'ENGINE ROOM BEYOND', 2.0, c=FAINT)
    s.text(px(A1) + t + 4, py(X0) + 21, 'WINDOWS: A-60 GLAZING', 2.0, weight='700')
    s.text(px(A1) + t + 4, py(X0) + 15, 'THE WINDOWS', 2.0, c=FAINT)
    s.line(px(A0) - 4, py(2.95), px(A1) + t + 4, py(2.95), 'thin', FAINT, dash='center')
    s.text(px(A0) - 6, py(2.95) + 1, 'B', 4.0, 'end', '700')
    s.text(px(A1) + t + 14, py(2.95) + 1, 'B', 4.0, 'start', '700')
    s.line(px(23.8), py(X1) - t - 2, px(23.8), py(X0) + t + 2, 'thin', FAINT, dash='center')
    s.text(px(23.8) - 3, py(X1) - t - 3, 'A', 4.0, 'end', '700')
    s.text(px(23.8) - 3, py(X0) + t + 7, 'A', 4.0, 'end', '700')

    # ---- section A-A: looking forward at the console, through the room at the chairs
    SX0, SY0 = 70.0, 520.0                       # floor line at y SY0; port at the left
    sx = lambda x: SX0 + (X1 - x) * k
    sy = lambda h: SY0 - h * k
    s.text(SX0, sy(E.DECK_OVER) - 20, 'SECTION A-A, LOOKING FORWARD', 3.2, weight='700')
    s.rect(sx(X1) - t, sy(E.DECK_OVER) - 0.012 * k, sx(X0) + t, sy(0) + 0.012 * k, 'heavy', INK, '#d9ddd8')
    s.rect(sx(X1), sy(E.DECK_OVER), sx(X0), sy(0), 'medium', INK, PAPER)
    s.hatch(sx(X1) - t, sy(E.DECK_OVER) - 0.012 * k, sx(X0) + t, sy(E.DECK_OVER), 1.6)
    s.hatch(sx(X1) - t, sy(0), sx(X0) + t, sy(0) + 0.012 * k, 1.6)
    s.line(sx(X1), sy(c.get('clear', 2.25)), sx(X0), sy(2.25), 'thin', FAINT, dash='hidden')
    s.text(sx(X0) - 2, sy(2.25) - 1, 'under the light fittings 2.25', 1.9, 'end', c=FAINT)
    for w0, w1 in E.WINDOWS:
        s.rect(sx(w1), sy(E.HEAD), sx(w0), sy(E.SILL), 'fine', '#2f62b7', '#e5ecf6')
    for b in E.BAYS:
        x0, x1 = b['x']
        s.rect(sx(x1), sy(c['up'][1][1]), sx(x0), sy(0), 'medium', INK, CONSOLE_FILL)
        s.line(sx(x1), sy(c['desk'][0][1]), sx(x0), sy(c['desk'][0][1]), 'thin', INK)
        s.line(sx(x1), sy(c['desk'][1][1]), sx(x0), sy(c['desk'][1][1]), 'thin', FAINT)
        if b['under'] == 'cabinet':
            mid = (x0 + x1) / 2
            s.rect(sx(x1) + 0.6, sy(c['apron'] - 0.012), sx(mid) - 0.2, sy(c['toe'][0] + 0.012), 'thin', INK)
            s.rect(sx(mid) + 0.2, sy(c['apron'] - 0.012), sx(x0) - 0.6, sy(c['toe'][0] + 0.012), 'thin', INK)
        else:
            s.rect(sx(x1) + 1, sy(0.72), sx(x0) - 1, sy(0.0), 'thin', FAINT, '#f7f6f0')
        s.text(sx((x0 + x1) / 2), sy(1.10), b['id'], 3.0, 'middle', '700')
        s.text(sx((x0 + x1) / 2), sy(1.10) + 4, b['name'], 1.9, 'middle', c=FAINT)
    s.dim(sx(X1), sy(0), sx(X1), sy(E.DECK_OVER), 14, f'{E.DECK_OVER * 1000:.0f}')
    s.dim(sx(X0), sy(0), sx(X0), sy(c['desk'][0][1]), -10, f"{c['desk'][0][1] * 1000:.0f}")
    s.dim(sx(X0), sy(0), sx(X0), sy(c['up'][1][1]), -20, f"{c['up'][1][1] * 1000:.0f}")
    s.dim(sx(X0) + t, sy(E.SILL), sx(X0) + t, sy(E.HEAD), -30, f'{(E.HEAD - E.SILL) * 1000:.0f}') if False else None
    s.dim(sx(E.WINDOWS[1][1]), sy(E.SILL), sx(E.WINDOWS[1][1]), sy(E.HEAD), 6, f'{(E.HEAD - E.SILL) * 1000:.0f}', size=2.0)
    s.dim(sx(E.WINDOWS[1][1]), sy(0), sx(E.WINDOWS[1][1]), sy(E.SILL), 6, f'{E.SILL * 1000:.0f}', size=2.0)
    s.text(sx(X1) - 3, sy(0) + 8, 'PORT', 2.2, c=FAINT)
    s.text(sx(X0) + 3, sy(0) + 8, 'INBOARD', 2.2, 'end', c=FAINT)
    s.text(sx(X1), sy(0) + 14, 'ER platform 4.0 m above the keel; main deck over, 2.6 m above it', 2.0, c=FAINT)

    # ---- section B-B: looking to port, through the console and the room's length
    BX0, BY0 = 330.0, 230.0
    syb = lambda h: BY0 - h * k
    bx = lambda yard: BX0 + (yard - A0) * k
    s.text(BX0, syb(E.DECK_OVER) - 20, 'SECTION B-B, LOOKING TO PORT (through bay D and its chair)', 3.2, weight='700')
    s.rect(bx(A0) - t, syb(E.DECK_OVER) - 0.012 * k, bx(A1) + t, syb(0) + 0.012 * k, 'heavy', INK, '#d9ddd8')
    s.rect(bx(A0), syb(E.DECK_OVER), bx(A1), syb(0), 'medium', INK, PAPER)
    s.hatch(bx(A0) - t, syb(E.DECK_OVER) - 0.012 * k, bx(A1) + t, syb(E.DECK_OVER), 1.6)
    s.hatch(bx(A0) - t, syb(0), bx(A1) + t, syb(0) + 0.012 * k, 1.6)
    s.rect(bx(A1), syb(E.HEAD), bx(A1) + t, syb(E.SILL), 'fine', '#2f62b7', '#e5ecf6')
    prof = [(c['face'] + c['toe'][1], 0.0), (c['back'], 0.0), (c['back'], c['up'][1][1]), c['up'][1], c['desk'][1], c['desk'][0],
            (c['nose'], c['desk'][0][1] - 0.045), (c['face'], c['apron']), (c['face'], c['toe'][0]), (c['face'] + c['toe'][1], c['toe'][0])]
    s.poly([(bx(a), syb(h)) for a, h in prof], 'medium', INK, CONSOLE_FILL, close=True)
    # wall things seen beyond: the AMS cabinet, the mimic, the plan chest, the log desk (on the after wall, in section here)
    for bx_ in (E.AMS_CABINET['box'], E.MIMIC['box'], E.PLAN_CHEST['box'], E.LOG_DESK['box']):
        s.rect(bx(bx_[2]), syb(bx_[5]), bx(bx_[3]), syb(bx_[4]), 'fine', FAINT, 'none', 'hidden')
    ch = E.CHAIRS[1]
    ca = ch['at'][1]
    cs = E.CHAIR
    s.rect(bx(ca) - 0.22 * k, syb(cs['seat']), bx(ca) + 0.22 * k, syb(cs['seat'] - 0.06), 'fine', INK, '#dfe6ee')
    s.rect(bx(ca) - 0.26 * k, syb(cs['back'][1]), bx(ca) - 0.21 * k, syb(cs['back'][0]), 'fine', INK, '#dfe6ee')
    s.line(bx(ca), syb(cs['seat'] - 0.06), bx(ca), syb(0.06), 'medium')
    s.line(bx(ca) - cs['base'] * k, syb(0.04), bx(ca) + cs['base'] * k, syb(0.04), 'medium')
    # an engineer seated at the console, to show its reach: eye 1.20 m, sight line over the upstand to the windows
    s.circle(bx(ca) + 0.02 * k, syb(1.20), 0.10 * k, 'thin', FAINT)
    s.line(bx(ca) + 0.08 * k, syb(1.20), bx(A1), syb(1.20 + (A1 - ca - 0.08) * (c['up'][1][1] + 0.005 - 1.20) / (c['up'][1][0] - ca - 0.08)), 'thin', RED, dash='hidden')
    s.text(bx(ca) + 0.15 * k, syb(1.20) - 2, 'seated eye 1200: the sight line clears the upstand', 1.9, c=RED)
    s.dim(bx(A0), syb(0), bx(c['nose']), syb(0), -10, f"{(c['nose'] - A0) * 1000:.0f}")
    s.dim(bx(c['nose']), syb(0), bx(c['back']), syb(0), -10, f"{(c['back'] - c['nose']) * 1000:.0f}")
    s.dim(bx(c['back']), syb(0), bx(A1), syb(0), -10, f"{(A1 - c['back']) * 1000:.0f}")
    s.text(bx(A0) + 2, syb(E.DECK_OVER) + 4, 'AFT: MSB ROOM BEYOND THE BULKHEAD', 1.9, c=FAINT)
    s.text(bx(A1) - 2, syb(E.DECK_OVER) + 4, 'FWD: ENGINE ROOM', 1.9, 'end', c=FAINT)
    # the equipment list, the notes
    s.text(C.W - 186, 30, 'EQUIPMENT', 3.0, weight='700')
    y = s.table(C.W - 186, 34, ('No.', 'TAG', 'ITEM', 'NOTES'), (9, 18, 62, 87), [(n, t_, i, nn) for n, t_, i, nn in EQUIP], 2.0)
    s.note_box(C.W - 186, y + 8, 176, 'NOTES', [
        'Every measure on this sheet is read from ferry/blender/ecr_place.py, the numbers the 3D model is built from; change the room there and draw again.',
        'The room is an A-60 control station (SOLAS II-2/9): steel bulkheads, insulated; both doors are A-60 and watertight, so the room is also the dry citadel of the machinery spaces. Doors, escape and ventilation: sheet 4.',
        'Nothing stands within 300 mm of a window\'s glass (JSY-STD-405), so the panes can be cleaned and the engine room seen over the console.',
        'The windows stand in the A-60 boundary to the engine room (SOLAS II-2/9.4.1.3): A-60 fire-rated glazing, type approved, in A-60 frames.',
        'Two means of escape from the room (SOLAS II-2/13.4.1.4): the main door to the centre passage, and the escape door to an A-60 trunk and ladder up to the main deck, the continuous fire shelter. Both open out of the room.',
        'The console of 1975 is kept: five bays, its lamps, gauges and push buttons; the refit added the screens, the AMS cabinet and the electrical mimic.',
        'Deck covering: vinyl on the platform\'s plates; floor loading 5 kN/m2.'], 2.1)
    s.frame()
    return s.finish(HERE, NAMES[0], png)


# ============================================================================================ sheet 2: the console
def console(png):
    s = Sheet('JS6-602', '2', '4', 'Engine control console', 'The desk and the upstand of the five bays, unfolded and seen from the watchkeeper\'s chair; the console\'s section; what is in each bay', '1:10', revision='A', date=DATE)
    k = 100.0                                   # 1:10: 100 mm to the metre
    UX = 34.0
    up_len = E.UP_LEN if hasattr(E, 'UP_LEN') else ((c['up'][1][0] - c['up'][0][0]) ** 2 + (c['up'][1][1] - c['up'][0][1]) ** 2) ** 0.5
    desk_len = ((c['desk'][1][0] - c['desk'][0][0]) ** 2 + (c['desk'][1][1] - c['desk'][0][1]) ** 2) ** 0.5
    total = c['x'][1] - c['x'][0]
    k = min(k, 600.0 / total)                   # it fits the sheet: 1:10 asked, the scale drawn stated
    scale_note = f'1:{1000 / k:.1f}'.replace('.0', '')
    s.scale = scale_note
    UP_Y = 80.0                                 # the upstand's top edge on the paper
    DESK_Y = UP_Y + up_len * k + 10             # the desk's far edge (it meets the upstand) on the paper
    ux = lambda u: UX + u * k
    s.text(UX, UP_Y - 14, f'THE UPSTAND (top) AND THE DESK (below), UNFOLDED; SEEN FROM THE CHAIRS, PORT AT THE LEFT ({scale_note})', 3.0, weight='700')
    for b in E.BAYS:
        u0, u1 = E.bay_u(b['id'])
        for y0, L in ((UP_Y, up_len), (DESK_Y, desk_len)):
            s.rect(ux(u0), y0, ux(u1), y0 + L * k, 'medium', INK, '#3a4246')
            s.rect(ux(u0) + 1.2, y0 + 1.2, ux(u1) - 1.2, y0 + L * k - 1.2, 'thin', '#69757a')
        s.text(ux((u0 + u1) / 2), UP_Y - 4, f"BAY {b['id']}  {b['name']}", 2.6, 'middle', '700')
        s.text(ux((u0 + u1) / 2), DESK_Y + desk_len * k + 6, {'A': 'ALM-62', 'B': 'PRP-61', 'C': 'PRP-62', 'D': 'PRP-63', 'E': 'MCR-61'}[b['id']], 2.4, 'middle', '700')
    W_, LT, AMB, RD, GR = '#f4f2ea', '#d8dcd9', '#e7a93a', '#d1402f', '#55b06a'
    # each face's v runs up it from its near edge; on the paper, up the upstand is up the sheet, and the desk's near edge is at its foot
    def P(q):
        if q['on'] == 'up':
            return ux(q['u']), UP_Y + (up_len - q['v']) * k
        return ux(q['u']), DESK_Y + (desk_len - q['v']) * k
    for q in E.ITEMS:
        x, y = P(q)
        kd = q['kind']
        if kd == 'alarm':
            w, h = E.ANN['w'] * k, E.ANN['h'] * k
            red = q['legend'] in ('SHUT DOWN', 'OIL MIST', 'OVERSPEED', 'BLACKOUT', 'FIRE', 'CO2 RELEASED', 'WATER MIST')
            s.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 'thin', INK, '#f3c9c2' if red else '#f3e1b5')
            s.text(x, y + 0.5, q['legend'], 1.15, 'middle', '600')
        elif kd == 'title':
            s.text(x, y, q['legend'], 1.7, 'middle', '700', c=W_)
        elif kd in ('gauge', 'pitch', 'shaft', 'line-gauge'):
            r = q['r'] * k
            s.circle(x, y, r + 0.7, 'fine', INK, '#1c2022')
            s.circle(x, y, r, 'thin', INK, W_)
            for j in range(11):
                a = radians(-135 + 27 * j)
                s.line(x + sin(a) * r * 0.82, y - cos(a) * r * 0.82, x + sin(a) * r * 0.95, y - cos(a) * r * 0.95, 'thin', INK)
            s.line(x, y, x + sin(radians(-40)) * r * 0.8, y - cos(radians(-40)) * r * 0.8, 'fine', RD)
            s.text(x, y + r + 2.4, q.get('legend', ''), 1.5, 'middle', c=W_)
        elif kd == 'telegraph':
            r = q['r'] * k
            s.circle(x, y, r + 1, 'medium', INK, '#1c2022')
            s.circle(x, y, r, 'thin', INK, W_)
            for j, wd in enumerate(('F.AST', 'H.AST', 'S.AST', 'STOP', 'S.AH', 'H.AH', 'F.AH')):
                a = radians(-90 + 30 * j)
                s.text(x + sin(a) * r * 0.66, y - cos(a) * r * 0.66 + 0.6, wd, 1.3, 'middle', '700')
            s.line(x, y, x, y - r * 0.85, 'medium', RD)
            s.text(x, y + r + 3, q['legend'], 1.6, 'middle', c=W_)
        elif kd == 'screen':
            w, h = q['w'] * k, q['h'] * k
            s.rect(x - w / 2 - 1.8, y - h / 2 - 2.2, x + w / 2 + 1.8, y + h / 2 + 1.8, 'fine', INK, '#1a1d20')
            s.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 'thin', INK, '#0d1418')
            s.rect(x - w / 2 + 0.4, y - h / 2 + 0.4, x + w / 2 - 0.4, y - h / 2 + 2.2, 'thin', '#2050a0', '#2050a0')
            s.text(x, y + 1, f"OS-{q['engine']}  23.6 in", 2.2, 'middle', '700', c='#9fe6ae')
        elif kd in ('exhaust', 'rack'):
            s.rect(x - 4.5, y - 4.5, x + 4.5, y + 4.5, 'fine', INK, '#1c2022')
            s.circle(x, y - 0.6, 3.6, 'thin', INK, W_) if kd == 'exhaust' else s.rect(x - 3.5, y - 1.5, x + 3.5, y + 1.5, 'thin', INK, W_)
            s.text(x, y + 7, 'EXHAUST' if kd == 'exhaust' else 'FUEL RACK', 1.4, 'middle', c=W_)
        elif kd == 'mimic-line':
            col = {'sw': '#2f8a4a', 'fw': '#2f62b7', 'lo': '#d9802a', 'fo': '#7a4a26'}[q['system']]
            s.line(x, y, x + q['length'] * k, y, 'heavy', col)
            s.text(x, y - 2.2, q['legend'], 1.5, c=W_)
        elif kd == 'pump':
            s.circle(x, y, 2.6, 'fine', INK, W_)
            s.text(x, y + 0.6, q['legend'], 1.1, 'middle', '700')
            s.circle(x - 3.6, y + 4.2, 1.1, 'thin', INK, GR)
            s.circle(x + 3.6, y + 4.2, 1.1, 'thin', INK, RD)
        elif kd in ('push', 'start', 'stop', 'clutch-in', 'clutch-out'):
            col = {'start': GR, 'stop': RD, 'clutch-in': GR, 'clutch-out': '#1c2022'}.get(kd, {'black': '#1c2022', 'amber': AMB, 'white': W_, 'green': GR}.get(q.get('colour'), LT))
            s.circle(x, y, 1.9, 'fine', INK, col)
            s.text(x, y + 4.0, ' '.join(q.get('legend', ())), 1.15, 'middle', c=W_)
        elif kd == 'estop':
            s.circle(x, y, 3.0, 'fine', INK, '#f2c200')
            s.circle(x, y, 2.0, 'fine', INK, RD)
            s.text(x, y + 5.0, 'EMERGENCY STOP', 1.2, 'middle', '700', c=W_)
        elif kd == 'lever':
            s.rect(x - 1.2, y - 9, x + 1.2, y + 9, 'thin', INK, '#1c2022')
            s.rect(x - 3, y - 2, x + 3, y + 2, 'fine', INK, LT)
            s.text(x + 4, y - 7, 'AHEAD', 1.2, c=W_)
            s.text(x + 4, y + 8, 'ASTERN', 1.2, c=W_)
            s.text(x, y + 12, 'PITCH LEVER', 1.3, 'middle', '700', c=W_)
        elif kd == 'keyboard':
            w, h = q['w'] * k, q['h'] * k
            s.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 'fine', INK, '#24282b')
            for j in range(5):
                s.line(x - w / 2 + 2, y - h / 2 + 2 + j * (h - 4) / 4, x + w / 2 - 9, y - h / 2 + 2 + j * (h - 4) / 4, 'thin', '#69757a')
            s.circle(x + w / 2 - 4.5, y, 2.3, 'thin', INK, '#4a5155')
        elif kd in ('phone', 'talkback'):
            s.rect(x - 5, y - 3, x + 5, y + 3, 'fine', INK, '#1c2022')
            s.text(x, y + 5.6, ' '.join(q.get('legend', ())), 1.2, 'middle', c=W_)
        elif kd in ('key', 'selector'):
            s.circle(x, y, 2.6, 'fine', INK, '#c9cdcf')
            s.line(x - 1.8, y, x + 1.8, y, 'fine', INK)
            s.text(x, y + 5.2, ' '.join(q.get('legend', ())), 1.2, 'middle', c=W_)
        elif kd == 'location':
            for j, wd in enumerate(('BRIDGE', 'ECR')):
                s.rect(x - 6 + j * 6.5, y - 1.6, x - 0.5 + j * 6.5, y + 1.6, 'thin', INK, AMB if j == 0 else GR)
                s.text(x - 3.25 + j * 6.5, y + 4.2, wd, 1.1, 'middle', c=W_)
        elif kd == 'plate':
            w, h = q['w'] * k, q['h'] * k
            s.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 'thin', INK, '#c9cdcf')
            for j, ln in enumerate(q['lines']):
                s.text(x, y - h / 2 + 2.6 + j * 2.6, ln, 1.25, 'middle')
    # the dimensions along the console
    yb = DESK_Y + desk_len * k + 14
    us = [0.0] + [E.bay_u(b['id'])[1] for b in E.BAYS]
    for a, b in zip(us, us[1:]):
        s.dim(ux(a), yb, ux(b), yb, -4, f'{(b - a) * 1000:.0f}', size=2.0)
    s.dim(ux(0), yb + 10, ux(total), yb + 10, -4, f'{total * 1000:.0f}')
    s.dim(ux(total) + 3, UP_Y, ux(total) + 3, UP_Y + up_len * k, -6, f'{up_len * 1000:.0f}', size=2.0)
    s.dim(ux(total) + 3, DESK_Y, ux(total) + 3, DESK_Y + desk_len * k, -6, f'{desk_len * 1000:.0f}', size=2.0)

    # ---- the console's section, 1:5
    k5 = 200.0
    SX, SY = 60.0, 450.0
    sx = lambda a: SX + (a - c['nose'] + 0.10) * k5
    sy = lambda h: SY - h * k5 * 0.5
    s.text(SX, 296, 'SECTION THROUGH A CABINET BAY AND AN ENGINE BAY (1:10)', 3.0, weight='700')
    k5 = 100.0
    sy = lambda h: SY - h * k5
    for off, kind in ((0.0, 'cabinet'), (1.30, 'knee')):
        sx = lambda a, off=off: SX + 10 + (a - c['nose'] + off) * k5 + off * 80
        if kind == 'cabinet':
            prof = [(c['face'] + c['toe'][1], 0.0), (c['back'], 0.0), (c['back'], c['up'][1][1]), c['up'][1], c['desk'][1], c['desk'][0],
                    (c['nose'], c['desk'][0][1] - 0.045), (c['face'], c['apron']), (c['face'], c['toe'][0]), (c['face'] + c['toe'][1], c['toe'][0])]
        else:
            prof = [(c['knee'], 0.0), (c['back'], 0.0), (c['back'], c['up'][1][1]), c['up'][1], c['desk'][1], c['desk'][0],
                    (c['nose'], c['desk'][0][1] - 0.045), (c['nose'] + 0.05, 0.72), (c['knee'], 0.72)]
        s.poly([(sx(a), sy(h)) for a, h in prof], 'thick', INK, CONSOLE_FILL, close=True)
        s.line(sx(c['nose']) - 30, sy(0), sx(c['back']) + 25, sy(0), 'medium')
        s.hatch(sx(c['nose']) - 30, sy(0), sx(c['back']) + 25, sy(0) + 3, 1.4)
        s.circle(sx(c['nose'] - c['grab']), sy(c['desk'][0][1] - 0.018), 0.016 * k5, 'fine', INK, '#c9cdcf')
        s.dim(sx(c['back']), sy(0), sx(c['back']), sy(c['up'][1][1]), -14, f"{c['up'][1][1] * 1000:.0f}", size=2.0)
        s.dim(sx(c['nose']), sy(0), sx(c['nose']), sy(c['desk'][0][1]), 14 if kind == 'knee' else 22, f"{c['desk'][0][1] * 1000:.0f}", size=2.0)
        s.dim(sx(c['nose']), sy(0) + 3, sx(c['back']), sy(0) + 3, -8, f"{(c['back'] - c['nose']) * 1000:.0f}", size=2.0)
        s.text(sx((c['nose'] + c['back']) / 2), sy(0) + 20, 'CABINET BAY (A, C, E)' if kind == 'cabinet' else 'ENGINE BAY (B, D): KNEE ROOM', 2.2, 'middle', '700')
        if kind == 'knee':
            s.dim(sx(c['nose'] + 0.05), sy(0), sx(c['nose'] + 0.05), sy(0.72), 10, '720', size=2.0)
        ang = 'desk 8 deg, upstand 66 deg' if kind == 'cabinet' else ''
        if ang:
            s.text(sx(c['back']) + 4, sy(1.0), ang, 1.9, c=FAINT)
    # the bays
    s.text(380, 296, 'THE BAYS', 3.0, weight='700')
    rows = []
    for b in E.BAYS:
        its = [q for q in E.ITEMS if E.bay_u(b['id'])[0] <= q['u'] < E.bay_u(b['id'])[1]]
        kinds = {}
        for q in its:
            kinds[q['kind']] = kinds.get(q['kind'], 0) + 1
        rows.append((b['id'], {'A': 'ALM-62', 'B': 'PRP-61', 'C': 'PRP-62', 'D': 'PRP-63', 'E': 'MCR-61'}[b['id']], b['name'],
                     f"{(b['x'][1] - b['x'][0]) * 1000:.0f}", 'cabinet' if b['under'] == 'cabinet' else 'knee room',
                     ', '.join(f'{n} {kd}' for kd, n in sorted(kinds.items()) if kd != 'title')))
    y = s.table(380, 300, ('BAY', 'TAG', 'NAME', 'WIDTH', 'UNDER', 'ON IT'), (10, 16, 32, 13, 18, 172), rows, 2.0)
    s.note_box(380, y + 8, 260, 'NOTES', [
        'Push buttons 30 mm, illuminated where they show a state (pump running green, stopped red). Emergency stops under a hinged clear cover, wired to each engine\'s safety system without the AMS.',
        'Alarm windows 90 x 22 mm, red for a shut-down or fire, amber for the rest; their words as JS8-862.',
        'The pitch levers are the 1975 pneumatic setters; the bridge has the same, and the control location key (bay C) gives one or the other.',
        'Field plates: 3 mm aluminium, black anodised, screwed every 300 mm; desk top: dark laminate; enamel RAL 7035 equivalent.'], 2.0)
    s.frame()
    return s.finish(HERE, NAMES[1], png)


# ============================================================================================ sheet 3: the walls
def walls(png):
    s = Sheet('JS6-602', '4', '4', 'Engine control room: wall elevations', 'The after bulkhead, the forward bulkhead with its windows, the port and inboard walls, each seen from inside the room', '1:25', revision='A', date=DATE)
    k = 40.0
    Hh = E.DECK_OVER

    def wall(ox, oy, title, length, items, openings=(), flip=False):
        """A wall from inside: ox at its left end, oy the floor line; items as (left, right, h0, h1, label, fill, dash)."""
        s.text(ox, oy - Hh * k - 10, title, 3.0, weight='700')
        s.rect(ox, oy - Hh * k, ox + length * k, oy, 'medium', INK, '#f7f6f0')
        s.hatch(ox, oy, ox + length * k, oy + 3, 1.4)
        s.line(ox, oy - 2.25 * k, ox + length * k, oy - 2.25 * k, 'thin', FAINT, dash='hidden')
        s.line(ox, oy - 0.10 * k, ox + length * k, oy - 0.10 * k, 'thin', INK)
        for l, r, h0, h1, fill in openings:
            s.rect(ox + l * k, oy - h1 * k, ox + r * k, oy - h0 * k, 'fine', INK, fill)
        for l, r, h0, h1, label, fill, dash in items:
            s.rect(ox + l * k, oy - h1 * k, ox + r * k, oy - h0 * k, 'fine', INK, fill, dash)
            if label:
                s.balloon(ox + (l + r) / 2 * k, oy - Hh * k - 3 if h1 > 1.2 else oy + 9, label, ox + (l + r) / 2 * k, oy - (h0 + h1) / 2 * k, r=2.8, size=2.3)
        s.dim(ox, oy, ox + length * k, oy, -14, f'{length * 1000:.0f}')
        s.dim(ox + length * k, oy, ox + length * k, oy - Hh * k, -8, f'{Hh * 1000:.0f}', size=2.0)

    # the after bulkhead, seen looking aft: port at the right
    L = X1 - X0
    ax = lambda x: X1 - x if False else x - X0     # looking aft, port (x larger) is on the right
    def aft(bx, num, fill=WALLBOX, dash=None):
        return (ax(bx[0]), ax(bx[1]), bx[4], bx[5], num, fill, dash)
    items = [aft(E.AMS_CABINET['box'], NUM['ALM-61']), aft(E.MIMIC['box'], NUM['ELD-66'], '#e5ecf6'), aft(E.PLAN_CHEST['box'], NUM['OUT-62'], FURN),
             aft(E.LOG_DESK['box'], NUM['OUT-63'], FURN), aft(E.FILING['box'], NUM['OUT-64'], FURN)]
    items.append((ax(5.95 - 0.32), ax(5.95 + 0.32), 1.55 - 0.24, 1.55 + 0.24, NUM['OUT-61'], '#f4f2ea', None))
    cx_ = ax(E.CLOCK['at'][0])
    wall(40, 170, 'AFTER BULKHEAD (Fr 35), LOOKING AFT', L, items)
    s.text(40 + ax(5.95) * k, 170 - 1.55 * k + 1, 'FIRE PLAN', 1.8, 'middle', '700')
    s.circle(40 + cx_ * k, 170 - E.CLOCK['h'] * k, E.CLOCK['r'] * k, 'fine', INK, PAPER)
    s.balloon(40 + cx_ * k + 8, 170 - Hh * k - 3, NUM['OUT-67'], 40 + cx_ * k, 170 - E.CLOCK['h'] * k, r=2.8, size=2.3)
    s.text(40, 186, 'INBOARD', 2.0, c=FAINT)
    s.text(40 + L * k, 186, 'PORT', 2.0, 'end', c=FAINT)
    # the forward bulkhead, looking forward: port on the left
    fx = lambda x: X1 - x
    ops = [(fx(w1), fx(w0), E.SILL, E.HEAD, '#e5ecf6') for w0, w1 in E.WINDOWS]
    items = []
    for b in E.BAYS:
        items.append((fx(b['x'][1]), fx(b['x'][0]), 0.0, c['up'][1][1], None, CONSOLE_FILL, None))
    wall(340, 170, 'FORWARD BULKHEAD (Fr 42), LOOKING FORWARD: THE WINDOWS OVER THE CONSOLE', L, items, ops)
    for b in E.BAYS:
        s.text(340 + fx(sum(b['x']) / 2) * k, 170 - 0.45 * k, b['id'], 3.0, 'middle', '700')
    for w0, w1 in E.WINDOWS:
        s.dim(340 + fx(w1) * k, 170 - E.HEAD * k, 340 + fx(w0) * k, 170 - E.HEAD * k, 4, f'{(w1 - w0) * 1000:.0f}', size=2.0)
    s.dim(340 + fx(E.WINDOWS[0][0]) * k + 4, 170, 340 + fx(E.WINDOWS[0][0]) * k + 4, 170 - E.SILL * k, -4, f'{E.SILL * 1000:.0f}', size=2.0)
    s.text(340, 186, 'PORT', 2.0, c=FAINT)
    s.text(340 + L * k, 186, 'INBOARD', 2.0, 'end', c=FAINT)
    # the port wall, looking to port: forward on the right
    Ly = A1 - A0
    py_ = lambda a: a - A0
    items = [(py_(E.SETTEE['box'][2]), py_(E.SETTEE['box'][3]), E.SETTEE['box'][4], E.SETTEE['box'][5], NUM['OUT-65'], '#d8e0e8', None),
             (py_(E.CHART['box'][2]), py_(E.CHART['box'][3]), E.CHART['box'][4], E.CHART['box'][5], NUM['OUT-66'], '#f4f2ea', None),
             (py_(E.RETURN['yard'][0]), py_(E.RETURN['yard'][1]), E.RETURN['h'][0], E.RETURN['h'][1], NUM['HVC-63'], '#dfe6ee', None),
             (py_(c['nose']), py_(c['back']), 0.0, c['up'][1][1], None, CONSOLE_FILL, 'hidden')]
    de = E.ROOM_DOORS[1]
    WD = E.WT_DOOR
    fr = WD['frame']
    ops = [(py_(de['yard'][0]), py_(de['yard'][1]), 0.0, WD['head'] + fr, '#c9cfd2'),
           (py_(de['clear'][0]), py_(de['clear'][1]), WD['sill'], WD['head'], '#dde2e4')]
    wall(40, 400, 'PORT WALL, LOOKING TO PORT (the settee, the chart, the return grille, the escape door)', Ly, items, ops)
    S_ = E.SUPPLY
    s.circle(40 + py_(S_['yard']) * k, 400 - S_['h'] * k, S_['r'] * k, 'fine', INK, '#dfe6ee')
    s.balloon(40 + py_(S_['yard']) * k + 6, 400 - Hh * k - 3, NUM['HVC-62'], 40 + py_(S_['yard']) * k, 400 - S_['h'] * k, r=2.8, size=2.3)
    s.balloon(40 + py_(sum(de['yard']) / 2) * k, 400 - Hh * k - 3, NUM['ALM-64'], 40 + py_(sum(de['yard']) / 2) * k, 400 - 1.6 * k, r=2.8, size=2.3)
    for j in range(3):                            # dogs on the leaf, on the hinge's far side
        s.rect(40 + py_(de['clear'][1]) * k - 3, 400 - (0.5 + j * 0.55) * k - 1, 40 + py_(de['clear'][1]) * k - 1, 400 - (0.5 + j * 0.55) * k + 1, 'thin', INK, STEEL)
    s.text(40 + py_(sum(de['yard']) / 2) * k, 400 - 1.05 * k, 'ESCAPE DOOR', 2.0, 'middle', '700')
    s.text(40 + py_(sum(de['yard']) / 2) * k, 400 - 0.95 * k, 'WT, A-60, 700 x 1850', 1.6, 'middle', c=FAINT)
    s.dim(40 + py_(de['clear'][0]) * k, 400, 40 + py_(de['clear'][0]) * k, 400 - WD['sill'] * k, 6, f"{WD['sill'] * 1000:.0f}", size=1.8)
    s.text(40, 416, 'AFT', 2.0, c=FAINT)
    s.text(40 + Ly * k, 416, 'FWD', 2.0, 'end', c=FAINT)
    # the inboard wall, looking to starboard: aft on the right
    iy = lambda a: A1 - a
    d0, d1 = E.DOOR['yard']
    WD = E.WT_DOOR
    dm = E.ROOM_DOORS[0]
    ops = [(iy(d1), iy(d0), 0.0, WD['head'] + WD['frame'], '#c9cfd2'), (iy(dm['clear'][1]), iy(dm['clear'][0]), WD['sill'], WD['head'], '#dde2e4')]
    items = [(iy(E.FIRE_PANEL['box'][3]), iy(E.FIRE_PANEL['box'][2]), E.FIRE_PANEL['box'][4], E.FIRE_PANEL['box'][5], NUM['FIR-61'], '#f6e7e2', None),
             (iy(E.MIST_PANEL['box'][3]), iy(E.MIST_PANEL['box'][2]), E.MIST_PANEL['box'][4], E.MIST_PANEL['box'][5], NUM['FIR-62'], '#f6e7e2', None),
             (iy(E.EXCHANGE['box'][3]), iy(E.EXCHANGE['box'][2]), E.EXCHANGE['box'][4], E.EXCHANGE['box'][5], NUM['INT-61'], WALLBOX, None),
             (iy(E.EXTINGUISHER['at'][1] + 0.075), iy(E.EXTINGUISHER['at'][1] - 0.075), E.EXTINGUISHER['h'][0], E.EXTINGUISHER['h'][1], NUM['FIR-63'], '#f3c9c2', None),
             (iy(E.EXTINGUISHER['at'][1] + 0.075), iy(E.EXTINGUISHER['at'][1] - 0.075), 0.975, 1.125, None, '#c8102e', None),
             (iy(d1 + 0.37), iy(d1 + 0.07), E.DOOR['head'] - 0.125, E.DOOR['head'] + 0.025, None, '#00843d', None),
             (iy(d1) + 0.1, iy(d0) - 0.1, E.DOOR['head'] + 0.08, E.DOOR['head'] + 0.15, None, PAPER, None),
             (iy(E.RELIEF['yard'][1]), iy(E.RELIEF['yard'][0]), E.RELIEF['h'][0], E.RELIEF['h'][1], NUM['HVC-64'], '#dfe6ee', None),
             (iy(c['back']), iy(c['nose']), 0.0, c['up'][1][1], None, CONSOLE_FILL, 'hidden')]
    wall(340, 400, 'INBOARD WALL, LOOKING TO STARBOARD (the main door, the fire panels, the exchange)', Ly, items, ops)
    s.text(340 + (iy(d0) + iy(d1)) / 2 * k, 400 - 1.0 * k, 'MAIN DOOR', 2.4, 'middle', '700')
    s.text(340 + (iy(d0) + iy(d1)) / 2 * k, 400 - 0.9 * k, 'WT, A-60, 700 x 1850', 1.8, 'middle', c=FAINT)
    s.balloon(340 + (iy(d0) + iy(d1)) / 2 * k - 8, 400 + 9, NUM['ALM-63'], 340 + (iy(d0) + iy(d1)) / 2 * k, 400 - 0.4 * k, r=2.8, size=2.3)
    for j in range(3):
        xx = 340 + iy(dm['clear'][1]) * k + 1
        s.rect(xx, 400 - (0.5 + j * 0.55) * k - 1, xx + 2, 400 - (0.5 + j * 0.55) * k + 1, 'thin', INK, STEEL)
    s.text(340 + (iy(d0) + iy(d1)) / 2 * k, 400 - (E.DOOR['head'] + 0.10) * k, 'ENGINE CONTROL ROOM', 1.4, 'middle', '700')
    s.text(340, 416, 'FWD', 2.0, c=FAINT)
    s.text(340 + Ly * k, 416, 'AFT', 2.0, 'end', c=FAINT)
    s.text(C.W - 186, 30, 'EQUIPMENT (as sheet 1)', 3.0, weight='700')
    y = s.table(C.W - 186, 34, ('No.', 'TAG', 'ITEM'), (9, 18, 149), [(n, t_, i) for n, t_, i, _ in EQUIP], 2.0)
    s.note_box(C.W - 186, y + 8, 176, 'NOTES', [
        'Heights are from the platform\'s plates; the vinyl covering is 4 mm.',
        'The dashed line at 2250 is the underside of the light fittings: above it only the supply duct and diffusers, the return and relief grilles.',
        'Both doors: watertight hinged doors with a 150 mm sill, six dogs and a lever on each side, A-60; the dogs are drawn on the side away from the hinges.',
        'The windows of the forward bulkhead: A-60 fire-rated glazing, type approved, in A-60 frames (SOLAS II-2/9.4.1.3).',
        'Safety signs to ISO 7010: F001 fire extinguisher over the extinguisher, E001 emergency exit beside the door, W012 electricity on every cabinet door.',
        'Wall-hung equipment on 40 x 40 x 4 angle grounds welded to the stiffeners, never to the plating between them.'], 2.1)
    s.frame()
    return s.finish(HERE, NAMES[2], png)


# ============================================================================================ sheet 4: doors, escape, ventilation
def doors_vent(png):
    """The audit of 10 December 2026: the two watertight A-60 doors, the escape trunk and its ladder to the main deck, the
    air conditioning outside the room with its ducts, fire dampers and relief; what was wrong in revision 0 and what holds."""
    s = Sheet('JS6-602', '4', '4', 'Engine control room: doors, escape and ventilation', 'The watertight A-60 doors, the escape trunk to the main deck, the air conditioning with its ducts and fire dampers; the audit of revision 0', '1:25', revision='A', date=DATE)
    k = 40.0
    WD, T, AC, S_, R_, RL = E.WT_DOOR, E.TRUNK, E.AIRCON, E.SUPPLY, E.RETURN, E.RELIEF
    lad = next(l for l in SP.LADDERS if l['id'] == 'ladder-ecr-escape')
    hx0, hx1, hy0, hy1 = SP.hatch_opening(lad)
    t = 0.06 * k
    C_X = ga.CASING
    XP = 9.6                                       # the plan's top edge: the port gallery, short of the ship's side
    # ---- the plan
    PX0, PY0 = 50.0, 66.0
    px = lambda yard: PX0 + (yard - 20.9) * k
    py = lambda x: PY0 + (XP - x) * k
    s.text(PX0, PY0 - 22, 'PLAN ON THE PLATFORM: THE ROOM AND THE PORT GALLERY', 3.2, weight='700')
    s.text(PX0, PY0 - 17, 'forward to the right, port at the top; the ducts under the deckhead dashed', 2.2, c=FAINT)
    s.rect(px(20.9), py(XP), px(25.3), py(X1) - t, 'thin', FAINT, '#f5f4ee')                  # the gallery
    s.text(px(25.3) + 3, py(9.0), 'PORT GALLERY', 2.0, c=FAINT)
    s.text(px(25.3) + 3, py(9.0) + 3, 'platform plates from x 7.65', 1.8, c=FAINT)
    s.rect(px(A0) - t, py(X1) - t, px(A1) + t, py(X0) + t, 'heavy', INK, '#d9ddd8')
    s.rect(px(A0), py(X1), px(A1), py(X0), 'medium', INK, '#fbfaf5')
    s.hatch(px(A0) - t, py(X1) - t, px(A1) + t, py(X1), 2.0)
    s.hatch(px(A0) - t, py(X0), px(A1) + t, py(X0) + t, 2.0)
    s.text(px((A0 + A1) / 2), py(4.6), 'ENGINE CONTROL ROOM', 3.0, 'middle', '700')
    s.text(px((A0 + A1) / 2), py(4.6) + 4, 'A-60 control station, held at overpressure', 2.0, 'middle', c=FAINT)
    for b in E.BAYS:
        s.rect(px(c['nose']), py(b['x'][1]), px(c['back']), py(b['x'][0]), 'thin', FAINT, '#f0f1ee')
    # the trunk: steel and insulation, the ladder, the hatch over it
    a0, a1 = T['yard']
    x0t, x1t = T['x']
    s.rect(px(a0), py(x1t), px(a1), py(x0t) - t, 'heavy', INK, '#d9ddd8')
    s.rect(px(a0) + t, py(x1t) + t, px(a1) - t, py(x0t) - t, 'medium', INK, '#e9ece9')
    s.hatch(px(a0), py(x1t), px(a1), py(x1t) + t, 1.6)
    s.hatch(px(a0), py(x1t), px(a0) + t, py(x0t) - t, 1.6)
    s.hatch(px(a1) - t, py(x1t), px(a1), py(x0t) - t, 1.6)
    lx, ly = lad['x'], lad['yard']
    s.rect(px(ly) - 0.6, py(lx + 0.2), px(ly) + 0.6, py(lx - 0.2), 'fine', INK, STEEL)
    for dx in (-0.2, 0.2):
        s.line(px(ly) - 0.06 * k, py(lx + dx), px(ly) + 0.06 * k, py(lx + dx), 'medium')
    s.rect(px(hy0), py(hx1), px(hy1), py(hx0), 'thin', RED, 'none', 'hidden')
    s.text(px(a0) + 3, py(x1t) + t + 4, 'ESCAPE TRUNK', 2.2, weight='700')
    s.text(px(a0) + 3, py(x1t) + t + 7, 'A-60, ladder to the main deck', 1.8, c=FAINT)
    s.text(px(hy1) + 1.5, py(hx1) - 1.5, 'hatch over', 1.7, c=RED)
    s.dim(px(a0), py(x1t), px(a1), py(x1t), 8, f'{(a1 - a0) * 1000:.0f}', size=2.0)
    s.dim(px(a1), py(x1t), px(a1), py(X1), -8, f'{(x1t - X1) * 1000:.0f}', size=2.0)
    # the doors, both swinging out of the room
    for d in E.ROOM_DOORS:
        d0, d1 = d['yard']
        inb = d['wall'] == X0
        wy0, wy1 = (py(X0), py(X0) + t) if inb else (py(X1) - t, py(X1))
        s.rect(px(d0), wy0 - 0.5, px(d1), wy1 + 0.5, 'fine', PAPER, PAPER)
        s.rect(px(d0), wy0, px(d['clear'][0]), wy1, 'fine', INK, STEEL)
        s.rect(px(d['clear'][1]), wy0, px(d1), wy1, 'fine', INK, STEEL)
        out, sg = (wy1, 1) if inb else (wy0, -1)
        L_ = (d['clear'][1] - d['clear'][0]) * k
        hx = px(d['clear'][0])
        s.line(hx, out, hx, out + sg * L_, 'thick')
        s.arc(hx, out, L_, 0 if inb else -90, 90 if inb else 0, 'thin', INK, dash='hidden')
        s.circle(px(d1) + 1.5, wy0 + (t if inb else 0) + (2 if inb else -2) * -1, 0.9, 'thin', '#c98a00', '#f3c24a')
        s.balloon(px(d1) + 9, out + sg * 10, NUM[d['tag']], px((d0 + d1) / 2), (wy0 + wy1) / 2, r=2.8, size=2.3)
    s.text(px(23.0), py(X0) + t + 25, 'CENTRE PASSAGE', 2.0, 'middle', c=FAINT)
    # the air conditioning unit on the gallery and its ducts
    bx_ = AC['box']
    s.rect(px(bx_[2]), py(bx_[1]), px(bx_[3]), py(bx_[0]), 'medium', INK, '#dfe6ee')
    s.text(px((bx_[2] + bx_[3]) / 2), py((bx_[0] + bx_[1]) / 2), 'HVC-61', 2.4, 'middle', '700')
    s.text(px((bx_[2] + bx_[3]) / 2), py((bx_[0] + bx_[1]) / 2) + 3, 'A/C UNIT', 1.8, 'middle', c=FAINT)
    s.rect(px(bx_[2]) + 4, py(bx_[1]) - 3, px(bx_[3]) - 4, py(bx_[1]), 'thin', INK, '#eef0ec')
    s.text(px((bx_[2] + bx_[3]) / 2), py(bx_[1]) - 4, 'fresh air hood, condenser outboard', 1.7, 'middle', c=FAINT)
    xu = 8.275
    s.rect(px(S_['yard'] - S_['r']), py(xu), px(S_['yard'] + S_['r']), py(S_['x_end']), 'fine', '#2f62b7', 'none', 'hidden')
    s.rect(px(S_['yard'] - S_['r'] - 0.035), py(X1 + 0.44), px(S_['yard'] + S_['r'] + 0.035), py(X1 + 0.09), 'fine', INK, '#c8cdd0')
    for xd in S_['diffusers']:
        h_ = S_['size'] / 2
        s.rect(px(S_['yard'] - h_), py(xd + h_), px(S_['yard'] + h_), py(xd - h_), 'fine', '#2f62b7', 'none', 'hidden')
        s.line(px(S_['yard'] - h_), py(xd + h_), px(S_['yard'] + h_), py(xd - h_), 'thin', '#2f62b7')
        s.line(px(S_['yard'] - h_), py(xd - h_), px(S_['yard'] + h_), py(xd + h_), 'thin', '#2f62b7')
    ra, rb = R_['yard']
    s.rect(px(ra), py(8.29), px(rb), py(X1), 'fine', '#7a8a2f', 'none', 'hidden')
    s.rect(px(ra - 0.03), py(X1 + 0.42), px(rb + 0.03), py(X1 + 0.08), 'fine', INK, '#c8cdd0')
    ra, rb = RL['yard']
    s.rect(px(ra), py(X0) - 0.08 * k, px(rb), py(X0), 'fine', INK, '#dfe6ee')
    s.arrow(px((ra + rb) / 2), py(X0) + t + 2, 90, 2.0, '#7a8a2f')
    s.balloon(px(ra) - 6, py(X0) - 9, NUM['HVC-64'], px((ra + rb) / 2), py(X0) - 1, r=2.8, size=2.3)
    s.balloon(px(S_['yard']) + 6, py(X1) - t - 18, NUM['HVC-62'], px(S_['yard']), py(X1 + 0.26), r=2.8, size=2.3)
    s.balloon(px(R_['yard'][0]) - 6, py(X1) - t - 18, NUM['HVC-63'], px(sum(R_['yard']) / 2), py(X1 + 0.25), r=2.8, size=2.3)
    s.balloon(px(S_['yard']) + 10, py(S_['diffusers'][1]), 27, px(S_['yard']), py(S_['diffusers'][1]), r=2.8, size=2.3)
    # section marks
    s.line(px(24.0), py(XP) - 2, px(24.0), py(5.6), 'thin', FAINT, dash='center')
    s.text(px(24.0) + 1.5, py(XP) - 3, 'C', 4.0, weight='700')
    s.text(px(S_['yard']) - 1.5, py(X0) + t + 14, 'D', 4.0, 'end', '700')
    s.line(px(S_['yard']), py(X0) + t + 2, px(S_['yard']), py(X0) + t + 15, 'thin', FAINT, dash='center')
    s.dim(px(A0), py(X0) + t, px(A1), py(X0) + t, -32, f'{(A1 - A0) * 1000:.0f}')
    s.dim(px(A1) + t, py(X1), px(A1) + t, py(X0), 14, f'{(X1 - X0) * 1000:.0f}')

    # ---- section C-C: through the escape door and the trunk, looking forward
    SX0, SY0 = 290.0, 262.0
    XL, XR = 9.8, 5.4                              # port at the left
    sx = lambda x: SX0 + (XL - x) * k
    sy = lambda h: SY0 - h * k
    TOP = 4.6
    s.text(SX0, sy(TOP) - 12, 'SECTION C-C, LOOKING FORWARD: THE ESCAPE DOOR, THE TRUNK AND ITS LADDER', 3.2, weight='700')
    # the casing over (drawn first, under the rest): the engine room entrance on the main deck
    s.rect(sx(9.8), sy(TOP), sx(C_X), sy(E.DECK_OVER), 'medium', INK, '#eef3ee')
    s.rect(sx(XL), sy(0) , sx(XR), sy(0) + 0.012 * k, 'fine', INK, '#d9ddd8')
    s.hatch(sx(9.35), sy(0), sx(XR), sy(0) + 0.012 * k + 0.2, 1.4)
    s.rect(sx(XL), sy(E.DECK_OVER), sx(XR), sy(E.DECK_OVER) - 0.014 * k, 'fine', INK, '#d9ddd8')
    s.rect(sx(hx1), sy(E.DECK_OVER) - 1, sx(hx0), sy(E.DECK_OVER) + 1, 'fine', PAPER, PAPER)
    s.text(sx(XR) - 1, sy(E.DECK_OVER) - 2, 'MAIN DECK, 6.6 m above the keel', 2.0, 'end', c=FAINT)
    s.text(sx(XR) - 1, sy(0) + 6, 'ER PLATFORM, 4.0 m', 2.0, 'end', c=FAINT)
    # the control room's port wall with the door in it; the room inboard
    s.rect(sx(X1) - t / 2 - 0.4, sy(E.DECK_OVER), sx(X1) + t / 2 - 0.4, sy(0), 'fine', INK, '#d9ddd8')
    s.rect(sx(X1) - t / 2 - 0.5, sy(WD['head']), sx(X1) + t / 2 - 0.3, sy(WD['sill']), 'fine', INK, '#fbfaf5')
    s.rect(sx(X1) - t / 2 - 0.5, sy(WD['head'] + WD['frame']), sx(X1) + t / 2 - 0.3, sy(WD['head']), 'fine', INK, STEEL)
    s.rect(sx(X1) - t / 2 - 0.5, sy(WD['sill']), sx(X1) + t / 2 - 0.3, sy(0), 'fine', INK, STEEL)
    s.text(sx(6.4), sy(1.3), 'ENGINE CONTROL', 2.4, 'middle', '700')
    s.text(sx(6.4), sy(1.3) + 3.5, 'ROOM', 2.4, 'middle', '700')
    s.line(sx(6.9), sy(0.55), sx(7.6), sy(0.55), 'thin', '#00843d')
    s.arrow(sx(7.6), sy(0.55), 180, 2.2, '#00843d')
    s.text(sx(6.9), sy(0.55) + 4, 'way out', 1.8, c='#00843d')
    # the trunk's outboard wall and the ladder
    s.rect(sx(x1t), sy(E.DECK_OVER), sx(x1t - T['wall']), sy(0), 'fine', INK, '#d9ddd8')
    s.hatch(sx(x1t), sy(E.DECK_OVER), sx(x1t - T['wall']), sy(0), 1.2)
    for dx in (-0.2, 0.2):
        s.line(sx(lx + dx), sy(0), sx(lx + dx), sy(E.DECK_OVER), 'medium', STEEL)
    r_ = 0.30
    while r_ < E.DECK_OVER - 0.05:
        s.line(sx(lx + 0.2), sy(r_), sx(lx - 0.2), sy(r_), 'fine', STEEL)
        r_ += 0.30
    # the hatch cover open, standing on its hinge
    s.rect(sx(hx1), sy(E.DECK_OVER + (hy1 - hy0)), sx(hx0), sy(E.DECK_OVER), 'fine', INK, '#e3e6e2')
    s.text(sx(hx0) - 2, sy(E.DECK_OVER + 0.35), 'hatch, open', 1.8, 'end', c=FAINT)
    s.text(sx(hx0) - 2, sy(E.DECK_OVER + 0.35) + 2.6, f'{(hx1 - hx0) * 1000:.0f} x {(hy1 - hy0) * 1000:.0f}', 1.8, 'end', c=FAINT)
    s.text(sx(9.65), sy(TOP) + 5, 'ESCAPE LOBBY, MAIN DECK: A-60', 2.0, weight='700')
    s.text(sx(9.65), sy(TOP) + 8, 'the safe position outside the machinery', 1.8, c=FAINT)
    s.text(sx(9.65), sy(TOP) + 11, 'space; apart from the ER stair (inset)', 1.8, c=FAINT)
    s.line(sx(lx), sy(0.4), sx(lx), sy(E.DECK_OVER + 0.7), 'thin', '#00843d')
    s.arrow(sx(lx), sy(E.DECK_OVER + 0.7), -90, 2.2, '#00843d')
    s.balloon(sx(8.9) - 3, sy(1.2), NUM['OUT-69'], sx(8.4), sy(1.2), r=2.8, size=2.3)
    s.balloon(sx(X1) + 8, sy(WD['head']) - 6, NUM['ALM-64'], sx(X1), sy(1.2), r=2.8, size=2.3)
    s.text(sx(9.45), sy(0) + 6, 'GALLERY', 1.8, c=FAINT)
    s.dim(sx(x1t), sy(0), sx(X1), sy(0), -12, f'{(x1t - X1) * 1000:.0f}', size=2.0)
    s.dim(sx(XR), sy(0), sx(XR), sy(E.DECK_OVER), -8, f'{E.DECK_OVER * 1000:.0f}', size=2.0)
    s.dim(sx(X1) + 3, sy(WD['sill']), sx(X1) + 3, sy(WD['head']), -14, f"{(WD['head'] - WD['sill']) * 1000:.0f}", size=2.0)
    s.dim(sx(X1) + 3, sy(0), sx(X1) + 3, sy(WD['sill']), -14, f"{WD['sill'] * 1000:.0f}", size=1.8)

    # ---- inset: the main deck over the trunk, the escape lobby and the engine room stair beyond its A-60 bulkhead
    lob = next(q for q in ga.SPACES if q['id'] == 'ecr-escape-lobby')
    ere = next(q for q in ga.SPACES if q['id'] == 'er-entrance')
    ki = 20.0
    IX0, IY0 = 488.0, 92.0
    ix = lambda yard: IX0 + (yard - 23.0) * ki
    iy = lambda x: IY0 + (9.9 - x) * ki
    s.text(IX0, IY0 - 14, 'INSET: MAIN DECK OVER THE TRUNK, 1:50', 3.0, weight='700')
    s.text(IX0, IY0 - 10, 'the escape lobby and the engine room entrance', 2.0, c=FAINT)
    s.rect(ix(lob['yard'][0]), iy(ga.HB), ix(ere['yard'][1]), iy(C_X), 'heavy', INK, '#fbfaf5')
    s.rect(ix(lob['yard'][0]), iy(ga.HB), ix(lob['yard'][1]), iy(C_X), 'fine', INK, '#eef3ee')
    s.rect(ix(lob['yard'][1]) - 0.6, iy(ga.HB), ix(lob['yard'][1]) + 0.6, iy(C_X), 'fine', INK, RED)
    s.text(ix(lob['yard'][1]) + 1.5, iy(ga.HB) + 3.5, 'A-60 bulkhead', 1.7, c=RED)
    w = next(st for st in SP.STAIRS if st['id'] == 'er-entrance')
    s.rect(ix(27.38), iy(w['x'][1]), ix(29.8), iy(w['x'][0]), 'fine', INK, 'none')
    s.hatch(ix(27.38), iy(w['x'][1]), ix(29.8), iy(w['x'][0]), 1.2)
    s.text(ix(28.6), iy(w['x'][0]) + 4, 'ER STAIR, DOWN', 1.8, 'middle', c=FAINT)
    s.rect(ix(hy0), iy(hx1), ix(hy1), iy(hx0), 'fine', INK, '#e3e6e2')
    s.text(ix((hy0 + hy1) / 2), iy(hx0) + 4, 'HATCH', 1.7, 'middle', c=FAINT)
    for (a_, b_, nm) in ((24.25, 24.95, 'LOBBY DOOR, A-60, self-closing'), (29.85, 30.55, 'ER ENTRANCE DOOR')):
        s.rect(ix(a_), iy(C_X) - 0.8, ix(b_), iy(C_X) + 0.8, 'fine', PAPER, PAPER)
        s.line(ix(a_), iy(C_X), ix(a_), iy(C_X) + (b_ - a_) * ki, 'medium')
        s.arc(ix(a_), iy(C_X), (b_ - a_) * ki, 0, 90, 'thin', INK, dash='hidden')
        s.text(ix(a_), iy(C_X) + (b_ - a_) * ki + 4, nm, 1.7, c=FAINT)
    s.text(ix(24.1), iy(9.4), 'ESCAPE LOBBY', 1.9, 'middle', '700')
    s.text(ix(27.8), iy(9.4), 'ENGINE ROOM ENTRANCE', 1.9, 'middle', '700')
    s.line(ix((hy0 + hy1) / 2), iy(8.05), ix(24.6), iy(C_X) + 2, 'thin', '#00843d')
    s.arrow(ix(24.6), iy(C_X) + 2, 90, 1.8, '#00843d')

    # ---- section D-D: along the supply duct, looking forward
    VX0, VY0 = 290.0, 420.0
    XL2, XR2 = 9.6, 0.6
    vx = lambda x: VX0 + (XL2 - x) * k
    vy = lambda h: VY0 - h * k
    s.text(VX0, vy(E.DECK_OVER) - 12, 'SECTION D-D, LOOKING FORWARD: THE AIR CONDITIONING, ITS DUCT, DAMPERS AND DIFFUSERS', 3.2, weight='700')
    s.rect(vx(XL2), vy(0), vx(XR2), vy(0) + 0.012 * k, 'fine', INK, '#d9ddd8')
    s.rect(vx(XL2), vy(E.DECK_OVER), vx(XR2), vy(E.DECK_OVER) - 0.014 * k, 'fine', INK, '#d9ddd8')
    for xw in (X1, X0):
        s.rect(vx(xw) - t / 2, vy(E.DECK_OVER), vx(xw) + t / 2, vy(0), 'fine', INK, '#d9ddd8')
        s.hatch(vx(xw) - t / 2, vy(E.DECK_OVER), vx(xw) + t / 2, vy(0), 1.2)
    s.line(vx(X1), vy(2.25), vx(X0), vy(2.25), 'thin', FAINT, dash='hidden')
    s.text(vx(1.0), vy(2.25) + 3, 'light fittings 2250', 1.7, 'end', c=FAINT)
    for b in E.BAYS:
        s.rect(vx(b['x'][1]), vy(c['up'][1][1]), vx(b['x'][0]), vy(0), 'thin', FAINT, '#f3f3ef')
    s.text(vx(4.15), vy(0.6), 'console beyond', 1.8, 'middle', c=FAINT)
    # the unit, its riser, the damper, the duct
    s.rect(vx(bx_[1]), vy(bx_[5]), vx(bx_[0]), vy(0), 'medium', INK, '#dfe6ee')
    s.text(vx((bx_[0] + bx_[1]) / 2), vy(1.05), 'HVC-61', 2.4, 'middle', '700')
    s.text(vx((bx_[0] + bx_[1]) / 2), vy(1.05) + 3, f"{AC['kw']} kW", 1.8, 'middle', c=FAINT)
    s.text(vx((bx_[0] + bx_[1]) / 2), vy(1.05) + 5.6, f"{AC['flow']} m3/h", 1.8, 'middle', c=FAINT)
    s.rect(vx(bx_[1]) - 0.08 * k, vy(1.55), vx(bx_[1]), vy(1.15), 'fine', INK, '#eef0ec')
    s.arrow(vx(bx_[1]) - 0.08 * k - 3, vy(1.35), 0, 2.0, '#2f62b7')
    s.text(vx(bx_[1]) - 0.08 * k - 1, vy(1.62), 'fresh air', 1.7, 'end', c='#2f62b7')
    hs, r = S_['h'], S_['r']
    s.rect(vx(xu + r), vy(hs + r), vx(xu - r), vy(bx_[5]), 'fine', INK, '#e7eaec')
    s.rect(vx(xu), vy(hs + r), vx(S_['x_end']), vy(hs - r), 'fine', INK, '#e7eaec')
    s.rect(vx(X1 + 0.44), vy(hs + r + 0.035), vx(X1 + 0.09), vy(hs - r - 0.035), 'fine', INK, '#b8bec1')
    s.line(vx(X1 + 0.265), vy(hs + r + 0.035), vx(X1 + 0.265), vy(hs - r - 0.035), 'medium', RED)
    s.text(vx(X1 + 0.265), vy(hs - r - 0.035) + 4, 'HVC-62', 1.8, 'middle', '700', c=RED)
    for xd in S_['diffusers']:
        h_ = S_['size'] / 2
        s.rect(vx(xd + 0.10), vy(hs - r), vx(xd - 0.10), vy(hs - r - 0.065), 'fine', INK, '#f7f7f5')
        s.rect(vx(xd + h_), vy(hs - r - 0.06), vx(xd - h_), vy(hs - r - 0.10), 'fine', INK, PAPER)
        for dx in (-0.12, 0.0, 0.12):
            s.arrow(vx(xd + dx), vy(hs - r - 0.30), 90, 1.8, '#2f62b7')
    for xh in (1.8, 3.3, 5.0, 6.6):
        s.line(vx(xh), vy(hs + r), vx(xh), vy(E.DECK_OVER), 'thin', STEEL)
    s.text(vx(3.3) + 4, vy(hs + r) - 1.5, 'SUPPLY DUCT Ø315, GALVANISED, ON HANGERS', 1.8, c=FAINT)
    # the return, beyond aft (hidden): grille, damper, down into the unit; the relief over the main door, beyond forward
    s.rect(vx(8.29), vy(R_['h'][1]), vx(X1), vy(R_['h'][0]), 'thin', '#7a8a2f', 'none', 'hidden')
    s.rect(vx(8.30), vy(R_['h'][1]), vx(8.02), vy(bx_[5]), 'thin', '#7a8a2f', 'none', 'hidden')
    s.text(vx(8.6), vy(R_['h'][1]) - 2, 'return HVC-63 beyond, aft', 1.7, c='#7a8a2f')
    s.rect(vx(X0) - t / 2 - 0.3, vy(RL['h'][1]), vx(X0) + t / 2 + 0.3, vy(RL['h'][0]), 'fine', INK, '#dfe6ee')
    s.arrow(vx(X0) + t / 2 + 3, vy(sum(RL['h']) / 2), 0, 2.0, '#7a8a2f')
    s.text(vx(X0) + t / 2 + 5, vy(sum(RL['h']) / 2) - 2.5, 'relief HVC-64 (beyond)', 1.7, c='#7a8a2f')
    s.text(vx(X0) + t / 2 + 5, vy(sum(RL['h']) / 2) + 1.5, 'to the centre passage', 1.7, c='#7a8a2f')
    s.dim(vx(XR2), vy(0), vx(XR2), vy(hs), 8, f'{hs * 1000:.0f}', size=1.8)
    s.dim(vx(S_['diffusers'][0]) + 5, vy(0), vx(S_['diffusers'][0]) + 5, vy(hs - r - 0.10), -4, f"{(hs - r - 0.10) * 1000:.0f}", size=1.8)
    s.text(vx(XL2), vy(0) + 6, 'PORT GALLERY', 1.8, c=FAINT)
    s.text(vx(XR2), vy(0) + 6, 'CENTRE PASSAGE', 1.8, 'end', c=FAINT)

    # ---- the numbers: the door schedule, the air
    vol = (X1 - X0) * (A1 - A0) * E.DECK_OVER
    area = 3.14159 * r * r
    fresh = AC['flow'] * AC['fresh']
    relief_a = (RL['yard'][1] - RL['yard'][0]) * (RL['h'][1] - RL['h'][0])
    ret_a = (R_['yard'][1] - R_['yard'][0]) * (R_['h'][1] - R_['h'][0])
    s.text(40, 446, 'DOORS AND HATCH', 3.0, weight='700')
    rows = [('ALM-63', 'Main door', 'inboard, x 0.9', f"{(E.ROOM_DOORS[0]['clear'][1] - E.ROOM_DOORS[0]['clear'][0]) * 1000:.0f} x {(WD['head'] - WD['sill']) * 1000:.0f}", f"{WD['sill'] * 1000:.0f}", 'out, to the passage', 'WT, A-60', 'dogs 6 a side; open lamp; to AMS and bridge'),
            ('ALM-64', 'Escape door', 'port, x 7.4', f"{(E.ROOM_DOORS[1]['clear'][1] - E.ROOM_DOORS[1]['clear'][0]) * 1000:.0f} x {(WD['head'] - WD['sill']) * 1000:.0f}", f"{WD['sill'] * 1000:.0f}", 'out, into the trunk', 'WT, A-60', 'as ALM-63; opens from both sides'),
            ('OUT-69', 'Escape hatch', 'main deck', f'{(hx1 - hx0) * 1000:.0f} x {(hy1 - hy0) * 1000:.0f}', 'flush', 'up', 'steel', 'opens from both sides; handle below'),
            ('', 'Lobby door', 'main deck, x 7.5', '700 x 2000', '-', 'out, to the lanes', 'A-60', 'self-closing; from the escape lobby')]
    y = s.table(40, 450, ('TAG', 'ITEM', 'WHERE', 'CLEAR', 'SILL', 'OPENS', 'CLASS', 'FITTINGS'), (14, 20, 22, 18, 9, 28, 14, 58), rows, 1.9)
    s.text(40, y + 8, 'THE AIR', 3.0, weight='700')
    rows = [('Room volume', f'{vol:.0f} m3', f'{X1 - X0:.1f} x {A1 - A0:.1f} x {E.DECK_OVER:.1f} m'),
            ('Supply', f"{AC['flow']} m3/h", f"{AC['flow'] / vol:.0f} air changes an hour; cooling {AC['kw']} kW"),
            ('Fresh air', f'{fresh:.0f} m3/h', f"{AC['fresh'] * 100:.0f} %, through the hood on the gallery"),
            ('Duct Ø315', f'{area:.3f} m2', f"{AC['flow'] / 3600 / area:.1f} m/s; over 0.075 m2: fire dampers (SOLAS II-2/9.7.3)"),
            ('Return grille', f'{ret_a:.2f} m2', f"{(AC['flow'] - fresh) / 3600 / ret_a:.1f} m/s face"),
            ('Relief damper', f'{relief_a:.3f} m2', f'{fresh / 3600 / relief_a:.1f} m/s; holds the room about 20 Pa over the passage'),
            ('Power', '230 V, 2.6 kW', 'LB circuit "ECR air conditioning", 11.3 A, 3.7 % drop')]
    s.table(40, y + 12, ('', 'VALUE', 'NOTE'), (30, 26, 127), rows, 1.9)

    # ---- the audit
    s.text(C.W - 186, 30, 'THE AUDIT OF REVISION 0 (10 December 2026)', 3.0, weight='700')
    rows = [('1', 'The door was an open doorway: no leaf, though sheet 1 said A-60, self-closing', 'SOLAS II-2/9.2.2, 9.4.1.1', 'Hinged steel A-60 door, watertight at the owner\'s word'),
            ('2', 'One way out; the rule asks two from a control room inside a machinery space', 'SOLAS II-2/13.4.1.4', 'Escape door aft of the console\'s end, A-60 trunk, ladder to the main deck'),
            ('3', 'Sheet 1 gave the escape rule as II-1/13.4', '', 'Now II-2/13.4.1.4'),
            ('4', 'A split unit on the port wall: no fresh air, no ducts, nothing to close in a fire', 'SOLAS II-2/5.2, 9.7', 'Package unit outside; duct, two fire dampers, relief'),
            ('5', 'The fire plan hung where the escape door must go', '', 'Moved to the after bulkhead'),
            ('6', 'Settee and chart ran into the escape door\'s frame', '', 'Shortened: clear of the frame'),
            ('7', 'The trunk ended in the ER entrance casing, open to the ER stair well: no safe position', 'SOLAS II-2/13.4.1.4', 'Escape lobby: A-60 bulkhead at yard 25.0, own self-closing A-60 door to the lanes (inset)'),
            ('8', 'The windows to the engine room stand in an A-60 boundary', 'SOLAS II-2/9.4.1.3', 'A-60 fire-rated glazing, type approved, in A-60 frames (sheets 1 and 3)')]
    y = s.table(C.W - 186, 34, ('No.', 'FOUND', 'RULE', 'NOW'), (8, 72, 30, 66), rows, 1.9)
    s.note_box(C.W - 186, y + 8, 176, 'NOTES', [
        'Every measure here is read from ferry/blender/ecr_place.py (WT_DOOR, ROOM_DOORS, TRUNK, AIRCON, SUPPLY, RETURN, RELIEF) and spec.LADDERS; the 3D model is built from the same numbers.',
        'The walls between the room and the engine room are not watertight bulkheads: the doors are watertight so the room stays dry if the platform floods, and its gear runs on.',
        'The doors\' limit switches report to the AMS (ALM-61) and to the bridge\'s watertight door panel; an amber lamp over each door is lit while it is open.',
        'The unit stops with the engine room fans (SOLAS II-2/5.2.1) and the dampers close on the fire detection panel (FIR-61) or by hand from outside.',
        'The fire dampers sit outside the A-60 wall, on the gallery, with access covers and a plate FIRE DAMPER and its tag.'], 1.9)
    s.frame()
    return s.finish(HERE, NAMES[3], png)


def main():
    png = sys.argv[sys.argv.index('--png') + 1] if '--png' in sys.argv else None
    for f in (arrangement, console, walls, doors_vent):
        f(png)
    if png:
        print('bound:', C.bind(png, NAMES, 'JS6-602-engine-control-room.pdf'))


if __name__ == '__main__':
    main()
