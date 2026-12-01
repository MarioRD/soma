"""Árbol de "Bajo el mismo árbol": el árbol del logo a resolución completa sobre un montículo.
Se traza (potrace) desde el logo original soma-arbol.png (2048 px), que vive en el historial de git:
así el árbol grande se ve nítido (el trazo de src/lib/arbol-marca.ts es a media resolución, para el hero).
Uso: python scripts/arbol-comunidad.py  ->  src/assets/brand/web/comunidad-arbol.svg
Requiere: pip install potracer pillow numpy"""
import io
import subprocess
from pathlib import Path

import numpy as np
import potrace
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
NOCHE = '#010d18'  # --color-night-950: el suelo de la sección es del mismo color
LOGO = '46a4122~1:src/assets/brand/soma-arbol.png'  # el commit anterior al que quitó los PNG

png = subprocess.run(['git', 'show', LOGO], cwd=RAIZ, capture_output=True, check=True).stdout
im = np.asarray(Image.open(io.BytesIO(png)).convert('RGB')).astype(int)

# el árbol: lo oscuro dentro de la luna (el cielo es azul claro; estrellas y firma son blancas),
# por encima de la línea del suelo del logo
C, R = 1024, 935
SUELO = 1736
yy, xx = np.mgrid[0 : im.shape[0], 0 : im.shape[1]]
arbol = (im[..., 2] < 100) & ((xx - C) ** 2 + (yy - C) ** 2 < R**2) & (yy < SUELO)
# cerca del suelo solo queda el tronco (fuera, las lomas del logo)
arbol &= (yy < 1660) | ((xx > 880) & (xx < 1250))
ys, xs = np.nonzero(arbol)
x0, x1, y0 = xs.min() - 4, xs.max() + 4, ys.min() - 4
recorte = arbol[y0:SUELO, x0:x1]
W, H_ARBOL = recorte.shape[1], recorte.shape[0]

# potrace traza lo negro: árbol = 0
bmp = potrace.Bitmap(np.where(recorte, 0, 255).astype(np.uint8))
ruta = bmp.trace(turdsize=6, alphamax=1.0, opticurve=True, opttolerance=0.25)


def p(pt):
    return f'{pt.x:.0f} {pt.y:.0f}'


partes = []
for curva in ruta:
    d = f'M{p(curva.start_point)}'
    for s in curva.segments:
        d += f'L{p(s.c)}L{p(s.end_point)}' if s.is_corner else f'C{p(s.c1)} {p(s.c2)} {p(s.end_point)}'
    partes.append(d + 'Z')
D = ''.join(partes)

# base del tronco: el centro de lo oscuro en una de las últimas filas del árbol
fila = np.nonzero(recorte[-12])[0]
cerca = fila[(fila > W * 0.4) & (fila < W * 0.65)]
TX = int(np.median(cerca)) if len(cerca) else W // 2
H = H_ARBOL + 30
monticulo = (
    f'M0 {H}L0 {H - 16}C{W * 0.2:.0f} {H - 22} {W * 0.37:.0f} {H_ARBOL - 8} {TX - 70} {H_ARBOL - 6}'
    f'C{TX - 20} {H_ARBOL - 10} {TX + 20} {H_ARBOL - 10} {TX + 70} {H_ARBOL - 6}'
    f'C{W * 0.67:.0f} {H_ARBOL - 8} {W * 0.8:.0f} {H - 22} {W} {H - 16}L{W} {H}Z'
)
svg = (
    '<!-- Copa de "Bajo el mismo arbol" (scripts/arbol-comunidad.py) -->'
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
    f'<path fill="{NOCHE}" fill-rule="evenodd" d="{D}"/>'
    f'<path fill="{NOCHE}" d="{monticulo}"/>'
    '</svg>'
)
(RAIZ / 'src/assets/brand/web/comunidad-arbol.svg').write_text(svg, encoding='ascii')
print('viewBox', W, H, 'tronco en x', TX, 'bytes', len(svg))
