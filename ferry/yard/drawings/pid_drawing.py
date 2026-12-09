#!/usr/bin/env python3
"""
The machinery systems of CHISUM as piping and instrumentation diagrams, and the alarm and monitoring system that the engine
control room reads them through.

    python3 ferry/yard/drawings/pid_drawing.py [--png DIR]    writes, beside this file:
        JS7-700-pid-symbols-and-legend.svg       the symbols, letters, colours and numbering every sheet uses
        JS7-701-fuel-oil-system.svg              heavy fuel and diesel oil: bunkers to the engines and generating sets
        JS7-702-lubricating-oil-system.svg       the main engines' oil, the gears' oil and the pitch oil
        JS7-703-cooling-water-system.svg         sea water and the jacket fresh water
        JS7-704-compressed-air-system.svg        starting, working and control air
        JS8-801-bilge-system.svg                 bilge pumping and oily water
        JS8-862-alarm-and-monitoring-system.svg  the alarm and monitoring system, its I/O and the main switchboard's signals

    With --png DIR each sheet's PNG and PDF are written there too, with the whole set bound as one PDF.

The owner, 9 December 2026: "the control room, Cad it out draw it in cad with a proper PID".

Every line number, tag and figure is the machinery design basis's (yard/design/machinery-design-basis.md, section 3); the
instruments are numbered here, by system (100 fuel, 200 lubricating oil, 300 sea water, 400 fresh water, 500 air,
600 bilge), and every alarm is named with the words on its window in the control room's alarm bay (ecr_place.py,
ALARM_GROUPS), so the sheets, the console and the model say the same thing.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'blender'))
import cadsheet as C
from cadsheet import FAINT, INK, MEDIUM, RED, Sheet

import ecr_place as E

WINDOWS = {(g, w) for g, ws in E.ALARM_GROUPS for w in ws}
DATE = '9 December 2026'
COLX, COLW = 651.0, 176.0            # the right-hand column: legend, tables, notes


def col(m):
    return MEDIUM[m][0] if m in MEDIUM else m


class P:
    """One P&ID sheet: the sheet, and the instruments drawn on it (they make its instrument table)."""

    def __init__(self, number, title, subtitle, sheets='1'):
        self.s = Sheet(number, '1', sheets, title, subtitle, 'NTS', date=DATE)
        self.number = number
        self.rows = []

    # pipes
    def pipe(self, m, *pts, label=None, arrows=True, dash=None, at=0.5):
        self.s.pipe(list(pts), m, label=label, arrows=arrows, dash=dash, at=at)

    def dot(self, x, y, m):
        self.s.circle(x, y, 0.85, 'thin', col(m), col(m))

    def par(self, m, x0, x1, y, dy, tags, kind='centrifugal', check='sdnr', motor=True, label=None):
        """Pumps side by side between two headers at x0 and x1 (the flow from x0 to x1): a valve, the pump, a non-return
        valve and a valve on each branch."""
        d = 1 if x1 > x0 else -1
        ys = [y - dy, y + dy] if len(tags) == 2 else [y - dy * 2, y, y + dy * 2]
        self.pipe(m, (x0, ys[0]), (x0, ys[-1]), arrows=False)
        self.pipe(m, (x1, ys[0]), (x1, ys[-1]), arrows=False)
        for yy, t in zip(ys, tags):
            self.pipe(m, (x0, yy), (x1, yy), arrows=False)
        for yy, t in zip(ys, tags):
            span = abs(x1 - x0)
            self.s.valve(x0 + d * span * 0.14, yy, 'gate', s=2.0)
            self.s.pump(x0 + d * span * 0.45, yy, 4.2, kind, 'right' if d > 0 else 'left', tag=None, motor=motor)
            self.s.text(x0 + d * span * 0.45, yy + 7.6, t, 2.1, 'middle', '700')
            self.s.valve(x0 + d * span * 0.78, yy, check, s=2.0) if check else None
        if label:
            self.s.text((x0 + x1) / 2, ys[0] - 8.5, label, 1.9, 'middle', c=FAINT)
        for yy in (ys[0], ys[-1]):
            pass
        if len(ys) == 3:
            self.dot(x0, y, m)
            self.dot(x1, y, m)
        return ys

    # instruments
    def I(self, letters, num, where, x, y, tx, ty, service, setting='', to=''):
        """An instrument bubble at (x, y), its tapping to (tx, ty) on the line, and its row in the table. `to` names the
        window of the alarm bay (group, legend) or what it does."""
        r = 3.6
        dx, dy = tx - x, ty - y
        L = max(1e-6, (dx * dx + dy * dy) ** 0.5)
        if L > r:
            self.s.line(x + dx / L * r, y + dy / L * r, tx, ty, 'thin', INK)
        self.s.instrument(x, y, letters, num, where)
        if isinstance(to, tuple):
            assert to in WINDOWS, f'{self.number}: no window {to} in the alarm bay'
            to = f'ECR window {to[0].replace("  ", " / ")}: {to[1]}'
        self.rows.append((f'{letters}-{num}', service, setting, to))

    def offpage(self, x, y, text, to, right=True):
        self.s.offpage(x, y, text, to, right)

    # the right-hand column
    def column(self, media, lines, notes, y=26.0, size=1.85):
        s = self.s
        y = s.legend_media(COLX, y, media) - 1
        s.text(COLX, y + 2, 'LINES (machinery design basis, 3)', 3.0, weight='700')
        y = s.table(COLX, y + 4, ('LINE', 'FROM, TO', 'DN'), (17, 141, 18), lines, size)
        s.text(COLX, y + 6, 'INSTRUMENTS, ALARMS AND TRIPS', 3.0, weight='700')
        y = s.table(COLX, y + 8, ('TAG', 'SERVICE', 'SETTING', 'TO'), (17, 60, 27, 72), self.rows, size)
        y = s.note_box(COLX, y + 7, COLW, 'NOTES', notes, 2.0)
        assert y < 478, f'{self.number}: the column runs into the revision block ({y:.0f} mm)'

    def finish(self, png):
        self.s.frame()
        return self.s.finish(HERE, NAMES[self.number], png)


NAMES = {
    'JS7-700': 'JS7-700-pid-symbols-and-legend', 'JS7-701': 'JS7-701-fuel-oil-system', 'JS7-702': 'JS7-702-lubricating-oil-system',
    'JS7-703': 'JS7-703-cooling-water-system', 'JS7-704': 'JS7-704-compressed-air-system', 'JS8-801': 'JS8-801-bilge-system',
    'JS8-862': 'JS8-862-alarm-and-monitoring-system',
}


def box(s, x0, y0, x1, y1, tag, name='', dash='phantom'):
    s.rect(x0, y0, x1, y1, 'fine', FAINT, 'none', dash)
    s.text(x0 + 2, y0 + 4.2, tag, 2.6, weight='700', c=FAINT)
    if name:
        s.text(x0 + 2, y0 + 7.6, name, 1.9, c=FAINT)


def user(s, x0, y0, x1, y1, tag, name=''):
    """A machine a system serves, drawn as a plain box: an engine's connection, a gear, a set."""
    s.rect(x0, y0, x1, y1, 'medium', INK, '#eef0ec')
    s.text((x0 + x1) / 2, (y0 + y1) / 2 + 0.4, tag, 2.8, 'middle', '700')
    if name:
        s.text((x0 + x1) / 2, (y0 + y1) / 2 + 3.8, name, 1.8, 'middle', c=FAINT)


def overboard(s, x, y, m, label='OVERBOARD'):
    s.valve(x, y, 'sdnr', s=2.4)
    s.line(x + 3, y, x + 7, y, 'thick', col(m))
    s.line(x + 7, y - 4, x + 7, y + 4, 'heavy', INK)
    for k in range(4):
        s.line(x + 7, y - 3 + k * 2, x + 9, y - 4 + k * 2, 'thin', INK)
    s.text(x + 11, y + 0.8, label, 1.9, c=FAINT)


# ============================================================================================ JS7-700 symbols and legend
def symbols(png):
    s = Sheet('JS7-700', '1', '1', 'P&ID symbols and legend', 'The symbols, letters, pipe colours and numbering of the machinery system diagrams JS7-701 to 704, JS8-801 and JS8-862', 'NTS', date=DATE)
    s.legend_symbols(40, 40)
    s.legend_media(170, 40, list(MEDIUM))
    y = 140
    s.text(170, y, 'NUMBERING', 3.0, weight='700')
    s.table(170, y + 4, ('NUMBERS', 'SYSTEM', 'SHEET'), (26, 70, 30), [
        ('101 to 199', 'Fuel oil', 'JS7-701'), ('201 to 299', 'Lubricating, gear and pitch oil', 'JS7-702'),
        ('301 to 399', 'Sea water cooling', 'JS7-703'), ('401 to 499', 'Fresh water cooling', 'JS7-703'),
        ('501 to 599', 'Compressed air', 'JS7-704'), ('601 to 699', 'Bilge and oily water', 'JS8-801')], 2.2)
    y = 200
    s.text(170, y, 'WHERE AN INSTRUMENT IS READ', 3.0, weight='700')
    s.note_box(170, y + 6, 126, '', [
        'A plain circle is at the machine. A dashed line across it: on the machine\'s own gauge board.',
        'A line across it: on the control console in the engine control room (JS6-602): a round gauge, a mimic line\'s gauge or a lamp.',
        'In a square: in the alarm and monitoring system: on the operator stations\' screens, in the alarm list and the log; an alarm with '
        'a window of its own also lights it in the alarm bay (console bay A).',
        'Each alarm in the tables is named with the words engraved on its window, so the sheet, the console and the model agree.'], 2.3)
    y = 300
    s.text(170, y, 'LINE NUMBERS AND SIZES', 3.0, weight='700')
    s.note_box(170, y + 6, 126, '', [
        'Lines are numbered by system as the machinery design basis numbers them (FO-01, LO-02, SW-05 ...); a line\'s number stands on it, '
        'in its colour.',
        'DN is the nominal bore in millimetres. Where the basis gives a figure from a present engine maker\'s project guide it is marked P5 there.',
        'Diagrams are not to scale; the arrangement of the spaces is on JS1-102 and the engine control room on JS6-602.'], 2.3)
    s.text(320, 40, 'FIRST-LETTER AND SUCCEEDING LETTERS (ISA 5.1)', 3.0, weight='700')
    s.table(320, 44, ('LETTER', 'FIRST: WHAT IS MEASURED', 'SUCCEEDING: WHAT IT DOES'), (18, 70, 80), [
        ('A', 'Analysis (oil content, oil mist)', 'Alarm'), ('C', '', 'Controller'), ('D', 'Density, viscosity', 'Differential'),
        ('F', 'Flow', ''), ('H', '', 'High'), ('I', '', 'Indicator'), ('L', 'Level', 'Low; LL low-low'),
        ('P', 'Pressure', ''), ('Q', 'Quantity (totaliser)', ''), ('S', 'Speed', 'Switch'), ('T', 'Temperature', 'Transmitter'),
        ('V', 'Vibration', 'Valve'), ('X', 'Unclassified: a fault contact', ''), ('Z', 'Position', 'Trip (shut-down): ZSHH, PSLL')], 2.2)
    s.text(320, 150, 'ABBREVIATIONS', 3.0, weight='700')
    s.table(320, 154, ('', ''), (22, 146), [
        ('AMS', 'Alarm and monitoring system (the refit\'s; the 1975 console\'s lamps kept)'), ('ECR', 'Engine control room'),
        ('ESS', 'Engine safety system: each engine\'s own hard-wired shut-down and slow-down'),
        ('PMS', 'Power management system, in the main switchboard'), ('QC', 'Quick-closing valve, shut from outside the space'),
        ('SDNR', 'Screw-down non-return valve'), ('CAC', 'Charge air cooler'), ('OD', 'Oil distribution box of the pitch propeller'),
        ('OWS', 'Oily water separator'), ('OCM', 'Oil content meter, 15 parts in a million'),
        ('n/v', 'Not verified: the design basis could not confirm it'), ('est.', 'Estimated by the yard')], 2.2)
    s.frame()
    return s.finish(HERE, NAMES['JS7-700'], png)


