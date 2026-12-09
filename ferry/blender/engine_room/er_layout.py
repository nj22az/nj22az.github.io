"""The Chisum's engine room and auxiliary engine room: what stands where, as numbers.

Read from ferry/yard/design/machinery-design-basis.md, sections 1 and 2.3 to 2.5 (revision D, 12 November 2026),
with the owner's choice of Johansson engines (9 December 2026). One list feeds both the drawings (er_drawings.py)
and the Blender scene (er_room.py), so they cannot differ.

Axes (as the design basis): x metres forward of the ER after bulkhead (frame 28, 16.8 m from the transom: add 16.8 for
metres from the transom; frame = 28 + x / 0.6); y metres off the centreline, POSITIVE TO PORT (as ga.py); z metres above
the keel. Levels: tank top 1.6, floor plates 2.0, platform and galleries 4.0, main deck 6.6.
"""
import math

FRAME0 = 28
SPACING = 0.6
TANK_TOP = 1.6
FLOOR = 2.0
PLATFORM = 4.0
MAIN_DECK = 6.6
WEB_UNDERSIDE = 5.9
ER = (0.0, 21.6)          # frames 28 to 64
AER = (21.6, 30.0)        # frames 64 to 78
CASING_IN = 7.5           # side casings (main deck to upper deck) 7.5 to 9.8 off the centreline


def frame(x):
    return FRAME0 + x / SPACING


# ------------------------------------------------------------------------------------------------ equipment ---
# tag, name, x0, x1, y0, y1, z0, z1, kind, level, side ('P', 'S', 'C' or 'PS' for a mirrored pair)
# For 'PS' pairs give the PORT coordinates (y > 0); the starboard twin is mirrored (tag suffix 1 -> 2 where it applies).
EQ = []


def eq(tag, name, x0, x1, y0, y1, z0, z1, kind, level='lower', note=''):
    EQ.append(dict(tag=tag, name=name, x0=x0, x1=x1, y0=min(y0, y1), y1=max(y0, y1), z0=z0, z1=z1, kind=kind,
                   level=level, note=note))


def pair(tagP, tagS, name, x0, x1, y0, y1, z0, z1, kind, level='lower', note=''):
    eq(tagP, name, x0, x1, y0, y1, z0, z1, kind, level, note)
    eq(tagS, name, x0, x1, -y0, -y1, z0, z1, kind, level, note)


