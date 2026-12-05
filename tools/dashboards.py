"""Generates the Atlas and Torque product screens (demo data) as SVG.

Run from the repo root:  python3 tools/dashboards.py
Writes assets/projects/{atlas,torque}-*.svg: each feature screen, the phone
screen, and the laptop mock-ups used for the home tile, the case-study hero,
the gallery and the in-context prototype.

Both products are drawn from one small UI kit with their own theme:
Atlas is light and warm (frosted sand, amber and teal); Torque is dark
indigo glass with ember orange. Text uses system fonts, since SVGs shown
as images can't load web fonts.
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'projects'
FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"
W, H = 1600, 1000

ATLAS = dict(
    name='atlas', bg='#f2eee7', panel='#fbf9f5', card='#ffffff', ink='#1f1c18', mute='#8b847a',
    soft='#b9b2a7', line='#ebe5dc', accent='#e8a33d', accent2='#1f9e8c', bad='#e0644b',
    tint='#fbf3e4', tint2='#e7f4f1', glow='rgba(232,163,61,.18)', shadow='#7a6a50', shadow_op=0.10,
    chip='#f4efe7', dark=False,
)
TORQUE = dict(
    name='torque', bg='#0e0b1c', panel='#140f27', card='#1b1534', ink='#f4ecdf', mute='#9a92b4',
    soft='#5f5880', line='#2a2347', accent='#ff6a3d', accent2='#8f7bff', bad='#ff4d6d',
    tint='#2a1a2a', tint2='#221d45', glow='rgba(255,106,61,.22)', shadow='#000000', shadow_op=0.45,
    chip='#231c40', dark=True,
)


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Svg:
    """A tiny SVG builder: shapes are appended as strings."""

    def __init__(self, t):
        self.t = t
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, r=0, fill='none', stroke=None, sw=1, op=1, extra=''):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
        self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{fill}"{st} opacity="{op}" {extra}/>')

    def circle(self, cx, cy, r, fill='none', stroke=None, sw=1, op=1):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
        self.add(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}"{st} opacity="{op}"/>')

    def line(self, x1, y1, x2, y2, stroke, sw=1, dash=None, op=1):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d} opacity="{op}" stroke-linecap="round"/>')

    def path(self, d, fill='none', stroke=None, sw=1, op=1, extra=''):
        st = f' stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ''
        self.add(f'<path d="{d}" fill="{fill}"{st} opacity="{op}" {extra}/>')

    def text(self, x, y, s, size=14, weight=400, fill=None, anchor='start', ls=0, op=1):
        fill = fill or self.t['ink']
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
                 f'fill="{fill}" text-anchor="{anchor}" letter-spacing="{ls}" opacity="{op}">{esc(s)}</text>')

    # ---------- components ----------
    def card(self, x, y, w, h, r=20, fill=None):
        t = self.t
        self.rect(x, y, w, h, r, fill or t['card'], extra=f'filter="url(#{t["name"]}-sh)"')
        if t['dark']:
            self.rect(x + .5, y + .5, w - 1, h - 1, r, 'none', 'rgba(255,255,255,.06)')

    def dot(self, x, y, c, r=4):
        self.circle(x, y, r, c)

    def chip(self, x, y, label, color=None, fill=None, size=12):
        t = self.t
        w = len(label) * size * 0.58 + 26
        self.rect(x, y, w, size + 14, (size + 14) / 2, fill or t['chip'])
        if color:
            self.dot(x + 13, y + (size + 14) / 2, color, 3.5)
            self.text(x + 22, y + size + 3, label, size, 500, t['ink'])
        else:
            self.text(x + w / 2, y + size + 3, label, size, 500, t['ink'], 'middle')
        return w

    def delta(self, x, y, v, good=True):
        t = self.t
        c = t['accent2'] if good else t['bad']
        bg = t['tint2'] if good else ('#3a1825' if t['dark'] else '#fbe9e4')
        label = v
        w = len(label) * 7 + 22
        self.rect(x, y, w, 22, 11, bg)
        self.text(x + w / 2, y + 15, label, 12, 600, c, 'middle')
        return w

    def spark(self, x, y, w, h, vals, color, fill=True, sw=2.2):
        lo, hi = min(vals), max(vals)
        pts = [(x + i * w / (len(vals) - 1), y + h - (v - lo) / ((hi - lo) or 1) * h) for i, v in enumerate(vals)]
        d = 'M' + ' L'.join(f'{px:.1f} {py:.1f}' for px, py in pts)
        if fill:
            gid = f'g{random.randint(0, 1 << 30)}'
            self.add(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{color}" stop-opacity=".28"/>'
                     f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></linearGradient></defs>')
            self.path(d + f' L{x + w:.1f} {y + h:.1f} L{x:.1f} {y + h:.1f} Z', f'url(#{gid})')
        self.path(d, stroke=color, sw=sw)
        return pts

    def bars(self, x, y, w, h, vals, colors, gap=0.38, r=6, labels=None):
        n = len(vals)
        bw = w / n * (1 - gap)
        hi = max(vals)
        for i, v in enumerate(vals):
            bx = x + i * w / n + (w / n - bw) / 2
            bh = v / hi * h
            c = colors[i % len(colors)] if isinstance(colors, list) else colors
            self.rect(bx, y + h - bh, bw, bh, min(r, bw / 2), c)
            if labels:
                self.text(bx + bw / 2, y + h + 20, labels[i], 11, 500, self.t['mute'], 'middle')

    def donut(self, cx, cy, r, frac, color, sw=14, track=None):
        t = self.t
        self.circle(cx, cy, r, 'none', track or t['line'], sw)
        a = frac * 2 * math.pi
        x2, y2 = cx + r * math.sin(a), cy - r * math.cos(a)
        large = 1 if frac > 0.5 else 0
        self.path(f'M{cx:.1f} {cy - r:.1f} A{r} {r} 0 {large} 1 {x2:.1f} {y2:.1f}', stroke=color, sw=sw)

    def avatar(self, x, y, initials, r=16, fill=None):
        t = self.t
        self.circle(x, y, r, fill or t['accent'])
        self.text(x, y + 4.5, initials, 12, 700, '#1a1200' if not t['dark'] else '#1a0d06', 'middle')

    def icon(self, x, y, kind, color, s=18):
        """Simple line icons drawn in an s×s box."""
        p = []
        if kind == 'home':
            p = [f'M{x + 2} {y + s * .45} L{x + s / 2} {y + 2} L{x + s - 2} {y + s * .45} V{y + s - 2} H{x + 2} Z']
        elif kind == 'chart':
            p = [f'M{x + 2} {y + s - 2} H{x + s - 2}', f'M{x + 5} {y + s - 5} V{y + 10}', f'M{x + 9} {y + s - 5} V{y + 5}', f'M{x + 13} {y + s - 5} V{y + 8}']
        elif kind == 'route':
            p = [f'M{x + 3} {y + s - 3} C{x + 3} {y + 6} {x + s - 3} {y + s - 6} {x + s - 3} {y + 3}']
        elif kind == 'people':
            self.circle(x + s / 2, y + 6, 4, 'none', color, 1.6)
            p = [f'M{x + 2} {y + s - 1} C{x + 3} {y + 10} {x + s - 3} {y + 10} {x + s - 2} {y + s - 1}']
        elif kind == 'spark':
            p = [f'M{x + s / 2} {y + 1} L{x + s / 2 + 2.5} {y + s / 2 - 2.5} L{x + s - 1} {y + s / 2} L{x + s / 2 + 2.5} {y + s / 2 + 2.5} L{x + s / 2} {y + s - 1} L{x + s / 2 - 2.5} {y + s / 2 + 2.5} L{x + 1} {y + s / 2} L{x + s / 2 - 2.5} {y + s / 2 - 2.5} Z']
        elif kind == 'leaf':
            p = [f'M{x + 3} {y + s - 3} C{x + 3} {y + 4} {x + 8} {y + 3} {x + s - 3} {y + 3} C{x + s - 3} {y + 12} {x + 10} {y + s - 3} {x + 3} {y + s - 3} Z']
        elif kind == 'gear':
            self.circle(x + s / 2, y + s / 2, s / 2 - 3, 'none', color, 1.6)
            self.circle(x + s / 2, y + s / 2, 2.5, 'none', color, 1.6)
        elif kind == 'search':
            self.circle(x + 7, y + 7, 5.5, 'none', color, 1.6)
            p = [f'M{x + 11} {y + 11} L{x + 15} {y + 15}']
        elif kind == 'doc':
            p = [f'M{x + 4} {y + 2} H{x + 11} L{x + 15} {y + 6} V{y + s - 2} H{x + 4} Z', f'M{x + 7} {y + 9} H{x + 12}', f'M{x + 7} {y + 12} H{x + 12}']
        elif kind == 'bell':
            p = [f'M{x + 4} {y + 13} V{y + 8} C{x + 4} {y + 4} {x + 14} {y + 4} {x + 14} {y + 8} V{y + 13} Z', f'M{x + 8} {y + 15.5} H{x + 10}']
        for d in p:
            self.path(d, stroke=color, sw=1.6)

    def svg(self, w=W, h=H, bg=None):
        t = self.t
        defs = (f'<defs><filter id="{t["name"]}-sh" x="-20%" y="-20%" width="140%" height="160%">'
                f'<feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="{t["shadow"]}" flood-opacity="{t["shadow_op"]}"/></filter></defs>')
        back = f'<rect width="{w}" height="{h}" fill="{bg or t["bg"]}"/>' if bg is not False else ''
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
                + defs + back + ''.join(self.parts) + '</svg>')


# ---------- logos ----------
def atlas_logo(s, x, y, size=30, word=True, color=None):
    """A globe meridian crossed by a route that ends in a node."""
    t = s.t
    c = color or t['ink']
    r = size / 2
    cx, cy = x + r, y + r
    s.circle(cx, cy, r - 1.5, 'none', c, 2.4)
    s.path(f'M{cx:.1f} {cy - r + 1.5:.1f} C{cx - r * .75:.1f} {cy - r * .3:.1f} {cx - r * .75:.1f} {cy + r * .3:.1f} {cx:.1f} {cy + r - 1.5:.1f}', stroke=c, sw=2)
    s.path(f'M{cx - r * .9:.1f} {cy + r * .25:.1f} Q{cx:.1f} {cy - r * .95:.1f} {cx + r * .62:.1f} {cy - r * .38:.1f}', stroke=t['accent'], sw=2.6)
    s.circle(cx + r * .62, cy - r * .38, size * .11, t['accent'])
    if word:
        s.text(x + size + 10, y + size * .73, 'atlas', size * .78, 700, c, ls=-0.5)


def torque_logo(s, x, y, size=30, word=True, color=None):
    """A ring with a torque arc and arrowhead around a T."""
    t = s.t
    c = color or t['ink']
    r = size / 2
    cx, cy = x + r, y + r
    s.circle(cx, cy, r - 1.5, 'none', c, 1.6, 0.35)
    a0, a1 = math.radians(-60), math.radians(200)
    rr = r - 1.5
    x0, y0 = cx + rr * math.cos(a0), cy + rr * math.sin(a0)
    x1, y1 = cx + rr * math.cos(a1), cy + rr * math.sin(a1)
    s.path(f'M{x0:.1f} {y0:.1f} A{rr} {rr} 0 1 1 {x1:.1f} {y1:.1f}', stroke=t['accent'], sw=2.8)
    s.path(f'M{x0 - 5:.1f} {y0 - 3:.1f} L{x0:.1f} {y0:.1f} L{x0 + 1:.1f} {y0 - 6:.1f}', stroke=t['accent'], sw=2.4)
    s.path(f'M{cx - r * .42:.1f} {cy - r * .3:.1f} H{cx + r * .42:.1f} M{cx:.1f} {cy - r * .3:.1f} V{cy + r * .45:.1f}', stroke=c, sw=2.6)
    if word:
        s.text(x + size + 10, y + size * .73, 'torque', size * .74, 700, c, ls=0.5)


LOGO = {'atlas': atlas_logo, 'torque': torque_logo}


# ---------- shell: sidebar + header ----------
NAV = {
    'atlas': [('home', 'Overview'), ('chart', 'Forecast'), ('route', 'Lanes'), ('people', 'Workforce'), ('spark', 'Ask Atlas'), ('doc', 'Reports')],
    'torque': [('home', 'Quarter'), ('chart', 'Sales'), ('route', 'Demand'), ('leaf', 'Sustainability'), ('doc', 'Briefing'), ('spark', 'Ask Torque')],
}


def shell(t, active, title, sub):
    s = Svg(t)
    # sidebar
    s.rect(0, 0, 248, H, 0, t['panel'])
    s.line(248, 0, 248, H, t['line'])
    LOGO[t['name']](s, 32, 34, 30)
    s.rect(24, 92, 200, 40, 20, t['chip'])
    s.icon(38, 103, 'search', t['mute'], 16)
    s.text(62, 117, 'Search', 14, 400, t['mute'])
    s.text(212, 117, '⌘K', 12, 500, t['soft'], 'end')
    s.text(32, 170, 'WORKSPACE', 11, 600, t['soft'], ls=1.2)
    for i, (ic, label) in enumerate(NAV[t['name']]):
        y = 188 + i * 46
        on = i == active
        if on:
            s.rect(18, y, 212, 40, 12, t['card'], extra=f'filter="url(#{t["name"]}-sh)"' if not t['dark'] else '')
            if t['dark']:
                s.rect(18, y, 212, 40, 12, t['chip'])
            s.rect(18, y + 10, 3, 20, 2, t['accent'])
        s.icon(36, y + 11, ic, t['ink'] if on else t['mute'], 18)
        s.text(66, y + 25, label, 14, 600 if on else 500, t['ink'] if on else t['mute'])
    # assistant promo
    s.rect(24, H - 196, 200, 112, 18, t['tint'])
    s.icon(40, H - 180, 'spark', t['accent'], 18)
    s.text(40, H - 140, 'Ask in plain words', 14, 600)
    s.text(40, H - 120, 'Answers show their drivers.', 12, 400, t['mute'])
    s.avatar(44, H - 44, 'PR', 16)
    s.text(70, H - 47, 'Priya Rao', 13, 600)
    s.text(70, H - 31, 'Finance lead', 11, 400, t['mute'])
    # header
    s.text(288, 72, title, 30, 600, ls=-0.6)
    s.text(288, 98, sub, 14, 400, t['mute'])
    s.rect(1236, 46, 176, 40, 20, t['card'], extra=f'filter="url(#{t["name"]}-sh)"')
    s.dot(1258, 66, t['accent2'], 4)
    s.text(1272, 71, 'Live · demo data', 13, 500)
    s.circle(1446, 66, 20, t['card'])
    s.icon(1437, 57, 'bell', t['ink'], 18)
    s.circle(1456, 54, 4, t['accent'])
    s.avatar(1500, 66, 'PR', 20)
    return s


def rng(seed):
    random.seed(seed)


def series(n, start, drift, noise, seed):
    rng(seed)
    v, out = start, []
    for _ in range(n):
        v += drift + random.uniform(-noise, noise)
        out.append(v)
    return out


# ---------- shared tiles ----------
def kpi(s, x, y, w, h, label, value, delta, good=True, spark_vals=None, color=None):
    t = s.t
    s.card(x, y, w, h)
    s.text(x + 22, y + 34, label, 13, 500, t['mute'])
    s.text(x + 22, y + 78, value, 34, 600, ls=-1)
    s.delta(x + 22, y + h - 40, delta, good)
    if spark_vals:
        s.spark(x + w * .52, y + h - 70, w * .4, 42, spark_vals, color or (t['accent2'] if good else t['bad']))


def line_chart(s, x, y, w, h, actual, forecast=None, band=None, labels=None, color=None, fcolor=None):
    t = s.t
    lo = min(min(actual), min(forecast or actual), min(b[0] for b in band) if band else 1e9)
    hi = max(max(actual), max(forecast or actual), max(b[1] for b in band) if band else -1e9)
    pad = (hi - lo) * .12
    lo, hi = lo - pad, hi + pad
    X = lambda i, n: x + i * w / (n - 1)
    Y = lambda v: y + h - (v - lo) / (hi - lo) * h
    for g in range(5):
        gy = y + g * h / 4
        s.line(x, gy, x + w, gy, t['line'], 1)
    if band:
        n = len(band)
        top = ' L'.join(f'{X(i, n):.1f} {Y(b[1]):.1f}' for i, b in enumerate(band))
        bot = ' L'.join(f'{X(i, n):.1f} {Y(b[0]):.1f}' for i, b in reversed(list(enumerate(band))))
        s.path(f'M{top} L{bot} Z', fcolor or t['accent'], op=0.14)
    if forecast:
        n = len(forecast)
        s.path('M' + ' L'.join(f'{X(i, n):.1f} {Y(v):.1f}' for i, v in enumerate(forecast)), stroke=fcolor or t['accent'], sw=2.2, extra='stroke-dasharray="6 6"')
    n = len(actual) if not forecast else len(forecast)
    pts = [(X(i, n), Y(v)) for i, v in enumerate(actual)]
    s.path('M' + ' L'.join(f'{px:.1f} {py:.1f}' for px, py in pts), stroke=color or t['ink'], sw=2.6)
    px, py = pts[-1]
    s.circle(px, py, 6, t['card'], color or t['ink'], 2.5)
    if labels:
        for i, lab in enumerate(labels):
            s.text(x + i * w / (len(labels) - 1), y + h + 24, lab, 11, 500, t['mute'], 'middle')
    return pts


def table(s, x, y, w, cols, rows, row_h=46, head=True):
    t = s.t
    if head:
        for cx, label, anchor in cols:
            s.text(x + cx, y, label, 11, 600, t['soft'], anchor, ls=0.8)
        y += 18
    for r in rows:
        s.line(x, y, x + w, y, t['line'])
        for (cx, _, anchor), cell in zip(cols, r):
            if isinstance(cell, tuple):
                kind, val = cell
                if kind == 'chip':
                    s.chip(x + cx, y + 10, val[0], val[1], size=11)
                elif kind == 'spark':
                    s.spark(x + cx, y + 12, 90, 22, val[0], val[1], fill=False, sw=1.8)
                elif kind == 'bar':
                    s.rect(x + cx, y + 20, 100, 6, 3, t['line'])
                    s.rect(x + cx, y + 20, 100 * val[0], 6, 3, val[1])
                elif kind == 'bold':
                    s.text(x + cx, y + 29, val, 14, 600, t['ink'], anchor)
            else:
                s.text(x + cx, y + 29, cell, 13, 400, t['ink'], anchor)
        y += row_h


# ===================================================================================
# ATLAS
# ===================================================================================
WEEKS = ['W1', 'W3', 'W5', 'W7', 'W9', 'W11', 'W13']


def atlas_overview(prototype=False):
    t = ATLAS
    s = shell(t, 0, 'Good morning, Priya', 'Network performance across 42 hubs · last 13 weeks')
    right = 1576 if not prototype else 1160
    cw = (right - 288 - 3 * 20) / 4
    kp = [('Revenue', '$8.42B', '+3.2% vs plan', True), ('On-time delivery', '96.4%', '+1.1 pts', True),
          ('Cost per shipment', '$41.80', '+2.4%', False), ('Fleet utilisation', '87%', '+4 pts', True)]
    for i, (lab, val, dl, good) in enumerate(kp):
        kpi(s, 288 + i * (cw + 20), 128, cw, 150, lab, val, dl, good, series(14, 50, 0.6 if good else 0.4, 2.2, i + 3))
    # forecast card
    fw = right - 288 - 20 - (300 if not prototype else 0)
    if prototype:
        fw = right - 288
    s.card(288, 298, fw, 368)
    s.text(312, 334, 'Volume vs forecast', 17, 600)
    s.text(312, 356, 'TEU, thousands · confidence band 80%', 12, 400, t['mute'])
    s.chip(288 + fw - 230, 318, 'Actual', t['ink'], size=11)
    s.chip(288 + fw - 150, 318, 'Forecast', t['accent'], size=11)
    act = series(9, 52, 1.1, 2.8, 11)
    fc = series(13, 52, 1.0, 0.6, 12)
    band = [(v - 3 - i * .45, v + 3 + i * .45) for i, v in enumerate(fc)]
    line_chart(s, 312, 384, fw - 48, 230, act, fc, band, WEEKS)
    if not prototype:
        # AI insight card
        x = 1276
        s.card(x, 298, 300, 368, fill=t['ink'])
        s.icon(x + 24, 322, 'spark', t['accent'], 18)
        s.text(x + 50, 336, 'Atlas insight', 14, 600, '#fff')
        for k, ln in enumerate(['Asia → Europe volume is', 'tracking 6% above forecast,', 'driven by two new', 'retail contracts.']):
            s.text(x + 24, 384 + k * 30, ln, 19, 500, '#fff', ls=-0.3)
        s.rect(x + 24, 516, 252, 1, 0, 'rgba(255,255,255,.14)')
        s.text(x + 24, 548, 'Confidence', 12, 500, '#b9b2a7')
        s.rect(x + 24, 560, 252, 6, 3, 'rgba(255,255,255,.12)')
        s.rect(x + 24, 560, 200, 6, 3, t['accent'])
        s.rect(x + 24, 590, 136, 40, 20, t['accent'])
        s.text(x + 92, 615, 'Show drivers', 13, 600, '#1c1a17', 'middle')
    # lanes table
    tw = (right - 288 - 20) * .62 if not prototype else right - 288
    s.card(288, 686, tw, 290)
    s.text(312, 722, 'Lane performance', 17, 600)
    s.text(288 + tw - 24, 722, 'View all lanes', 13, 600, t['accent'], 'end')
    cols = [(24, 'LANE', 'start'), (tw * .34, 'VOLUME', 'start'), (tw * .52, 'ON TIME', 'start'), (tw * .7, 'TREND', 'start')]
    rows = [[('bold', 'Asia → Europe'), '1.24M', ('chip', ('97.2%', t['accent2'])), ('spark', (series(10, 5, .2, .6, 21), t['accent2']))],
            [('bold', 'US domestic'), '3.81M', ('chip', ('95.8%', t['accent2'])), ('spark', (series(10, 5, .1, .6, 22), t['accent2']))],
            [('bold', 'Latin America'), '640K', ('chip', ('91.3%', t['accent'])), ('spark', (series(10, 5, -.1, .6, 23), t['accent']))],
            [('bold', 'Middle East'), '410K', ('chip', ('96.0%', t['accent2'])), ('spark', (series(10, 5, .15, .6, 24), t['accent2']))]]
    table(s, 288, 756, tw, cols, rows, 48)
    if not prototype:
        x = 288 + tw + 20
        w = right - x
        s.card(x, 686, w, 290)
        s.text(x + 24, 722, 'Cost mix', 17, 600)
        s.donut(x + 90, 836, 58, .62, t['accent'], 18)
        s.donut(x + 90, 836, 34, .38, t['accent2'], 10)
        s.text(x + 90, 842, '62%', 18, 700, anchor='middle')
        for k, (lab, val, c) in enumerate([('Linehaul', '$2.1B', t['accent']), ('Terminals', '$1.3B', t['accent2']), ('Fuel', '$0.8B', t['soft'])]):
            yy = 790 + k * 40
            s.dot(x + 184, yy - 5, c, 5)
            s.text(x + 196, yy, lab, 13, 500, t['mute'])
            s.text(x + w - 24, yy, val, 14, 600, anchor='end')
    if prototype:
        atlas_ask_panel(s, 1180)
    return s


def atlas_ask_panel(s, x):
    t = s.t
    s.rect(x, 0, W - x, H, 0, t['panel'])
    s.line(x, 0, x, H, t['line'])
    s.icon(x + 28, 38, 'spark', t['accent'], 20)
    s.text(x + 58, 54, 'Ask Atlas', 18, 600)
    s.text(W - 28, 54, '×', 22, 400, t['mute'], 'end')
    s.rect(x + 28 + 70, 92, W - x - 56 - 70, 64, 18, t['ink'])
    s.text(x + 118, 120, 'Why did cost per shipment', 14, 500, '#fff')
    s.text(x + 118, 141, 'rise last month?', 14, 500, '#fff')
    s.card(x + 28, 178, W - x - 56, 360)
    s.text(x + 50, 212, 'Up $0.98 (+2.4%), mostly fuel.', 15, 600)
    s.text(x + 50, 236, 'Three drivers explain 91% of it:', 13, 400, t['mute'])
    vals = [(40.82, 'Start', True), (0.62, 'Fuel', False), (0.24, 'Port fees', False), (0.12, 'Overtime', False), (41.80, 'Now', True)]
    bx, by, bw, bh = x + 50, 262, W - x - 100, 210
    lo, hi = 40.5, 42.0
    Y = lambda v: by + bh - (v - lo) / (hi - lo) * bh
    run = 40.82
    for i, (v, lab, total) in enumerate(vals):
        cx = bx + i * bw / 5 + 8
        if total:
            s.rect(cx, Y(v), bw / 5 - 16, by + bh - Y(v), 6, t['ink'])
        else:
            s.rect(cx, Y(run + v), bw / 5 - 16, Y(run) - Y(run + v), 6, t['accent'])
            run += v
        s.text(cx + (bw / 5 - 16) / 2, by + bh + 22, lab, 11, 500, t['mute'], 'middle')
    s.text(x + 50, 520, 'Sources: TMS, fuel index, port invoices', 11, 500, t['soft'])
    for k, q in enumerate(['Compare with last year', 'Which lanes moved most?']):
        s.chip(x + 28, 562 + k * 44, q, size=12)
    s.rect(x + 28, H - 92, W - x - 56, 56, 28, t['card'], t['line'])
    s.text(x + 54, H - 58, 'Ask about any number…', 14, 400, t['mute'])
    s.circle(W - 64, H - 64, 18, t['accent'])
    s.path(f'M{W - 70} {H - 64} H{W - 58} M{W - 63} {H - 69} L{W - 58} {H - 64} L{W - 63} {H - 59}', stroke='#1c1a17', sw=2)


def atlas_forecast():
    t = ATLAS
    s = shell(t, 1, 'Forecast explorer', 'Weekly volume against forecast · all regions')
    for i, lab in enumerate(['13 weeks', 'Quarter', 'Year']):
        s.chip(288 + i * 104, 124, lab, fill=t['ink'] if i == 0 else t['chip'], size=12) if i else None
    s.rect(288, 124, 92, 26, 13, t['ink'])
    s.text(334, 141, '13 weeks', 12, 600, '#fff', 'middle')
    s.chip(392, 124, 'Quarter', size=12)
    s.chip(484, 124, 'Year', size=12)
    s.card(288, 170, 1288, 470)
    s.text(316, 210, 'TEU, thousands', 13, 500, t['mute'])
    s.text(316, 250, '68.4K', 36, 600, ls=-1)
    s.delta(436, 230, '+6.1% vs forecast', True)
    act = series(9, 52, 1.2, 2.6, 31)
    fc = series(13, 52, 1.0, 0.5, 32)
    band = [(v - 3 - i * .5, v + 3 + i * .5) for i, v in enumerate(fc)]
    pts = line_chart(s, 316, 290, 1232, 290, act, fc, band, WEEKS)
    px, py = pts[-1]
    s.line(px, 290, px, 580, t['ink'], 1, '3 4', .5)
    s.rect(px + 14, py - 64, 170, 58, 12, t['ink'])
    s.text(px + 28, py - 40, 'Week 9 · actual', 11, 500, '#b9b2a7')
    s.text(px + 28, py - 18, '68.4K TEU', 16, 700, '#fff')
    # regional variance
    s.card(288, 660, 760, 316)
    s.text(316, 698, 'Variance by region', 17, 600)
    regs = [('Asia → Europe', 6.1), ('Transpacific', 3.4), ('US domestic', 1.2), ('Latin America', -2.8), ('Middle East', 0.6), ('Intra-Asia', -1.4)]
    for k, (name, v) in enumerate(regs):
        yy = 728 + k * 38
        s.text(316, yy + 18, name, 13, 500)
        mid = 690
        s.line(mid, yy + 4, mid, yy + 28, t['line'])
        w = abs(v) / 7 * 300
        c = t['accent2'] if v > 0 else t['bad']
        s.rect(mid if v > 0 else mid - w, yy + 8, w, 16, 8, c)
        s.text(mid + (w + 10 if v > 0 else -w - 10), yy + 21, f'{v:+.1f}%', 12, 600, c, 'start' if v > 0 else 'end')
    s.card(1068, 660, 508, 316, fill=t['tint'])
    s.icon(1092, 686, 'spark', t['accent'], 18)
    s.text(1118, 700, 'What changed', 15, 600)
    for k, ln in enumerate(['Two retail contracts started in W6,', 'adding ~3.2K TEU a week on', 'Asia → Europe. Latin America is', 'below plan on port congestion.']):
        s.text(1092, 744 + k * 28, ln, 15, 400)
    s.rect(1092, 880, 160, 40, 20, t['ink'])
    s.text(1172, 905, 'Open the lane', 13, 600, '#fff', 'middle')
    return s


def atlas_lane():
    t = ATLAS
    s = shell(t, 2, 'Asia → Europe', 'Lane AEU-101 · Shanghai to Rotterdam · ocean + rail')
    s.card(288, 128, 820, 470)
    # dotted map: continents as soft ellipses on a dot grid
    MX, MY, MW, MH = 312, 156, 772, 380
    LAND = [(.47, .28, .055, .09), (.51, .6, .075, .17), (.68, .3, .19, .14), (.64, .5, .035, .07), (.77, .52, .04, .05),
            (.2, .28, .13, .13), (.25, .46, .04, .05), (.3, .7, .055, .15), (.86, .76, .06, .05), (.4, .12, .03, .04)]
    rng(41)
    for gx in range(0, 74):
        for gy in range(0, 37):
            u, v = gx / 74, gy / 37
            if any(((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1 for cx, cy, rx, ry in LAND) and random.random() > 0.08:
                s.circle(MX + u * MW, MY + v * MH, 2.1, t['soft'], op=.6)
    P = lambda u, v: (MX + u * MW, MY + v * MH)
    a, b = P(.8, .37), P(.468, .25)          # Shanghai, Rotterdam
    s.path(f'M{a[0]:.0f} {a[1]:.0f} C{P(.74, .62)[0]:.0f} {P(.74, .62)[1]:.0f} {P(.55, .6)[0]:.0f} {P(.55, .6)[1]:.0f} {b[0]:.0f} {b[1]:.0f}', stroke=t['accent'], sw=3.2)
    s.path(f'M{a[0]:.0f} {a[1]:.0f} C{P(.7, .12)[0]:.0f} {P(.7, .12)[1]:.0f} {P(.55, .1)[0]:.0f} {P(.55, .1)[1]:.0f} {b[0]:.0f} {b[1]:.0f}', stroke=t['accent2'], sw=2.4, extra='stroke-dasharray="7 7"')
    for (px, py), lab in [(a, 'Shanghai'), (b, 'Rotterdam')]:
        s.circle(px, py, 12, t['accent'], op=.25)
        s.circle(px, py, 6, t['accent'])
        s.rect(px - 46, py - 46, 92, 28, 14, t['ink'])
        s.text(px, py - 27, lab, 12, 600, '#fff', 'middle')
    ship = P(.66, .57)
    s.circle(ship[0], ship[1], 8, t['card'], t['ink'], 3)
    s.chip(316, 548, 'Ocean', t['accent'], size=12)
    s.chip(406, 548, 'Rail (alt.)', t['accent2'], size=12)
    # stats column
    for k, (lab, val, dl, good) in enumerate([('On-time rate', '97.2%', '+0.8 pts', True), ('Transit time', '31.4 d', '−1.2 d', True), ('Cost per TEU', '$1,840', '+3.1%', False)]):
        kpi(s, 1128, 128 + k * 160, 448, 150, lab, val, dl, good, series(12, 30, .4 if good else .2, 1.5, 50 + k))
    # shipments to watch
    s.card(288, 618, 1288, 358)
    s.text(312, 656, 'Shipments to watch', 17, 600)
    s.chip(1440, 638, '3 at risk', t['bad'], size=12)
    cols = [(24, 'SHIPMENT', 'start'), (250, 'CARRIER', 'start'), (480, 'ETA', 'start'), (680, 'STATUS', 'start'), (900, 'PROGRESS', 'start'), (1150, 'VALUE', 'start')]
    rows = [[('bold', 'SHP-48213'), 'Ocean · MV Aurora', '12 Dec', ('chip', ('Delayed 2d', t['bad'])), ('bar', (.62, t['accent'])), '$2.4M'],
            [('bold', 'SHP-48177'), 'Ocean · MV Selene', '14 Dec', ('chip', ('On track', t['accent2'])), ('bar', (.48, t['accent2'])), '$1.9M'],
            [('bold', 'SHP-48102'), 'Rail · Silk Line 4', '9 Dec', ('chip', ('Customs hold', t['accent'])), ('bar', (.81, t['accent'])), '$3.1M'],
            [('bold', 'SHP-48090'), 'Ocean · MV Orion', '18 Dec', ('chip', ('On track', t['accent2'])), ('bar', (.3, t['accent2'])), '$1.2M']]
    table(s, 288, 692, 1288, cols, rows, 62)
    return s


def atlas_workforce():
    t = ATLAS
    s = shell(t, 3, 'Workforce', 'Overtime by hub and week · productivity per FTE')
    for i, (lab, val, dl, good) in enumerate([('Headcount', '18,420', '+2.1%', True), ('Overtime hours', '6.8%', '+1.4 pts', False), ('Shipments per FTE', '212', '+5.6%', True)]):
        kpi(s, 288 + i * 436, 128, 416, 150, lab, val, dl, good, series(12, 30, .4, 1.5, 60 + i))
    s.card(288, 298, 820, 678)
    s.text(312, 336, 'Overtime heatmap', 17, 600)
    s.text(312, 358, '% of hours, by hub and week', 12, 400, t['mute'])
    hubs = ['Rotterdam', 'Singapore', 'Memphis', 'Dubai', 'Shanghai', 'Santos', 'Hamburg', 'Busan']
    rng(70)
    cell = 52
    for r, hub in enumerate(hubs):
        s.text(312, 418 + r * (cell + 8), hub, 13, 500)
        for c in range(10):
            v = max(0, min(1, random.gauss(0.35 + (0.3 if hub in ('Memphis', 'Santos') and c > 5 else 0), 0.2)))
            col = t['accent'] if v > .55 else t['accent2']
            op = .15 + v * .85
            s.rect(430 + c * (cell + 8), 390 + r * (cell + 8), cell, cell, 10, col, op=op)
    for c in range(10):
        s.text(430 + c * 60 + cell / 2, 890, f'W{c + 4}', 11, 500, t['mute'], 'middle')
    s.rect(430, 920, 220, 10, 5, t['accent2'], op=.5)
    s.rect(650, 920, 220, 10, 5, t['accent'], op=.8)
    s.text(430, 950, 'Low', 11, 500, t['mute'])
    s.text(870, 950, 'High', 11, 500, t['mute'], 'end')
    s.card(1128, 298, 448, 678)
    s.text(1152, 336, 'Productivity per FTE', 17, 600)
    vals = [212, 198, 236, 184, 221, 169, 205, 228]
    for k, (hub, v) in enumerate(zip(hubs, vals)):
        yy = 380 + k * 66
        s.text(1152, yy + 14, hub, 13, 500)
        s.text(1552, yy + 14, str(v), 14, 600, anchor='end')
        s.rect(1152, yy + 28, 400, 10, 5, t['line'])
        s.rect(1152, yy + 28, 400 * v / 240, 10, 5, t['accent'] if v < 190 else t['accent2'])
    return s


def atlas_ask():
    t = ATLAS
    s = shell(t, 4, 'Ask Atlas', 'Plain-language answers with their drivers and sources')
    s.rect(820, 128, 756, 64, 22, t['ink'])
    s.text(848, 168, 'Why did operating cost rise in November?', 17, 500, '#fff')
    s.avatar(1540, 160, 'PR', 16)
    s.card(288, 216, 1288, 600)
    s.icon(316, 244, 'spark', t['accent'], 20)
    s.text(346, 260, 'Operating cost rose $42M (+3.8%). Three drivers explain 91%.', 20, 600, ls=-0.3)
    s.text(316, 290, 'Fuel surcharges, new port fees in Rotterdam, and overtime at two hubs.', 15, 400, t['mute'])
    steps = [(1100, 'October', 'total'), (24, 'Fuel', 'up'), (11, 'Port fees', 'up'), (3, 'Overtime', 'up'), (-4, 'Network savings', 'down'), (1142, 'November', 'total')]
    bx, by, bw, bh = 316, 330, 780, 380
    lo, hi = 1080, 1150
    Y = lambda v: by + bh - (v - lo) / (hi - lo) * bh
    run = 1100
    for g in range(5):
        s.line(bx, by + g * bh / 4, bx + bw, by + g * bh / 4, t['line'])
    for i, (v, lab, kind) in enumerate(steps):
        cx = bx + i * bw / 6 + 14
        cwid = bw / 6 - 28
        if kind == 'total':
            s.rect(cx, Y(v), cwid, by + bh - Y(v), 8, t['ink'])
            s.text(cx + cwid / 2, Y(v) - 10, f'${v}M', 13, 600, anchor='middle')
        else:
            top, bot = (run + v, run) if v > 0 else (run, run + v)
            s.rect(cx, Y(top), cwid, Y(bot) - Y(top), 8, t['accent'] if v > 0 else t['accent2'])
            s.text(cx + cwid / 2, Y(top) - 10, f'{v:+}M', 13, 600, t['accent'] if v > 0 else t['accent2'], 'middle')
            run += v
        s.text(cx + cwid / 2, by + bh + 24, lab, 12, 500, t['mute'], 'middle')
    x = 1130
    s.text(x, 352, 'Drivers', 14, 600)
    for k, (lab, pct, c) in enumerate([('Fuel surcharge', .57, t['accent']), ('Rotterdam port fees', .26, t['accent']), ('Hub overtime', .08, t['accent']), ('Network savings', -.1, t['accent2'])]):
        yy = 380 + k * 64
        s.text(x, yy + 14, lab, 13, 500)
        s.text(1548, yy + 14, f'{pct:+.0%}', 13, 600, c, 'end')
        s.rect(x, yy + 26, 418, 8, 4, t['line'])
        s.rect(x, yy + 26, 418 * abs(pct), 8, 4, c)
    s.text(x, 660, 'SOURCES', 11, 600, t['soft'], ls=1)
    for k, src in enumerate(['TMS cost ledger · Nov', 'Fuel index · Platts', 'Port invoices · RTM']):
        s.icon(x, 676 + k * 30, 'doc', t['mute'], 16)
        s.text(x + 26, 690 + k * 30, src, 13, 500, t['mute'])
    for k, q in enumerate(['Break down by lane', 'Compare with last November', 'What can we do about fuel?']):
        s.chip(288 + sum(len(qq) * 7 + 26 + 12 for qq in ['Break down by lane', 'Compare with last November', 'What can we do about fuel?'][:k]), 840, q, size=12)
    s.rect(288, 900, 1288, 64, 32, t['card'], t['line'])
    s.text(320, 939, 'Ask about any number…', 15, 400, t['mute'])
    s.circle(1540, 932, 22, t['accent'])
    s.path('M1532 932 H1548 M1542 925 L1548 932 L1542 939', stroke='#1c1a17', sw=2.2)
    return s


def atlas_mobile():
    t = ATLAS
    s = Svg(t)
    w, h = 780, 1688
    s.rect(0, 0, w, h, 0, t['bg'])
    s.text(60, 80, '9:41', 30, 600)
    LOGO['atlas'](s, 60, 150, 52)
    s.avatar(690, 176, 'PR', 30)
    s.text(60, 300, 'Morning brief', 30, 500, t['mute'])
    s.text(60, 360, 'Three things moved', 52, 700, ls=-1.5)
    s.text(60, 420, 'overnight', 52, 700, t['accent'], ls=-1.5)
    items = [('Asia → Europe volume', '+6.1%', 'Two new retail contracts', True),
             ('Cost per shipment', '+2.4%', 'Fuel surcharge, Rotterdam fees', False),
             ('On-time delivery', '96.4%', 'Best week this quarter', True)]
    for k, (title, val, why, good) in enumerate(items):
        y = 500 + k * 300
        s.card(40, y, 700, 270, 36)
        s.dot(96, y + 66, t['accent2'] if good else t['bad'], 9)
        s.text(122, y + 76, title, 28, 600)
        s.text(80, y + 170, val, 72, 700, t['accent2'] if good else t['bad'], ls=-2)
        s.spark(420, y + 120, 260, 70, series(12, 30, .5 if good else .4, 2, 80 + k), t['accent2'] if good else t['bad'])
        s.text(80, y + 226, why, 24, 400, t['mute'])
    s.rect(40, 1460, 700, 110, 55, t['ink'])
    s.icon(90, 1500, 'spark', t['accent'], 30)
    s.text(140, 1526, 'Ask Atlas anything…', 28, 500, '#fff')
    return s.svg(w, h)


# ===================================================================================
# TORQUE
# ===================================================================================
def torque_overview(prototype=False):
    t = TORQUE
    s = shell(t, 0, 'Q3 at a glance', 'Group performance · week 9 of 13 · all segments')
    right = 1576 if not prototype else 1160
    cw = (right - 288 - 3 * 20) / 4
    kp = [('Net sales', '$11.7B', '+4.6% vs fcst', True), ('Operating margin', '9.8%', '+0.6 pts', True),
          ('Units delivered', '412K', '−1.8%', False), ('Free cash flow', '$1.3B', '+12%', True)]
    for i, (lab, val, dl, good) in enumerate(kp):
        kpi(s, 288 + i * (cw + 20), 128, cw, 150, lab, val, dl, good, series(14, 50, .6 if good else -.3, 2.2, i + 90), t['accent'] if good else t['bad'])
    fw = right - 288 - (320 if not prototype else 0)
    s.card(288, 298, fw, 368)
    s.text(312, 334, 'Net sales vs forecast', 17, 600)
    s.text(312, 356, '$B, weekly · band shows forecast range', 12, 400, t['mute'])
    act = series(9, 0.82, 0.012, 0.02, 101)
    fc = series(13, 0.82, 0.011, 0.004, 102)
    band = [(v - .012 - i * .002, v + .012 + i * .002) for i, v in enumerate(fc)]
    line_chart(s, 312, 384, fw - 48, 230, act, fc, band, WEEKS, color=t['ink'], fcolor=t['accent'])
    if not prototype:
        x = 288 + fw + 20
        w = right - x
        s.card(x, 298, w, 368, fill=t['tint'])
        s.icon(x + 24, 322, 'spark', t['accent'], 18)
        s.text(x + 50, 336, 'What moved', 14, 600)
        for k, ln in enumerate(['Premium SUVs carried', 'the week: +$140M,', 'mostly in Europe.']):
            s.text(x + 24, 386 + k * 32, ln, 21, 600, ls=-0.4)
        s.text(x + 24, 500, 'Segment share of the gain', 12, 500, t['mute'])
        for k, (lab, v, c) in enumerate([('Premium SUV', .64, t['accent']), ('Commercial', .22, t['accent2']), ('Compact', .14, t['soft'])]):
            yy = 524 + k * 36
            s.text(x + 24, yy + 12, lab, 12, 500)
            s.rect(x + 130, yy + 4, w - 154, 8, 4, t['line'])
            s.rect(x + 130, yy + 4, (w - 154) * v, 8, 4, c)
    tw = (right - 288 - 20) * .56 if not prototype else right - 288
    s.card(288, 686, tw, 290)
    s.text(312, 722, 'Segments', 17, 600)
    cols = [(24, 'SEGMENT', 'start'), (tw * .36, 'SALES', 'start'), (tw * .54, 'VS FCST', 'start'), (tw * .74, 'TREND', 'start')]
    rows = [[('bold', 'Premium SUV'), '$4.9B', ('chip', ('+7.2%', t['accent'])), ('spark', (series(10, 5, .2, .5, 111), t['accent']))],
            [('bold', 'Commercial'), '$3.1B', ('chip', ('+3.4%', t['accent2'])), ('spark', (series(10, 5, .1, .5, 112), t['accent2']))],
            [('bold', 'Compact'), '$2.6B', ('chip', ('−1.9%', t['bad'])), ('spark', (series(10, 5, -.1, .5, 113), t['bad']))],
            [('bold', 'Services'), '$1.1B', ('chip', ('+5.0%', t['accent'])), ('spark', (series(10, 5, .15, .5, 114), t['accent']))]]
    table(s, 288, 756, tw, cols, rows, 48)
    if not prototype:
        x = 288 + tw + 20
        w = right - x
        s.card(x, 686, w, 290)
        s.text(x + 24, 722, 'Quarter tracker', 17, 600)
        s.donut(x + 110, 846, 70, 9 / 13, t['accent'], 16)
        s.text(x + 110, 842, '69%', 26, 700, anchor='middle')
        s.text(x + 110, 866, 'of Q3', 12, 500, t['mute'], 'middle')
        for k, (lab, val) in enumerate([('Weeks left', '4'), ('To forecast', '$3.6B'), ('Run-rate', '$15.2B')]):
            yy = 790 + k * 46
            s.text(x + 224, yy, lab, 12, 500, t['mute'])
            s.text(x + 224, yy + 22, val, 18, 700)
    if prototype:
        torque_ask_panel(s, 1180)
    return s


def torque_ask_panel(s, x):
    t = s.t
    s.rect(x, 0, W - x, H, 0, t['panel'])
    s.line(x, 0, x, H, t['line'])
    s.icon(x + 28, 38, 'spark', t['accent'], 20)
    s.text(x + 58, 54, 'Ask Torque', 18, 600)
    s.text(W - 28, 54, '×', 22, 400, t['mute'], 'end')
    s.rect(x + 98, 92, W - x - 126, 64, 18, t['accent'])
    s.text(x + 118, 120, 'Why is Compact income', 14, 600, '#1a0d06')
    s.text(x + 118, 141, 'below forecast?', 14, 600, '#1a0d06')
    s.card(x + 28, 178, W - x - 56, 380)
    s.text(x + 50, 212, '−$58M vs forecast.', 16, 700)
    s.text(x + 50, 236, 'Mix and incentives, not volume:', 13, 400, t['mute'])
    steps = [(310, 'Fcst', 'total'), (-34, 'Mix', 'd'), (-21, 'Incent.', 'd'), (-9, 'FX', 'd'), (6, 'Volume', 'u'), (252, 'Actual', 'total')]
    bx, by, bw, bh = x + 46, 262, W - x - 92, 220
    lo, hi = 230, 320
    Y = lambda v: by + bh - (v - lo) / (hi - lo) * bh
    run = 310
    for i, (v, lab, kind) in enumerate(steps):
        cx = bx + i * bw / 6 + 5
        cwid = bw / 6 - 10
        if kind == 'total':
            s.rect(cx, Y(v), cwid, by + bh - Y(v), 5, t['ink'] if lab == 'Fcst' else t['accent2'])
        else:
            top, bot = (run + v, run) if v > 0 else (run, run + v)
            s.rect(cx, Y(top), cwid, Y(bot) - Y(top), 5, t['bad'] if v < 0 else t['accent'])
            run += v
        s.text(cx + cwid / 2, by + bh + 22, lab, 10, 500, t['mute'], 'middle')
    s.text(x + 50, 540, 'Sources: ERP margin cube, dealer incentives', 11, 500, t['soft'])
    for k, q in enumerate(['Show by region', 'What if incentives end?']):
        s.chip(x + 28, 584 + k * 44, q, size=12)
    s.rect(x + 28, H - 92, W - x - 56, 56, 28, t['card'], t['line'])
    s.text(x + 54, H - 58, 'Ask why anything moved…', 14, 400, t['mute'])
    s.circle(W - 64, H - 64, 18, t['accent'])
    s.path(f'M{W - 70} {H - 64} H{W - 58} M{W - 63} {H - 69} L{W - 58} {H - 64} L{W - 63} {H - 59}', stroke='#1a0d06', sw=2)


def torque_sales():
    t = TORQUE
    s = shell(t, 1, 'Sales vs forecast', 'Weekly net sales · every segment · Q3')
    s.card(288, 128, 1288, 500)
    s.text(316, 168, 'Net sales, $B', 13, 500, t['mute'])
    s.text(316, 210, '$7.42B', 38, 700, ls=-1)
    s.delta(460, 190, '+4.6% vs forecast', True)
    s.chip(1300, 150, 'Actual', t['ink'], size=11)
    s.chip(1386, 150, 'Forecast', t['accent'], size=11)
    act = series(9, 0.78, 0.014, 0.022, 121)
    fc = series(13, 0.78, 0.012, 0.004, 122)
    band = [(v - .012 - i * .002, v + .012 + i * .002) for i, v in enumerate(fc)]
    line_chart(s, 316, 250, 1232, 320, act, fc, band, WEEKS, color=t['ink'], fcolor=t['accent'])
    segs = [('Premium SUV', '$3.12B', '+7.2%', True), ('Commercial', '$1.98B', '+3.4%', True), ('Compact', '$1.61B', '−1.9%', False), ('Services', '$0.71B', '+5.0%', True)]
    cw = (1288 - 60) / 4
    for i, (lab, val, dl, good) in enumerate(segs):
        kpi(s, 288 + i * (cw + 20), 648, cw, 150, lab, val, dl, good, series(12, 30, .5 if good else -.3, 1.5, 130 + i), t['accent'] if good else t['bad'])
    s.card(288, 818, 1288, 158, fill=t['tint'])
    s.icon(316, 846, 'spark', t['accent'], 18)
    s.text(344, 860, 'This week', 14, 600)
    s.text(316, 904, 'Premium SUV beat forecast for the fifth week running; Compact is soft in North America,', 17, 500)
    s.text(316, 934, 'where incentives ended in week 7.', 17, 500)
    s.rect(1390, 884, 160, 40, 20, t['accent'])
    s.text(1470, 909, 'Ask why', 13, 700, '#1a0d06', 'middle')
    return s


def torque_demand():
    t = TORQUE
    s = shell(t, 2, 'Demand', 'Orders against forecast by region · order book')
    regs = [('Europe', '148K', '+5.2%', True, .82), ('North America', '121K', '−2.4%', False, .64), ('China', '96K', '+1.1%', True, .71),
            ('India', '44K', '+12.8%', True, .9), ('Latin America', '31K', '−4.0%', False, .48), ('Middle East', '22K', '+3.3%', True, .66)]
    cw = (1288 - 40) / 3
    for i, (lab, val, dl, good, fill) in enumerate(regs):
        x = 288 + (i % 3) * (cw + 20)
        y = 128 + (i // 3) * 220
        s.card(x, y, cw, 200)
        s.text(x + 24, y + 38, lab, 15, 600)
        s.text(x + 24, y + 92, val, 40, 700, ls=-1)
        s.text(x + 24 + len(val) * 23, y + 92, 'orders', 13, 500, t['mute'])
        s.delta(x + 24, y + 112, dl, good)
        s.text(x + 24, y + 166, 'vs forecast', 11, 500, t['mute'])
        s.rect(x + 110, y + 160, cw - 134, 8, 4, t['line'])
        s.rect(x + 110, y + 160, (cw - 134) * fill, 8, 4, t['accent'] if good else t['bad'])
        s.spark(x + cw - 170, y + 30, 140, 60, series(12, 30, .5 if good else -.4, 2, 140 + i), t['accent'] if good else t['bad'], sw=2)
    s.card(288, 568, 1288, 408)
    s.text(312, 606, 'Order book', 17, 600)
    s.text(312, 628, 'Units, next 12 weeks', 12, 400, t['mute'])
    rng(150)
    vals = [random.uniform(28, 46) for _ in range(12)]
    s.bars(312, 660, 1240, 250, vals, [t['accent'] if i < 4 else t['accent2'] for i in range(12)], labels=[f'W{i + 10}' for i in range(12)])
    s.chip(1300, 590, 'Confirmed', t['accent'], size=11)
    s.chip(1410, 590, 'Pipeline', t['accent2'], size=11)
    return s


def torque_sustain():
    t = TORQUE
    s = shell(t, 3, 'Sustainability', 'Progress against 2030 targets · energy mix')
    s.card(288, 128, 620, 460)
    s.text(312, 166, 'CO₂ intensity target', 17, 600)
    s.donut(598, 380, 140, .68, t['accent'], 26)
    s.text(598, 376, '68%', 54, 700, anchor='middle', ls=-1.5)
    s.text(598, 410, 'of the way to 2030', 14, 500, t['mute'], 'middle')
    s.text(312, 560, '−32% vs 2019 baseline · target −47%', 13, 500, t['mute'])
    s.card(928, 128, 648, 460)
    s.text(952, 166, 'Targets', 17, 600)
    tg = [('Renewable electricity', .78, '78% of 100%'), ('Water per vehicle', .61, '3.1 of 2.4 m³'), ('Recycled materials', .44, '22% of 50%'), ('Supplier audits', .9, '90% of 100%'), ('Zero-waste plants', .55, '11 of 20')]
    for k, (lab, v, note) in enumerate(tg):
        yy = 200 + k * 72
        s.text(952, yy + 16, lab, 14, 600)
        s.text(1552, yy + 16, note, 12, 500, t['mute'], 'end')
        s.rect(952, yy + 30, 600, 10, 5, t['line'])
        s.rect(952, yy + 30, 600 * v, 10, 5, t['accent'] if v < .6 else t['accent2'])
    s.card(288, 608, 1288, 368)
    s.text(312, 646, 'Energy mix by plant', 17, 600)
    plants = ['Leipzig', 'Pune', 'Querétaro', 'Shenyang', 'Györ', 'Chennai', 'Spartanburg']
    rng(160)
    for k, p in enumerate(plants):
        x = 312 + k * 178
        ren = random.uniform(.45, .9)
        s.rect(x, 690, 120, 220, 10, t['line'])
        s.rect(x, 690 + 220 * (1 - ren), 120, 220 * ren, 10, t['accent2'])
        s.text(x + 60, 690 + 220 * (1 - ren) - 10, f'{ren:.0%}', 13, 700, anchor='middle')
        s.text(x + 60, 940, p, 12, 500, t['mute'], 'middle')
    s.chip(1330, 630, 'Renewable', t['accent2'], size=11)
    s.chip(1444, 630, 'Grid', t['soft'], size=11)
    return s


def torque_briefing():
    t = TORQUE
    s = shell(t, 4, 'Monday briefing', 'Your quarter in 60 seconds · week 9')
    cards = [('WIN', 'Premium SUV +7.2%', 'Fifth straight week above forecast, led by Europe.', t['accent2']),
             ('WATCH', 'Compact −1.9%', 'North America soft since incentives ended in week 7.', t['accent']),
             ('DECIDE', 'Extend NA incentives?', 'Model shows +$22M margin for a 4-week extension.', t['bad'])]
    cw = (1288 - 40) / 3
    for i, (tag, title, body, c) in enumerate(cards):
        x = 288 + i * (cw + 20)
        s.card(x, 128, cw, 330)
        s.rect(x + 24, 152, len(tag) * 10 + 26, 28, 14, c, op=.18)
        s.text(x + 37, 171, tag, 12, 700, c, ls=1)
        s.text(x + 24, 236, title, 26, 700, ls=-0.6)
        lines = []
        cur = ''
        for wd in body.split():
            if len(cur) + len(wd) > 34:
                lines.append(cur)
                cur = wd
            else:
                cur = (cur + ' ' + wd).strip()
        lines.append(cur)
        for k, ln in enumerate(lines):
            s.text(x + 24, 280 + k * 26, ln, 15, 400, t['mute'])
        s.spark(x + 24, 360, cw - 48, 56, series(12, 30, .5 if i != 1 else -.4, 2, 170 + i), c)
    s.card(288, 478, 820, 498)
    s.text(312, 516, 'This week’s reviews', 17, 600)
    cols = [(24, 'REVIEW', 'start'), (330, 'OWNER', 'start'), (520, 'WHEN', 'start'), (650, 'STATUS', 'start')]
    rows = [[('bold', 'Q3 pricing committee'), 'A. Mehta', 'Mon 10:00', ('chip', ('Ready', t['accent2']))],
            [('bold', 'NA incentive decision'), 'J. Ortiz', 'Tue 14:00', ('chip', ('Needs input', t['accent']))],
            [('bold', 'Battery supply update'), 'L. Wang', 'Wed 09:30', ('chip', ('Ready', t['accent2']))],
            [('bold', 'Plant energy review'), 'K. Novak', 'Thu 11:00', ('chip', ('Draft', t['soft']))],
            [('bold', 'Board pre-read'), 'P. Rao', 'Fri 16:00', ('chip', ('Draft', t['soft']))]]
    table(s, 288, 552, 820, cols, rows, 76)
    s.card(1128, 478, 448, 498, fill=t['tint2'])
    s.icon(1152, 504, 'spark', t['accent'], 18)
    s.text(1178, 518, 'Ask Torque', 15, 600)
    s.rect(1152, 548, 400, 56, 16, t['accent'])
    s.text(1172, 582, 'What drives the Compact gap?', 15, 600, '#1a0d06')
    for k, ln in enumerate(['Mix shifted to base trims (−$34M)', 'and incentives ended (−$21M).', 'Volume is on plan.']):
        s.text(1152, 650 + k * 30, ln, 16, 500)
    s.rect(1152, 900, 400, 52, 26, t['card'], t['line'])
    s.text(1176, 932, 'Ask a follow-up…', 14, 400, t['mute'])
    return s


def torque_mobile():
    t = TORQUE
    s = Svg(t)
    w, h = 780, 1688
    s.rect(0, 0, w, h, 0, t['bg'])
    s.text(60, 80, '9:41', 30, 600)
    LOGO['torque'](s, 60, 150, 52)
    s.avatar(690, 176, 'PR', 30)
    s.text(60, 300, 'Quarter tracker · week 9', 28, 500, t['mute'])
    s.donut(390, 560, 200, 9 / 13, t['accent'], 36)
    s.text(390, 560, '$11.7B', 72, 700, anchor='middle', ls=-2)
    s.text(390, 610, '69% of Q3 forecast', 26, 500, t['mute'], 'middle')
    for k, (lab, val, dl, good) in enumerate([('Net sales', '$11.7B', '+4.6%', True), ('Margin', '9.8%', '+0.6 pts', True), ('Units', '412K', '−1.8%', False)]):
        y = 840 + k * 190
        s.card(40, y, 700, 170, 32)
        s.text(80, y + 62, lab, 26, 500, t['mute'])
        s.text(80, y + 132, val, 56, 700, ls=-1.5)
        s.spark(430, y + 50, 250, 80, series(12, 30, .5 if good else -.4, 2, 180 + k), t['accent'] if good else t['bad'])
    s.rect(40, 1460, 700, 110, 55, t['accent'])
    s.icon(90, 1500, 'spark', '#1a0d06', 30)
    s.text(140, 1526, 'Ask why anything moved…', 28, 600, '#1a0d06')
    return s.svg(w, h)


# ===================================================================================
# Mock-ups: laptops around a screen
# ===================================================================================
def screen_group(screen_svg, x, y, w):
    """Places a full 1600×1000 screen SVG (string) inside a nested <svg> at x, y, width w."""
    inner = screen_svg[screen_svg.index('>') + 1: screen_svg.rindex('</svg>')]
    h = w * H / W
    return f'<svg x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" viewBox="0 0 {W} {H}">{inner}</svg>'


def laptop(screen_svg, x, y, w, glow=None):
    """A laptop: dark bezel, the screen, a thin base. Returns SVG markup."""
    sh = w * H / W
    bez = w * 0.022
    out = []
    if glow:
        out.append(f'<ellipse cx="{x + w / 2:.1f}" cy="{y + sh * .55:.1f}" rx="{w * .62:.1f}" ry="{sh * .62:.1f}" fill="{glow}" filter="url(#blur)"/>')
    out.append(f'<rect x="{x - bez:.1f}" y="{y - bez:.1f}" width="{w + 2 * bez:.1f}" height="{sh + 2 * bez:.1f}" rx="{bez * 1.4:.1f}" fill="#16161a" stroke="#2c2c33" stroke-width="2"/>')
    out.append(f'<circle cx="{x + w / 2:.1f}" cy="{y - bez / 2:.1f}" r="{bez * .16:.1f}" fill="#33333b"/>')
    out.append(f'<clipPath id="c{int(x)}{int(y)}"><rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{sh:.1f}" rx="{bez * .4:.1f}"/></clipPath>')
    out.append(f'<g clip-path="url(#c{int(x)}{int(y)})">{screen_group(screen_svg, x, y, w)}</g>')
    by = y + sh + bez
    out.append(f'<path d="M{x - w * .1:.1f} {by:.1f} H{x + w * 1.1:.1f} L{x + w * 1.06:.1f} {by + w * .028:.1f} Q{x + w / 2:.1f} {by + w * .04:.1f} {x - w * .06:.1f} {by + w * .028:.1f} Z" fill="#2a2a31"/>')
    out.append(f'<rect x="{x + w * .42:.1f}" y="{by:.1f}" width="{w * .16:.1f}" height="{w * .008:.1f}" rx="{w * .004:.1f}" fill="#18181c"/>')
    return ''.join(out)


def mock(content, w, h, bg):
    defs = '<defs><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter></defs>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{defs}<rect width="{w}" height="{h}" fill="{bg}"/>{content}</svg>'


def write(name, svg):
    (OUT / name).write_text(svg, encoding='utf-8')
    print('wrote', name, f'{len(svg) // 1024} KB')


def build(prefix, t, overview, screens, prototype, mobile):
    ov = overview().svg()
    glow = t['glow']
    write(f'{prefix}-screen.svg', ov)
    # home tile: one laptop, centred, on deep space
    write(f'{prefix}-tile.svg', mock(laptop(ov, 260, 150, 1080, glow), 1600, 1000, '#0b0b0f'))
    # case-study hero: a larger laptop
    write(f'{prefix}-hero.svg', mock(laptop(ov, 190, 120, 1220, glow), 1600, 1000, '#0b0b0d'))
    # gallery: three laptops side by side
    keys = list(screens)
    g = ''.join(laptop(screens[keys[i]], 70 + i * 830, 330, 760, glow) for i in range(3)) if len(keys) >= 3 else ''
    write(f'{prefix}-gallery.svg', mock(g, 2560, 1000, '#0b0b0d'))
    write(f'{prefix}-prototype.svg', mock(laptop(prototype, 190, 120, 1220, glow), 1600, 1000, '#0b0b0d' if not t['dark'] else '#0e0b1c'))
    for key, svg in screens.items():
        write(f'{prefix}-{key}.svg', svg)
    write(f'{prefix}-mobile.svg', mobile())


if __name__ == '__main__':
    build('atlas', ATLAS, atlas_overview,
          {'forecast': atlas_forecast().svg(), 'lane': atlas_lane().svg(), 'ask': atlas_ask().svg(), 'workforce': atlas_workforce().svg()},
          atlas_overview(prototype=True).svg(), atlas_mobile)
    build('torque', TORQUE, torque_overview,
          {'sales': torque_sales().svg(), 'demand': torque_demand().svg(), 'briefing': torque_briefing().svg(), 'sustain': torque_sustain().svg()},
          torque_overview(prototype=True).svg(), torque_mobile)