# ============================================================================================ JS7-701 fuel oil
def fuel(png):
    p = P('JS7-701', 'Fuel oil system', 'Heavy fuel from the bunker tanks through settling, separators and the booster unit to the main engines; diesel oil to the generating sets')
    s, H, D, SL = p.s, 'HFO', 'DO', 'SLUDGE'
    # ---- bunkers: four heavy fuel tanks, the filling main and the transfer suction main
    p.offpage(26, 48, 'FROM BUNKER STATIONS BS-P, BS-S', 'FO-01', True)
    p.pipe(H, (88, 48), (96, 48), (96, 152), label='FO-01', at=0.3)
    tanks = [('T-HF1P', 'No.1 HFO bunker P 110 m3'), ('T-HF1S', 'No.1 HFO bunker S 110 m3'), ('T-HF2P', 'No.2 HFO bunker P'), ('T-HF2S', 'No.2 HFO bunker S')]
    for k, (t, name) in enumerate(tanks):
        y0 = 62 + k * 26
        p.pipe(H, (96, y0 + 5), (74, y0 + 5), arrows=False)
        p.dot(96, y0 + 5, H)
        p.pipe(H, (74, y0 + 16), (114, y0 + 16), arrows=False)
        s.tank(34, y0, 74, y0 + 20, t, name, heated=True)
        s.valve(85, y0 + 5, 'gate', s=1.9)
        s.valve(87, y0 + 16, 'gate', s=1.9, actuator='QC' if k < 2 else None)
    p.pipe(H, (114, 78), (114, 200), (122, 200), label='FO-03', at=0.6)
    for k in range(4):
        p.dot(114, 78 + k * 26, H)
    s.filter(122 + 6, 200, duplex=True, s=2.6)
    p.pipe(H, (132, 200), (150, 200), (150, 210), (154, 210), arrows=False)
    s.pump(159, 210, 4.6, 'screw', motor=True)
    s.text(159, 218.6, 'FO-TP1', 2.3, 'middle', '700')
    s.text(159, 221.6, '30 m3/h 4 bar', 1.8, 'middle', c=FAINT)
    p.pipe(H, (164, 210), (178, 210), (178, 52), (196, 52), (196, 60), label='FO-04', at=0.55)
    s.valve(171, 210, 'sdnr', s=2.0)
    p.pipe(H, (168, 210), (168, 228), (150, 228), (150, 212), arrows=False)
    s.valve(159, 228, 'relief', s=2.0)
    # ---- the settling tank, separators, day tank
    s.tank(184, 60, 224, 118, 'T-HFS', 'HFO settling tank 44 m3', level=0.7, heated=True)
    s.tank(330, 60, 370, 118, 'T-HFD', 'HFO service tank 21 m3', level=0.8, heated=True)
    p.pipe(H, (330, 70), (224, 70), label='FO-07 OVERFLOW', at=0.5)
    p.pipe(H, (204, 118), (204, 134), (236, 134), (236, 180), label='FO-05', at=0.2)
    s.valve(204, 125, 'gate', vertical=True, s=1.9, actuator='QC')
    p.dot(236, 150, H)
    for k, yy in enumerate((150, 180)):
        p.pipe(H, (236, yy), (276, yy), arrows=False)
        p.pipe(H, (286, yy), (306, yy), arrows=False)
        s.valve(243, yy, 'gate', s=1.8)
        s.exchanger(254, yy, '', r=4.2)
        s.text(254, yy - 6, f'FO-H{k + 1}', 2.0, 'middle', '700')
        s.valve(254, yy - 9.5, 'globe', s=1.6, actuator='T')
        s.separator(281, yy, f'FO-SEP{k + 1}')
        p.pipe(SL, (279, yy + 3), (279, yy + 7), (296, yy + 7), (296, 226), arrows=False, dash='hidden') if k == 0 else \
            p.pipe(SL, (279, yy + 3), (279, yy + 7), (296, yy + 7), arrows=False, dash='hidden')
    s.text(236, 214, 'ALFA-LAVAL MAPX 207: 2,400 l/h each, in series or singly', 1.7, c=FAINT)
    p.pipe(H, (306, 150), (306, 180), arrows=False)
    p.pipe(H, (306, 165), (318, 165), (318, 100), (330, 100), label='FO-06', at=0.5)
    p.dot(306, 165, H)
    s.tank(282, 226, 312, 244, 'T-SL', 'sludge 4 m3', heated=True)
    p.pipe(SL, (296, 216), (296, 226), label='FO-18', arrows=True)
    p.pipe(SL, (297, 244), (297, 256), arrows=False)
    s.pump(297, 261, 4.0, 'screw', 'down', motor=True)
    s.text(306, 268, 'SL-P', 2.1, weight='700')
    p.pipe(SL, (297, 266), (297, 276), (262, 276), label='FO-20', at=0.6)
    p.offpage(262, 276, 'TO SHORE (BUNKER STATIONS)', '', False)
    # ---- the booster unit
    box(s, 398, 112, 628, 252, 'FO-BU', 'Fuel booster unit: supply 6 bar, circulation 10 bar, 118 degC')
    p.pipe(H, (350, 118), (350, 140), (408, 140), label='FO-08', at=0.45)
    s.valve(350, 127, 'gate', vertical=True, s=1.9, actuator='QC')
    p.pipe(H, (413, 140), (420, 140), arrows=False)
    s.filter(425, 140, duplex=True, s=2.6)
    p.pipe(H, (430, 140), (436, 140), arrows=False)
    p.par(H, 436, 484, 140, 7.5, ['FO-BP1', 'FO-BP2'], 'screw', 'check')
    p.dot(436, 140, H)
    p.dot(484, 140, H)
    p.pipe(H, (484, 140), (512, 140), arrows=False)
    s.rect(492, 136, 502, 144, 'fine', INK, C.PAPER)
    s.text(497, 141.0, 'FQ', 2.2, 'middle', '700')
    s.tank(512, 128, 534, 168, 'MT', 'mixing 100 l')
    p.pipe(H, (523, 168), (523, 196), (514, 196), arrows=False)
    p.par(H, 514, 476, 196, 7.5, ['FO-CP1', 'FO-CP2'], 'screw', 'check')
    p.dot(514, 196, H)
    p.dot(476, 196, H)
    p.pipe(H, (476, 196), (468, 196), arrows=False)
    for yy, t in ((189, 'FO-H3'), (203, 'FO-H4')):
        p.pipe(H, (468, yy), (444, yy), arrows=False)
        s.exchanger(456, yy, '', r=3.4)
        s.text(456, yy + (-5 if yy < 196 else 7.6), t, 1.9, 'middle', '700')
    p.pipe(H, (468, 189), (468, 203), arrows=False)
    p.pipe(H, (444, 189), (444, 203), arrows=False)
    p.dot(468, 196, H)
    p.dot(444, 196, H)
    s.valve(456, 224, 'globe', s=1.6, actuator='P')
    s.text(461, 226, 'steam', 1.7, c=FAINT)
    p.pipe(H, (444, 196), (414, 196), (414, 262), label='FO-11', at=0.5)
    s.rect(428, 192, 438, 200, 'fine', INK, C.PAPER)
    s.text(433, 197.2, 'VIS', 1.9, 'middle', '700')
    s.filter(420, 196, s=2.6, auto=True)
    s.text(420, 204, 'FO-AF', 1.9, 'middle', '700')
    # the engines' header, the returns, the leak fuel
    p.pipe(H, (414, 262), (580, 262), arrows=False)
    p.dot(470, 262, H)
    user(s, 440, 286, 500, 316, 'ME1', 'Johansson JV12-36, 4,410 kW')
    user(s, 550, 286, 610, 316, 'ME2', 'Johansson JV12-36, 4,410 kW')
    p.pipe(H, (470, 262), (470, 286))
    p.pipe(H, (580, 262), (580, 286))
    s.valve(470, 274, 'plug', vertical=True, s=1.7)
    s.valve(580, 274, 'plug', vertical=True, s=1.7)
    p.pipe(H, (490, 286), (490, 240), (596, 240), (596, 286), arrows=False, dash='hidden')
    p.pipe(H, (560, 240), (560, 158), (534, 158), label='FO-12', at=0.4)
    p.dot(560, 240, H)
    s.valve(560, 222, 'globe', vertical=True, s=1.9, actuator='P')
    s.text(565, 214, 'PCV', 1.9, weight='700')
    p.pipe(H, (460, 316), (460, 340), (600, 340), (600, 316), arrows=False, dash='hidden')
    p.pipe(H, (530, 340), (530, 352), label='FO-13', arrows=True)
    s.tank(515, 352, 545, 368, 'T-LK', 'leak fuel 3 m3')
    # ---- diesel oil
    p.offpage(26, 290, 'FROM BUNKER STATIONS', 'FO-02', True)
    p.pipe(D, (70, 290), (96, 290), (96, 338), label='FO-02', at=0.7)
    for k, (t, name) in enumerate((('T-DOP', 'DO bunker P 40 m3'), ('T-DOS', 'DO bunker S 40 m3'))):
        y0 = 304 + k * 26
        p.pipe(D, (96, y0 + 5), (74, y0 + 5), arrows=False)
        p.pipe(D, (74, y0 + 15), (114, y0 + 15), arrows=False)
        s.tank(34, y0, 74, y0 + 20, t, name)
        s.valve(85, y0 + 5, 'gate', s=1.9)
        s.valve(87, y0 + 15, 'gate', s=1.9)
    p.pipe(D, (114, 319), (114, 392), (150, 392), label='FO-14', at=0.5)
    s.filter(126, 392, s=2.6)
    s.pump(159, 392, 4.6, 'gear', motor=True)
    s.text(159, 401, 'FO-TP2', 2.3, 'middle', '700')
    p.pipe(D, (164, 392), (196, 392), arrows=False)
    s.valve(172, 392, 'check', s=2.0)
    s.separator(201, 392, 'FO-SEP3')
    p.pipe(D, (206, 392), (240, 392), (240, 330), (330, 330), label='FO-14', at=0.45)
    s.text(201, 406, 'MAPX 204, 1,000 l/h', 1.7, 'middle', c=FAINT)
    s.tank(330, 300, 370, 350, 'T-DOD', 'DO service tank 12 m3', level=0.75)
    p.pipe(D, (370, 312), (392, 312), (392, 146), (410, 146), (410, 143), label='FO-09', at=0.5)
    s.valve(381, 312, 'gate', s=1.9, actuator='QC')
    s.valve(410, 140, 'three', s=2.5)
    s.text(410, 133, 'HFO / DO', 1.7, 'middle', c=FAINT)
    p.pipe(D, (350, 350), (350, 430), (590, 430), label='FO-15', at=0.25)
    s.valve(350, 360, 'gate', vertical=True, s=1.9, actuator='QC')
    for k, dg in enumerate(('DG1', 'DG2', 'DG3')):
        x = 430 + k * 70
        p.pipe(D, (x, 430), (x, 452))
        p.dot(x, 430, D)
        s.filter(x, 441, duplex=True, s=2.4)
        user(s, x - 20, 452, x + 26, 474, dg, 'Johansson JL8-15, 400 kVA')
        p.pipe(D, (x + 18, 452), (x + 18, 440), arrows=False, dash='hidden')
    p.pipe(D, (590, 440), (618, 440), (618, 420), (380, 420), (380, 350), label='FO-15 RETURNS', at=0.4, dash='hidden')
    p.pipe(D, (448, 440), (590, 440), arrows=False, dash='hidden')
    p.pipe(D, (350, 405), (290, 405), (290, 470), label='FO-16, 17', at=0.6)
    p.dot(350, 405, D)
    p.offpage(290, 476, 'TO BOILER AB-BR, EMERGENCY GENERATOR TANK EG-T', 'FO-16, FO-17', False) if False else \
        s.text(290, 476, 'TO BOILER BURNER AB-BR AND THE EMERGENCY GENERATOR\'S TANK EG-T (FO-16, FO-17)', 1.9, 'middle', c=FAINT)
    # ---- instruments
    I = p.I
    I('LAH', 101, 'ams', 166, 66, 184, 66, 'T-HFS level high: stops FO-TP1', '90 %', 'AMS alarm; trips FO-TP1')
    I('LAL', 102, 'ams', 166, 100, 184, 100, 'T-HFS level low', '30 %', ('FUEL', 'SETTLING TK LOW'))
    I('TI', 103, 'local', 232, 106, 224, 106, 'T-HFS temperature', '60 to 70 degC', 'local')
    I('TIC', 121, 'local', 268, 128, 262, 150, 'Separator heater outlet', '98 degC', 'steam valve')
    I('XA', 125, 'ams', 300, 140, 286, 150, 'FO-SEP1 fault (its own controller)', '', ('FUEL', 'SEPARATOR 1'))
    I('XA', 126, 'ams', 300, 196, 286, 182, 'FO-SEP2 fault', '', ('FUEL', 'SEPARATOR 2'))
    I('LAL', 111, 'ams', 382, 104, 370, 104, 'T-HFD level low', '50 %', ('FUEL', 'SERVICE TK LOW'))
    I('LAH', 112, 'ams', 382, 70, 370, 70, 'T-HFD level high', '95 %', 'AMS alarm')
    I('LAH', 131, 'ams', 322, 236, 312, 236, 'T-SL level high', '80 %', ('FUEL', 'SLUDGE TK HIGH'))
    I('PSL', 141, 'local', 498, 154, 490, 140, 'Supply pressure low: starts the stand-by pump', '4 bar', ('COOLING  LO', 'STANDBY STARTED'))
    I('FQI', 142, 'local', 497, 128, 497, 136, 'Consumption (with the by-pass)', 'm3', 'log')
    I('DIC', 151, 'ams', 433, 182, 433, 192, 'Viscosity: works the heaters\' steam valve', '13 cSt', ('FUEL', 'VISCOSITY'))
    I('PDAH', 152, 'ams', 406, 210, 417, 199, 'Fine filter differential pressure', '0.8 bar', ('FUEL', 'FO FILTER DP'))
    I('PT', 161, 'ecr', 520, 274, 520, 262, 'Supply header pressure: console mimic FUEL BOOSTER', '7 bar; low 5', ('FUEL', 'FO PRESS LOW'))
    I('TT', 162, 'ams', 536, 274, 536, 262, 'Supply header temperature', '118 degC', 'screen, log')
    I('LAH', 171, 'ams', 556, 360, 545, 360, 'T-LK level high', '80 %', ('FUEL', 'LEAK TK HIGH'))
    I('LA', 172, 'ams', 620, 300, 610, 300, 'Leak alarm pots on the shielded injection pipes', '', ('No. 1 ENGINE', 'FO LEAK'))
    I('ZS', 181, 'ams', 216, 125, 208, 125, 'QC valves: any shut (one loop through all)', '', ('FUEL', 'QC VALVES SHUT'))
    I('LAL', 191, 'ams', 382, 342, 370, 342, 'T-DOD level low', '50 %', 'AMS alarm')
    p.column(['HFO', 'DO', 'SLUDGE', 'STEAM'], [
        ('FO-01', 'Bunker stations, filling main, the four HFO bunker tanks', '150'),
        ('FO-02', 'Bunker stations to T-DOP, T-DOS', '100'),
        ('FO-03', 'HFO bunker tanks, transfer suction main (QC on the wing tanks), FO-TP1', '100'),
        ('FO-04', 'FO-TP1 to T-HFS; relief back to the suction', '80'),
        ('FO-05', 'T-HFS, heaters FO-H1, H2, separators', '32'),
        ('FO-06', 'Separators to T-HFD', '32'),
        ('FO-07', 'T-HFD overflow to T-HFS: open, the separators run at full flow', '50'),
        ('FO-08, 09', 'T-HFD and T-DOD to the change-over valve', '50, 40'),
        ('FO-10, 11', 'Supply pumps, flow meter, mixing tank; circulating pumps, heaters, viscosity, fine filter, ME1, ME2', '40, 50'),
        ('FO-12', 'Engine returns, pressure-control valve, mixing tank', '40'),
        ('FO-13', 'Clean leak fuel to T-LK', '20'),
        ('FO-14', 'T-DOP, T-DOS, FO-TP2, FO-SEP3, T-DOD', '65, 40'),
        ('FO-15', 'T-DOD by gravity to DG1 to DG3; returns', '25, 20'),
        ('FO-18, 20', 'Separator sludge to T-SL; SL-P ashore', '80, 65')], [
        'Quick-closing valves (QC) on every tank outlet above the double bottom, shut from the fire control station (SOLAS II-2/4.2.2.3.4); their position loop lights QC VALVES SHUT.',
        'The fine filter is the refit\'s back-flushing filter of 35 um; the 1975 duplex filter is kept on its by-pass.',
        'The diesel generating sets run on diesel oil only; the main engines change to diesel at the three-way valve for a stop longer than a day and in dry dock.',
        'Vents (FO-22), overflows (FO-21) and drains (FO-19) are on JS7-705, not in this set.'])
    return p.finish(png)