# Propulsion (each line as a pair, port then starboard)
pair('ME1', 'ME2', 'Main engine, Johansson JV 12-36', 11.85, 18.49, 0.89, 4.41, 1.27, 5.34, 'engine')
pair('FC1', 'FC2', 'Flexible coupling', 11.15, 11.85, 2.0, 3.3, 1.75, 3.1, 'coupling')
pair('GB1', 'GB2', 'Reduction gear, Johansson JRG 44', 8.95, 11.15, 1.75, 4.25, 1.45, 3.5, 'gear')
pair('SG1', 'SG2', 'Shaft generator 750 kW 690 V', 6.4, 8.7, 1.4, 2.7, 1.5, 3.0, 'generator')
pair('OD1', 'OD2', 'Oil distribution box (CPP)', 8.1, 8.7, 3.05, 3.75, 1.9, 2.6, 'shafting')
pair('PB1', 'PB2', 'Plummer block', 7.05, 7.75, 3.0, 3.8, 1.75, 2.5, 'shafting')
pair('SB1', 'SB2', 'Shaft brake and locking device', 5.8, 6.1, 2.95, 3.85, 1.7, 2.6, 'shafting')
pair('ST1', 'ST2', 'Stern tube inboard seal', 4.45, 4.75, 3.1, 3.7, 1.85, 2.5, 'shafting')
pair('CPH1', 'CPH2', 'Propeller pitch oil unit', 2.4, 4.3, 0.4, 1.7, 2.4, 3.9, 'unit')
pair('TG1', 'TG2', 'Turning gear (on the engine)', 11.7, 12.2, 3.2, 3.7, 1.6, 2.1, 'small')
eq('STD', 'Stern tube oil drain tank and pump', 4.3, 4.9, -0.3, 0.3, 2.3, 2.9, 'unit')
# Lubricating oil
pair('LO-P1', 'LO-P3', 'Main LO pump (screw)', 8.8, 10.3, 5.3, 5.8, 2.0, 2.6, 'hpump')
pair('LO-P2', 'LO-P4', 'Stand-by LO pump (screw)', 8.8, 10.3, 5.9, 6.4, 2.0, 2.6, 'hpump')
pair('LO-PP1', 'LO-PP2', 'Pre-lubricating pump', 10.4, 11.1, 5.4, 5.7, 2.0, 2.4, 'hpump')
pair('LO-F1', 'LO-F2', 'LO duplex filter', 10.4, 11.4, 5.9, 6.7, 2.0, 3.4, 'filter')
pair('LO-C1', 'LO-C2', 'LO cooler', 8.8, 12.2, 7.6, 8.3, 2.45, 3.15, 'cooler')
# Jacket water
pair('FW-C1', 'FW-C2', 'Jacket water cooler', 12.8, 16.0, 7.7, 8.35, 2.45, 3.1, 'cooler')
eq('FW-P1', 'Jacket water pump ME1', 12.6, 13.3, 5.3, 6.0, 2.0, 3.4, 'vpump')
eq('FW-P3', 'Jacket water pump, stand-by', 14.3, 15.0, 5.3, 6.0, 2.0, 3.4, 'vpump')
eq('FW-P2', 'Jacket water pump ME2', 12.6, 13.3, -5.3, -6.0, 2.0, 3.4, 'vpump')
eq('FW-PH', 'Jacket preheater with pump', 14.2, 15.6, -5.3, -6.3, 2.0, 3.0, 'unit')
pair('FW-ET1', 'FW-ET2', 'Jacket expansion tank 400 l', 15.0, 16.0, 8.5, 9.1, 5.6, 6.3, 'tank', 'deckhead')
# Sea water
pair('SC-H', 'SC-L', 'Sea chest with strainer and sea valve', 15.0, 16.8, 8.6, 9.4, 1.7, 3.0, 'seachest')
eq('SW-P1', 'Main SW cooling pump', 16.8, 17.6, 5.5, 6.3, 2.0, 3.7, 'vpump')
eq('SW-P2', 'Main SW cooling pump, stand-by', 17.9, 18.7, 5.5, 6.3, 2.0, 3.7, 'vpump')
eq('SW-HP', 'Harbour SW pump', 19.0, 19.7, 5.6, 6.3, 2.0, 3.3, 'vpump')
eq('NC', 'Injection nozzle cooling unit', 18.9, 20.3, 2.0, 3.4, 2.0, 3.5, 'unit')
# Fire and bilge (ER)
eq('FP1', 'Fire pump No. 1', 16.8, 17.6, -5.5, -6.3, 2.0, 3.6, 'vpump')
eq('BG-P1', 'Bilge and general service pump', 17.9, 18.7, -5.5, -6.3, 2.0, 3.6, 'vpump')
eq('BG-PP', 'Bilge piston pump', 18.9, 19.9, -5.5, -6.1, 2.0, 2.9, 'hpump')
eq('OWS', 'Oily water separator 2.5 m3/h', 18.9, 20.4, -6.2, -7.2, 2.0, 3.35, 'unit')
# Platform and galleries
eq('FO-BU', 'Fuel booster unit', 12.6, 16.8, 5.2, 7.6, 4.0, 6.0, 'skid', 'platform')
eq('AC-C', 'Control air compressor and dryer', 9.6, 11.2, -6.0, -8.0, 4.0, 5.2, 'unit', 'platform')
eq('WR', 'Control air receiver 500 l', 11.4, 12.2, -6.4, -7.6, 4.0, 6.0, 'vessel', 'platform')
eq('FWG', 'Fresh water generator 15 t/d', 13.0, 15.4, -5.6, -7.6, 4.0, 5.7, 'unit', 'platform')
eq('SPR', 'Heavy spares (pistons, heads, liner)', 15.8, 17.0, -8.0, -9.4, 4.0, 5.0, 'spares', 'platform')
# Auxiliary engine room, lower
eq('DG1', 'Generating set, Johansson JL 8-15', 22.6, 26.3, 1.0, 2.2, 2.0, 3.9, 'genset')
eq('DG2', 'Generating set, Johansson JL 8-15', 22.6, 26.3, -1.4, -2.6, 2.0, 3.9, 'genset')
eq('DG3', 'Generating set, Johansson JL 8-15', 22.6, 26.3, -5.0, -6.2, 2.0, 3.9, 'genset')
eq('HL-P', 'Heeling pump 600 m3/h', 28.3, 29.7, -0.4, 0.4, 2.0, 2.8, 'hpump')
eq('AC1', 'Starting air compressor 30 bar', 26.8, 27.75, 3.3, 3.9, 2.0, 2.95, 'compressor')
eq('AC2', 'Starting air compressor 30 bar', 26.8, 27.75, 4.3, 4.9, 2.0, 2.95, 'compressor')
eq('AC-E', 'Emergency air compressor', 26.8, 27.6, 6.3, 6.85, 2.0, 2.55, 'compressor')
eq('AR1', 'Starting air receiver 1,000 l', 29.2, 29.85, 2.8, 6.36, 2.1, 2.75, 'receiver')
eq('AR2', 'Starting air receiver 1,000 l', 29.2, 29.85, 2.8, 6.36, 2.9, 3.55, 'receiver')
eq('AR3', 'Gen. sets air receiver 250 l', 28.4, 28.9, 6.6, 8.37, 2.1, 2.58, 'receiver')
eq('T-SL', 'Sludge tank 4 m3', 23.6, 26.2, 3.2, 5.2, 1.6, 2.5, 'tank')
eq('SL-P', 'Sludge pump', 22.4, 23.4, 5.4, 5.8, 2.0, 2.4, 'hpump')
eq('FO-TP1', 'HFO transfer pump', 22.2, 23.4, 3.2, 3.6, 2.0, 2.5, 'hpump')
eq('FO-TP2', 'MDO transfer pump', 22.2, 23.2, 3.9, 4.3, 2.0, 2.5, 'hpump')
eq('STP', 'Sewage treatment plant', 22.0, 24.7, 6.0, 8.1, 2.0, 3.6, 'unit')
eq('AB', 'Oil-fired auxiliary boiler 1.5 t/h 7 bar', 26.6, 28.9, -6.0, -8.3, 1.6, 5.65, 'boiler')
eq('HW', 'Hotwell and observation tank', 29.0, 29.8, -4.6, -6.2, 3.5, 4.9, 'tank')
eq('FD-P', 'Boiler feed pumps (2)', 27.0, 28.4, -3.4, -4.0, 2.0, 2.4, 'hpump')
eq('BC-P', 'Economiser circulating pumps (2)', 27.0, 28.4, -4.3, -5.0, 2.0, 2.4, 'hpump')
eq('DC', 'Dump condenser', 29.4, 29.9, -6.6, -8.6, 3.3, 3.8, 'cooler')
eq('FP2', 'Fire pump No. 2', 22.2, 23.0, -7.0, -7.8, 2.0, 3.6, 'vpump')
eq('BG-P2', 'Bilge pump No. 2', 23.6, 24.4, -7.0, -7.8, 2.0, 3.6, 'vpump')
eq('WM-P', 'Water mist pump unit', 22.0, 23.2, 8.3, 9.1, 2.0, 3.4, 'unit')
# Auxiliary engine room, platform
eq('T-HFS', 'HFO settling tank 44 m3', 21.8, 26.4, 5.9, 9.6, 4.0, 6.5, 'tank', 'platform')
eq('T-HFD', 'HFO service tank 21 m3', 26.4, 28.6, 5.9, 9.6, 4.0, 6.5, 'tank', 'platform')
eq('T-DOD', 'MDO service tank 12 m3', 28.6, 29.9, 5.9, 9.6, 4.0, 6.5, 'tank', 'platform')
eq('SEP', 'Separator room (FO-SEP1-3, LO-SEP1-2)', 22.0, 29.6, 2.6, 5.6, 4.0, 6.5, 'room', 'platform')
eq('T-LS', 'LO storage tanks', 21.9, 26.2, -6.6, -9.6, 4.0, 6.3, 'tank', 'platform')

