"""
The yard's drawing sheet for CAD drawings: an A1 sheet in millimetres with its border, zone marks, title block (ISO 7200),
revision block and projection symbol; ISO line weights and line types; dimensions, leaders and balloons; and the symbols
of a piping and instrumentation diagram (ISO 14617 and ISA 5.1, as a marine drawing office draws them).

Made for JS6-602 (the engine control room, ecr_drawing.py) and the machinery system diagrams JS7-701 to 704, JS8-801 and
JS8-862 (pid_drawing.py). One sheet is one SVG; `finish()` writes it, and, where the tools are at hand (cairosvg), its
PNG and PDF beside it.

Units are millimetres on the paper. The sheet's y runs down, as SVG's does.
"""
import os
from html import escape
from math import atan2, cos, degrees, hypot, pi, radians, sin

W, H = 841.0, 594.0                       # A1 landscape
LEFT, MARGIN = 20.0, 10.0                 # the binding margin, the others
INK, PAPER, FAINT, GRID = '#1f2a30', '#fbfaf5', '#7d878c', '#c9cdc9'
RED, GREEN, BLUE, AMBER, VIOLET, BROWN, ORANGE, GREYC, BLACKC = '#c2412f', '#2f8a4a', '#2f62b7', '#b7791f', '#7a5aa6', '#7a4a26', '#d9802a', '#8f9896', '#1c2022'
LW = dict(thin=0.18, fine=0.25, medium=0.35, thick=0.5, heavy=0.7, bold=1.0)
DASH = dict(center='8 1.5 1.5 1.5', hidden='3 1.5', phantom='10 1.5 1.5 1.5 1.5 1.5', signal='2.5 1.2', elec='5 1 1 1', capillary='0.8 0.8')
# ISO 14726 main colours of a pipe's content, and its service band
MEDIUM = {
    'HFO': ('#7a4a26', '#1c2022', 'heavy fuel'), 'DO': ('#7a4a26', '#e3c341', 'diesel oil'), 'LO': ('#d9802a', '#e3c341', 'lubricating oil'),
    'SW': ('#2f8a4a', '#e3c341', 'cooling sea water'), 'FW': ('#2f62b7', '#7a5aa6', 'cooling fresh water'), 'AIR': ('#8f9896', '#c2412f', 'starting air 30 bar'),
    'CAIR': ('#8f9896', '#7a5aa6', 'control air 7 bar'), 'WAIR': ('#8f9896', '#8f9896', 'working air 7 bar'), 'BILGE': ('#1c2022', '#2f8a4a', 'bilge water'),
    'SLUDGE': ('#1c2022', '#7a4a26', 'sludge'), 'STEAM': ('#b9c0bd', '#b9c0bd', 'steam'), 'OILYW': ('#1c2022', '#1c2022', 'oily water'),
    'BALLAST': ('#2f8a4a', '#7a5aa6', 'ballast'), 'GEAR': ('#d9802a', '#8f9896', 'gear and pitch oil'),
}