# ============================================================================================ JS7-702 lubricating oil
def lube(png):
    p = P('JS7-702', 'Lubricating oil system', 'Each main engine\'s dry-sump circuit, its separator; the reduction gears\' oil and the pitch oil of the propellers')
    s, L, G = p.s, 'LO', 'GEAR'

    def engine(ox, n):
        a, b = (1, 2) if n == 1 else (3, 4)
        user(s, ox + 70, 70, ox + 210, 120, f'ME{n}', 'dry sump; oil in at the main gallery')
        s.tank(ox + 20, 390, ox + 130, 420, f'T-LC{n}', f'circulating tank 6.5 m3, under ME{n}', level=0.6)
        p.pipe(L, (ox + 90, 120), (ox + 90, 390), label='LO-03', at=0.75)
        p.pipe(L, (ox + 120, 390), (ox + 120, 330), (ox + 132, 330), label='LO-01', at=0.4)
        p.par(L, 132, 132, 0, 0, []) if False else None
        p.par(L, ox + 132, ox + 186, 330, 9, [f'LO-P{a}', f'LO-P{b}'], 'screw', 'check')
        p.dot(ox + 132, 330, L)
        p.dot(ox + 186, 330, L)
        s.text(ox + 159, 352, '80 m3/h 5 bar, one running', 1.7, 'middle', c=FAINT)
        p.pipe(L, (ox + 186, 330), (ox + 196, 330), (ox + 196, 290), label='LO-02', at=0.5)
        p.pipe(L, (ox + 196, 290), (ox + 196, 252), arrows=False)
        p.pipe(L, (ox + 196, 296), (ox + 172, 296), (ox + 172, 242), (ox + 193, 242), arrows=False)
        p.dot(ox + 196, 296, L)
        s.exchanger(ox + 196, 270, '', r=5.0)
        s.text(ox + 205, 272, f'LO-C{n}', 2.2, weight='700')
        s.text(ox + 205, 275.4, '520 kW', 1.7, c=FAINT)
        p.pipe('SW', (ox + 212, 264), (ox + 201, 266), arrows=False)
        p.pipe('SW', (ox + 201, 274), (ox + 212, 276), arrows=False)
        s.text(ox + 214, 264.8, 'SW, JS7-703', 1.6, c=FAINT)
        p.pipe(L, (ox + 196, 252), (ox + 196, 245), arrows=False)
        s.valve(ox + 196, 242, 'three', vertical=True, s=2.6, actuator='T')
        p.pipe(L, (ox + 196, 239), (ox + 196, 120), arrows=True, at=0.6)
        s.filter(ox + 196, 212, duplex=True, s=3.0)
        s.text(ox + 204, 214, f'LO-F{n}', 2.1, weight='700')
        s.text(ox + 204, 217.4, '35 um auto', 1.7, c=FAINT)
        # pre-lubricating pump
        p.pipe(L, (ox + 40, 390), (ox + 40, 340), arrows=False)
        s.pump(ox + 40, 335, 4.2, 'gear', 'up')
        s.text(ox + 30, 345, f'LO-PP{n}', 2.0, 'end', '700')
        p.pipe(L, (ox + 40, 330), (ox + 40, 160), (ox + 196, 160), label='LO-04', at=0.3)
        p.dot(ox + 196, 160, L)
        s.valve(ox + 40, 315, 'check', vertical=True, s=2.0)
        # separator loop
        p.pipe(L, (ox + 30, 420), (ox + 30, 452), (ox + 56, 452), arrows=False)
        s.pump(ox + 40, 452, 3.0, 'gear', 'right', motor=False)
        s.exchanger(ox + 62, 452, '', r=3.6)
        p.pipe(L, (ox + 66, 452), (ox + 82, 452), arrows=False)
        s.separator(ox + 88, 452, f'LO-SEP{n}')
        p.pipe(L, (ox + 94, 452), (ox + 110, 452), (ox + 110, 420), label='LO-05', at=0.3)
        p.pipe('SLUDGE', (ox + 85, 455), (ox + 85, 470), arrows=False, dash='hidden')
        s.text(ox + 87, 474, 'sludge to T-SL', 1.7, c=FAINT)
        # instruments
        I = p.I
        I('PT', 200 + n * 10 + 1, 'ecr', ox + 216, 128, ox + 196, 128, f'ME{n} oil inlet pressure: console gauge LUB OIL', '4.5 bar; low 3.8', (f'No. {n} ENGINE', 'LO PRESS LOW'))
        I('PSLL', 200 + n * 10 + 2, 'ecr', ox + 216, 142, ox + 196, 142, f'ME{n} oil pressure: shut-down (ESS)', '2.5 bar', (f'No. {n} ENGINE', 'SHUT DOWN'))
        I('PS', 200 + n * 10 + 3, 'field', ox + 176, 316, ox + 186, 322, f'LO-P{a}/{b}: starts the stand-by pump', '3.5 bar', ('COOLING  LO', 'STANDBY STARTED'))
        I('TT', 200 + n * 10 + 4, 'ams', ox + 180, 186, ox + 196, 186, f'ME{n} oil inlet temperature', 'high 65 degC', (f'No. {n} ENGINE', 'LO TEMP HIGH'))
        I('PDAH', 200 + n * 10 + 5, 'ams', ox + 180, 212, ox + 193, 212, f'LO-F{n} differential pressure', '0.8 bar', 'AMS alarm')
        I('LAL', 200 + n * 10 + 6, 'ams', ox + 145, 404, ox + 130, 404, f'T-LC{n} level low', '40 %', ('COOLING  LO', f'LO SUMP {n} LOW'))
        I('QAH', 200 + n * 10 + 7, 'ecr', ox + 140, 82, ox + 140, 70, f'ME{n} crankcase oil mist detector', '', (f'No. {n} ENGINE', 'OIL MIST'))
        I('XA', 200 + n * 10 + 8, 'ams', ox + 120, 466, ox + 94, 456, f'LO-SEP{n} fault', '', ('COOLING  LO', 'LO SEP FAULT'))

    engine(26, 1)
    engine(318, 2)
    s.line(312, 62, 312, 488, 'thin', FAINT, dash='center')
    # gear and pitch oil, one line for each shaft
    y = 500
    s.text(30, y - 6, 'REDUCTION GEARS AND PITCH PROPELLERS (each shaft the same: No. 1 shown; No. 2 numbered n + 1)', 2.5, weight='700')
    p.pipe(G, (40, y + 10), (280, y + 10), label='LO-10', at=0.2)
    s.tank(30, y, 50, y + 22, 'GB1', 'sump')
    s.pump(70, y + 10, 4.0, 'screw', 'right')
    s.text(70, y + 18.4, 'GB-P1', 2.0, 'middle', '700')
    s.valve(84, y + 10, 'check', s=2.0)
    s.exchanger(104, y + 10, '', r=4.0)
    s.text(104, y + 18.4, 'GB-C1', 2.0, 'middle', '700')
    s.filter(126, y + 10, duplex=True, s=2.6)
    user(s, 150, y + 3, 210, y + 17, 'GB1 BEARINGS', 'sprays and clutch valve')
    p.pipe(G, (210, y + 10), (230, y + 10), (230, y + 30), (40, y + 30), (40, y + 22), arrows=False, dash='hidden')
    p.pipe(G, (300, y + 10), (600, y + 10), label='LO-12', at=0.15)
    s.tank(290, y, 312, y + 22, 'CPH1', 'pitch oil tank')
    s.pump(330, y + 10, 4.0, 'screw', 'right')
    s.text(330, y + 18.4, 'CPH1-P', 2.0, 'middle', '700')
    s.valve(342, y + 10, 'relief', s=2.0)
    s.filter(360, y + 10, s=2.6)
    s.valve(388, y + 10, 'three', s=2.6, actuator='P')
    s.text(388, y + 1.5, 'PITCH SETTER', 1.7, 'middle', c=FAINT)
    user(s, 420, y + 3, 470, y + 17, 'OD1', 'oil distribution box')
    user(s, 520, y + 3, 580, y + 17, 'CPP1 HUB', 'blade servo')
    p.pipe(G, (580, y + 10), (600, y + 10), (600, y + 34), (300, y + 34), (300, y + 22), arrows=True, dash='hidden', at=0.5)
    s.exchanger(450, y + 34, '', r=3.4)
    s.text(450, y + 41, 'CPH1-C', 1.9, 'middle', '700')
    I = p.I
    I('PT', 251, 'ams', 180, y - 8, 180, y + 3, 'Gear 1 oil pressure', 'low 1.5 bar', ('GEARS  CPP', 'GEAR 1 LO PRESS'))
    I('PSL', 252, 'ecr', 196, y - 8, 196, y + 3, 'Clutch 1 oil pressure: declutches', 'low 12 bar', ('GEARS  CPP', 'CLUTCH 1 PRESS'))
    I('TT', 253, 'ams', 236, y + 22, 230, y + 22, 'Thrust bearing temperature', 'high 75 degC', ('GEARS  CPP', 'THRUST BRG TEMP'))
    I('PT', 261, 'ams', 360, y - 6, 360, y + 7, 'Pitch oil pressure; starts the stand-by unit', 'low 20 bar', ('GEARS  CPP', 'CPP 1 OIL PRESS'))
    I('ZT', 262, 'ecr', 545, y - 6, 545, y + 3, 'Pitch feedback: console PITCH meter', '+-100 %', ('GEARS  CPP', 'PITCH 1 DEVIATION'))
    I('LS', 271, 'ams', 620, y + 22, 600, y + 22, 'Stern tube oil header tank level (LO-11)', 'low', ('GEARS  CPP', 'STERN TUBE LEVEL'))
    p.column(['LO', 'GEAR', 'SW', 'SLUDGE'], [
        ('LO-01', 'T-LC to LO-P1, P2 (ME1) and LO-P3, P4 (ME2): suction 150 mm over the bottom', '200'),
        ('LO-02', 'Pumps, cooler, thermostatic three-way valve, filter, engine', '125'),
        ('LO-03', 'Engine sump outlets to T-LC by gravity', '200'),
        ('LO-04', 'T-LC, pre-lubricating pump LO-PP, to the engine after the filter', '65'),
        ('LO-05', 'T-LC, separator feed pump, heater, LO-SEP, back to T-LC', '32'),
        ('LO-10', 'Gear sump, attached pump or GB-P, GB-C, filter, bearings, sprays, clutch', '65'),
        ('LO-11', 'Stern tube header tanks, stern tubes', '25'),
        ('LO-12', 'CPH tank, pump, filter, pitch setter, OD box, hub; return through the cooler', '40, 50')], [
        'One main pump an engine runs, the other stands by; the stand-by starts on PS low and lights STANDBY STARTED.',
        'An engine is started only with LO-PP running and the oil pressure made (the start interlock in ESS).',
        'The oil pressure shut-down (PSLL) is hard-wired in each engine\'s ESS and does not pass through the AMS: the AMS only reports it.',
        'The cross-connection between the two pitch oil units is normally shut, as on the pattern ship.'])
    return p.finish(png)


