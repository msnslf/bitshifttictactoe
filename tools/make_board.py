# Builds the board's hatch: the # lines over the whole plus-shaped grid (board + 3 overflow cells on each side).
# Run from the project folder: python3 tools/make_board.py   (needs Pillow)
# Writes assets/board/hatch-dark.png (white lines, dark theme) and hatch-light.png (ink lines, light theme).
#
# The image covers the 9x9-cell square around the board and is stretched over it. Each cell is 28 "pixels",
# about the size of one pixel of the Minesweeper digits, and the 1-pixel lines sit centred on the cell boundaries.
# Lines run solid across the board, then break up more and more toward the outer edge of the overflow cells.
import os, random
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = {'dark': (os.path.join(ROOT, 'assets/board/hatch-dark.png'), (229, 232, 239, 255)),    # --ink, dark theme
       'light': (os.path.join(ROOT, 'assets/board/hatch-light.png'), (26, 33, 48, 255))}     # --ink, light theme

C = 28              # pixels per cell
N = 9 * C           # 252: the whole plus shape
LINES = (4 * C, 5 * C)   # the two lines' positions: the board's inner cell boundaries
B0, B1 = 3 * C, 6 * C    # the board's edges
PX = 8              # image pixels per grid pixel -> 2016x2016
SOLID = 3           # pixels past the board edge before the break-up starts
BREAK = 1.6         # how fast it breaks up: higher = stays solid longer, then falls apart faster
SEED = 9

def arm(rng, length):
    """On/off/sideways for each pixel of one overflow arm, from the board edge (0) out to the outer edge."""
    out, on = [], True
    for d in range(length):
        t = max(0.0, (d - SOLID) / (length - SOLID))     # 0 at the board edge, 1 at the outer edge
        if d < SOLID: on = True
        elif on: on = rng.random() > 0.02 + 0.40 * t ** BREAK        # gaps open more often further out...
        else: on = rng.random() < 0.85 - 0.65 * t                    # ...and close less often
        side = 0
        if on and rng.random() < 0.30 * t ** 1.3: side = rng.choice((-1, 1))   # pixels knocked sideways
        out.append(side if on else None)
    return out

def build(seed=SEED):
    rng = random.Random(seed)
    g = [[False] * N for _ in range(N)]
    for vertical in (True, False):
        for pos in LINES:
            def put(along, across):
                if 0 <= along < N and 0 <= pos + across < N:
                    if vertical: g[along][pos + across] = True
                    else: g[pos + across][along] = True
            for t in range(B0, B1): put(t, 0)                                       # across the board
            for d, s in enumerate(arm(rng, B0)):                                    # out from the near edge
                if s is not None: put(B0 - 1 - d, s)
            for d, s in enumerate(arm(rng, N - B1)):                                # out from the far edge
                if s is not None: put(B1 + d, s)
    return g

def render(g, ink, bg=(0, 0, 0, 0)):
    im = Image.new('RGBA', (N * PX, N * PX), bg); d = ImageDraw.Draw(im)
    o = PX // 2   # half a pixel, so a 1-pixel line is centred on its cell boundary
    for r in range(N):
        for c in range(N):
            if g[r][c]:
                x, y = c * PX - o, r * PX - o
                d.rectangle([x, y, x + PX - 1, y + PX - 1], fill=ink)
    return im

if __name__ == '__main__':
    g = build()
    for path, ink in OUT.values():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        render(g, ink).save(path, optimize=True)
        print('wrote', path)
