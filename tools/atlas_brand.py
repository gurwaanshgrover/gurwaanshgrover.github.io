"""AI Atlas brand files: the A mark, the "ΛI ΛTLΛS" wordmark and their lockups.

The mark is a peaked A with a triangular counter, standing on a base of two arches
and a drop between them (traced from the logo Gurwaansh supplied). The wordmark
draws each A without its crossbar and a small triangle in its place, the mark's
counter again. A globe drawn only in dots stays as a background texture.

Run from the repository root:  python3 tools/atlas_brand.py
Writes assets/projects/atlas/*.svg (the home tile is drawn by tools/dashboards.py).
"""
import math
import os

OUT = 'assets/projects/atlas'
INK, PAPER, WHITE = '#0b0b0b', '#f4f4f5', '#ffffff'
ORANGE = '#ff6a1a'   # freight orange, the brand's one loud colour


# ---------- Mark: a tilted globe of dots ----------
def globe(cx, cy, R, fill, accent, tilt=14):
    """Dots on the front of a sphere: latitudes every 18° (to ±54°), longitudes every 20°."""
    a = math.radians(tilt)
    out = []
    for lat in range(-54, 55, 18):
        for lon in range(-80, 81, 20):
            t, f = math.radians(lat), math.radians(lon)
            x, y, z = math.cos(t) * math.sin(f), math.sin(t), math.cos(t) * math.cos(f)
            y, z = y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)
            if z < 0.08:
                continue
            r = R * (0.022 + 0.07 * z ** 1.5)
            is_here = accent is not None and (lat, lon) == (18, 20)
            out.append(f'<circle cx="{cx + R * x:.2f}" cy="{cy - R * y:.2f}" r="{r * (1.25 if is_here else 1):.2f}" fill="{accent if is_here else fill}"/>')
    return ''.join(out)


# ---------- Mark: the A ----------
MARK_D = ('M340 72 L556 446 Q562 457 551 463 C520 432 482 402 440 402 C406 402 390 416 382 434 '
          'C373 453 359 465 340 465 C321 465 307 453 298 434 C290 416 274 402 240 402 '
          'C198 402 160 432 129 463 Q118 457 124 446 Z M340 243 L415 371 L265 371 Z')
MARK_BOX = (110, 64, 460, 410)   # x, y, w, h around the drawing


def mark(cx, cy, size, fill):
    """The A mark, `size` tall, centred on (cx, cy)."""
    bx, by, bw, bh = MARK_BOX
    k = size / bh
    return (f'<path transform="translate({cx - bw * k / 2:.2f} {cy - bh * k / 2:.2f}) scale({k:.4f}) translate({-bx} {-by})" '
            f'd="{MARK_D}" fill="{fill}" fill-rule="evenodd"/>')


# ---------- Wordmark: ΛI ΛTLΛS ----------
# letters in a 60-unit-tall box (strokes run 4…56), stroke 9, round ends
LETTERS = {
    'A': (44, lambda x: f'M{x + 2} 56 L{x + 22} 4 L{x + 42} 56', lambda x: (x + 22, 40)),
    'I': (0, lambda x: f'M{x} 4 L{x} 56', None),
    'T': (40, lambda x: f'M{x} 4 L{x + 40} 4 M{x + 20} 4 L{x + 20} 56', None),
    'L': (32, lambda x: f'M{x} 4 L{x} 56 L{x + 32} 56', None),
    'S': (37, lambda x: (f'M{x + 36} 14 C{x + 33} 7 {x + 27} 4 {x + 20} 4 C{x + 11} 4 {x + 5} 9 {x + 5} 17 '
                         f'C{x + 5} 26 {x + 13} 28 {x + 20} 30 C{x + 28} 32 {x + 37} 35 {x + 37} 43 '
                         f'C{x + 37} 51 {x + 30} 56 {x + 20} 56 C{x + 12} 56 {x + 5} 53 {x + 2} 46'), None),
}
TRACK, SPACE = 13, 30


def wordmark(text='AI ATLAS'):
    """Returns (path data, dot centres, width) for the wordmark at 60 units tall."""
    x, paths, dots = 0, [], []
    for i, ch in enumerate(text):
        if ch == ' ':
            x += SPACE
            continue
        w, path, dot = LETTERS[ch]
        paths.append(path(x))
        if dot:
            dots.append(dot(x))
        x += w + TRACK
    return ' '.join(paths), dots, x - TRACK


def word_svg(ox, oy, s, ink, dot):
    d, dots, _ = wordmark()
    circles = ''.join(f'<path d="M{x} {y - 8} L{x + 7} {y + 5} L{x - 7} {y + 5} Z" fill="{dot}"/>' for x, y in dots)
    return (f'<g transform="translate({ox} {oy}) scale({s})"><path d="{d}" fill="none" stroke="{ink}" '
            f'stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>{circles}</g>')


def write(name, w, h, body, bg=None):
    rect = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{rect}{body}</svg>\n')


def main():
    os.makedirs(OUT, exist_ok=True)
    _, _, ww = wordmark()

    # marks
    write('mark-ink.svg', 100, 100, mark(50, 50, 88, INK))
    write('mark-white.svg', 100, 100, mark(50, 50, 88, WHITE))

    # lockups: mark, then the wordmark at 34/60 of the mark's height, centred
    s = 34 / 60
    W = round(100 + 28 + ww * s + 4)
    for name, ink, acc in (('logo-ink.svg', INK, ORANGE), ('logo-white.svg', WHITE, ORANGE)):
        write(name, W, 100, mark(50, 50, 88, ink) + word_svg(128, 50 - 30 * s, s, ink, acc))
    # the wordmark alone
    write('wordmark-ink.svg', round(ww + 10), 60, word_svg(5, 0, 1, INK, ORANGE))
    write('wordmark-white.svg', round(ww + 10), 60, word_svg(5, 0, 1, WHITE, ORANGE))

    # app icon: orange squircle, ink A (reads on dark home screens and light ones)
    write('icon.svg', 120, 120, f'<rect x="2" y="2" width="116" height="116" rx="30" fill="{ORANGE}"/>' + mark(60, 62, 70, INK))

    # construction: the mark on its grid, as on a brand sheet
    g = '#0d0f12'
    grid = ''.join(f'<line x1="{v}" y1="6" x2="{v}" y2="234" stroke="{g}" stroke-opacity=".14"/>'
                   f'<line x1="6" y1="{v}" x2="234" y2="{v}" stroke="{g}" stroke-opacity=".14"/>' for v in (30, 75, 120, 165, 210))
    grid += f'<line x1="12" y1="12" x2="228" y2="228" stroke="{g}" stroke-opacity=".14"/><line x1="228" y1="12" x2="12" y2="228" stroke="{g}" stroke-opacity=".14"/>'
    grid += ''.join(f'<circle cx="120" cy="120" r="{r}" fill="none" stroke="{g}" stroke-opacity=".14"/>' for r in (45, 90))
    grid += f'<rect x="30" y="30" width="180" height="180" rx="44" fill="none" stroke="{g}" stroke-opacity=".2"/>'
    write('construction.svg', 240, 240, grid + mark(120, 120, 160, INK))
    write('construction-white.svg', 240, 240, grid.replace(g, WHITE) + mark(120, 120, 160, WHITE))

    print('written', sorted(os.listdir(OUT)))


if __name__ == '__main__':
    main()