# ============================================================================================ JS7-703 cooling water
def cooling(png):
    p = P('JS7-703', 'Cooling water systems', 'Sea water: chests, main and harbour pumps, coolers, overboard. Jacket fresh water: the two engines\' circuits, stand-by pump, expansion tanks, preheater')
    s, SW, FW = p.s, 'SW', 'FW'
    # sea chests and strainers
    for name, y, f in (('SC-H port, high', 62, 'SW-F1'), ('SC-L stbd, low', 158, 'SW-F2')):
        s.rect(26, y - 8, 50, y + 8, 'medium', INK, '#dfe9e1')
        s.text(38, y - 1, name.split()[0], 2.4, 'middle', '700')
        s.text(38, y + 3, ' '.join(name.split()[1:]), 1.7, 'middle', c=FAINT)
        p.pipe(SW, (50, y), (104, y), arrows=True, at=0.7)
        s.valve(60, y, 'butterfly', s=2.4)
        s.filter(78, y, f, s=3.2)
    p.pipe(SW, (104, 62), (104, 210), label='SW-01', at=0.3)
    p.dot(104, 110, SW)
    p.pipe(SW, (104, 110), (118, 110), arrows=False)
    ys = p.par(SW, 118, 176, 110, 12, ['SW-P1', 'SW-P2'], 'centrifugal', 'sdnr', label='230 m3/h 2.4 bar, one running')
    p.dot(118, 110, SW)
    p.dot(176, 110, SW)
    # emergency bilge suction on SW-P1
    p.pipe('BILGE', (60, 92), (126, 92), (126, 98), label='SW-03', at=0.4)
    p.offpage(58, 92, 'ER FWD WELL P', 'emergency bilge', False)
    s.valve(112, 92, 'sdnr', s=2.2, c=RED)
    s.text(112, 87, 'RED', 1.6, 'middle', '700', c=RED)
    # main service line, the engines' chains
    p.pipe(SW, (176, 110), (470, 110), label='SW-04', at=0.08)
    for n, y in ((1, 72), (2, 148)):
        x0 = 200 + (n - 1) * 20
        p.pipe(SW, (x0, 110), (x0, y), (420, y), label='SW-05', at=0.25)
        p.dot(x0, 110, SW)
        s.valve(x0, (110 + y) / 2, 'gate', vertical=True, s=2.0)
        for k, (t, nm) in enumerate(((f'CAC{n}', 'charge air'), (f'LO-C{n}', 'lub oil'), (f'FW-C{n}', 'jacket water'))):
            x = 250 + k * 46
            s.exchanger(x, y, '', r=4.6)
            s.text(x, y - 7, t, 2.2, 'middle', '700')
            s.text(x, y + 8.4, nm, 1.7, 'middle', c=FAINT)
        s.valve(398, y, 'globe', s=2.2)
        overboard(s, 420, y, SW, 'OV ' + ('P' if n == 1 else 'S'))
    # other users off the main: gears, pitch, plummer blocks, compressors
    p.pipe(SW, (470, 110), (470, 60), (470, 168), arrows=False)
    users = [('GB-C1, C2', 'gear oil coolers'), ('CPH-C1, C2', 'pitch oil coolers'), ('PB', 'plummer blocks'), ('AC1, AC2', 'compressors'), ('ACC', 'air conditioning')]
    for k, (t, nm) in enumerate(users):
        y = 62 + k * 26
        p.pipe(SW, (470, y), (560, y), arrows=False)
        p.dot(470, y, SW)
        s.valve(482, y, 'gate', s=1.8)
        s.exchanger(510, y, '', r=4.0)
        s.text(518, y - 4.5, t, 2.0, weight='700')
        s.text(518, y + 6.6, nm, 1.7, c=FAINT)
    p.pipe(SW, (560, 62), (560, 190), (580, 190), label='SW-08', at=0.5)
    overboard(s, 584, 190, SW, 'OV')
    # harbour pump and line
    p.pipe(SW, (104, 210), (126, 210), arrows=False)
    s.pump(132, 210, 4.4, 'centrifugal', 'right')
    s.text(132, 219, 'SW-HP', 2.2, 'middle', '700')
    s.text(132, 222.4, '60 m3/h 1.75 bar', 1.7, 'middle', c=FAINT)
    p.pipe(SW, (137, 210), (470, 210), (470, 168), label='SW-07', at=0.3)
    s.valve(148, 210, 'sdnr', s=2.0)
    s.valve(470, 189, 'butterfly', vertical=True, s=2.4)
    s.text(476, 196, 'HARBOUR ISOLATING VALVE: OPEN WHILE A MAIN PUMP RUNS', 1.7, c=RED)
    for k, dg in enumerate(('DG1', 'DG2', 'DG3')):
        x = 250 + k * 50
        p.pipe(SW, (x, 210), (x, 228), (x + 22, 228), (x + 22, 240), arrows=False)
        p.dot(x, 210, SW)
        s.exchanger(x + 10, 228, '', r=3.6)
        s.text(x + 10, 236, dg, 1.9, 'middle', '700')
    p.pipe(SW, (272, 240), (392, 240), (392, 176), (420, 176), arrows=False)
    overboard(s, 420, 176, SW, 'OV, harbour')
    s.text(300, 245, 'generating sets\' coolers, through the bulkhead to the auxiliary engine room', 1.7, c=FAINT)
    I = p.I
    I('PDI', 301, 'local', 78, 48, 78, 58, 'SW-F1 differential pressure', '', 'local')
    I('PDAH', 302, 'ams', 78, 176, 78, 162, 'SW-F2 differential pressure', '0.3 bar', ('COOLING  LO', 'SW STRAINER DP'))
    I('PT', 303, 'ecr', 190, 96, 190, 110, 'Sea water main pressure: console mimic SEA WATER', '2.4 bar; low 1.6', ('COOLING  LO', 'SW PRESS LOW'))
    I('PS', 304, 'field', 205, 124, 200, 110, 'Main pressure low: starts the stand-by pump', '1.6 bar', ('COOLING  LO', 'STANDBY STARTED'))
    I('ZS', 305, 'ams', 456, 182, 467, 189, 'Harbour isolating valve not open with a main pump running', '', ('COOLING  LO', 'HARBOUR VALVE'))
    # ---- fresh water
    s.line(26, 258, 640, 258, 'thin', FAINT, dash='center')
    s.text(30, 266, 'JACKET FRESH WATER (each engine its own circuit; FW-P3 stands by for either)', 2.6, weight='700')

    def jacket(ox, n):
        user(s, ox + 70, 320, ox + 190, 360, f'ME{n}', 'jackets, cylinder heads, turbocharger')
        s.tank(ox + 20, 278, ox + 56, 298, f'FW-ET{n}', 'expansion 400 l', level=0.6)
        p.pipe(FW, (ox + 180, 320), (ox + 180, 300), (ox + 250, 300), (ox + 250, 382), label='FW-01', at=0.3)
        p.pipe(FW, (ox + 250, 306), (ox + 228, 306), (ox + 228, 382), (ox + 247, 382), arrows=False)
        p.dot(ox + 250, 306, FW)
        s.exchanger(ox + 228, 340, '', r=4.6)
        s.text(ox + 220, 341, f'FW-C{n}', 2.1, 'end', '700')
        s.valve(ox + 250, 382, 'three', vertical=True, s=2.6, actuator='T')
        p.pipe(FW, (ox + 250, 385), (ox + 250, 410), (ox + 196, 410), arrows=False)
        s.pump(ox + 191, 410, 4.4, 'centrifugal', 'left')
        s.text(ox + 191, 419, f'FW-P{n}', 2.2, 'middle', '700')
        p.pipe(FW, (ox + 186, 410), (ox + 130, 410), (ox + 130, 360), label='FW-02', at=0.4)
        s.valve(ox + 170, 410, 'check', s=2.0)
        p.pipe(FW, (ox + 38, 298), (ox + 38, 428), (ox + 236, 428), (ox + 236, 410), label='FW-04', at=0.6)
        p.dot(ox + 236, 410, FW)
        p.pipe(FW, (ox + 120, 320), (ox + 120, 288), (ox + 56, 288), arrows=False, dash='hidden')
        # preheater circuit
        p.pipe(FW, (ox + 160, 360), (ox + 160, 448), (ox + 110, 448), (ox + 110, 360), label='FW-06', at=0.5, dash='hidden')
        s.exchanger(ox + 135, 448, '', r=3.6)
        s.text(ox + 135, 456, 'FW-PH', 1.9, 'middle', '700')
        I = p.I
        I('TT', 400 + n * 10 + 1, 'ecr', ox + 196, 288, ox + 180, 300, f'ME{n} jacket outlet temperature: console gauge', '80 degC; high 90', (f'No. {n} ENGINE', 'JW TEMP HIGH'))
        I('TSHH', 400 + n * 10 + 2, 'ecr', ox + 160, 300, ox + 160, 320, f'ME{n} jacket outlet: shut-down (ESS)', '95 degC', (f'No. {n} ENGINE', 'SHUT DOWN'))
        I('PT', 400 + n * 10 + 3, 'ecr', ox + 140, 384, ox + 130, 384, f'ME{n} jacket inlet pressure: console mimic JACKET WATER', '3 bar; low 2', ('COOLING  LO', 'FW PRESS LOW'))
        I('LAL', 400 + n * 10 + 4, 'ams', ox + 72, 284, ox + 56, 284, f'FW-ET{n} level low', '30 %', ('COOLING  LO', f'EXP TK {n} LOW'))

    jacket(26, 1)
    jacket(330, 2)
    # stand-by pump between the circuits
    p.pipe(FW, (276, 410), (310, 410), arrows=False, dash='hidden')
    s.pump(293, 410, 4.4, 'centrifugal', 'left')
    s.text(293, 419, 'FW-P3', 2.2, 'middle', '700')
    s.text(293, 422.6, 'stand-by', 1.7, 'middle', c=FAINT)
    s.valve(280, 410, 'gate', s=1.8, closed=True)
    s.valve(306, 410, 'gate', s=1.8, closed=True)
    p.pipe(FW, (276, 410), (276, 428), (262, 428), arrows=False, dash='hidden')
    p.pipe(FW, (310, 410), (310, 470), (540, 470), (540, 410), arrows=False, dash='hidden')
    p.pipe(FW, (262, 428), (262, 470), (240, 470), (240, 410), arrows=False, dash='hidden')
    s.text(293, 478, 'FW-03: shut valves (filled black) open to put FW-P3 on either circuit', 1.7, 'middle', c=FAINT)
    p.column(['SW', 'FW', 'BILGE'], [
        ('SW-01', 'Sea chests (port high, starboard low), strainers, cross-over main', '300'),
        ('SW-02, 04', 'Cross-over to SW-P1, P2; the main service line', '250, 200'),
        ('SW-03', 'Emergency bilge suction from the port forward well to SW-P1 (red handwheel)', '250'),
        ('SW-05', 'Main to each engine: CAC, LO-C, FW-C, overboard', '150'),
        ('SW-06', 'Main to gear and pitch coolers, plummer blocks, compressors, air conditioning', '15 to 65'),
        ('SW-07', 'SW-HP, harbour line: generating sets and the small coolers; isolating valve to the main', '100'),
        ('SW-08', 'Coolers to the overboard valves', '200, 100'),
        ('FW-01, 02', 'Engine outlet, three-way valve, FW-C or by-pass, FW-P, engine inlet', '125'),
        ('FW-03', 'FW-P3 to either circuit', '100'),
        ('FW-04', 'Expansion tank to the pump suction; vents from the high points', '32, 15'),
        ('FW-06', 'Preheater FW-PH keeps a stopped engine at 60 degC', '40')], [
        'The harbour isolating valve is the one the pattern ship\'s blackout turned on: the refit puts a position switch on it, and the AMS alarms when a main pump runs with it shut.',
        'The emergency bilge suction has the pump\'s full bore (SOLAS II-1/35-1.3.7) and a red handwheel 0.45 m above the plates.',
        'Overboard valves are SDNR shell valves at 5.8 m above the keel.',
        'The fresh water generator\'s heating (FW-05) and the nozzle cooling unit (FW-08) are not drawn here.'])
    return p.finish(png)


