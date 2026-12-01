"""Barranco de la escena familiar: una meseta de cima plana con paredes en facetas (luz de luna por la izquierda)
y el arbol de la marca sobre ella, tocando el suelo. Se ancla abajo a la derecha de la escena.
Uso: python scripts/barranco.py  ->  src/assets/brand/web/familiar-barranco.svg"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
W, H = 600, 1000
CIMA = 520  # altura de la meseta

# tonos: de la cara iluminada por la luna a la sombra (azules de la escena)
LUZ, MEDIO, SOMBRA, HONDO = '#3d4fa6', '#2a3a85', '#1b2761', '#111a45'
BORDE = '#6f82d8'  # filo de la cima, donde pega la luna
ARBOL = '#0b1433'

def p(pts):
    return 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts) + 'Z'

# contorno: cima plana (un poco inclinada), pared izquierda vertical con salientes, hasta el suelo
cima = [(118, CIMA + 8), (W, CIMA - 14)]
pared = [(118, CIMA + 8), (108, 600), (126, 660), (96, 735), (112, 820), (70, 905), (84, H)]
contorno = cima[::-1] + pared[1:] + [(W, H)]

# caras de la pared, en franjas verticales como en la referencia (de la luz a la sombra hacia dentro)
caras = [
    (LUZ, [(118, CIMA + 8), (108, 600), (126, 660), (170, 640), (176, CIMA + 6)]),
    (MEDIO, [(176, CIMA + 6), (170, 640), (126, 660), (96, 735), (150, 760), (210, 700), (236, CIMA + 2)]),
    (LUZ, [(96, 735), (112, 820), (150, 850), (176, 780), (150, 760)]),
    (SOMBRA, [(236, CIMA + 2), (210, 700), (150, 760), (176, 780), (150, 850), (230, 880), (290, 760), (320, CIMA - 2)]),
    (MEDIO, [(112, 820), (70, 905), (84, H), (190, H), (230, 880), (150, 850)]),
    (HONDO, [(320, CIMA - 2), (290, 760), (230, 880), (190, H), (W, H), (W, CIMA - 14)]),
    (SOMBRA, [(380, CIMA - 4), (360, 640), (420, 700), (470, CIMA - 8)]),
]
# grietas: trazos finos que marcan las facetas
grietas = ['M176 528L170 640L126 660', 'M236 522L210 700L150 760', 'M320 518L290 760L230 880L190 1000', 'M150 850L112 820']

# el arbol de la marca (trazo de soma-arbol.png), con la base del tronco en la cima
src = (RAIZ / 'src/lib/arbol-marca.ts').read_text(encoding='utf8')
D = re.search(r"ARBOL_D =\s*'([^']+)'", src).group(1)
K = 0.6   # el trazo mide 894 x 561; la base del tronco esta en (463, 561)
BX = 330  # x de la base del tronco sobre la meseta (la copa cabe entera: de x = 52 a 589)
BY = CIMA + 8 - 22 * (BX - 118) / (W - 118) + 4  # altura de la cima en BX, y se hunde 4 px: toca el suelo

svg = (
    '<!-- Barranco con el arbol de la marca (scripts/barranco.py) -->'
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
    f'<path fill="{HONDO}" d="{p(contorno)}"/>'
    + ''.join(f'<path fill="{c}" d="{p(pts)}"/>' for c, pts in caras)
    + f'<path fill="none" stroke="{HONDO}" stroke-opacity=".7" stroke-width="2" stroke-linejoin="round" d="{"".join(grietas)}"/>'
    # cima: una franja apenas mas clara y el filo iluminado
    + f'<path fill="{LUZ}" d="{p([(118, CIMA + 8), (W, CIMA - 14), (W, CIMA + 6), (124, CIMA + 26)])}"/>'
    + f'<path fill="none" stroke="{BORDE}" stroke-width="3" stroke-linecap="round" d="M118 {CIMA + 8}L{W} {CIMA - 14}M118 {CIMA + 8}L108 600"/>'
    + f'<path fill="{ARBOL}" fill-rule="evenodd" transform="translate({BX - 463 * K:.1f} {BY - 561 * K:.1f}) scale({K})" d="{D}"/>'
    + '</svg>'
)
out = RAIZ / 'src/assets/brand/web/familiar-barranco.svg'
out.write_text(svg, encoding='ascii')
print(out, len(svg), 'copa de', f'{BX - 463 * K:.0f}', 'a', f'{BX + (894 - 463) * K:.0f}', 'alto', f'{561 * K:.0f}')