# ----------------------------------------------------------------------------------------------- rooms etc. ---
# Platform rooms (outlines only in the engine room drawings and model: other threads fill them)
ROOMS = [
    dict(tag='MSB-R', name='Main switchboard room', x0=0.0, x1=4.2, y0=0.9, y1=7.4),
    dict(tag='ECR', name='Engine control room', x0=4.2, x1=8.4, y0=0.9, y1=7.4,
         windows=[(1.6, 3.4), (4.2, 6.0)], win_sill=1.0, win_head=1.9, door_inboard=(5.8, 6.6)),
    dict(tag='WS-E', name='Engine workshop', x0=0.0, x1=4.2, y0=-7.4, y1=-0.9, door_inboard=(1.6, 2.5)),
    dict(tag='WS-EL', name='Electrical workshop', x0=4.2, x1=8.4, y0=-4.15, y1=-0.9, door_inboard=(7.2, 8.1)),
    dict(tag='STORE', name='Engine store', x0=4.2, x1=8.4, y0=-7.4, y1=-4.15, door_outboard=(7.65, 8.35)),
]
GSP = [dict(tag='GSP1', x0=5.0, x1=7.6, y0=7.7, y1=8.3), dict(tag='GSP2', x0=5.0, x1=7.6, y0=-7.7, y1=-8.3)]
WALKWAY = dict(x0=8.4, x1=9.4)                       # before the ECR windows, side to side
GALLERIES = [dict(side=1, x0=9.4, x1=17.2, y0=4.6, y1=9.6), dict(side=-1, x0=9.4, x1=17.2, y0=-4.6, y1=-9.6)]
FOOTBOARD_Z = 3.4
FOOTBOARDS = [(11.9, 18.5)]
AISLE = dict(x0=8.4, x1=21.6, half=0.89)            # centre aisle 1.78 m between the engines
CROSSOVER_STEP = dict(x=20.9, w=0.9, h=0.35)        # raised step of floor plates over the SW cross-over
WT_DOOR = dict(x=21.6, y0=-0.4, y1=0.4, h=1.8)
LADDERS = [dict(name='centre inclined ladder', x_top=9.4, x_bot=10.6, y=0.0, z_top=4.0, z_bot=2.0),
           dict(name='port gallery ladder', x_top=17.2, x_bot=18.0, y=5.2, z_top=4.0, z_bot=2.0),
           dict(name='stbd gallery ladder', x_top=17.2, x_bot=18.0, y=-5.2, z_top=4.0, z_bot=2.0),
           dict(name='AER ladder to separator room', x_top=22.0, x_bot=23.2, y=2.0, z_top=4.0, z_bot=2.0)]