# ============================================================================================ JS7-704 compressed air
def air(png):
    p = P('JS7-704', 'Compressed air system', 'Starting air at 30 bar, working air and control air at 7 bar')
    s, A, CA, WA = p.s, 'AIR', 'CAIR', 'WAIR'
    for k, (t, nm) in enumerate((('AC1', '53 m3/h 30 bar'), ('AC2', '53 m3/h 30 bar'))):
        y = 80 + k * 40
        s.pump(60, y, 5.2, 'compressor', 'right')
        s.text(60, y + 9.4, t, 2.4, 'middle', '700')
        s.text(60, y + 12.8, nm, 1.7, 'middle', c=FAINT)
        p.pipe(A, (66, y), (110, y), (110, 100), arrows=False)
        s.valve(80, y, 'check', s=2.0)
        s.valve(95, y, 'relief', s=2.0)
    p.dot(110, 100, A)
    p.pipe(A, (110, 100), (160, 100), label='AIR-01', at=0.25)
    s.rect(128, 94, 138, 106, 'fine', INK, C.PAPER)
    s.text(133, 101, 'S', 2.4, 'middle', '700')
    s.text(133, 110, 'oil, water separator', 1.6, 'middle', c=FAINT)
    p.pipe(A, (160, 70), (160, 150), arrows=False)
    for k, (t, nm) in enumerate((('AR1', '1,000 l 30 bar'), ('AR2', '1,000 l 30 bar'))):
        y = 70 + k * 80
        p.pipe(A, (160, y), (190, y), arrows=False)
        p.dot(160, y, A) if k == 0 else None
        s.rect(190, y - 9, 250, y + 9, 'medium', INK, C.PAPER, rx=9)
        s.text(220, y + 0.6, t, 2.8, 'middle', '700')
        s.text(220, y + 4.4, nm, 1.7, 'middle', c=FAINT)
        s.valve(235, y - 13, 'relief', s=1.8)
        s.line(235, y - 11, 235, y - 9, 'fine')
        p.pipe(A, (250, y), (290, y), arrows=False)
        s.valve(262, y, 'globe', s=2.0)
    p.pipe(A, (290, 70), (290, 150), arrows=False)
    p.pipe(A, (290, 110), (420, 110), label='AIR-03 STARTING AIR MAIN', at=0.25)
    p.dot(290, 110, A)
    for n, x in ((1, 360), (2, 420)):
        p.pipe(A, (x, 110), (x, 150))
        s.valve(x, 122, 'check', vertical=True, s=2.0)
        s.rect(x - 3, 130, x + 3, 136, 'thin', INK, C.PAPER)
        s.text(x + 5, 134, 'flame arrester', 1.6, c=FAINT)
        s.valve(x, 142, 'ball', vertical=True, s=2.0, actuator='S')
        user(s, x - 22, 150, x + 22, 172, f'ME{n}', 'main starting valve')
    p.dot(360, 110, A)
    # emergency compressor, generating sets' receiver
    s.pump(60, 210, 4.6, 'compressor', 'right')
    s.text(60, 219, 'AC-E', 2.4, 'middle', '700')
    s.text(60, 222.4, 'emergency, air-cooled; ESB', 1.7, 'middle', c=FAINT)
    p.pipe(A, (65, 210), (190, 210), label='AIR-02', at=0.4)
    s.valve(80, 210, 'check', s=2.0)
    s.rect(190, 202, 240, 218, 'medium', INK, C.PAPER, rx=8)
    s.text(215, 210.6, 'AR3', 2.8, 'middle', '700')
    s.text(215, 214.4, '250 l 30 bar', 1.7, 'middle', c=FAINT)
    p.pipe(A, (160, 150), (160, 210), arrows=False, dash='hidden')
    s.valve(160, 180, 'gate', vertical=True, s=2.0, closed=True)
    s.text(165, 182, 'cross valve', 1.7, c=FAINT)
    p.pipe(A, (240, 210), (560, 210), label='AIR-02', at=0.15)
    for k, dg in enumerate(('DG1', 'DG2', 'DG3')):
        x = 400 + k * 60
        p.pipe(A, (x, 210), (x, 228))
        p.dot(x, 210, A)
        user(s, x - 18, 228, x + 18, 244, dg, 'air start motor')
    # reducing station and working air
    p.pipe(A, (270, 150), (270, 290), arrows=False)
    p.dot(270, 150, A) if False else None
    p.pipe(A, (290, 150), (270, 150), arrows=False)
    s.valve(270, 268, 'globe', vertical=True, s=2.2, actuator='P')
    s.text(276, 266, 'REDUCING STATION 30 / 7 bar', 1.8, weight='700')
    p.pipe(WA, (270, 290), (620, 290), label='AIR-04 WORKING AIR 7 bar', at=0.12)
    s.valve(285, 290, 'relief', s=2.0)
    wa = [('HOSE x10', 'machinery spaces, workshops'), ('SHAFT BRAKES', ''), ('SEA CHESTS', 'blowing'), ('QC BOTTLE', 'quick-closing valves'), ('WHISTLE', 'AIR-05, riser to the mast')]
    for k, (t, nm) in enumerate(wa):
        x = 330 + k * 60
        p.pipe(WA, (x, 290), (x, 306))
        p.dot(x, 290, WA)
        user(s, x - 24, 306, x + 24, 322, t, nm)
    # control air
    s.pump(60, 380, 4.6, 'compressor', 'right')
    s.text(60, 389, 'AC-C', 2.4, 'middle', '700')
    s.text(60, 392.4, 'control and working air', 1.7, 'middle', c=FAINT)
    p.pipe(CA, (65, 380), (620, 380), label='AIR-06 CONTROL AIR 7 bar, DRY', at=0.55)
    s.filter(90, 380, s=2.8)
    s.rect(110, 374, 128, 386, 'fine', INK, C.PAPER)
    s.text(119, 381, 'AD', 2.4, 'middle', '700')
    s.text(119, 392, 'dryer', 1.7, 'middle', c=FAINT)
    s.rect(140, 372, 170, 388, 'medium', INK, C.PAPER, rx=7)
    s.text(155, 381, 'WR', 2.4, 'middle', '700')
    p.pipe(WA, (300, 290), (300, 360), (200, 360), (200, 380), arrows=True, dash='hidden', at=0.5)
    p.dot(300, 290, WA)
    s.filter(250, 360, s=2.6)
    s.text(250, 355, 'stand-by from the working air', 1.6, 'middle', c=FAINT)
    ca = [('PITCH SETTERS', 'CPP1, CPP2'), ('PITCH LEVERS', 'bridge and ECR: pneumatic'), ('SPEED SETTERS', 'ME1, ME2'),
          ('FO-VIS, PCV', 'booster unit'), ('SEPARATORS', ''), ('FIRE DAMPERS', 'and remote valves')]
    for k, (t, nm) in enumerate(ca):
        x = 260 + k * 60
        p.pipe(CA, (x, 380), (x, 398))
        p.dot(x, 380, CA)
        s.rect(x - 2, 392, x + 2, 396, 'thin', INK, C.PAPER)
        user(s, x - 25, 398, x + 25, 414, t, nm)
    I = p.I
    I('PS', 501, 'field', 110, 128, 110, 112, 'Starts and stops AC1, AC2', '25 / 30 bar', 'compressor starters')
    I('PT', 502, 'ams', 205, 48, 205, 61, 'AR1 pressure', 'low 15 bar', ('AIR  BILGE', 'START AIR 1 LOW'))
    I('PT', 503, 'ams', 205, 172, 205, 159, 'AR2 pressure', 'low 15 bar', ('AIR  BILGE', 'START AIR 2 LOW'))
    I('PAL', 504, 'ecr', 330, 96, 330, 110, 'Starting air at the engines: ME1 and ME2 windows', 'low 12 bar', ('No. 1 ENGINE', 'START AIR LOW'))
    I('PAL', 505, 'ams', 600, 366, 600, 380, 'Control air main pressure', 'low 5 bar', ('AIR  BILGE', 'CONTROL AIR LOW'))
    I('XA', 506, 'ams', 40, 100, 55, 85, 'Compressor fault (any of AC1, AC2, AC-C)', '', ('AIR  BILGE', 'COMPRESSOR FAULT'))
    I('AI', 507, 'local', 119, 366, 119, 374, 'Dew point after the dryer', '+3 degC', 'local')
    p.column(['AIR', 'WAIR', 'CAIR'], [
        ('AIR-01', 'AC1, AC2, oil and water separator, filling main, AR1, AR2', '25'),
        ('AIR-02', 'AC-E to AR3; cross valve to AR1, AR2; AR3 to the generating sets', '15'),
        ('AIR-03', 'AR1, AR2, starting air main, ME1 and ME2 main starting valves', '50'),
        ('AIR-04', 'Reducing station, working air main: hoses, shaft brakes, sea chests, QC bottle', '25'),
        ('AIR-05', 'Working air riser to the whistle on the mast', '25, 15'),
        ('AIR-06', 'AC-C, dryer, receiver WR, control air main', '25'),
        ('AIR-07', 'Control air to the pitch setters, levers, speed setters, valves, dampers', '15')], [
        'Two main receivers, each enough for twelve starts of a non-reversing engine without refilling (SOLAS II-1/34 and the class\'s rule).',
        'The emergency compressor is on the emergency switchboard: it starts a generating set on a dead ship.',
        'The pitch levers on the bridge and in the engine control room set the pitch through the control air: when it fails the pitch stays where it is and CONTROL AIR LOW is lit.',
        'Automatic drains on the receivers and the separator, to the bilge holding tank.'])
    return p.finish(png)


