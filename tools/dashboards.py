"""Generates the Atlas, Torque and 360° Value Navigator product screens (demo data) as SVG.

Run from the repo root:  python3 tools/dashboards.py
Writes assets/projects/{atlas,torque,value}-*.svg: each feature screen, the phone
screen, and the laptop mock-ups used for the home tile, the case-study hero,
the gallery and the in-context prototype.

Both products are drawn from one small UI kit with their own theme:
Atlas is clean white with a confident orange and dot-matrix sparklines;
Torque is airy white cards in a soft sage green, paired bars and smooth lines;
Value Navigator has no sidebar: a pill nav, a thin oversized headline, a
semicircle growth chart and ring cards, all in electric blue on cool grey. Text uses system fonts, since SVGs shown
as images can't load web fonts.
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'projects'
FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"
W, H = 1600, 1000

ATLAS = dict(
    name='atlas', bg='#f4f4f5', panel='#fafafa', card='#ffffff', ink='#1b1b1f', mute='#85858c',
    soft='#b8b8bf', line='#ececef', accent='#ff6a1a', accent2='#1fa855', bad='#e5383b',
    tint='#fff1e8', tint2='#e5f6ec', glow='rgba(255,106,26,.2)', shadow='#20202a', shadow_op=0.06,
    chip='#f2f2f4', dark=False, stage='#d0673f', dots=['#9b3cf0', '#ff6a1a', '#2d5bff', '#1fa855'],
)
TORQUE = dict(
    name='torque', bg='#f5f8f6', panel='#ffffff', card='#ffffff', ink='#14201b', mute='#7d8a84',
    soft='#bac6c0', line='#e7eeea', accent='#3fae7d', accent2='#9fdcbf', bad='#e5574d',
    tint='#eaf6f0', tint2='#f0f7f3', glow='rgba(63,174,125,.22)', shadow='#14201b', shadow_op=0.05,
    chip='#eef3f0', dark=False, stage='#3fae7d',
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

    def dotbars(self, x, y, w, h, vals, color, r=2.1):
        """Merivo-style sparkline: each value a column of small dots."""
        n = len(vals)
        lo, hi = min(vals), max(vals)
        rows = int(h // (r * 3))
        for i, v in enumerate(vals):
            k = max(1, round((v - lo) / ((hi - lo) or 1) * (rows - 1)) + 1)
            cx = x + i * w / (n - 1)
            for j in range(rows):
                self.circle(cx, y + h - j * r * 3, r, color, op=1 if j < k else .14)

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

    def avatar(self, x, y, who, r=16, fill=None):
        """A small illustrated portrait (never initials): backdrop, shoulders, face and hair,
        varied by `who` so each person keeps the same look on every screen."""
        t = self.t
        k = sum(map(ord, who))
        skin = ['#f1c7a5', '#d9a07a', '#a8714f', '#7b4a32'][k % 4]
        hair = ['#2a1d16', '#5a3a22', '#141414', '#8a5a2b'][(k // 4) % 4]
        shirt = [t['accent'], '#3b4a6b', '#2f6f63', '#7a5cd6'][(k // 3) % 4]
        cid = f'av{int(x)}{int(y)}{int(r)}'
        self.add(f'<clipPath id="{cid}"><circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/></clipPath><g clip-path="url(#{cid})">')
        self.circle(x, y, r, fill or ('#dfe3ec' if not t['dark'] else '#2a2347'))
        self.path(f'M{x - r:.1f} {y + r * 1.1:.1f} C{x - r * .9:.1f} {y + r * .45:.1f} {x - r * .45:.1f} {y + r * .38:.1f} {x:.1f} {y + r * .38:.1f} '
                  f'C{x + r * .45:.1f} {y + r * .38:.1f} {x + r * .9:.1f} {y + r * .45:.1f} {x + r:.1f} {y + r * 1.1:.1f} Z', shirt)
        self.rect(x - r * .14, y + r * .1, r * .28, r * .34, r * .1, skin)
        self.circle(x, y - r * .14, r * .38, skin)
        if k % 2:
            self.path(f'M{x - r * .4:.1f} {y - r * .12:.1f} C{x - r * .44:.1f} {y - r * .7:.1f} {x + r * .44:.1f} {y - r * .7:.1f} {x + r * .4:.1f} {y - r * .12:.1f} '
                      f'C{x + r * .2:.1f} {y - r * .36:.1f} {x - r * .2:.1f} {y - r * .4:.1f} {x - r * .4:.1f} {y - r * .12:.1f} Z', hair)
        else:
            self.path(f'M{x - r * .42:.1f} {y + r * .2:.1f} C{x - r * .56:.1f} {y - r * .78:.1f} {x + r * .56:.1f} {y - r * .78:.1f} {x + r * .42:.1f} {y + r * .2:.1f} '
                      f'C{x + r * .36:.1f} {y - r * .2:.1f} {x - r * .36:.1f} {y - r * .2:.1f} {x - r * .42:.1f} {y + r * .2:.1f} Z', hair)
        self.add('</g>')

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
# the AI Atlas mark: a peaked A with a triangular counter on two arches (see tools/atlas_brand.py)
ATLAS_MARK = ('M340 72 L556 446 Q562 457 551 463 C520 432 482 402 440 402 C406 402 390 416 382 434 '
              'C373 453 359 465 340 465 C321 465 307 453 298 434 C290 416 274 402 240 402 '
              'C198 402 160 432 129 463 Q118 457 124 446 Z M340 243 L415 371 L265 371 Z')


def atlas_logo(s, x, y, size=30, word=True, color=None):
    """The A mark, then the name."""
    t = s.t
    c = color or t['ink']
    k = size / 410
    s.parts.append(f'<path transform="translate({x:.1f} {y:.1f}) scale({k:.4f}) translate(-110 -64)" d="{ATLAS_MARK}" fill="{c}" fill-rule="evenodd"/>')
    if word:
        s.text(x + size * 1.12 + 10, y + size * .78, 'AI Atlas', size * .74, 700, c, ls=-0.5)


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
    'torque': [('home', 'Quarter'), ('chart', 'Sales'), ('route', 'Demand'), ('leaf', 'Sustainability'), ('doc', 'Briefing'), ('spark', 'Ask Vector')],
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
    if t.get('banner'):
        # Velodrome: a ribbed green-glass banner behind the greeting
        d0, d1, d2 = t['banner']
        s.add(f'<defs><linearGradient id="{t["name"]}-ban" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="{d0}"/>'
              f'<stop offset=".55" stop-color="{d1}"/><stop offset="1" stop-color="{d2}"/></linearGradient>'
              f'<linearGradient id="{t["name"]}-rib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/>'
              f'<stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>'
              f'<pattern id="{t["name"]}-ribs" width="14" height="20" patternUnits="userSpaceOnUse"><rect width="14" height="20" fill="url(#{t["name"]}-rib)"/></pattern>'
              f'<clipPath id="{t["name"]}-banclip"><rect x="264" y="14" width="{W - 280}" height="100" rx="22"/></clipPath></defs>')
        s.add(f'<g clip-path="url(#{t["name"]}-banclip)"><rect x="264" y="14" width="{W - 280}" height="100" fill="url(#{t["name"]}-ban)"/>'
              f'<rect x="264" y="14" width="{W - 280}" height="100" fill="url(#{t["name"]}-ribs)"/></g>')
        s.text(288, 66, title, 30, 600, '#ffffff', ls=-0.6)
        s.text(288, 94, sub, 14, 400, 'rgba(255,255,255,.72)')
    else:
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
KPI_N = [0]


def kpi(s, x, y, w, h, label, value, delta, good=True, spark_vals=None, color=None):
    t = s.t
    s.card(x, y, w, h)
    if t.get('dots'):
        # Merivo: a tinted icon tile, the label, then a dot-matrix spark in the card's own colour
        c = t['dots'][KPI_N[0] % len(t['dots'])]
        KPI_N[0] += 1
        s.rect(x + 20, y + 18, 26, 26, 8, c, op=.12)
        s.circle(x + 33, y + 31, 4.5, 'none', c, 2)
        s.text(x + 56, y + 36, label, 13, 600, t['ink'])
        s.text(x + w - 22, y + 36, '↗', 14, 500, t['mute'], 'end')
        s.text(x + 22, y + 92, value, 34, 600, ls=-1)
        s.text(x + 22, y + h - 18, ('▲ ' if good else '▼ ') + delta, 12, 600, t['accent2'] if good else t['bad'])
        if spark_vals:
            s.dotbars(x + w * .56, y + 62, w * .36, h - 84, spark_vals[-12:], c)
        return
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


def dot_forecast(s, x, y, w, h, labels):
    """Merivo's revenue forecast: columns of dots, green above target, orange on track,
    yellow below; columns after today are grey, with a marker line at today."""
    t = s.t
    cols, rows = 46, 12
    gx, gy = w / (cols - 1), h / (rows - 1)
    rng(12)
    today = 24
    for c in range(cols):
        level = 7 + 3 * math.sin(c / 7) - c * .06 + random.uniform(-.6, .6)
        for r in range(rows):
            cx, cy = x + c * gx, y + h - r * gy
            if c > today:
                s.circle(cx, cy, 2.6, t['line'] if r < level + 1 else '#f6f6f7')
            elif r < level:
                col = '#f2c218' if r < 4 else (t['accent'] if r < 8 else t['accent2'])
                s.circle(cx, cy, 2.8, col)
    tx = x + today * gx + gx / 2
    s.line(tx, y - 18, tx, y + h + 6, t['ink'], 1.4)
    s.circle(tx, y - 18, 3.5, t['ink'])
    s.rect(tx + 16, y - 10, 172, 28, 14, t['chip'])
    s.text(tx + 30, y + 9, '+16% growth projected', 12, 600, t['ink'])
    for i, lab in enumerate(labels):
        s.text(x + i * w / (len(labels) - 1), y + h + 28, lab, 11, 500, t['mute'], 'middle')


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
    s.text(312, 334, 'Volume forecast', 17, 600)
    s.text(312, 356, 'TEU, thousands · each dot is 1K · grey is forecast', 12, 400, t['mute'])
    s.chip(288 + fw - 330, 318, 'Above plan', t['accent2'], size=11)
    s.chip(288 + fw - 220, 318, 'On track', t['accent'], size=11)
    s.chip(288 + fw - 124, 318, 'Below', '#f2c218', size=11)
    dot_forecast(s, 312, 392, fw - 48, 210, WEEKS)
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
    s = shell(t, 0, 'KPI dashboard', 'Group performance · week 9 of 13 · all segments')
    right = 1576 if not prototype else 1160
    cw = (right - 288 - 3 * 20) / 4
    kp = [('Net sales', '$11.7B', '4.6%', 'in the last week', True), ('Operating margin', '9.8%', '0.6 pts', 'this quarter', True),
          ('Units delivered', '412K', '1.8%', 'in the last week', False), ('Free cash flow', '$1.3B', '12%', 'this quarter', True)]
    for i, (lab, val, dl, when, good) in enumerate(kp):
        x = 288 + i * (cw + 20)
        s.card(x, 128, cw, 128, 16)
        s.text(x + 22, 162, lab, 14, 500, t['ink'])
        s.text(x + cw - 22, 160, '···', 14, 700, t['mute'], 'end')
        s.text(x + 22, 208, val, 32, 500, ls=-1)
        s.text(x + 22, 236, ('↑ ' if good else '↓ ') + dl, 13, 600, t['accent'] if good else t['bad'])
        s.text(x + 22 + len(dl) * 8 + 26, 236, when, 13, 400, t['mute'])
    # orders list (left) and paired monthly bars (right)
    lw = (right - 288 - 20) * .44
    s.card(288, 276, lw, 360, 16)
    s.text(312, 310, 'Largest orders', 16, 600)
    s.text(312, 330, 'Fleet and dealer orders this week', 12, 400, t['mute'])
    orders = [('Northwind Fleet · 420 SUVs', '$18.4M', 'Europe'), ('Harbor Logistics · 96 vans', '$6.1M', 'North America'),
              ('Metro Taxi Co · 210 compacts', '$5.2M', 'India'), ('Andes Rentals · 140 SUVs', '$4.8M', 'Latin America'),
              ('Gulf Mobility · 64 vans', '$3.9M', 'Middle East')]
    for k, (name, val, reg) in enumerate(orders):
        y = 356 + k * 54
        s.circle(328, y + 14, 15, t['tint'])
        s.path(f'M321 {y + 14} l5 5 l9 -10', stroke=t['accent'], sw=2)
        s.text(354, y + 12, name, 13, 600)
        s.text(354, y + 30, reg, 11, 400, t['mute'])
        s.text(288 + lw - 24, y + 12, val, 13, 700, anchor='end')
        if k < 4:
            s.line(312, y + 44, 288 + lw - 24, y + 44, t['line'])
    bx = 288 + lw + 20
    bw = right - bx
    s.card(bx, 276, bw, 360, 16)
    s.text(bx + 24, 310, 'Annual net sales', 16, 600)
    s.text(bx + bw - 24, 310, '···', 14, 700, t['mute'], 'end')
    months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    rng(201)
    prev = [random.uniform(.45, .8) for _ in months]
    cur = [min(1, v + random.uniform(.05, .22)) for v in prev]
    gx = (bw - 80) / 12
    for g in range(4):
        gy = 350 + g * 64
        s.line(bx + 50, gy, bx + bw - 24, gy, t['line'])
        s.text(bx + 40, gy + 4, f'{14 - g * 2}B', 10, 500, t['mute'], 'end')
    for i, m in enumerate(months):
        x = bx + 60 + i * gx
        for j, (v, c) in enumerate([(prev[i], '#dfe6e2'), (cur[i], t['accent'])]):
            hgt = v * 230
            s.rect(x + j * (gx * .32), 580 - hgt, gx * .28, hgt, 4, c)
        s.text(x + gx * .3, 604, m, 10, 500, t['mute'], 'middle')
    peak = 6
    px = bx + 60 + peak * gx + gx * .32 + gx * .14
    s.rect(px - 52, 580 - cur[peak] * 230 - 44, 104, 30, 8, t['ink'])
    s.text(px, 580 - cur[peak] * 230 - 24, '$12.6B', 13, 700, '#fff', 'middle')
    # smooth line (left), regions (middle), plant heat grid (right)
    y0 = 656
    w1 = (right - 288 - 40) * .46
    s.card(288, y0, w1, 320, 16)
    s.text(312, y0 + 34, 'Weekly orders', 16, 600)
    s.text(312, y0 + 54, 'Units, thousands · last 12 weeks', 12, 400, t['mute'])
    vals = [12, 18, 15, 11, 14, 22, 19, 16, 21, 26, 23, 17]
    lx, ly, lw2, lh = 330, y0 + 90, w1 - 70, 180
    X = lambda i: lx + i * lw2 / 11
    Y = lambda v: ly + lh - (v - 8) / 20 * lh
    d = f'M{X(0):.1f} {Y(vals[0]):.1f}'
    for i in range(1, 12):
        x0, x1 = X(i - 1), X(i)
        d += f' C{(x0 + x1) / 2:.1f} {Y(vals[i - 1]):.1f} {(x0 + x1) / 2:.1f} {Y(vals[i]):.1f} {x1:.1f} {Y(vals[i]):.1f}'
    gid = 'tqarea'
    s.add(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{t["accent"]}" stop-opacity=".22"/><stop offset="1" stop-color="{t["accent"]}" stop-opacity="0"/></linearGradient></defs>')
    s.path(d + f' L{X(11):.1f} {ly + lh} L{X(0):.1f} {ly + lh} Z', f'url(#{gid})')
    s.path(d, stroke=t['accent'], sw=3)
    s.rect(X(9) - 40, Y(26) - 40, 80, 28, 8, t['ink'])
    s.text(X(9), Y(26) - 21, '26.1K', 12, 700, '#fff', 'middle')
    s.circle(X(9), Y(26), 6, '#fff', t['accent'], 3)
    if not prototype:
        x2 = 288 + w1 + 20
        w2 = (right - 288 - 40) * .27
        s.card(x2, y0, w2, 320, 16)
        s.text(x2 + 22, y0 + 34, 'Demand by region', 16, 600)
        for k, (reg, n, v) in enumerate([('Europe', '148K', .82), ('North America', '121K', .64), ('China', '96K', .71), ('India', '44K', .9)]):
            yy = y0 + 84 + k * 56
            s.text(x2 + 22, yy, reg, 13, 600)
            s.text(x2 + 22 + len(reg) * 7.4 + 8, yy, n, 11, 400, t['mute'])
            s.text(x2 + w2 - 22, yy, f'{v:.0%}', 13, 600, anchor='end')
            s.rect(x2 + 22, yy + 12, w2 - 44, 12, 6, t['tint'])
            s.rect(x2 + 22, yy + 12, (w2 - 44) * v, 12, 6, t['accent'])
        x3 = x2 + w2 + 20
        w3 = right - x3
        s.card(x3, y0, w3, 320, 16)
        s.text(x3 + 22, y0 + 34, 'Plant output', 16, 600)
        s.text(x3 + 22, y0 + 54, '7 plants · last 10 weeks', 12, 400, t['mute'])
        rng(220)
        cell = (w3 - 44 - 9 * 5) / 10
        for r in range(7):
            for c in range(10):
                v = random.random()
                col = t['accent'] if v > .55 else t['accent2'] if v > .3 else '#eef3f0'
                s.rect(x3 + 22 + c * (cell + 5), y0 + 76 + r * (cell + 5), cell, cell, 4, col, op=.35 + v * .65 if v > .3 else 1)
    else:
        torque_ask_panel(s, 1180)
    return s


def torque_ask_panel(s, x):
    t = s.t
    s.rect(x, 0, W - x, H, 0, t['panel'])
    s.line(x, 0, x, H, t['line'])
    s.icon(x + 28, 38, 'spark', t['accent'], 20)
    s.text(x + 58, 54, 'Ask Vector', 18, 600)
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
    s.text(1178, 518, 'Ask Vector', 15, 600)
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
# 360° VALUE NAVIGATOR: pill nav, thin headline, semicircle chart, ring cards
# ===================================================================================
VALUE = dict(
    name='value', bg='#e8e9ee', panel='#f3f4f8', card='#ffffff', ink='#0d1133', mute='#7c8098',
    soft='#b4b7c8', line='#dfe1ea', accent='#2f5bff', accent2='#7f9bff', bad='#ff5a4e',
    tint='#e9eeff', tint2='#eef1ff', glow='rgba(47,91,255,.24)', shadow='#1a2160', shadow_op=0.08,
    chip='#dcdee7', dark=False, stage='#4a63d6',
)
VTABS = ['Overview', 'Attrition', 'Workforce', 'Reports']


def value_logo(s, x, y, size=30, word=False, color=None):
    """A ring cut by a 360° arrow around a dot."""
    t = s.t
    r = size / 2
    cx, cy = x + r, y + r
    s.circle(cx, cy, r, color or t['accent'])
    s.path(f'M{cx - r * .48:.1f} {cy + r * .1:.1f} A{r * .5:.1f} {r * .5:.1f} 0 1 1 {cx + r * .1:.1f} {cy + r * .48:.1f}', stroke='#fff', sw=size * .1)
    s.circle(cx, cy, size * .09, '#fff')
    if word:
        s.text(x + size + 10, y + size * .7, '360° Value Navigator', size * .52, 700, t['ink'], ls=-0.3)


LOGO['value'] = value_logo


def value_defs(s):
    s.add('<defs><linearGradient id="v-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6ec"/><stop offset="1" stop-color="#eff0f4"/></linearGradient>'
          '<linearGradient id="v-arc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f5bff" stop-opacity=".95"/><stop offset=".55" stop-color="#5b7dff" stop-opacity=".55"/><stop offset="1" stop-color="#9fb2ff" stop-opacity=".12"/></linearGradient>'
          '<linearGradient id="v-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f5bff"/><stop offset="1" stop-color="#0d1a7a"/></linearGradient>'
          '<linearGradient id="v-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5bff" stop-opacity=".32"/><stop offset="1" stop-color="#2f5bff" stop-opacity="0"/></linearGradient>'
          '<pattern id="v-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#e2e4ec"/><line x1="0" y1="0" x2="0" y2="9" stroke="#a9adc0" stroke-width="2"/></pattern></defs>')


def value_shell(active, l1, l2, pill, sub, rail=True):
    t = VALUE
    s = Svg(t)
    value_defs(s)
    s.rect(0, 0, W, H, 0, 'url(#v-bg)')
    value_logo(s, 40, 28, 40)
    s.avatar(98, 48, 'AN', 20, '#c9cff0')
    # pill tabs, centred
    s.rect(560, 26, 480, 44, 22, 'rgba(255,255,255,.45)')
    for i, lab in enumerate(VTABS):
        x = 568 + i * 118
        if i == active:
            s.rect(x, 30, 110, 36, 18, '#d3d6e0')
        s.text(x + 55, 53, lab, 14, 500, t['ink'], 'middle')
    # actions
    s.rect(1340, 26, 220, 44, 22, '#d9dbe4')
    s.text(1390, 53, 'Export', 14, 500, t['ink'], 'middle')
    s.rect(1440, 30, 116, 36, 18, '#ffffff')
    s.text(1498, 53, 'Ask Nova', 14, 600, t['ink'], 'middle')
    if rail:
        for k, ic in enumerate(['search', 'bell', 'people', 'doc', 'chart']):
            y = 150 + k * 62
            if k == 0:
                s.circle(56, y + 9, 22, '#d6d9e3')
            s.icon(47, y, ic, t['ink'], 18)
            if k in (1, 3):
                s.circle(66, y - 1, 4, t['accent'])
    # the headline: thin capitals, an outlined pill beside the first line
    s.text(110, 196, l1, 64, 300, t['ink'], ls=-1.5)
    w1 = len(l1) * 64 * .74
    s.rect(110 + w1 + 22, 156, len(pill) * 9 + 40, 44, 22, 'none', '#9fa3b8', 1.2)
    s.text(110 + w1 + 22 + (len(pill) * 9 + 40) / 2, 184, pill, 15, 500, t['ink'], 'middle')
    s.text(110, 266, l2, 64, 300, t['ink'], ls=-1.5)
    for k, ln in enumerate(sub):
        s.text(110, 312 + k * 22, ln, 14, 400, t['mute'])
    return s


def v_arcs(s, cx, cy, radii, labels, caption, years=('FY23', 'FY26')):
    """Three nested half-discs: hatched, soft grey, then the blue gradient, each topped with its value."""
    t = s.t
    fills = ['url(#v-arc)', '#f4f5f8', 'url(#v-hatch)']
    for r, f in zip(sorted(radii, reverse=True), fills):
        s.path(f'M{cx - r:.1f} {cy:.1f} A{r} {r} 0 0 1 {cx + r:.1f} {cy:.1f} Z', f)
    for r, lab in zip(sorted(radii), labels):
        s.circle(cx, cy - r, 4.5, t['bad'] if r == max(radii) else t['accent'])
        s.text(cx, cy - r - 14, lab, 20, 400, t['ink'], 'middle')
    R = max(radii)
    s.line(cx - R - 40, cy, cx + R + 40, cy, '#c9ccd8', 1.2)
    for k in range(13):
        s.circle(cx + R * .25 + k * (R * .82 / 12), cy, 2.2, '#ffffff')
    s.text(cx - R - 40, cy + 30, years[0], 13, 400, t['mute'])
    s.text(cx + R + 40, cy + 30, years[1], 13, 400, t['mute'], 'end')
    s.text(cx, cy + 30, caption, 13, 500, t['ink'], 'middle')


def v_accordion(s, x, y, w, items):
    """items: (title, open, rows[(label, value)])"""
    t = s.t
    for title, opened, rows in items:
        h = 54 + (len(rows) * 30 + 10 if opened else 0)
        s.rect(x, y, w, h, 16, 'rgba(255,255,255,.55)')
        s.text(x + 20, y + 33, title, 15, 500)
        s.path(f'M{x + w - 30} {y + (30 if opened else 25)} l6 {"-6" if opened else "6"} l6 {"6" if opened else "-6"}', stroke=t['ink'], sw=2)
        for k, (lab, val) in enumerate(rows):
            yy = y + 72 + k * 30
            s.rect(x + 20, yy - 11, 12, 12, 3, 'none', t['mute'], 1.4)
            s.text(x + 42, yy, f'{lab} ({val})', 12, 400, t['mute'])
        y += h + 12
    return y


def v_card(s, x, y, w, h, title, sub, pct, label, checks, on=False):
    t = s.t
    s.rect(x, y, w, h, 18, '#ffffff' if on else 'rgba(255,255,255,.5)', extra=f'filter="url(#value-sh)"' if on else '')
    s.text(x + 22, y + 38, title, 19, 500)
    s.text(x + 22, y + 60, sub, 12, 400, t['mute'])
    s.text(x + w - 24, y + 38, '↗', 16, 500, t['ink'], 'end')
    cx, cy, r = x + 92, y + 86 + (h - 86) / 2, 62
    s.circle(cx, cy, r, 'none', '#e6e8ef', 6)
    col = t['accent'] if on else '#cfd3e2'
    s.donut(cx, cy, r, pct / 100, col, 6, '#e6e8ef')
    for k in range(10):
        a = math.radians(-60 + k * 6)
        s.circle(cx + (r + 9) * math.sin(a), cy - (r + 9) * math.cos(a), 1.6, t['soft'])
    s.text(cx - 4, cy + 10, f'{pct}', 36, 400, t['ink'], 'middle', ls=-1)
    s.text(cx + 24, cy - 6, '%', 15, 400, t['ink'])
    s.text(cx, cy + 30, label, 10, 500, t['mute'], 'middle')
    for k, c in enumerate(checks):
        yy = cy - 26 + k * 28
        s.path(f'M{x + 184} {yy - 4} l4 4 l8 -9', stroke=t['ink'], sw=1.8)
        s.text(x + 204, yy, c, 13, 400, t['ink'])


def v_filters(s, y, chips, page):
    t = s.t
    s.path(f'M40 {y - 8} h18 l-7 9 v7 l-4 2 v-9 Z', t['ink'])
    x = 92
    for c in chips:
        s.text(x, y + 4, c, 14, 400, t['ink'])
        w = len(c) * 9.4
        s.circle(x + w + 14, y - 10, 7, '#d3d6e0')
        s.path(f'M{x + w + 11} {y - 13} l6 6 m0 -6 l-6 6', stroke=t['mute'], sw=1.4)
        x += w + 70
    s.text(1450, y + 4, '←', 16, 400, t['ink'])
    s.text(1500, y + 4, page, 18, 500, t['ink'], 'middle')
    s.text(1550, y + 4, '→', 16, 400, t['ink'], 'end')


def value_overview(prototype=False):
    t = VALUE
    s = value_shell(0, 'HELLO', 'USER', 'AI-Powered',
                    ['Nova has read every system you run on and', 'pulled the numbers that moved this month.'])
    for k, who in enumerate(['Mara', 'Joel', 'Ines']):
        s.circle(130 + k * 46, 398, 24, '#ffffff')
        s.avatar(130 + k * 46, 398, who, 21)
    s.rect(234, 376, 56, 44, 22, '#dcdfe8')
    s.text(262, 404, '⋮', 18, 700, t['ink'], 'middle')
    if not prototype:
        v_arcs(s, 820, 470, [110, 200, 290], ['12.4K', '15.8K', '18.4K'], 'Headcount growth across the organisation')
        v_accordion(s, 1190, 112, 300, [
            ('Talent overview', True, [('Headcount', '18,420'), ('Open roles', '612'), ('Offers out', '148')]),
            ('Attrition index', False, []), ('Utilisation', False, [])])
    else:
        v_arcs(s, 720, 470, [100, 180, 260], ['12.4K', '15.8K', '18.4K'], 'Headcount growth')
    v_filters(s, 578, ['APAC', 'Full time', 'FY26', 'All functions'], '02/12')
    cards = [('APAC', 'Engagement · 2h ago', 92, 'Strong pulse', ['Retention', 'Workload', 'Growth'], True),
             ('EMEA', 'Engagement · 7h ago', 84, 'Strong pulse', ['Benefits', 'Managers', 'Balance'], False),
             ('Americas', 'Engagement · 9h ago', 63, 'Watch list', ['Workload', 'Pay', 'Growth'], False),
             ('India', 'Engagement · 11h ago', 81, 'Strong pulse', ['Learning', 'Managers', 'Balance'], False)]
    n = 4 if not prototype else 3
    cw = ((1590 if not prototype else 1090) - 10 - (n - 1) * 8) / n
    for i, c in enumerate(cards[:n]):
        v_card(s, 10 + i * (cw + 8), 612, cw, 340, *c)
    if prototype:
        value_nova_panel(s, 1110)
    return s


def value_nova_panel(s, x):
    t = s.t
    s.rect(x, 0, W - x, H, 0, 'url(#v-blue)')
    s.circle(x + 40, 54, 14, '#ffffff', op=.95)
    s.icon(x + 31, 45, 'spark', t['accent'], 18)
    s.text(x + 66, 60, 'Nova', 20, 600, '#fff')
    s.text(W - 30, 60, '×', 22, 400, 'rgba(255,255,255,.7)', 'end')
    s.rect(x + 110, 100, W - x - 140, 66, 20, 'rgba(255,255,255,.16)')
    s.text(x + 130, 128, 'Why is APAC attrition', 15, 500, '#fff')
    s.text(x + 130, 150, 'up this quarter?', 15, 500, '#fff')
    s.rect(x + 30, 188, W - x - 60, 420, 22, '#ffffff')
    s.text(x + 54, 226, 'Up 1.6 pts to 14.2%.', 18, 700)
    s.text(x + 54, 250, 'Two teams explain most of it:', 13, 400, t['mute'])
    cx, cy = x + (W - x) / 2, 430
    for r, f in [(130, 'url(#v-arc)'), (88, '#e6e8f0'), (52, 'url(#v-hatch)')]:
        s.path(f'M{cx - r} {cy} A{r} {r} 0 0 1 {cx + r} {cy} Z', f)
    s.text(cx, cy - 140, '14.2%', 16, 600, t['ink'], 'middle')
    s.line(cx - 160, cy, cx + 160, cy, '#c9ccd8')
    for k, (lab, v) in enumerate([('Support · Manila', '+0.9 pts'), ('Sales · Sydney', '+0.5 pts')]):
        yy = 480 + k * 40
        s.text(x + 54, yy, lab, 13, 500)
        s.text(W - 54, yy, v, 13, 700, t['accent'], 'end')
        s.line(x + 54, yy + 14, W - 54, yy + 14, t['line'])
    s.text(x + 54, 586, 'Sources: HRIS exits · pulse survey', 11, 500, t['soft'])
    for k, q in enumerate(['Show the drivers', 'Compare with EMEA']):
        s.rect(x + 30, 630 + k * 50, len(q) * 8 + 40, 38, 19, 'rgba(255,255,255,.14)')
        s.text(x + 50, 654 + k * 50, q, 13, 500, '#fff')
    s.rect(x + 30, H - 96, W - x - 60, 60, 30, '#ffffff')
    s.text(x + 58, H - 60, 'Ask about your people…', 14, 400, t['mute'])
    s.circle(W - 66, H - 66, 20, t['accent'])
    s.path(f'M{W - 73} {H - 66} H{W - 59} M{W - 65} {H - 72} L{W - 59} {H - 66} L{W - 65} {H - 60}', stroke='#fff', sw=2)


def value_attrition():
    t = VALUE
    s = value_shell(1, 'ATTRITION', 'BY REGION', 'Live', ['12-month voluntary attrition against', 'a 10% target, region by region.'])
    # trend card
    x, y, w, h = 640, 100, 920, 420
    s.rect(x, y, w, h, 24, 'rgba(255,255,255,.6)')
    s.text(x + 30, y + 46, 'Voluntary attrition', 15, 500)
    s.text(x + 30, y + 96, '11.8%', 44, 300, ls=-1)
    s.text(x + 170, y + 96, '+0.7 pts vs target', 14, 500, t['bad'])
    vals = series(12, 10.2, .14, .35, 501)
    lo, hi = 8, 13.5
    X = lambda i: x + 40 + i * (w - 80) / 11
    Y = lambda v: y + h - 50 - (v - lo) / (hi - lo) * (h - 170)
    for g in range(4):
        gy = y + 140 + g * (h - 190) / 3
        s.line(x + 40, gy, x + w - 40, gy, '#dfe1ea')
    ty = Y(10)
    s.line(x + 40, ty, x + w - 40, ty, t['ink'], 1.2, '6 6', .5)
    s.text(x + w - 40, ty - 8, 'Target 10%', 11, 600, t['mute'], 'end')
    d = 'M' + ' L'.join(f'{X(i):.1f} {Y(v):.1f}' for i, v in enumerate(vals))
    s.path(d + f' L{X(11):.1f} {y + h - 50} L{X(0):.1f} {y + h - 50} Z', 'url(#v-area)')
    s.path(d, stroke=t['accent'], sw=3)
    s.circle(X(11), Y(vals[-1]), 7, '#fff', t['accent'], 3)
    for i, m in enumerate(['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']):
        s.text(X(i), y + h - 22, m, 11, 500, t['mute'], 'middle')
    v_filters(s, 578, ['All regions', 'Voluntary', 'FY26'], '01/04')
    cards = [('APAC', 'Attrition · 14.2%', 72, 'Above target', ['Workload', 'Manager change', 'Pay'], True),
             ('EMEA', 'Attrition · 9.8%', 88, 'On target', ['Benefits', 'Growth', 'Balance'], False),
             ('Americas', 'Attrition · 11.1%', 79, 'Watch list', ['Pay', 'Workload', 'Growth'], False),
             ('India', 'Attrition · 12.6%', 74, 'Above target', ['Offers', 'Growth', 'Learning'], False)]
    cw = (1580 - 24) / 4
    for i, c in enumerate(cards):
        v_card(s, 10 + i * (cw + 8), 612, cw, 340, *c)
    return s


def value_headcount():
    t = VALUE
    s = value_shell(2, 'PEOPLE', '& ROLES', 'FY26', ['Headcount by function, with the open', 'roles still to fill hatched on top.'])
    x, y = 520, 110
    funcs = [('Eng', 4.2, .5), ('Ops', 3.6, .3), ('Sales', 2.9, .45), ('Support', 2.6, .2), ('Finance', 1.4, .1), ('People', .9, .12), ('Legal', .5, .05)]
    for i, (lab, v, op) in enumerate(funcs):
        bx = x + i * 92
        bh = v / 4.8 * 360
        s.rect(bx, y + 400 - bh, 64, bh, 14, 'url(#v-blue)' if i == 0 else '#c7d0ff' if i > 2 else '#7f9bff')
        oh = op / 4.8 * 360
        s.rect(bx, y + 400 - bh - oh - 4, 64, oh, 10, 'url(#v-hatch)')
        s.text(bx + 32, y + 390 - bh - oh - 12, f'{v}K', 13, 600, t['ink'], 'middle')
        s.text(bx + 32, y + 426, lab, 12, 500, t['mute'], 'middle')
    v_accordion(s, 1190, 112, 300, [
        ('Hiring funnel', True, [('Applicants', '9,840'), ('Screened', '2,310'), ('Interviewed', '640'), ('Offers', '148')]),
        ('Internal moves', False, []), ('Contractors', False, [])])
    v_filters(s, 578, ['All functions', 'Permanent', 'FY26'], '03/07')
    cards = [('Engineering', 'Hiring · 210 open', 86, 'Fill rate', ['Backend', 'Data', 'Design'], True),
             ('Operations', 'Hiring · 144 open', 71, 'Fill rate', ['Shift leads', 'Planners', 'QA'], False),
             ('Sales', 'Hiring · 128 open', 64, 'Fill rate', ['Enterprise', 'SMB', 'Partners'], False),
             ('Support', 'Hiring · 60 open', 90, 'Fill rate', ['Tier 1', 'Tier 2', 'Success'], False)]
    cw = (1580 - 24) / 4
    for i, c in enumerate(cards):
        v_card(s, 10 + i * (cw + 8), 612, cw, 340, *c)
    return s


def value_engagement():
    t = VALUE
    s = value_shell(2, 'HOW TEAMS', 'FEEL', 'Pulse', ["This month’s pulse survey, team by team", 'and question by question.'])
    qs = ['Workload', 'Growth', 'Manager', 'Recognition', 'Balance', 'Belonging']
    teams = ['Platform', 'Data', 'Support', 'Sales', 'Finance', 'People']
    x, y, c = 640, 120, 58
    rng(520)
    for j, q in enumerate(qs):
        s.text(x + 120 + j * (c + 8) + c / 2, y, q[:7], 11, 500, t['mute'], 'middle')
    for i, tm in enumerate(teams):
        s.text(x, y + 40 + i * (c + 8), tm, 13, 500)
        for j in range(len(qs)):
            v = max(.12, min(1, random.gauss(.62 - (.3 if tm == 'Support' and j in (0, 4) else 0), .18)))
            s.rect(x + 120 + j * (c + 8), y + 14 + i * (c + 8), c, c, 12, t['accent'] if v > .45 else t['bad'], op=.12 + v * .8)
    cx, cy = 1380, 300
    s.circle(cx, cy, 120, 'rgba(255,255,255,.6)')
    s.donut(cx, cy, 96, .78, t['accent'], 12, '#e1e4ee')
    s.text(cx, cy + 14, '78', 56, 300, anchor='middle', ls=-2)
    s.text(cx, cy + 44, 'PULSE SCORE', 11, 600, t['mute'], 'middle', ls=1.4)
    v_filters(s, 578, ['All teams', 'October', 'Anonymous'], '01/06')
    cards = [('Workload', 'Question · 6 teams', 58, 'Needs care', ['Support', 'Platform', 'Ops'], True),
             ('Growth', 'Question · 6 teams', 81, 'Healthy', ['Learning', 'Moves', 'Mentors'], False),
             ('Manager', 'Question · 6 teams', 86, 'Healthy', ['1:1s', 'Feedback', 'Trust'], False),
             ('Belonging', 'Question · 6 teams', 77, 'Healthy', ['Inclusion', 'Voice', 'Pride'], False)]
    cw = (1580 - 24) / 4
    for i, c2 in enumerate(cards):
        v_card(s, 10 + i * (cw + 8), 612, cw, 340, *c2)
    return s


def value_report():
    t = VALUE
    s = value_shell(3, 'REPORT', 'BUILDER', 'Nova', ['Nova drafts the charts; you place them', 'on the page and send.'], rail=True)
    # the page
    px, py, pw, ph = 560, 96, 600, 860
    s.rect(px, py, pw, ph, 18, '#ffffff', extra='filter="url(#value-sh)"')
    s.text(px + 40, py + 60, 'Q3 workforce review', 24, 600, ls=-0.4)
    s.text(px + 40, py + 86, 'Prepared with Nova · draft', 12, 400, t['mute'])
    s.rect(px + 40, py + 116, pw - 80, 230, 14, t['tint'])
    vals = series(10, 30, .9, 1.2, 530)
    s.spark(px + 70, py + 160, pw - 140, 150, vals, t['accent'])
    s.text(px + 60, py + 146, 'Headcount · 12 months', 12, 600)
    for k in range(2):
        bx = px + 40 + k * ((pw - 100) / 2 + 20)
        s.rect(bx, py + 370, (pw - 100) / 2, 200, 14, '#f3f5fb')
        s.donut(bx + 80, py + 470, 50, .72 if k == 0 else .58, t['accent'] if k == 0 else t['accent2'], 10, '#e1e4ee')
        s.text(bx + 80, py + 478, '72%' if k == 0 else '58%', 18, 600, anchor='middle')
        s.text(bx + 150, py + 440, 'Retention' if k == 0 else 'Workload', 13, 600)
        s.text(bx + 150, py + 462, 'vs last quarter', 11, 400, t['mute'])
    s.rect(px + 40, py + 594, pw - 80, 120, 14, 'none', t['accent'], 1.6, extra='stroke-dasharray="8 6"')
    s.text(px + pw / 2, py + 660, '+  Drop a block or ask Nova', 14, 500, t['accent'], 'middle')
    for k in range(3):
        s.rect(px + 40, py + 744 + k * 26, pw - 80 - k * 90, 10, 5, '#e6e8f0')
    # Nova suggestion
    x = 1190
    s.rect(x, 96, 380, 300, 20, 'url(#v-blue)')
    s.icon(x + 24, 120, 'spark', '#ffffff', 18)
    s.text(x + 52, 134, 'Nova suggests', 15, 600, '#fff')
    for k, ln in enumerate(['Add attrition by region:', 'APAC is 4.2 pts above target', 'and drives most of the change.']):
        s.text(x + 24, 180 + k * 28, ln, 16, 500, '#fff')
    s.rect(x + 24, 300, 150, 44, 22, '#ffffff')
    s.text(x + 99, 328, 'Add block', 14, 600, t['accent'], 'middle')
    s.text(x + 200, 328, 'Not now', 14, 500, 'rgba(255,255,255,.8)')
    s.text(x, 448, 'BLOCKS', 11, 600, t['mute'], ls=1.4)
    for k, lab in enumerate(['Trend line', 'Ring metric', 'Region table', 'Commentary']):
        yy = 466 + k * 66
        s.rect(x, yy, 380, 54, 16, 'rgba(255,255,255,.6)')
        s.icon(x + 20, yy + 18, ['chart', 'spark', 'doc', 'doc'][k], t['accent'], 18)
        s.text(x + 52, yy + 33, lab, 14, 500)
        s.text(x + 356, yy + 33, '+', 18, 500, t['mute'], 'end')
    return s


def value_mobile():
    t = VALUE
    s = Svg(t)
    value_defs(s)
    w, h = 780, 1688
    s.rect(0, 0, w, h, 0, 'url(#v-bg)')
    s.text(60, 80, '9:41', 30, 600)
    value_logo(s, 60, 140, 60)
    s.avatar(690, 170, 'AN', 30, '#c9cff0')
    s.text(60, 330, 'APAC', 84, 300, ls=-2)
    s.text(60, 420, 'ATTRITION', 84, 300, ls=-2)
    s.rect(60, 452, 190, 54, 27, 'none', '#9fa3b8', 1.6)
    s.text(155, 488, 'Nova · live', 22, 500, anchor='middle')
    cx, cy = 390, 900
    for r, f in [(320, 'url(#v-arc)'), (220, '#e1e3ea'), (130, 'url(#v-hatch)')]:
        s.path(f'M{cx - r} {cy} A{r} {r} 0 0 1 {cx + r} {cy} Z', f)
    for r, lab in [(130, '9.8%'), (220, '12.6%'), (320, '14.2%')]:
        s.circle(cx, cy - r, 7, t['bad'] if r == 320 else t['accent'])
        s.text(cx, cy - r - 20, lab, 30, 400, anchor='middle')
    s.line(20, cy, 760, cy, '#c9ccd8', 2)
    s.text(cx, cy + 50, 'Up 1.6 pts this quarter', 24, 500, anchor='middle')
    s.rect(40, 1010, 700, 400, 36, '#ffffff', extra='filter="url(#value-sh)"')
    s.text(80, 1080, 'What changed', 32, 500)
    for k, (lab, v) in enumerate([('Support · Manila', '+0.9 pts'), ('Sales · Sydney', '+0.5 pts'), ('Everyone else', '+0.2 pts')]):
        yy = 1160 + k * 74
        s.text(80, yy, lab, 26, 400)
        s.text(700, yy, v, 26, 600, t['accent'], 'end')
        s.line(80, yy + 26, 700, yy + 26, t['line'], 2)
    s.rect(40, 1460, 700, 110, 55, 'url(#v-blue)')
    s.icon(90, 1500, 'spark', '#ffffff', 30)
    s.text(140, 1526, 'Ask Nova why…', 28, 500, '#fff')
    return s.svg(w, h)


# ===================================================================================
# The AI assistants: a mark of their own, a logo sheet and an intro screen each
# ===================================================================================
INSIGHT = dict(
    name='insight', bg='#eef1f8', panel='#f6f8fc', card='#ffffff', ink='#0a1230', mute='#6b7591',
    soft='#b3bbd0', line='#e2e6f0', accent='#3d6bff', accent2='#22b8cf', bad='#ff5a6a',
    tint='#e6edff', tint2='#e0f6fa', glow='rgba(61,107,255,.24)', shadow='#0a1230', shadow_op=0.07,
    chip='#e8ecf5', dark=False,
)

AIS = {
    'meridian': dict(name='Meridian', type='Lettermark · flowing arches', build='Construction: two arches of one stroke weight; the second overlaps the first and its last leg stands apart.', theme=ATLAS, product='Atlas', role='The AI inside Atlas Freight Intelligence',
                     tag='Finds the drivers behind every number in your network.',
                     colors=[('#e48a5c', 'Ember'), ('#c0603a', 'Terracotta'), ('#1b1b1f', 'Ink'), ('#f4f4f5', 'Paper')],
                     caps=[('Ask in plain words', 'No query builder, no filters first.'), ('Shows the drivers', 'Every answer arrives with its bridge.'), ('Cites its sources', 'TMS, fuel index, port invoices.')],
                     prompts=['Why did cost per shipment rise?', 'Which lanes are at risk?', 'Compare Q3 with last year']),
    'nova': dict(name='Nova', type='Geometric lettermark · cut blocks', build='Construction: a column and a round-topped column cut on one 45\u00b0 diagonal; the star marks the nova.', theme=VALUE, product='360° Value Navigator', role='The AI inside 360° Value Navigator',
                 tag='Explains what changed in your workforce, and why.',
                 colors=[('#7f9bff', 'Periwinkle'), ('#2f5bff', 'Nova blue'), ('#101a6b', 'Deep navy'), ('#e8e9ee', 'Cool grey')],
                 caps=[('Reads every system', 'HRIS, pulse surveys, finance.'), ('Explains the change', 'Regions and teams behind a trend.'), ('Drafts the report', 'Charts placed, ready to edit.')],
                 prompts=['Why is APAC attrition up?', 'Draft the Q3 people pack', 'Who is at risk of leaving?']),
    'vector': dict(name='Vector', type='Monogram · connected nodes', build='Construction: three nodes on a triangle, joined into a V; the cut-out at its heart keeps the form open.', theme=TORQUE, product='Torque', role='The AI inside Torque Business Intelligence',
                   tag='Points every variance at its cause, while the quarter is still open.',
                   colors=[('#8fdcb4', 'Mint'), ('#3fae7d', 'Torque green'), ('#2f8a62', 'Deep sage'), ('#eaf6f0', 'Mist')],
                   caps=[('Starts from the variance', 'Pick a number that moved.'), ('Bridges to the cause', 'Mix, incentives, FX, volume.'), ('Writes the briefing', 'A win, a watch, a decision.')],
                   prompts=['Why is Compact below forecast?', 'What if incentives end?', 'Write Monday’s briefing']),
    'insightos': dict(name='InsightOS', type='Hexagon emblem', build='Construction: a rounded hexagon, a circle at 70% of it, and a four-point spark at 30%: the mark from the InsightOS dashboard.', theme=INSIGHT, product='InsightOS', role='The AI assistant built into InsightOS',
                  tag='Brings the numbers that need you today into focus.',
                  colors=[('#cdd9ff', 'Hexagon'), ('#3d6bff', 'Insight blue'), ('#1238d6', 'Deep blue'), ('#eef1f8', 'Cloud')],
                  caps=[('Watches your KPIs', 'Flags what moved overnight.'), ('Explains variance', 'Plan to actual, driver by driver.'), ('Plans scenarios', 'Upside and downside in one ask.')],
                  prompts=['What needs me today?', 'Explain the margin gap', 'Run a downside scenario']),
}


def ai_mark(s, kind, cx, cy, R, uid=''):
    """Each assistant's mark, in a different kind of logo, centred on cx, cy within radius R.
    Four logo types, so no two look alike:
    Meridian: a lettermark of flowing arches · Nova: a geometric N of two cut blocks ·
    Vector: a monogram of connected nodes · InsightOS: the hexagon emblem from its own dashboard."""
    g = f'{kind}{uid}{int(cx)}{int(cy)}{int(R)}'
    if kind == 'meridian':
        # LETTERMARK: a lowercase m of two overlapping arches with round ends; the second arch
        # sweeps over the first and its last leg stands apart, like a route arriving
        bg = '#c0603a'
        s.rect(cx - R, cy - R, 2 * R, 2 * R, R * .44, bg)
        w = R * .34
        top, bot = cy - R * .2, cy + R * .5
        l1, l2, l3 = cx - R * .62, cx - R * .02, cx + R * .58
        r1, r2 = (l2 - l1) / 2, (l3 - l2) / 2
        s.path(f'M{l1:.1f} {bot:.1f} V{top:.1f} A{r1:.1f} {r1:.1f} 0 0 1 {l2:.1f} {top:.1f}', stroke='#fff', sw=w)
        # the second arch is cut out of the first by a ring of the background colour
        arch2 = f'M{l2:.1f} {bot:.1f} V{top:.1f} A{r2:.1f} {r2:.1f} 0 0 1 {l3 + w * .02:.1f} {top - r2 * .02:.1f}'
        s.add(f'<path d="{arch2}" fill="none" stroke="{bg}" stroke-width="{w * 1.45:.1f}" stroke-linecap="butt"/>')
        s.add(f'<path d="{arch2}" fill="none" stroke="#fff" stroke-width="{w:.1f}" stroke-linecap="round"/>')
        s.line(l3, top + w * .95, l3, bot, '#fff', w)
    elif kind == 'nova':
        # GEOMETRIC LETTERMARK: an N of two flat blocks, a column and a round-topped column,
        # both cut on one diagonal; a small star sits where a ® would, the nova itself
        s.add(f'<defs><linearGradient id="{g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fa6ff"/><stop offset="1" stop-color="#2f4fe0"/></linearGradient>'
              f'<linearGradient id="{g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b78ff"/><stop offset="1" stop-color="#16236e"/></linearGradient></defs>')
        k = R * 1.6 / 178                       # the reference drawing is 178 × 144 units
        X = lambda v: cx + (v - 123) * k
        Y = lambda v: cy + (v - 122) * k
        s.path(f'M{X(34):.1f} {Y(50):.1f} H{X(103):.1f} V{Y(194):.1f} L{X(34):.1f} {Y(124):.1f} Z', f'url(#{g}a)')
        s.path(f'M{X(109):.1f} {Y(102):.1f} A{52 * k:.1f} {52 * k:.1f} 0 0 1 {X(213):.1f} {Y(102):.1f} V{Y(194):.1f} H{X(175):.1f} L{X(109):.1f} {Y(126):.1f} Z', f'url(#{g}b)')
        st, sy, kk = X(226), Y(56), 9 * k
        s.path(f'M{st:.1f} {sy - kk:.1f} L{st + kk * .3:.1f} {sy - kk * .3:.1f} L{st + kk:.1f} {sy:.1f} L{st + kk * .3:.1f} {sy + kk * .3:.1f} L{st:.1f} {sy + kk:.1f} '
               f'L{st - kk * .3:.1f} {sy + kk * .3:.1f} L{st - kk:.1f} {sy:.1f} L{st - kk * .3:.1f} {sy - kk * .3:.1f} Z', '#7f9bff')
    elif kind == 'vector':
        # CONNECTED-NODE MONOGRAM: three rounded nodes joined into a V, with a bite taken out
        # of its heart, so the shape reads as a letter and as data points linked together
        s.add(f'<defs><linearGradient id="{g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5cc497"/><stop offset="1" stop-color="#2f8a62"/></linearGradient></defs>')
        s.circle(cx, cy, R, f'url(#{g}a)')
        hole = '#3fa87a'
        tl, tr, bt = (cx - R * .38, cy - R * .34), (cx + R * .42, cy - R * .3), (cx + R * .02, cy + R * .42)
        s.line(tl[0], tl[1], bt[0], bt[1], '#fff', R * .5)
        s.line(tl[0], tl[1], tr[0], tr[1], '#fff', R * .3)
        s.circle(*tl, R * .3, '#fff')
        s.circle(*tr, R * .25, '#fff')
        s.circle(*bt, R * .27, '#fff')
        s.circle(cx + R * .1, cy - R * .02, R * .19, hole)
        s.add(f'<path d="M{cx + R * .1:.1f} {cy + R * .17:.1f} L{cx + R * .5:.1f} {cy + R * .02:.1f} L{cx + R * .29:.1f} {cy - R * .02:.1f} Z" fill="{hole}"/>')
    else:
        # HEXAGON EMBLEM, from the InsightOS dashboard itself: a soft rounded hexagon,
        # a solid blue circle inside it, and a white four-point spark at the centre
        s.add(f'<defs><linearGradient id="{g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d6bff"/><stop offset="1" stop-color="#1238d6"/></linearGradient></defs>')
        hexp = [(cx + R * math.cos(math.pi / 2 + i * math.pi / 3), cy + R * math.sin(math.pi / 2 + i * math.pi / 3)) for i in range(6)]
        s.path('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in hexp) + ' Z', '#cdd9ff', stroke='#cdd9ff', sw=R * .2)
        s.circle(cx, cy, R * .7, f'url(#{g}a)')
        k = R * .3
        s.path(f'M{cx:.1f} {cy - k:.1f} Q{cx + k * .12:.1f} {cy - k * .12:.1f} {cx + k:.1f} {cy:.1f} Q{cx + k * .12:.1f} {cy + k * .12:.1f} {cx:.1f} {cy + k:.1f} '
               f'Q{cx - k * .12:.1f} {cy + k * .12:.1f} {cx - k:.1f} {cy:.1f} Q{cx - k * .12:.1f} {cy - k * .12:.1f} {cx:.1f} {cy - k:.1f} Z', '#ffffff')


def ai_logo_svg(kind):
    """The mark alone, square, for slides."""
    a = AIS[kind]
    s = Svg(a['theme'])
    ai_mark(s, kind, 200, 200, 160)
    return s.svg(400, 400, bg=False)


def ai_sheet(kind):
    """A logo sheet: the mark with its construction, on dark and light, the lock-up, colours and sizes."""
    a = AIS[kind]
    s = Svg(a['theme'])
    name = a['name']
    s.rect(0, 0, W, H, 0, '#0d0e12')
    # construction, left
    cx, cy, R = 400, 500, 230
    for r in (R * 1.18, R, R * .5, R * .25):
        s.circle(cx, cy, r, 'none', 'rgba(255,255,255,.14)', 1.2)
    s.line(cx - R * 1.3, cy, cx + R * 1.3, cy, 'rgba(255,255,255,.14)', 1.2)
    s.line(cx, cy - R * 1.3, cx, cy + R * 1.3, 'rgba(255,255,255,.14)', 1.2)
    s.line(cx - R, cy - R, cx + R, cy + R, 'rgba(255,255,255,.08)', 1)
    s.line(cx - R, cy + R, cx + R, cy - R, 'rgba(255,255,255,.08)', 1)
    ai_mark(s, kind, cx, cy, R, 'c')
    s.text(60, 70, f'{name.upper()} · {a["type"].upper()}', 14, 600, 'rgba(255,255,255,.7)', ls=3)
    s.text(60, 940, a['build'], 14, 400, 'rgba(255,255,255,.55)')
    # light lock-up, right top
    s.rect(820, 60, 720, 380, 24, '#f4f4f2')
    ai_mark(s, kind, 960, 250, 90, 'l')
    s.text(1080, 252, name, 72, 600, '#111', ls=-2)
    s.text(1082, 296, a['role'], 16, 400, '#666')
    # dark lock-up
    s.rect(820, 460, 350, 220, 24, '#1a1c22')
    ai_mark(s, kind, 900, 570, 46, 'd')
    s.text(966, 584, name, 40, 600, '#fff', ls=-1)
    # app icon tile
    s.rect(1190, 460, 350, 220, 24, '#24262d')
    s.rect(1305, 510, 120, 120, 30, '#fff')
    ai_mark(s, kind, 1365, 570, 44, 'i')
    # sizes
    for k2, r in enumerate((32, 16, 8)):
        ai_mark(s, kind, 880 + k2 * 90, 770, r, f's{k2}')
    s.text(840, 840, 'Holds from 64 px down to 16 px', 13, 400, 'rgba(255,255,255,.55)')
    # colours
    for k2, (hexc, lab) in enumerate(a['colors']):
        x = 1130 + k2 * 104
        s.rect(x, 720, 92, 92, 16, hexc)
        s.text(x, 838, lab, 12, 500, 'rgba(255,255,255,.8)')
        s.text(x, 856, hexc.upper(), 11, 400, 'rgba(255,255,255,.5)')
    return s.svg()


def ai_intro(kind):
    """The assistant's first screen: who it is, what it does, how to start."""
    a = AIS[kind]
    t = a['theme']
    s = Svg(t)
    name = a['name']
    if kind == 'nova':
        value_defs(s)
        s.rect(0, 0, W, H, 0, 'url(#v-bg)')
    else:
        s.rect(0, 0, W, H, 0, t['bg'])
    # soft halo behind the mark
    halo = a['colors'][1][0]
    s.add(f'<defs><radialGradient id="halo{kind}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{halo}" stop-opacity=".22"/><stop offset="1" stop-color="{halo}" stop-opacity="0"/></radialGradient></defs>')
    s.circle(800, 250, 300, f'url(#halo{kind})')
    if t['name'] in LOGO:
        LOGO[t['name']](s, 48, 40, 32)
    else:
        ai_mark(s, kind, 64, 56, 18, 'top')
        s.text(92, 63, a['product'], 20, 700, t['ink'], ls=-0.4)
    s.rect(1400, 36, 152, 40, 20, t['card'], extra=f'filter="url(#{t["name"]}-sh)"')
    s.text(1476, 61, 'Skip intro', 13, 600, t['ink'], 'middle')
    ai_mark(s, kind, 800, 250, 92)
    s.text(800, 420, f'Meet {name}', 56, 600, t['ink'], 'middle', ls=-1.6)
    s.text(800, 462, a['tag'], 18, 400, t['mute'], 'middle')
    cw = 360
    for i, (ti, d) in enumerate(a['caps']):
        x = 800 - (cw * 3 + 40) / 2 + i * (cw + 20)
        s.card(x, 510, cw, 170, 22)
        s.circle(x + 40, 556, 18, a['colors'][1][0], op=.14)
        s.text(x + 40, 562, f'0{i + 1}', 13, 700, a['colors'][1][0], 'middle')
        s.text(x + 28, 616, ti, 19, 600, t['ink'], ls=-0.3)
        s.text(x + 28, 646, d, 14, 400, t['mute'])
    s.text(800, 732, 'TRY ASKING', 12, 600, t['soft'], 'middle', ls=1.6)
    widths = [len(q) * 7.6 + 40 for q in a['prompts']]
    x = 800 - (sum(widths) + 24) / 2
    for q, w in zip(a['prompts'], widths):
        s.rect(x, 752, w, 40, 20, t['chip'])
        s.text(x + w / 2, 777, q, 13, 500, t['ink'], 'middle')
        x += w + 12
    s.rect(400, 836, 800, 66, 33, t['card'], t['line'], extra=f'filter="url(#{t["name"]}-sh)"')
    ai_mark(s, kind, 440, 869, 16, 'in')
    s.text(470, 875, f'Ask {name} anything about your numbers…', 16, 400, t['mute'])
    s.circle(1162, 869, 22, a['colors'][1][0])
    s.path('M1154 869 H1170 M1164 862 L1170 869 L1164 876', stroke='#fff', sw=2.2)
    s.text(800, 952, f'{name} answers with its sources. Demo data.', 12, 400, t['soft'], 'middle')
    return s.svg()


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