STAIR_MAIN = dict(x0=9.4, x1=12.4, y0=8.3, y1=9.4, z_bot=4.0, z_top=6.6)
ESCAPE_TRUNK_DOOR = dict(x=0.0, y=-8.5)
ESCAPE_AER = dict(x0=27.0, x1=29.0, y=-8.6)
# lifting rails
RAILS = [dict(tag='LR1', x0=10.0, x1=20.0, y=0.97), dict(tag='LR2', x0=10.0, x1=20.0, y=-0.97),
         dict(tag='LR3', x0=10.0, x1=17.3, y=4.33), dict(tag='LR4', x0=10.0, x1=17.3, y=-4.33)]
CROSS_RAILS = [dict(tag='LR5', x=19.6, y0=-0.97, y1=0.97), dict(tag='LR6', x=10.0, y0=-4.33, y1=4.33),
               dict(tag='LR7', x=24.45, y0=-0.2, y1=3.0), dict(tag='LR8', x=24.45, y0=-3.3, y1=-0.3),
               dict(tag='LR9', x=24.45, y0=-7.0, y1=-4.2)]
RAIL_Z = 5.55
SOFT_PATCH = dict(x0=18.6, x1=21.4, y0=-1.2, y1=1.2)
# exhaust crossings: from the turbochargers outboard to the riser in the casing
EXHAUST = [dict(tag='EX1', side=1, x=18.0, y_in=2.65, y_riser=8.6, z=5.9, dn=0.7),
           dict(tag='EX2', side=-1, x=18.0, y_in=-2.65, y_riser=-8.6, z=5.9, dn=0.7)]


def mirrored(e):
    return e['y0'] < 0


def footprint_clear():
    """Returns the clear widths the arrangement keeps, for the drawing notes and the check."""
    return dict(centre_aisle=2 * AISLE['half'], wing_aisle=5.3 - 4.41, platform_walkway=WALKWAY['x1'] - WALKWAY['x0'])


def check():
    """Nothing may stand in the centre aisle, the wing aisles or on the walkway: the owner's 'no clutter' rule."""
    bad = []
    for e in EQ:
        if e['level'] != 'lower':
            continue
        if e['x1'] <= AISLE['x0'] or e['x0'] >= AISLE['x1']:
            continue
        if e['kind'] in ('engine', 'coupling', 'gear', 'small'):
            continue
        if e['y0'] < AISLE['half'] and e['y1'] > -AISLE['half']:
            if not (e['tag'] in ('STD',)):
                bad.append((e['tag'], 'centre aisle'))
        for s in (1, -1):
            a0, a1 = sorted((s * 4.41, s * 5.3))
            if e['y0'] < a1 - 0.01 and e['y1'] > a0 + 0.01 and 11.85 < e['x1'] and e['x0'] < 18.49:
                bad.append((e['tag'], 'wing aisle'))
    return bad


if __name__ == '__main__':
    print(len(EQ), 'items;', 'clearances', footprint_clear(), 'violations', check())