# ============================================================================================ JS8-801 bilge
def bilge(png):
    p = P('JS8-801', 'Bilge system', 'The bilge main and its suctions, the bilge pumps, the emergency suction; oily water through the separator')
    s, B, O = p.s, 'BILGE', 'OILYW'
    # the main
    p.pipe(B, (40, 230), (600, 230), label='BG-01 BILGE MAIN', at=0.08)
    wells = [('SG', 'steering gear room', 'BILGE STEERING'), ('AP', 'after passage', None), ('ER AFT', 'engine room after well', 'BILGE ER AFT'),
             ('ER C', 'engine room centre', None), ('ER FWD P', 'engine room forward P', 'BILGE ER FWD'), ('ER FWD S', 'engine room forward S', None),
             ('AER P', 'auxiliary engine room P', 'BILGE AER'), ('AER S', 'auxiliary engine room S', None), ('HOLD x4', 'lower hold wells', None),
             ('PR', 'pump room, thruster room', None)]
    for k, (t, nm, win) in enumerate(wells):
        x = 60 + k * 55
        p.pipe(B, (x, 300), (x, 230), arrows=True, at=0.4)
        p.dot(x, 230, B)
        s.valve(x, 254, 'sdnr', vertical=True, s=2.2)
        s.rect(x - 12, 300, x + 12, 314, 'medium', INK, '#e5e3dc')
        s.text(x, 306.6, t, 2.0, 'middle', '700')
        s.text(x, 320, nm, 1.6, 'middle', c=FAINT)
        s.rect(x - 2, 296, x + 2, 300, 'thin', INK, C.PAPER)
        if win:
            p.I('LAH', 601 + k, 'ams', x + 10, 282, x + 2, 300, f'Bilge well {t}: level high', 'float', ('AIR  BILGE', win))
    s.rect(160, 240, 300, 266, 'fine', FAINT, 'none', 'phantom')
    s.text(162, 264, 'VALVE CHEST at BG-P1 (after spaces)', 1.7, c=FAINT)
    s.rect(380, 240, 600, 266, 'fine', FAINT, 'none', 'phantom')
    s.text(382, 264, 'VALVE CHEST at BG-P2 (forward spaces)', 1.7, c=FAINT)
    # the pumps
    for t, x, where in (('BG-P1', 200, 'ER lower S'), ('BG-P2', 450, 'AER lower S')):
        p.pipe(B, (x, 230), (x, 150))
        p.dot(x, 230, B)
        s.filter(x, 200, s=2.6)
        s.text(x + 5, 201, 'mud box', 1.6, c=FAINT)
        s.pump(x, 145, 5.0, 'centrifugal', 'up')
        s.text(x - 8, 146, t, 2.4, 'end', '700')
        s.text(x - 8, 149.6, '90 m3/h 3 bar', 1.7, 'end', c=FAINT)
        s.text(x - 8, 152.8, 'self-priming; ' + where, 1.7, 'end', c=FAINT)
        p.pipe(B, (x, 140), (x, 90), (x + 60, 90), label='BG-05', at=0.4)
        s.valve(x, 125, 'sdnr', vertical=True, s=2.2)
        overboard(s, x + 64, 90, B, 'OVERBOARD, SEALED (flooding only)')
    p.pipe(B, (460, 90), (460, 62), (560, 62), arrows=True, dash='hidden', at=0.6)
    p.dot(460, 90, B)
    s.text(470, 58, 'BG-P2 to the fire main (general service)', 1.7, c=FAINT)
    # direct suctions
    p.pipe(B, (347, 307), (354, 307), (354, 345), (215, 345), (215, 175), (200, 175), arrows=True, at=0.4)
    s.text(220, 341, 'BG-03 direct suction from the ER forward S well to BG-P1', 1.7, c=FAINT)
    p.dot(200, 175, B)
    s.valve(215, 200, 'sdnr', vertical=True, s=2.0)
    p.offpage(320, 182, 'EMERGENCY BILGE SUCTION: ER FWD WELL P TO SW-P1', 'JS7-703 SW-03', True)
    # oily water
    s.line(26, 372, 640, 372, 'thin', FAINT, dash='center')
    s.text(30, 382, 'OILY WATER: wells to the holding tank, through the separator overboard at 15 parts in a million', 2.6, weight='700')
    p.pipe(O, (40, 410), (90, 410), arrows=False)
    s.text(40, 405, 'from the wells (BG-06)', 1.7, c=FAINT)
    s.pump(96, 410, 4.4, 'screw', 'right')
    s.text(96, 419, 'BG-PP', 2.2, 'middle', '700')
    s.text(96, 422.4, 'piston pump 5 m3/h', 1.7, 'middle', c=FAINT)
    p.pipe(O, (101, 410), (140, 410), label='BG-06', at=0.4)
    s.tank(140, 396, 190, 432, 'T-BH', 'bilge holding 15 m3', level=0.55, heated=True)
    p.pipe(O, (190, 424), (240, 424), arrows=True)
    s.pump(232, 424, 3.6, 'screw', 'right', motor=False)
    s.rect(240, 408, 290, 440, 'medium', INK, C.PAPER)
    s.text(265, 420, 'OWS', 3.0, 'middle', '700')
    s.text(265, 425, 'gravity plate', 1.7, 'middle', c=FAINT)
    s.text(265, 428.4, '2.5 m3/h', 1.7, 'middle', c=FAINT)
    p.pipe(O, (290, 424), (360, 424), label='BG-07', at=0.3)
    s.rect(316, 418, 330, 430, 'fine', INK, C.PAPER)
    s.text(323, 425.6, 'OCM', 1.9, 'middle', '700')
    s.valve(362, 424, 'three', s=2.6, actuator='S')
    p.pipe(B, (365, 424), (420, 424), arrows=True)
    overboard(s, 424, 424, B, 'OVERBOARD')
    p.pipe(O, (362, 427), (362, 452), (165, 452), (165, 432), arrows=True, at=0.5, label='back to T-BH')
    p.pipe('SLUDGE', (265, 408), (265, 396), (330, 396), arrows=True, dash='hidden')
    s.text(334, 397, 'separated oil to T-SL', 1.7, c=FAINT)
    p.pipe(O, (165, 396), (165, 384), (450, 384), arrows=True, at=0.7)
    p.dot(165, 396, O) if False else None
    s.text(454, 385, 'BG-08: SL-P to shore', 1.7, c=FAINT)
    p.I('AAH', 621, 'ams', 323, 440, 323, 430, 'Oil content of the discharge: turns the three-way valve back to T-BH', '15 ppm', ('AIR  BILGE', 'OWS 15 PPM'))
    p.I('LAH', 622, 'ams', 205, 400, 190, 404, 'T-BH level high', '80 %', ('AIR  BILGE', 'BILGE TK HIGH'))
    p.I('FQI', 623, 'local', 300, 438, 300, 424, 'Discharge flow (for the oil record book)', 'm3', 'local')
    p.column(['BILGE', 'OILYW', 'SLUDGE'], [
        ('BG-01', 'Bilge main along the engine room\'s centreline, aft to the steering gear room, forward to the pump room; SDNR at each bulkhead', '125'),
        ('BG-02', 'Wells to the main through SDNR valves in the valve chests', '80, 65'),
        ('BG-03', 'ER forward starboard well to BG-P1; AER well to BG-P2 (direct suctions)', '125'),
        ('BG-04', 'Emergency suction to SW-P1 (SW-03, JS7-703)', '250'),
        ('BG-05', 'BG-P1, BG-P2 overboard, sealed: flooding only', '125'),
        ('BG-06', 'Wells to BG-PP to T-BH', '50'),
        ('BG-07', 'T-BH, OWS, OCM, three-way valve, overboard or back', '40'),
        ('BG-08', 'T-BH to SL-P, ashore', '65')], [
        'Main bilge pumps and main to SOLAS II-1/35-1: 125 mm main, pumps of 88 m3/h at 2 m/s; BA-P1 in the pump room is the third pump (ballast: JS8-802, not in this set).',
        'A high-level alarm in every well of a machinery space (SOLAS II-1/48.1 for a periodically unattended space); the wells without one here are watched from the ones beside them.',
        'MARPOL Annex I: no discharge over 15 ppm; the three-way valve fails back to the tank.'])
    return p.finish(png)