def mock(content, w, h, bg, stage=None):
    """stage: (centre, edge, glow) paints the backdrop in the case study's deck colours."""
    defs = '<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>'
    back = f'<rect width="{w}" height="{h}" fill="{bg}"/>'
    if stage:
        # like the InsightOS tile: near-black, a soft haze of the product's colour, scattered stars
        defs += (f'<radialGradient id="neb" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="{stage}" stop-opacity=".4"/>'
                 f'<stop offset=".5" stop-color="{stage}" stop-opacity=".14"/><stop offset="1" stop-color="#07080c" stop-opacity="0"/></radialGradient>')
        rng(w + h)
        stars = ''.join(f'<circle cx="{random.uniform(0, w):.0f}" cy="{random.uniform(0, h):.0f}" r="{random.uniform(.3, 1.5):.1f}" fill="#fff" opacity="{random.uniform(.15, .65):.2f}"/>' for _ in range(int(w * h / 9000)))
        back = f'<rect width="{w}" height="{h}" fill="#07080c"/><rect width="{w}" height="{h}" fill="url(#neb)"/>{stars}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs>{defs}</defs>{back}{content}</svg>'


def write(name, svg):
    (OUT / name).write_text(svg, encoding='utf-8')
    print('wrote', name, f'{len(svg) // 1024} KB')


