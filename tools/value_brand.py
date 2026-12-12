"""360° Value Navigator brand files: the N mark and its sheets.

The mark is the N Gurwaansh supplied: two stems and a diagonal of two strips, every cut
on one 45°, the stems broken where the diagonal crosses them.

Run from the repository root:  python3 tools/value_brand.py
Writes assets/projects/value/*.svg.
"""
import os

OUT = 'assets/projects/value'
NAVY, BLUE, WHITE, GREY = '#060a2b', '#2f5bff', '#ffffff', '#e8e9ee'

# drawn on a 200 x 200 square, every edge either square or on one 45° (lines y = x + c):
# the diagonal is two strips split by a hairline (between y = x - 40 and y = x + 40),
# and each stem is cut where the diagonal crosses it
UPPER = [(25, 20), (60, 20), (180, 140), (180, 175)]
LOWER = [(20, 25), (20, 60), (140, 180), (175, 180)]
LEFT = [(20, 76), (60, 116), (60, 180), (20, 180)]
RIGHT = [(140, 20), (180, 20), (180, 124), (140, 84)]
PIECES = [UPPER, LOWER, LEFT, RIGHT]
MARK_D = ' '.join('M' + ' L'.join(f'{x} {y}' for x, y in poly) + ' Z' for poly in PIECES)


def mark(cx, cy, size, fill):
    k = size / 160    # the drawing spans 20…180
    return f'<path transform="translate({cx - 100 * k:.2f} {cy - 100 * k:.2f}) scale({k:.4f})" d="{MARK_D}" fill="{fill}"/>'


def write(name, w, h, body):
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>\n')


def main():
    os.makedirs(OUT, exist_ok=True)
    write('mark-ink.svg', 100, 100, mark(50, 50, 84, NAVY))
    write('mark-white.svg', 100, 100, mark(50, 50, 84, WHITE))
    write('mark-blue.svg', 100, 100, mark(50, 50, 84, BLUE))
    write('mark-pale.svg', 100, 100, mark(50, 50, 84, '#dbe3ff'))   # on the blue hero
    # app icon: Nova blue squircle, white N
    write('icon.svg', 120, 120, f'<rect x="2" y="2" width="116" height="116" rx="30" fill="{BLUE}"/>' + mark(60, 60, 62, WHITE))
    # construction: the mark on its grid, the 45° guides through every cut
    for name, ink in (('construction.svg', NAVY), ('construction-white.svg', WHITE)):
        g = ''.join(f'<line x1="{v}" y1="0" x2="{v}" y2="240" stroke="{ink}" stroke-opacity=".14"/>'
                    f'<line x1="0" y1="{v}" x2="240" y2="{v}" stroke="{ink}" stroke-opacity=".14"/>' for v in (40, 80, 120, 160, 200))
        g += ''.join(f'<line x1="{20 + c}" y1="20" x2="220" y2="{220 - c}" stroke="{ink}" stroke-opacity=".12"/>' for c in (0, 32, 64))
        g += f'<rect x="40" y="40" width="160" height="160" fill="none" stroke="{ink}" stroke-opacity=".24" stroke-dasharray="4 4"/>'
        write(name, 240, 240, g + mark(120, 120, 160, ink))
    print('written', sorted(os.listdir(OUT)))


if __name__ == '__main__':
    main()