# ============================================================================================ JS8-862 alarm and monitoring
def ams(png):
    p = P('JS8-862', 'Alarm and monitoring system', 'Its stations, network and field units; the engine safety systems; the main switchboard\'s signals; the alarm bay\'s 80 windows')
    s = p.s

    def blk(x0, y0, x1, y1, tag, name, fill='#eef0ec', w='medium'):
        s.rect(x0, y0, x1, y1, w, INK, fill)
        s.text((x0 + x1) / 2, y0 + 5.4, tag, 2.8, 'middle', '700')
        for k, t in enumerate(C._wrap(name, int((x1 - x0) / 1.3))):
            s.text((x0 + x1) / 2, y0 + 10 + k * 3.0, t, 2.2, 'middle', c='#4a565c')

    # wheelhouse
    box(s, 30, 30, 640, 92, 'WHEELHOUSE', 'navigation deck (JS2-211)')
    blk(44, 46, 140, 82, 'ALARM EXTENSION', 'bridge panel: group alarms, engineer call, accept')
    blk(156, 46, 252, 82, 'TELEGRAPH, PITCH', 'order and answer to the ECR; pitch levers (pneumatic)')
    blk(268, 46, 364, 82, 'CONTROL LOCATION', 'key transfer BRIDGE / ECR, lamps both ends')
    blk(380, 46, 476, 82, 'OS-3', 'AMS operator station on the bridge: read only')
    blk(492, 46, 626, 82, 'SOUND-POWERED PHONE', 'and the automatic exchange INT-61')
    # engine control room
    box(s, 30, 104, 640, 228, 'ENGINE CONTROL ROOM', 'ER platform, port, frames 35 to 42 (JS6-602)')
    bays = [('A  ALM-62', 'Alarm bay: 80 windows, horn, accept, reset, lamp test, duty selector, watch reset'),
            ('B  PRP-61', 'No. 1 engine: 4 gauges, OS-1, exhaust meter, rack, start, stop, clutch, emergency stop, pitch lever'),
            ('C  PRP-62', 'Propulsion: telegraph, pitch and shaft meters, control key, talk-back, phones'),
            ('D  PRP-63', 'No. 2 engine: as bay B; OS-2'), ('E  MCR-61', 'Pumps mimic: 10 pumps, 5 line gauges, fans stop')]
    for k, (t, nm) in enumerate(bays):
        blk(40 + k * 104, 120, 136 + k * 104, 162, t, nm, '#f3efe4')
    blk(560, 120, 632, 162, 'ELD-66', 'electrical mimic: bus, sets, breakers, kW, PMS', '#f3efe4')
    blk(40, 176, 170, 216, 'ALM-61  AMS CABINET', 'two redundant controllers, network switches, UPS 30 min, printer')
    blk(186, 176, 290, 216, 'OS-1, OS-2', 'operator stations in bays B and D')
    blk(306, 176, 410, 216, 'FIR-61, FIR-62', 'fire detection panel; water mist panel')
    blk(426, 176, 530, 216, 'OUT-63', 'log desk: the AMS log printer and the paper log')
    blk(546, 176, 632, 216, 'CABIN EXT.', 'engineers\' cabins, mess, day room: duty selector')
    # network
    s.line(40, 240, 632, 240, 'heavy', '#2f62b7')
    s.line(40, 246, 632, 246, 'heavy', '#7a5aa6')
    s.text(44, 237, 'AMS NETWORK A (dual, redundant)', 2.0, weight='700', c='#2f62b7')
    s.text(44, 252, 'AMS NETWORK B', 2.0, weight='700', c='#7a5aa6')
    for x in (105, 238, 358, 478):
        s.line(x, 216, x, 246, 'medium', INK)
        s.circle(x, 240, 1.0, 'thin', INK, INK)
        s.circle(x, 246, 1.0, 'thin', INK, INK)
    s.line(428, 82, 428, 104, 'medium', INK)
    s.line(428, 104, 428, 120, 'thin', INK, dash='signal')
    s.text(431, 100, 'to the network', 1.7, c=FAINT)
    # field stations
    fs = [('FS-1', 'ER lower P: ME1, its pumps, LO, FW, SW', 140), ('FS-2', 'ER lower S: ME2, its pumps, bilge, air', 140),
          ('FS-3', 'AER: DG1-3, separators, booster, boiler', 140), ('FS-4', 'Steering gear room, stern: CPP, ramp, tanks', 100), ('FS-5', 'MSB room: PMS gateway, earth fault', 80)]
    for k, (t, nm, n) in enumerate(fs):
        x0 = 40 + k * 120
        s.line(x0 + 45, 246, x0 + 45, 268, 'medium', INK)
        s.circle(x0 + 45, 240, 1.0, 'thin', INK, INK)
        s.circle(x0 + 45, 246, 1.0, 'thin', INK, INK)
        blk(x0, 268, x0 + 100, 300, t, nm + f'; about {n} signals')
    # engine safety systems, MSB
    blk(40, 320, 180, 360, 'ESS-1, ESS-2', 'engine safety systems: overspeed, LO PSLL, JW TSHH, oil mist; hard-wired to the ECR emergency stops and the bridge', '#f6e7e2')
    blk(200, 320, 340, 360, 'MSB  PMS', 'main switchboard: 3 diesel sets, 2 shaft generators, bus ties, preferential trips', '#e5ecf6')
    blk(360, 320, 500, 360, 'FIRE, CO2, MIST', 'release stops the ER fans and shuts the QC valves', '#f6e7e2')
    blk(520, 320, 632, 360, 'STEERING, RAMP', 'steering gear and ramp power pack summaries')
    for x0 in (110, 270, 430, 576):
        s.line(x0, 300, x0, 320, 'thin', INK, dash='signal')
    s.poly([(110, 360), (110, 372), (190, 372), (190, 308), (150, 308), (150, 230), (178, 230), (178, 162)], 'medium', RED)
    s.text(116, 378, 'hard-wired, not through the AMS: ECR emergency stops (bays B, D), bridge emergency stops, shut-down lamps', 2.0, c=RED)
    s.text(380, 470, 'ALARM STATES (every window and every alarm in the list)', 3.0, weight='700')
    s.table(380, 474, ('STATE', 'WINDOW', 'HORN', 'WHAT TAKES IT ON'), (40, 42, 22, 152), [
        ('New', 'fast flash 2 Hz', 'sounds', 'HORN SILENCE stops the horn; ACCEPT makes it steady'),
        ('Accepted', 'steady', 'quiet', 'stays while the fault is there'),
        ('Cleared, not accepted', 'slow flash', 'quiet', 'ACCEPT, then RESET'),
        ('Cleared and accepted', 'off after RESET', 'quiet', 'RESET clears every window whose fault is gone'),
        ('Not accepted in 3 min', 'fast flash', 'and cabins', 'ENGINEER CALL to the duty engineer, then the bridge'),
        ('Lamp test', 'all lit', 'quiet', 'LAMP TEST held: every window and lamp of the console')], 2.1)
    # tables at the foot
    I_O = [(g.replace('  ', ' / '), len(w), {'No. 1 ENGINE': 96, 'No. 2 ENGINE': 96, 'GEARS  CPP': 64, 'ELECTRICAL': 118, 'FUEL': 92,
                                             'COOLING  LO': 88, 'AIR  BILGE': 74, 'GENERAL': 112}[g]) for g, w in E.ALARM_GROUPS]
    tot_w = sum(r[1] for r in I_O)
    tot_s = sum(r[2] for r in I_O)
    s.text(40, 394, 'I/O SUMMARY BY ALARM GROUP', 3.0, weight='700')
    s.table(40, 398, ('GROUP (bay A)', 'WINDOWS', 'AMS SIGNALS (est.)'), (44, 22, 32), [(a, b, c) for a, b, c in I_O] + [('TOTAL', tot_w, tot_s)], 2.1)
    s.text(150, 394, 'MAIN SWITCHBOARD SIGNALS TO THE ECR (ELD-66 and the AMS)', 3.0, weight='700')
    s.table(150, 398, ('SIGNAL', 'FROM', 'TO', 'KIND'), (78, 46, 120, 22), [
        ('Bus A and B voltage, frequency', 'MSB metering', 'ELD-66 bus meters; AMS screen; BLACKOUT window', '4-20 mA'),
        ('DG1, DG2, DG3, SG1, SG2 kW', 'Generator panels', 'ELD-66 kW dials; PMS load sharing page', '4-20 mA'),
        ('Each ACB closed / open / tripped', 'Breaker auxiliaries', 'ELD-66 lamps; AMS events; DG FAULT, SG FAULT', 'contacts'),
        ('Close, open commands (ACB)', 'ELD-66 push buttons', 'Breaker closing and shunt coils, through the PMS synchroniser', 'contacts'),
        ('PMS in auto; stand-by set started', 'PMS', 'ELD-66 lamp; AMS event', 'bus'),
        ('Preferential trips, stages 1 and 2', 'PMS', 'PREF TRIP window', 'contacts'),
        ('Earth fault 690, 440, 230 V', 'Insulation monitors', 'EARTH FAULT windows; MSB lamps', 'contacts'),
        ('Emergency generator not in auto', 'ESB', 'EG NOT AUTO window', 'contact'),
        ('Blackout', 'Bus undervoltage relay', 'BLACKOUT window (hard-wired); AMS on UPS', 'contact')], 2.0)
    I_O and None
    notes = [
        'The alarm and monitoring system is the refit\'s (a present maker\'s distributed system of the K-Chief or Mega-Guard kind, the type to be chosen): about 740 signals; the 1975 console\'s lamps, gauges and push buttons are kept and fed from it or wired beside it.',
        'Each alarm has a window of its own in bay A or is grouped: the 80 windows and their words are ecr_place.py ALARM_GROUPS, the same list the 3D model\'s console is built from.',
        'An alarm not accepted in the control room in 3 minutes goes to the duty engineer\'s cabin and the public rooms; in 5 minutes more to the bridge as ENGINEER CALL (periodically unattended machinery space, SOLAS II-1/51).',
        'Watch alarm: an engineer alone in the machinery spaces resets it every 27 minutes, or the duty engineer and then the bridge are called.',
        'Power: the AMS from the emergency switchboard and its own UPS (30 minutes); the engine safety systems from the 24 V DC boards DC1, DC2.',
        'Class: unattended machinery space notation to the fictional Minato Register\'s rules; the type approval of the system to IEC 60092-504.']
    s.note_box(COLX, 30, COLW, 'NOTES', notes, 2.1)
    s.text(COLX, 200, 'ALARM BAY A: THE 80 WINDOWS', 3.0, weight='700')
    y = 206
    for g, ws in E.ALARM_GROUPS:
        s.text(COLX, y, g.replace('  ', ' / '), 2.1, weight='700')
        y += 2.9
        for k in range(0, 10, 2):
            s.text(COLX + 3, y, ws[k], 1.75)
            s.text(COLX + 90, y, ws[k + 1], 1.75)
            y += 2.5
        y += 1.6
    assert y < 478, y
    p.s.frame()
    return p.s.finish(HERE, NAMES['JS8-862'], png)


def main():
    png = None
    if '--png' in sys.argv:
        png = sys.argv[sys.argv.index('--png') + 1]
    for f in (symbols, fuel, lube, cooling, air, bilge, ams):
        f(png)
    if png:
        out = C.bind(png, [NAMES[k] for k in NAMES], 'JS7-JS8-machinery-pids.pdf')
        print('bound:', out)


if __name__ == '__main__':
    main()
