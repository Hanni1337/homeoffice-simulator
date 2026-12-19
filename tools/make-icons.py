"""Erzeugt die App-Symbole (icons/*.png) im Pixel-Look des Startscreen-Logos.

Aufruf im Repo-Ordner:  python3 tools/make-icons.py   (braucht Pillow)
Gleiche 5×7-Pixelschrift und Farbverläufe wie drawLogo() in src/render.js.
"""
from pathlib import Path
from PIL import Image

L = lambda s: s.split(' ')
FONT = {
    'H': L('#...# #...# #...# ##### #...# #...# #...#'),
    'O': L('.###. #...# #...# #...# #...# #...# .###.'),
    'S': L('.#### #.... #.... .###. ....# ....# ####.'),
    'I': L('.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.'),
    'M': L('#...# ##.## #.#.# #.#.# #...# #...# #...#'),
}
WARM = ['#fcf47c', '#fce454', '#fccc3c', '#fcac34', '#fc8c2c', '#f06c2c', '#e04c2c']
COOL = ['#dcfcfc', '#9cecfc', '#6cdcfc', '#3cbcf4', '#2c9cec', '#2c7cdc', '#2c5cc4']
GRID = 64  # logisches Raster, wird ganzzahlig hochskaliert


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def word(px, text, x, y, scale, colors, shadow, off):
    def draw(dx, dy, color_of_row):
        cx = x + dx
        for ch in text:
            for ry, row in enumerate(FONT[ch]):
                for rx, c in enumerate(row):
                    if c == '#':
                        for sy in range(scale):
                            for sx in range(scale):
                                px[cx + rx * scale + sx, y + dy + ry * scale + sy] = color_of_row(ry)
            cx += 6 * scale
    draw(off, off, lambda ry: hexrgb(shadow))
    draw(0, 0, lambda ry: hexrgb(colors[ry]))


def width(text, scale):
    return (len(text) * 6 - 1) * scale


def make():
    img = Image.new('RGBA', (GRID, GRID), hexrgb('#000000'))
    px = img.load()
    # Inhalt bleibt in der sicheren Mitte (80 %), damit runde/eckige Masken nichts abschneiden
    top = 12
    word(px, 'HO', (GRID - width('HO', 3)) // 2, top, 3, WARM, '#5c1c6c', 2)
    word(px, 'SIM', (GRID - width('SIM', 2)) // 2, top + 21 + 4, 2, COOL, '#1c2c6c', 1)
    return img


def make_small():
    """Eigenes 32er-Raster für das Browser-Tab-Symbol (halbierte Schrift)."""
    img = Image.new('RGBA', (32, 32), hexrgb('#000000'))
    px = img.load()
    word(px, 'HO', (32 - width('HO', 2)) // 2, 4, 2, WARM, '#5c1c6c', 1)
    word(px, 'SIM', (32 - width('SIM', 1)) // 2, 21, 1, COOL, '#1c2c6c', 1)
    return img


def main():
    out = Path(__file__).resolve().parent.parent / 'icons'
    out.mkdir(exist_ok=True)
    make_small().convert('RGB').save(out / 'favicon-32.png', optimize=True)
    print('geschrieben:', out / 'favicon-32.png')
    base = make()
    for size in (180, 192, 512):
        scale = max(1, size // GRID)
        big = base.resize((GRID * scale, GRID * scale), Image.NEAREST)
        if big.width != size:  # 180 ist kein Vielfaches von 64: mittig auf schwarzen Grund
            canvas = Image.new('RGBA', (size, size), hexrgb('#000000'))
            canvas.paste(big, ((size - big.width) // 2, (size - big.height) // 2))
            big = canvas
        name = 'apple-touch-icon.png' if size == 180 else f'icon-{size}.png'
        big.convert('RGB').save(out / name, optimize=True)
        print('geschrieben:', out / name)


if __name__ == '__main__':
    main()