class Sheet:
    def __init__(self, number, sheet_no, sheets, title, subtitle, scale='NTS', revision='0', date='9 December 2026', ship='CHISUM'):
        self.number, self.sheet_no, self.sheets = number, sheet_no, sheets
        self.title, self.subtitle, self.scale, self.revision, self.date, self.ship = title, subtitle, scale, revision, date, ship
        self.out = []
        self.defs = set()

    # ---------------------------------------------------------------- primitives
    def add(self, s):
        self.out.append(s)

    def line(self, x1, y1, x2, y2, w='fine', c=INK, dash=None, cap='round'):
        lw = LW.get(w, w)
        d = f' stroke-dasharray="{DASH.get(dash, dash)}"' if dash else ''
        self.add(f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" stroke="{c}" stroke-width="{lw}" stroke-linecap="{cap}"{d}/>')

    def poly(self, pts, w='fine', c=INK, fill='none', dash=None, close=False):
        lw = LW.get(w, w)
        d = f' stroke-dasharray="{DASH.get(dash, dash)}"' if dash else ''
        tag = 'polygon' if close else 'polyline'
        p = ' '.join(f'{x:.2f},{y:.2f}' for x, y in pts)
        self.add(f'<{tag} points="{p}" fill="{fill}" stroke="{c}" stroke-width="{lw}" stroke-linejoin="round" stroke-linecap="round"{d}/>')

    def rect(self, x0, y0, x1, y1, w='fine', c=INK, fill='none', dash=None, rx=0):
        lw = LW.get(w, w)
        d = f' stroke-dasharray="{DASH.get(dash, dash)}"' if dash else ''
        self.add(f'<rect x="{min(x0, x1):.2f}" y="{min(y0, y1):.2f}" width="{abs(x1 - x0):.2f}" height="{abs(y1 - y0):.2f}" rx="{rx}" fill="{fill}" stroke="{c}" stroke-width="{lw}"{d}/>')

    def circle(self, cx, cy, r, w='fine', c=INK, fill='none', dash=None):
        lw = LW.get(w, w)
        d = f' stroke-dasharray="{DASH.get(dash, dash)}"' if dash else ''
        self.add(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{fill}" stroke="{c}" stroke-width="{lw}"{d}/>')

    def arc(self, cx, cy, r, a0, a1, w='fine', c=INK, dash=None):
        """An arc, angles in degrees clockwise from +x (the sheet's y runs down)."""
        x0, y0 = cx + r * cos(radians(a0)), cy + r * sin(radians(a0))
        x1, y1 = cx + r * cos(radians(a1)), cy + r * sin(radians(a1))
        large = 1 if (a1 - a0) % 360 > 180 else 0
        lw = LW.get(w, w)
        d = f' stroke-dasharray="{DASH.get(dash, dash)}"' if dash else ''
        self.add(f'<path d="M {x0:.2f} {y0:.2f} A {r:.2f} {r:.2f} 0 {large} 1 {x1:.2f} {y1:.2f}" fill="none" stroke="{c}" stroke-width="{lw}"{d}/>')

    def text(self, x, y, s, size=2.5, anchor='start', weight='400', c=INK, rotate=0, italic=False, family=None):
        r = f' transform="rotate({rotate:.1f} {x:.2f} {y:.2f})"' if rotate else ''
        st = ' font-style="italic"' if italic else ''
        f = f' font-family="{family}"' if family else ''
        self.add(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}" fill="{c}"{st}{f}{r}>{escape(str(s))}</text>')

    def lines(self, x, y, rows, size=2.5, lead=None, **kw):
        lead = lead or size * 1.45
        for k, s in enumerate(rows):
            self.text(x, y + k * lead, s, size, **kw)
        return y + len(rows) * lead

    def hatch(self, x0, y0, x1, y1, step=2.0, c=FAINT, w='thin', angle=45):
        pid = f'h{step}{angle}{c[1:]}'.replace('.', '_')
        if pid not in self.defs:
            self.defs.add(pid)
            self.add(f'<defs><pattern id="{pid}" width="{step}" height="{step}" patternUnits="userSpaceOnUse" patternTransform="rotate({angle})">'
                     f'<line x1="0" y1="0" x2="0" y2="{step}" stroke="{c}" stroke-width="{LW.get(w, w)}"/></pattern></defs>')
        self.add(f'<rect x="{min(x0, x1):.2f}" y="{min(y0, y1):.2f}" width="{abs(x1 - x0):.2f}" height="{abs(y1 - y0):.2f}" fill="url(#{pid})" stroke="none"/>')

    def arrow(self, x, y, angle, size=2.2, c=INK, fill=None):
        """A filled arrowhead with its point at (x, y), pointing at `angle` degrees (clockwise from +x)."""
        a = radians(angle)
        bx, by = x - size * cos(a), y - size * sin(a)
        px, py = -sin(a) * size * 0.32, cos(a) * size * 0.32
        self.poly([(x, y), (bx + px, by + py), (bx - px, by - py)], 'thin', c, fill or c, close=True)

    # ---------------------------------------------------------------- dimensions and notes
    def dim(self, x1, y1, x2, y2, off, text=None, size=2.5, ext=1.5, c=INK, unit=1.0, fmt='{:.0f}'):
        """A linear dimension between two points, its line `off` from them (+ to the left of the way from 1 to 2, as the
        sheet's y runs down: above for a horizontal one drawn left to right). The text is the length in drawing units divided
        by `unit` (a scale's millimetres to the metre, say), unless given."""
        L = hypot(x2 - x1, y2 - y1)
        ux, uy = (x2 - x1) / L, (y2 - y1) / L
        nx, ny = uy, -ux
        a1, a2 = (x1 + nx * off, y1 + ny * off), (x2 + nx * off, y2 + ny * off)
        s = 1 if off >= 0 else -1
        self.line(x1 + nx * s * 0.8, y1 + ny * s * 0.8, a1[0] + nx * s * ext, a1[1] + ny * s * ext, 'thin', c)
        self.line(x2 + nx * s * 0.8, y2 + ny * s * 0.8, a2[0] + nx * s * ext, a2[1] + ny * s * ext, 'thin', c)
        self.line(*a1, *a2, 'thin', c)
        ang = degrees(atan2(uy, ux))
        self.arrow(*a1, ang + 180, 2.0, c)
        self.arrow(*a2, ang, 2.0, c)
        t = text if text is not None else fmt.format(L / unit)
        mx, my = (a1[0] + a2[0]) / 2 + nx * 1.0, (a1[1] + a2[1]) / 2 + ny * 1.0
        rot = ang if -90 < ang <= 90 else ang + 180
        self.text(mx, my, t, size, 'middle', c=c, rotate=rot)

    def balloon(self, x, y, n, tx, ty, r=3.2, size=2.6):
        """A part number in a circle at (x, y), its leader to (tx, ty) with a dot."""
        d = hypot(tx - x, ty - y)
        if d > r:
            self.line(x + (tx - x) / d * r, y + (ty - y) / d * r, tx, ty, 'thin')
            self.circle(tx, ty, 0.5, 'thin', INK, INK)
        self.circle(x, y, r, 'fine', INK, PAPER)
        self.text(x, y + size * 0.36, str(n), size, 'middle', '600')

    def note_box(self, x, y, w, title, rows, size=2.4):
        self.text(x, y, title, size * 1.15, weight='700')
        y += size * 1.9
        for r in rows:
            for k, s in enumerate(_wrap(r, int(w / (size * 0.52)))):
                self.text(x + (0 if k == 0 else 3.5), y, s, size)
                y += size * 1.45
            y += size * 0.35
        return y

    def table(self, x, y, cols, widths, rows, size=2.3, lead=None, head='#e9e6dc'):
        """A table with a shaded head row; each cell's text wraps to its column. Returns the y under it."""
        lead = lead or size * 1.6
        tw = sum(widths)
        top = y
        self.rect(x, y, x + tw, y + lead + 1.2, 'fine', INK, head)
        cx = x
        for c, w in zip(cols, widths):
            self.text(cx + 1.2, y + lead - 0.3, c, size, weight='700')
            cx += w
        y += lead + 1.2
        for row in rows:
            cells = [_wrap(str(v), max(3, int(w / (size * 0.53)))) for v, w in zip(row, widths)]
            hgt = max(len(c) for c in cells) * size * 1.3 + size * 0.6
            cx = x
            for c, w in zip(cells, widths):
                for k, s in enumerate(c):
                    self.text(cx + 1.2, y + size * 1.15 + k * size * 1.3, s, size)
                cx += w
            self.line(x, y + hgt, x + tw, y + hgt, 'thin', FAINT)
            y += hgt
        cx = x
        for w in widths[:-1]:
            cx += w
            self.line(cx, top, cx, y, 'thin', FAINT)
        self.rect(x, top, x + tw, y, 'fine', INK)
        return y

    # ---------------------------------------------------------------- the frame and title block
    def frame(self, notes=()):
        x0, y0, x1, y1 = LEFT, MARGIN, W - MARGIN, H - MARGIN
        self.rect(x0, y0, x1, y1, 'heavy')
        # zone marks: letters down the sides, figures along top and bottom, every 50 mm or so
        nx, ny = 16, 11
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            self.line(x, y0, x, y0 + 3, 'thin')
            self.line(x, y1, x, y1 - 3, 'thin')
            if i < nx:
                xm = x + (x1 - x0) / nx / 2
                self.text(xm, y0 - 2.2, str(i + 1), 2.8, 'middle', c=FAINT)
                self.text(xm, y1 + 5.0, str(i + 1), 2.8, 'middle', c=FAINT)
        for j in range(ny + 1):
            y = y0 + (y1 - y0) * j / ny
            self.line(x0, y, x0 + 3, y, 'thin')
            self.line(x1, y, x1 - 3, y, 'thin')
            if j < ny:
                ym = y + (y1 - y0) / ny / 2 + 1
                self.text(x0 - 4, ym, 'ABCDEFGHJKLM'[j], 2.8, 'middle', c=FAINT)
                self.text(x1 + 4.5, ym, 'ABCDEFGHJKLM'[j], 2.8, 'middle', c=FAINT)
        # centring marks
        for (a, b, c_, d) in (((x0 + x1) / 2, y0 - 5, (x0 + x1) / 2, y0 + 5), ((x0 + x1) / 2, y1 - 5, (x0 + x1) / 2, y1 + 5),
                              (x0 - 5, (y0 + y1) / 2, x0 + 5, (y0 + y1) / 2), (x1 - 5, (y0 + y1) / 2, x1 + 5, (y0 + y1) / 2)):
            self.line(a, b, c_, d, 'medium')
        self.title_block(notes)

    def title_block(self, notes=()):
        tw, th = 180.0, 70.0
        x0, y0 = W - MARGIN - tw, H - MARGIN - th
        x1, y1 = W - MARGIN, H - MARGIN
        self.rect(x0, y0, x1, y1, 'thick', INK, PAPER)
        # rows: owner and yard | ship | title (two lines) | number, rev, sheet | scale, size, projection, date | drawn, checked, approved, class
        rows = [y0, y0 + 9, y0 + 18, y0 + 36, y0 + 47, y0 + 58, y1]
        for y in rows[1:-1]:
            self.line(x0, y, x1, y, 'fine')
        self.text(x0 + 2, y0 + 3.6, 'OWNER', 1.8, c=FAINT)
        self.text(x0 + 2, y0 + 7.6, 'JOHANSSON LINE', 3.0, weight='700')
        self.line(x0 + 90, y0, x0 + 90, y0 + 9, 'fine')
        self.text(x0 + 92, y0 + 3.6, 'BUILDER', 1.8, c=FAINT)
        self.text(x0 + 92, y0 + 7.6, 'JOHANSSON SHIPYARD', 3.0, weight='700')
        self.text(x0 + 2, y0 + 12.6, 'SHIP', 1.8, c=FAINT)
        self.text(x0 + 2, y0 + 16.6, f'{self.ship}  ·  NEWBUILDING No. 1  ·  RO-RO FREIGHT FERRY 124.8 m', 3.0, weight='700')
        self.text(x0 + 2, y0 + 21.6, 'TITLE', 1.8, c=FAINT)
        for k, s in enumerate(_wrap(self.title.upper(), 52)[:2]):
            self.text(x0 + 2, y0 + 27.0 + k * 5.6, s, 4.0, weight='700')
        self.text(x0 + 2, y0 + 40.6, 'DRAWING No.', 1.8, c=FAINT)
        self.text(x0 + 2, y0 + 45.6, f'{self.number}-{self.sheet_no}', 4.6, weight='700')
        self.line(x0 + 80, y0 + 36, x0 + 80, y0 + 47, 'fine')
        self.text(x0 + 82, y0 + 40.6, 'REV.', 1.8, c=FAINT)
        self.text(x0 + 82, y0 + 45.6, self.revision, 4.6, weight='700')
        self.line(x0 + 100, y0 + 36, x0 + 100, y0 + 47, 'fine')
        self.text(x0 + 102, y0 + 40.6, 'SHEET', 1.8, c=FAINT)
        self.text(x0 + 102, y0 + 45.6, f'{self.sheet_no} OF {self.sheets}', 4.0, weight='700')
        self.line(x0 + 135, y0 + 36, x0 + 135, y0 + 47, 'fine')
        self.text(x0 + 137, y0 + 40.6, 'SIZE', 1.8, c=FAINT)
        self.text(x0 + 137, y0 + 45.6, 'A1', 4.0, weight='700')
        # scale, projection, date
        self.text(x0 + 2, y0 + 51.4, 'SCALE', 1.8, c=FAINT)
        self.text(x0 + 2, y0 + 56.0, self.scale, 3.2, weight='700')
        self.line(x0 + 45, y0 + 47, x0 + 45, y0 + 58, 'fine')
        self.text(x0 + 47, y0 + 51.4, 'PROJECTION', 1.8, c=FAINT)
        self.projection(x0 + 64, y0 + 53.5)
        self.line(x0 + 82, y0 + 47, x0 + 82, y0 + 58, 'fine')
        self.text(x0 + 84, y0 + 51.4, 'DATE', 1.8, c=FAINT)
        self.text(x0 + 84, y0 + 56.0, self.date, 3.0, weight='700')
        self.line(x0 + 125, y0 + 47, x0 + 125, y0 + 58, 'fine')
        self.text(x0 + 127, y0 + 51.4, 'UNITS', 1.8, c=FAINT)
        self.text(x0 + 127, y0 + 56.0, 'mm UNLESS STATED', 2.6, weight='700')
        cells = [('DRAWN', 'YARD DRAWING OFFICE'), ('CHECKED', '-'), ('APPROVED', '-'), ('CLASS', 'MINATO REGISTER: FOR APPROVAL')]
        cw = [38, 28, 28, 86]
        cx = x0
        for (k, v), w in zip(cells, cw):
            self.text(cx + 2, y0 + 61.6, k, 1.8, c=FAINT)
            self.text(cx + 2, y0 + 66.4, v, 2.4, weight='600')
            cx += w
            if cx < x1:
                self.line(cx, y0 + 58, cx, y1, 'fine')
        # revision block over the title block
        ry = y0 - 16
        self.rect(x0, ry, x1, y0, 'fine', INK, PAPER)
        self.line(x0, ry + 5, x1, ry + 5, 'thin')
        for k, (h, w) in enumerate((('REV', 12), ('DATE', 30), ('DESCRIPTION', 108), ('BY', 15), ('CHK', 15))):
            cx = x0 + sum(w_ for _, w_ in (('REV', 12), ('DATE', 30), ('DESCRIPTION', 108), ('BY', 15), ('CHK', 15))[:k])
            self.text(cx + 1.5, ry + 3.6, h, 1.9, weight='700')
            if k:
                self.line(cx, ry, cx, y0, 'thin')
        self.text(x0 + 1.5, ry + 9.6, self.revision, 2.4)
        self.text(x0 + 13.5, ry + 9.6, self.date, 2.4)
        self.text(x0 + 43.5, ry + 9.6, 'First issue: for the owner\'s approval and class submission', 2.4)
        self.text(x0 + 151.5, ry + 9.6, 'YDO', 2.4)
        # what the sheet is, under the drawing's own title at the top left
        self.text(LEFT + 6, MARGIN + 9, f'{self.ship}  ·  {self.title}', 5.0, weight='700')
        self.text(LEFT + 6, MARGIN + 15, self.subtitle, 2.8, c=FAINT)
        self.text(W - MARGIN - 6, MARGIN + 9, f'{self.number}-{self.sheet_no}  rev. {self.revision}', 5.0, 'end', '700')
        self.text(LEFT + 6, H - MARGIN - 3, 'Not construction information until approved by the owner and class. Fictional class: Minato Register of Shipping. '
                  'Rule basis: SOLAS (as for a passenger ship), IEC 60092, ISO 14726, ISO 14617, ISA 5.1.', 2.2, c=FAINT)

    def projection(self, x, y):
        """The first-angle projection symbol (ISO 5456-2, method E)."""
        self.poly([(x - 9, y - 2.5), (x - 2, y - 1.5), (x - 2, y + 1.5), (x - 9, y + 2.5)], 'fine', close=True)
        self.line(x - 10, y, x - 1, y, 'thin', dash='center')
        self.circle(x + 5, y, 2.5, 'fine')
        self.circle(x + 5, y, 1.5, 'fine')
        self.line(x + 1.5, y, x + 8.5, y, 'thin', dash='center')

    # ---------------------------------------------------------------- P&ID symbols
    def pipe(self, pts, medium, w='thick', label=None, at=0.5, arrows=True, dash=None, size=2.1):
        """A pipe along points, in its medium's colour, with a flow arrow on its longest run and its line number."""
        col = MEDIUM[medium][0] if medium in MEDIUM else medium
        self.poly(pts, w, col, dash=dash)
        if len(pts) < 2:
            return
        segs = [(a, b, hypot(b[0] - a[0], b[1] - a[1])) for a, b in zip(pts, pts[1:])]
        a, b, L = max(segs, key=lambda s: s[2])
        if arrows and L > 12:
            ang = degrees(atan2(b[1] - a[1], b[0] - a[0]))
            mx, my = a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at
            self.arrow(mx + cos(radians(ang)) * 1.6, my + sin(radians(ang)) * 1.6, ang, 2.6, col)
        if label:
            mx, my = a[0] + (b[0] - a[0]) * min(0.85, at + 0.22), a[1] + (b[1] - a[1]) * min(0.85, at + 0.22)
            if abs(b[1] - a[1]) < 1e-6:
                self.text(mx, my - 1.2, label, size, 'middle', c=col)
            else:
                self.text(mx - 1.2, my, label, size, 'middle', c=col, rotate=-90)

    def band(self, x, y, medium, vertical=False):
        """The ISO 14726 marking on a pipe: main, service colour, main."""
        main, extra, _ = MEDIUM[medium]
        for k, col in enumerate((main, extra, main)):
            if vertical:
                self.rect(x - 1.4, y - 3 + k * 2, x + 1.4, y - 1 + k * 2, 'thin', INK, col)
            else:
                self.rect(x - 3 + k * 2, y - 1.4, x - 1 + k * 2, y + 1.4, 'thin', INK, col)

    def valve(self, x, y, kind='gate', vertical=False, s=2.6, c=INK, label=None, actuator=None, closed=False, lp=None):
        """A valve on a line at (x, y): gate, globe, ball, butterfly, check, sdnr, needle, relief, three, qc, plug, angle."""
        f = INK if closed else PAPER
        if vertical:
            tri1, tri2 = [(x - s, y - s), (x + s, y - s), (x, y)], [(x - s, y + s), (x + s, y + s), (x, y)]
            stem = (x + s, y, x + s + 3.2, y)
        else:
            tri1, tri2 = [(x - s, y - s), (x - s, y + s), (x, y)], [(x + s, y - s), (x + s, y + s), (x, y)]
            stem = (x, y - s, x, y - s - 3.2)
        if kind == 'check':
            self.poly(tri1, 'fine', c, PAPER, close=True)
            if vertical:
                self.line(x - s, y + 0.2, x + s, y + 0.2, 'medium', c)
            else:
                self.line(x + 0.2, y - s, x + 0.2, y + s, 'medium', c)
            return
        if kind == 'three':
            self.poly(tri1, 'fine', c, f, close=True)
            self.poly(tri2, 'fine', c, f, close=True)
            if vertical:
                self.poly([(x - s, y - s), (x - s, y + s), (x, y)], 'fine', c, f, close=True)
            else:
                self.poly([(x - s, y + s), (x + s, y + s), (x, y)], 'fine', c, f, close=True)
        elif kind == 'relief':
            # an angle valve with its spring: inlet from below, outlet to the side
            self.poly([(x - s, y + s), (x + s, y + s), (x, y)], 'fine', c, PAPER, close=True)
            self.poly([(x + s, y - s), (x + s, y + s), (x, y)], 'fine', c, PAPER, close=True)
            for k in range(4):
                self.line(x - 1.6 + (k % 2) * 3.2, y - 1.2 - k * 1.1, x + 1.6 - (k % 2) * 3.2, y - 2.3 - k * 1.1, 'thin', c)
            return
        else:
            self.poly(tri1, 'fine', c, f, close=True)
            self.poly(tri2, 'fine', c, f, close=True)
        if kind == 'globe':
            self.circle(x, y, 0.9, 'thin', c, c)
        elif kind == 'ball':
            self.circle(x, y, s * 0.55, 'fine', c, PAPER)
        elif kind == 'butterfly':
            self.circle(x, y, s * 0.15, 'thin', c, c)
            if vertical:
                self.line(x - s * 0.9, y, x + s * 0.9, y, 'fine', c)
            else:
                self.line(x, y - s * 0.9, x, y + s * 0.9, 'fine', c)
        elif kind == 'sdnr':
            self.circle(x, y, 0.9, 'thin', c, c)
            if vertical:
                self.line(x - s, y + s * 0.25, x + s, y + s * 0.25, 'medium', c)
            else:
                self.line(x + s * 0.25, y - s, x + s * 0.25, y + s, 'medium', c)
        elif kind == 'needle':
            self.line(*((x - s * 0.4, y - s * 0.8, x + s * 0.4, y + s * 0.8)), 'thin', c)
        elif kind == 'plug':
            self.rect(x - s * 0.45, y - s * 0.45, x + s * 0.45, y + s * 0.45, 'thin', c, PAPER)
        if kind in ('gate', 'globe', 'sdnr', 'needle', 'butterfly', 'ball', 'plug', 'three') and actuator is None:
            self.line(*stem, 'fine', c)
            ex, ey = stem[2], stem[3]
            if vertical:
                self.line(ex, ey - 1.6, ex, ey + 1.6, 'fine', c)
            else:
                self.line(ex - 1.6, ey, ex + 1.6, ey, 'fine', c)
        if actuator:
            self.line(*stem, 'fine', c)
            ex, ey = stem[2], stem[3]
            if actuator in ('M', 'S', 'H', 'P'):
                if vertical:
                    self.rect(ex, ey - 2.2, ex + 4.4, ey + 2.2, 'fine', c, PAPER)
                    self.text(ex + 2.2, ey + 0.8, actuator, 2.2, 'middle', '700', c)
                else:
                    self.rect(ex - 2.2, ey - 4.4, ex + 2.2, ey, 'fine', c, PAPER)
                    self.text(ex, ey - 1.4, actuator, 2.2, 'middle', '700', c)
            elif actuator == 'QC':
                # a quick-closing valve: a weight and wire, worked from outside the room
                if vertical:
                    self.poly([(ex, ey - 2.2), (ex + 3.6, ey - 2.2), (ex + 3.6, ey + 2.2), (ex, ey + 2.2)], 'fine', c)
                    self.text(ex + 5.0, ey + 0.8, 'QC', 2.0, 'start', '700', c)
                else:
                    self.arc(ex, ey, 2.4, 180, 360, 'fine', c)
                    self.text(ex, ey - 3.4, 'QC', 2.0, 'middle', '700', c)
            elif actuator == 'T':
                # thermostatic: a bulb
                if vertical:
                    self.circle(ex + 1.6, ey, 1.6, 'fine', c, PAPER)
                else:
                    self.circle(ex, ey - 1.6, 1.6, 'fine', c, PAPER)
        if label:
            lx, ly = lp or ((x + s + 1.4, y + s + 2.8) if vertical else (x, y + s + 3.2))
            self.text(lx, ly, label, 1.9, 'start' if vertical else 'middle', c=FAINT)

    def pump(self, x, y, r=5.0, kind='centrifugal', out='up', label=None, tag=None, motor=True, c=INK):
        """A pump: a circle, its delivery tangential (centrifugal) or a screw drawn in it; the motor as M beside it."""
        self.circle(x, y, r, 'medium', c, PAPER)
        if kind == 'centrifugal':
            dirs = {'up': (0, -1), 'right': (1, 0), 'left': (-1, 0), 'down': (0, 1)}
            dx, dy = dirs[out]
            self.poly([(x - dy * r * 0.0 - dx * 0.0 + dy * 0.0 + (dx and 0), y), (x + dx * r, y + dy * r)], 'thin', c)
            px, py = -dy, dx
            self.poly([(x + dx * r + px * r * 0.55, y + dy * r + py * r * 0.55), (x + px * r * 0.95, y + py * r * 0.95)], 'thin', c)
            self.poly([(x - dx * r * 0.6 - px * r * 0.6, y - dy * r * 0.6 - py * r * 0.6), (x + dx * r * 0.85, y + dy * r * 0.85),
                       (x - dx * r * 0.6 + px * r * 0.6, y - dy * r * 0.6 + py * r * 0.6)], 'fine', c, close=True)
        elif kind == 'screw':
            for k in range(4):
                self.line(x - r * 0.6 + k * r * 0.4, y - r * 0.6, x - r * 0.4 + k * r * 0.4, y + r * 0.6, 'thin', c)
        elif kind == 'gear':
            self.circle(x - r * 0.3, y, r * 0.35, 'thin', c)
            self.circle(x + r * 0.3, y, r * 0.35, 'thin', c)
        elif kind == 'compressor':
            self.poly([(x - r * 0.8, y - r * 0.55), (x + r * 0.8, y - r * 0.25), (x + r * 0.8, y + r * 0.25), (x - r * 0.8, y + r * 0.55)], 'fine', c, close=True)
        elif kind == 'ejector':
            self.poly([(x - r * 0.9, y - r * 0.4), (x, y), (x - r * 0.9, y + r * 0.4)], 'thin', c)
            self.poly([(x + r * 0.9, y - r * 0.4), (x, y), (x + r * 0.9, y + r * 0.4)], 'thin', c)
        if motor:
            self.circle(x + r + 3.2, y - r - 1.0, 2.6, 'fine', c, PAPER)
            self.text(x + r + 3.2, y - r - 0.1, 'M', 2.4, 'middle', '700', c)
            self.line(x + r * 0.7, y - r * 0.7, x + r + 1.4, y - r + 0.6, 'thin', c)
        if tag:
            self.text(x, y + r + 3.6, tag, 2.5, 'middle', '700', c)
        if label:
            self.text(x, y + r + 6.6, label, 1.9, 'middle', c=FAINT)

    def tank(self, x0, y0, x1, y1, tag, name=None, c=INK, level=None, heated=False, dash=None):
        self.rect(x0, y0, x1, y1, 'medium', c, PAPER, dash)
        self.text((x0 + x1) / 2, y0 + 4.8, tag, 2.6, 'middle', '700', c)
        if name:
            for k, s in enumerate(_wrap(name, max(6, int((x1 - x0) / 1.25)))):
                self.text((x0 + x1) / 2, y0 + 8.6 + k * 2.6, s, 2.0, 'middle', c=FAINT)
        if level is not None:
            ly = y1 - (y1 - y0) * level
            self.line(x0 + 1, ly, x1 - 1, ly, 'thin', c, dash='hidden')
            self.poly([(x1 - 4, ly - 2), (x1 - 2, ly - 2), (x1 - 3, ly)], 'thin', c, close=True)
        if heated:
            pts = [(x0 + 2, y1 - 3)]
            for k in range(int((x1 - x0 - 4) / 3)):
                pts.append((x0 + 3.5 + k * 3, y1 - 5 if k % 2 == 0 else y1 - 2))
            self.poly(pts, 'thin', '#8f9896')

    def exchanger(self, x, y, tag, r=5.0, c=INK, label=None):
        """A heat exchanger: a circle with the second medium's zigzag through it."""
        self.circle(x, y, r, 'medium', c, PAPER)
        self.poly([(x - r, y), (x - r * 0.5, y - r * 0.5), (x, y + r * 0.5), (x + r * 0.5, y - r * 0.5), (x + r, y)], 'fine', c)
        self.text(x, y + r + 3.6, tag, 2.5, 'middle', '700', c)
        if label:
            self.text(x, y + r + 6.6, label, 1.9, 'middle', c=FAINT)

    def filter(self, x, y, tag=None, duplex=False, s=3.4, c=INK, auto=False):
        """A filter or strainer: a diamond with its screen drawn dashed across it; doubled for a duplex filter."""
        for k in range(2 if duplex else 1):
            cx = x + (k - (0.5 if duplex else 0)) * s * 1.4
            self.poly([(cx, y - s), (cx + s, y), (cx, y + s), (cx - s, y)], 'fine', c, PAPER, close=True)
            self.line(cx, y - s, cx, y + s, 'thin', c, dash='hidden')
        if auto:
            self.text(x, y - s - 1.2, 'AUTO', 1.7, 'middle', c=c)
        if tag:
            self.text(x, y + s + 3.2, tag, 2.2, 'middle', '700', c)

    def instrument(self, x, y, letters, number='', where='field', c=INK, r=3.6):
        """An instrument bubble (ISA 5.1): `field` a plain circle; `ecr` a circle with a line across (on the console in the
        control room); `ams` a circle in a square (a shared display: the alarm and monitoring system); `local` a circle with a
        dashed line (on a local panel)."""
        if where == 'ams':
            self.rect(x - r, y - r, x + r, y + r, 'fine', c, PAPER)
        self.circle(x, y, r, 'fine', c, PAPER)
        if where in ('ecr', 'ams'):
            self.line(x - r, y, x + r, y, 'fine', c)
        elif where == 'local':
            self.line(x - r, y, x + r, y, 'thin', c, dash='hidden')
        self.text(x, y - 0.5 if where != 'field' else y + 0.2, letters, 1.95 if len(letters) < 4 else 1.6, 'middle', '700', c)
        if number:
            self.text(x, y + 2.6, str(number), 1.6, 'middle', c=c)

    def tap(self, x, y, x2, y2, c=INK):
        """An instrument's connection to a line: a thin line, dashed for a signal."""
        self.line(x, y, x2, y2, 'thin', c)

    def signal(self, pts, c=INK):
        self.poly(pts, 'thin', c, dash='signal')

    def offpage(self, x, y, text, to, right=True, c=INK, size=2.2):
        """An off-sheet connector: a flag with what comes in or goes out, and the drawing it continues on."""
        w = max(26.0, len(text) * size * 0.56 + 6)
        if right:
            self.poly([(x, y - 3), (x + w, y - 3), (x + w + 3, y), (x + w, y + 3), (x, y + 3)], 'fine', c, PAPER, close=True)
            self.text(x + 2, y + 0.8, text, size, c=c)
            self.text(x + w + 4.5, y + 0.8, to, 1.8, c=FAINT)
        else:
            self.poly([(x, y - 3), (x - w, y - 3), (x - w - 3, y), (x - w, y + 3), (x, y + 3)], 'fine', c, PAPER, close=True)
            self.text(x - w + 1, y + 0.8, text, size, c=c)
            self.text(x - w - 4.5, y + 0.8, to, 1.8, 'end', c=FAINT)

    def engine(self, x0, y0, x1, y1, tag, name, c=INK):
        self.rect(x0, y0, x1, y1, 'heavy', c, '#eef0ec')
        self.text((x0 + x1) / 2, (y0 + y1) / 2 - 1, tag, 4.0, 'middle', '700', c)
        for k, s in enumerate(_wrap(name, int((x1 - x0) / 1.6))):
            self.text((x0 + x1) / 2, (y0 + y1) / 2 + 4 + k * 2.8, s, 2.2, 'middle', c=FAINT)

    def separator(self, x, y, tag, c=INK):
        """A centrifugal separator: its bowl on a vertical axis."""
        self.poly([(x - 5, y - 4), (x + 5, y - 4), (x + 3, y + 3), (x - 3, y + 3)], 'medium', c, PAPER, close=True)
        self.line(x, y - 7, x, y + 6, 'thin', c, dash='center')
        self.circle(x + 7, y + 4, 2.4, 'fine', c, PAPER)
        self.text(x + 7, y + 4.9, 'M', 2.2, 'middle', '700', c)
        self.text(x, y + 10, tag, 2.5, 'middle', '700', c)

    def legend_symbols(self, x, y):
        """The symbols this set uses, drawn and named."""
        self.text(x, y, 'SYMBOLS', 3.0, weight='700')
        y += 6
        rows = [('gate', 'Gate or stop valve'), ('globe', 'Globe valve'), ('sdnr', 'Screw-down non-return (SDNR) valve'), ('check', 'Non-return valve'),
                ('butterfly', 'Butterfly valve'), ('ball', 'Ball valve'), ('three', 'Three-way valve'), ('relief', 'Relief or safety valve'),
                ('qc', 'Quick-closing valve, shut from outside the room'), ('m', 'Remotely worked valve: M motor, S solenoid, P pneumatic'), ('t', 'Thermostatic valve')]
        for kind, name in rows:
            if kind == 'qc':
                self.valve(x + 5, y, 'gate', actuator='QC')
            elif kind == 'm':
                self.valve(x + 5, y, 'butterfly', actuator='M')
            elif kind == 't':
                self.valve(x + 5, y, 'three', actuator='T')
            else:
                self.valve(x + 5, y, kind)
            self.line(x, y, x + 2.4, y, 'fine')
            self.line(x + 7.6, y, x + 10, y, 'fine')
            self.text(x + 14, y + 0.9, name, 2.2)
            y += 8.4 if kind in ('qc', 'm', 't', 'relief') else 6.6
        self.pump(x + 5, y + 2, 3.6, motor=False)
        self.text(x + 14, y + 2.9, 'Centrifugal pump; M its motor', 2.2)
        y += 10
        self.pump(x + 5, y + 2, 3.6, 'screw', motor=False)
        self.text(x + 14, y + 2.9, 'Screw or positive displacement pump', 2.2)
        y += 10
        self.filter(x + 5, y + 1, s=2.8)
        self.text(x + 14, y + 1.9, 'Filter or strainer (doubled: duplex)', 2.2)
        y += 9
        self.exchanger(x + 5, y + 2, '', r=3.4)
        self.text(x + 14, y + 2.9, 'Heat exchanger: cooler or heater', 2.2)
        y += 11
        for k, (where, name) in enumerate((('field', 'Instrument at the machine'), ('local', 'On a local panel or gauge board'),
                                           ('ecr', 'On the control console in the ECR'), ('ams', 'In the alarm and monitoring system: screens, alarm, log'))):
            self.instrument(x + 5, y, 'PT', '', where)
            self.text(x + 14, y + 0.9, name, 2.2)
            y += 9
        self.line(x, y, x + 10, y, 'thin', dash='signal')
        self.text(x + 14, y + 0.9, 'Signal: 4-20 mA, contact or bus to the AMS', 2.2)
        y += 6
        self.text(x, y + 3, 'Letters (ISA 5.1): first P pressure, T temperature, L level,', 2.1)
        self.text(x, y + 6, 'F flow, S speed, Z position, D density/viscosity, A analysis;', 2.1)
        self.text(x, y + 9, 'then I indicator, T transmitter, S switch, A alarm (H high,', 2.1)
        self.text(x, y + 12, 'L low), C controller, V valve, Z shut-down (trip).', 2.1)
        return y + 18

    def legend_media(self, x, y, media):
        self.text(x, y, 'PIPES (colours and bands to ISO 14726)', 3.0, weight='700')
        y += 6
        for m in media:
            main, extra, name = MEDIUM[m]
            self.line(x, y, x + 12, y, 'thick', main)
            self.band(x + 18, y, m)
            self.text(x + 25, y + 0.9, f'{m}  {name}', 2.2)
            y += 5.6
        return y + 3

    # ---------------------------------------------------------------- writing it
    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}mm" height="{H:.0f}mm" '
                f'font-family="DejaVu Sans, Helvetica, Arial, sans-serif">'
                f'<title>{escape(self.ship)}: {escape(self.title)}, {self.number}-{self.sheet_no} revision {self.revision}</title>'
                f'<rect width="{W:.0f}" height="{H:.0f}" fill="{PAPER}"/>' + ''.join(self.out) + '</svg>')

    def finish(self, folder, name, png=None):
        path = os.path.join(folder, name + '.svg')
        s = self.svg()
        open(path, 'w').write(s)
        print(f'{path}: {len(s)} bytes')
        if png:
            os.makedirs(png, exist_ok=True)
            try:
                from cairosvg import svg2pdf, svg2png
                svg2png(bytestring=s.encode(), write_to=os.path.join(png, name + '.png'), output_width=4200)
                svg2pdf(bytestring=s.encode(), write_to=os.path.join(png, name + '.pdf'))
            except ImportError:
                print('  (no cairosvg here: the PNG and PDF are not made)')
        return path


def _wrap(s, n):
    words, out, cur = str(s).split(), [], ''
    for w in words:
        if len(cur) + len(w) + 1 > n and cur:
            out.append(cur)
            cur = w
        else:
            cur = (cur + ' ' + w).strip()
    return out + [cur] if cur or not out else out


def bind(folder, names, pdf_name):
    """The sheets' PDFs as one set."""
    try:
        from pypdf import PdfWriter
    except ImportError:
        return None
    w = PdfWriter()
    for n in names:
        p = os.path.join(folder, n + '.pdf')
        if os.path.exists(p):
            w.append(p)
    out = os.path.join(folder, pdf_name)
    with open(out, 'wb') as f:
        w.write(f)
    return out
