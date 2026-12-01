"""Árbol de "Bajo el mismo árbol": la copa de la marca sobre un montículo y, aparte, sus raíces de luz.
Las dos piezas comparten el ancho (894) y la x del tronco (463): puestas una bajo la otra al mismo ancho, encajan.
Uso: python scripts/arbol-comunidad.py
  -> src/assets/brand/web/comunidad-arbol.svg   (copa, silueta en night-950)
  -> src/assets/brand/web/comunidad-raices.svg  (raíces, trazos de aurora que se apagan al bajar)"""
import math
import random
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
W = 894
TX, TY = 463, 561  # base del tronco en el trazo de la marca
NOCHE = '#010d18'  # --color-night-950: el suelo de la sección es del mismo color

src = (RAIZ / 'src/lib/arbol-marca.ts').read_text(encoding='utf8')
D = re.search(r"ARBOL_D =\s*'([^']+)'", src).group(1)

# ── copa: el árbol y un montículo suave que llega a los dos bordes ──
H_ARBOL = 600
monticulo = (
    f'M0 {H_ARBOL}L0 588C180 584 330 566 {TX - 40} {TY - 2}'
    f'C{TX - 10} {TY - 5} {TX + 10} {TY - 5} {TX + 40} {TY - 2}'
    f'C600 566 720 584 {W} 588L{W} {H_ARBOL}Z'
)
arbol = (
    '<!-- Copa de "Bajo el mismo arbol" (scripts/arbol-comunidad.py) -->'
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H_ARBOL}">'
    f'<path fill="{NOCHE}" fill-rule="evenodd" d="{D}"/>'
    f'<path fill="{NOCHE}" d="{monticulo}"/>'
    '</svg>'
)
(RAIZ / 'src/assets/brand/web/comunidad-arbol.svg').write_text(arbol, encoding='ascii')

# ── raíces: ramificación desde la base del tronco, hacia abajo y a los lados ──
H_RAIZ = 760
rnd = random.Random(11)
trazos: list[tuple[float, str]] = []  # (grosor, d)


def raiz(x, y, ang, largo, grosor, nivel):
    if nivel > 4 or largo < 18 or grosor < 0.7:
        return
    # una curva con un poco de serpenteo
    pasos = 3
    d = f'M{x:.0f} {y:.0f}'
    px, py, a = x, y, ang
    for _ in range(pasos):
        a += rnd.uniform(-0.28, 0.28)
        nx = px + math.cos(a) * largo / pasos
        ny = py + math.sin(a) * largo / pasos
        cx = (px + nx) / 2 + rnd.uniform(-6, 6)
        cy = (py + ny) / 2 + rnd.uniform(-4, 4)
        d += f'Q{cx:.0f} {cy:.0f} {nx:.0f} {ny:.0f}'
        px, py = nx, ny
    trazos.append((grosor, d))
    hijos = 2 if nivel < 2 else rnd.choice((1, 2, 2))
    for k in range(hijos):
        abre = (k - (hijos - 1) / 2) * rnd.uniform(0.35, 0.6)
        na = a + abre
        # las raíces no suben: se quedan entre los lados y abajo
        na = max(0.12, min(math.pi - 0.12, na))
        raiz(px, py, na, largo * rnd.uniform(0.62, 0.8), grosor * 0.64, nivel + 1)


# raíces principales: un abanico desde el tronco
for ang, largo in ((0.32, 190), (0.75, 170), (1.25, 210), (1.62, 230), (1.95, 200), (2.45, 175), (2.86, 195)):
    raiz(TX + (ang - 1.57) * 10, 2, ang, largo, 7.5, 0)

grupos = []
# halo ancho y tenue + trazo fino y claro: brillan sin filtros (barato de pintar)
for mult, op in ((3.2, 0.16), (1.0, 0.9)):
    paths = ''.join(f'<path stroke-width="{max(0.6, g * mult):.1f}" d="{d}"/>' for g, d in trazos)
    grupos.append(f'<g fill="none" stroke="url(#luz)" stroke-linecap="round" stroke-opacity="{op}">{paths}</g>')

raices = (
    '<!-- Raices de "Bajo el mismo arbol" (scripts/arbol-comunidad.py) -->'
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H_RAIZ}">'
    f'<defs><radialGradient id="luz" gradientUnits="userSpaceOnUse" cx="{TX}" cy="0" r="{H_RAIZ * 0.95:.0f}">'
    '<stop offset="0" stop-color="#7df5da"/>'  # aurora-300
    '<stop offset=".35" stop-color="#2ee6c0" stop-opacity=".75"/>'  # aurora-400
    '<stop offset=".7" stop-color="#1a7fd1" stop-opacity=".4"/>'  # glacier-500
    '<stop offset="1" stop-color="#7680e6" stop-opacity="0"/>'  # moon-300
    '</radialGradient></defs>'
    + ''.join(grupos)
    + '</svg>'
)
(RAIZ / 'src/assets/brand/web/comunidad-raices.svg').write_text(raices, encoding='utf8')
print('copa', len(arbol), 'raíces', len(raices), 'trazos', len(trazos))
