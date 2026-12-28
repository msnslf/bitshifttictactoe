# Builds assets/sprites/digits.png from the Minesweeper font's own pixel grid.
# Run from the project folder: python3 tools/make_sprites.py   (needs Pillow; fontTools + brotli to read the .woff2)
#
# Layout: 256x256 frames, 4 per row, left to right.
#   rows 0-2  placing 0, 1, T: a 3x3 "pixel" image (5 of 9 squares filled) morphing pixel by pixel into the glyph
#   rows 3-5  converting 1>0, 1>T, 0>T; the game plays a row backwards for the opposite morph
import io, os, random
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONT = os.path.join(ROOT, 'assets/minesweeper.otf.woff2/minesweeper.otf.woff2')
OUT = os.path.join(ROOT, 'assets/sprites/digits.png')

def load_font_bytes():
    from fontTools.ttLib import TTFont
    f = TTFont(FONT); f.flavor = None
    buf = io.BytesIO(); f.save(buf); buf.seek(0)
    return buf
FONT_BYTES = load_font_bytes()

G = 16          # frame is a 16x16 grid of font pixels
PX = 16         # screen pixels per font pixel -> 256x256 frames
FRAMES = 4
INK = (26, 33, 48, 255)   # --ink from style.css

def glyph_bits(ch):
    f = ImageFont.truetype(io.BytesIO(FONT_BYTES.getvalue()), 256)          # 125 font units = 16 px = one font pixel
    im = Image.new('L', (400, 400), 0)
    ImageDraw.Draw(im).text((20, 20), ch, font=f, fill=255)
    x0, y0, x1, y1 = im.getbbox()
    w, h = round((x1 - x0) / 16), round((y1 - y0) / 16)
    bits = [[im.getpixel((x0 + 8 + 16 * c, y0 + 8 + 16 * r)) > 128 for c in range(w)] for r in range(h)]
    # place in the 16x16 frame, centred
    ox, oy = (G - w) // 2, (G - h) // 2
    grid = [[False] * G for _ in range(G)]
    for r in range(h):
        for c in range(w):
            grid[oy + r][ox + c] = bits[r][c]
    return grid

def dots():
    # 3x3 "pixel" image, 5 of the 9 squares filled (corners + centre), each square 3x3 font pixels
    grid = [[False] * G for _ in range(G)]
    o = 3
    for br in range(3):
        for bc in range(3):
            if (br + bc) % 2 == 0:
                for r in range(3):
                    for c in range(3):
                        grid[o + br * 3 + r][o + bc * 3 + c] = True
    return grid

def morph(a, b, seed):
    """FRAMES frames from a to b, flipping the differing pixels one by one in a fixed random order."""
    diff = [(r, c) for r in range(G) for c in range(G) if a[r][c] != b[r][c]]
    random.Random(seed).shuffle(diff)
    out = []
    for f in range(FRAMES):
        n = round(len(diff) * f / (FRAMES - 1))
        g = [row[:] for row in a]
        for r, c in diff[:n]:
            g[r][c] = b[r][c]
        out.append(g)
    return out

GL = {ch: glyph_bits(ch) for ch in '01T'}
ROWS = [
    ('place 0', morph(dots(), GL['0'], 1)),
    ('place 1', morph(dots(), GL['1'], 2)),
    ('place T', morph(dots(), GL['T'], 3)),
    ('1 > 0',   morph(GL['1'], GL['0'], 4)),
    ('1 > T',   morph(GL['1'], GL['T'], 5)),
    ('0 > T',   morph(GL['0'], GL['T'], 6)),
]

sheet = Image.new('RGBA', (FRAMES * G * PX, len(ROWS) * G * PX), (0, 0, 0, 0))
d = ImageDraw.Draw(sheet)
for ri, (_, frames) in enumerate(ROWS):
    for fi, g in enumerate(frames):
        for r in range(G):
            for c in range(G):
                if g[r][c]:
                    x, y = (fi * G + c) * PX, (ri * G + r) * PX
                    d.rectangle([x, y, x + PX - 1, y + PX - 1], fill=INK)
sheet.save(OUT, optimize=True)

for name, fr in ROWS:
    print(name, [sum(map(sum, g)) for g in fr])