def build(prefix, t, overview, screens, prototype, mobile):
    ov = overview().svg()
    glow = t['glow']
    write(f'{prefix}-screen.svg', ov)
    # home tile: one laptop, centred, on deep space
    st = t.get('stage')
    write(f'{prefix}-tile.svg', mock(laptop(ov, 260, 150, 1080, glow), 1600, 1000, '#0b0b0f', st))
    # case-study hero: a larger laptop
    write(f'{prefix}-hero.svg', mock(laptop(ov, 190, 120, 1220, glow), 1600, 1000, '#0b0b0d', st))
    # gallery: three laptops side by side
    keys = list(screens)
    g = ''.join(laptop(screens[keys[i]], 70 + i * 830, 330, 760, glow) for i in range(3)) if len(keys) >= 3 else ''
    write(f'{prefix}-gallery.svg', mock(g, 2560, 1000, '#0b0b0d', st))
    write(f'{prefix}-prototype.svg', mock(laptop(prototype, 190, 120, 1220, glow), 1600, 1000, '#0b0b0d', st))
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
    build('value', VALUE, value_overview,
          {'attrition': value_attrition().svg(), 'headcount': value_headcount().svg(), 'engagement': value_engagement().svg(), 'report': value_report().svg()},
          value_overview(prototype=True).svg(), value_mobile)
    for kind in AIS:
        write(f'ai-{kind}-logo.svg', ai_logo_svg(kind))
        write(f'ai-{kind}-sheet.svg', ai_sheet(kind))
        write(f'ai-{kind}-intro.svg', ai_intro(kind))
