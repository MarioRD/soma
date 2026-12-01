"""Suelo de "Bajo el mismo árbol": lomas, pasto, plantitas, flores y piedras en silueta.

Mismas unidades que comunidad-arbol.svg (1 unidad = 1 px del árbol), así que crece con él. Es un mosaico
que se repite a lo ancho (todo el perfil usa senos con periodo W), centrado en el tronco.
  python scripts/suelo-comunidad.py
"""
import math
import random
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
W, G = 4800, 320  # ancho del mosaico y alto (comunidad-cielo usa G / 1795 del ancho del árbol)
TRONCO = W / 2 + 26  # el tronco está 26 unidades a la derecha del centro del árbol
NOCHE = '#010d18'  # night-950, el mismo de la tierra de abajo
LOMA = '#071a36'  # lomas de atrás, un poco de luna
LUNA = '#7680e6'  # moon-300, luz de borde
FLORES = ['#c9cdf7', '#ffe7c2', '#b9a3f5', '#c9cdf7', '#7df5da']

rnd = random.Random(11)
TAU = 2 * math.pi


def ola(x, k, fase):
    return math.sin(TAU * k * x / W + fase)


def cerca(x, ancho):
    """1 en el tronco, 0 lejos (también del otro lado del mosaico)"""
    d = min(abs(x - TRONCO), W - abs(x - TRONCO))
    return math.exp(-((d / ancho) ** 2))


def frente(x):
    """alto del suelo de enfrente sobre el borde de abajo: lomas suaves y una lomita en el tronco"""
    t = 58 + 16 * ola(x, 3, 1.1) + 9 * ola(x, 7, 2.3) + 4 * ola(x, 17, 0.4)
    d = min(abs(x - TRONCO), W - abs(x - TRONCO))
    lomita = 44 - 12 * min(1, (d / 520) ** 2)
    w = cerca(x, 430)
    return t * (1 - w) + lomita * w


def atras(x):
    sube = max(0.0, 46 + 34 * ola(x, 2, 0.5) + 18 * ola(x, 5, 1.3) + 8 * ola(x, 11, 2.0))
    return frente(x) + sube * (1 - cerca(x, 560))


def y(h):
    return G - h


def perfil(f, paso=24):
    pts = [(x, y(f(x))) for x in range(0, W + paso, paso)]
    d = f'M0 {G}' + ''.join(f'L{x:.0f} {yy:.1f}' for x, yy in pts) + f'L{W} {G}Z'
    borde = 'M' + 'L'.join(f'{x:.0f} {yy:.1f}' for x, yy in pts)
    return d, borde


def pasto(f, paso, alto, ancho, densidad):
    """briznas: triángulos curvos que salen del perfil, en matas"""
    d = []
    x = 0.0
    while x < W:
        mata = 0.55 + 0.45 * ola(x, 23, 0.7) * ola(x, 9, 1.9)
        if rnd.random() < densidad * (0.4 + mata):
            h = alto * (0.35 + 0.65 * rnd.random() ** 1.6) * (0.6 + 0.6 * mata)
            if cerca(x, 90) > 0.5:
                h *= 0.6
            inc = (rnd.random() - 0.5) * h * 0.7
            b = y(f(x)) + 3
            a = ancho * (0.7 + 0.6 * rnd.random())
            d.append(
                f'M{x - a / 2:.0f} {b:.0f}Q{x + inc * 0.2:.0f} {b - h * 0.55:.0f} {x + inc:.0f} {b - h:.0f}'
                f'Q{x + inc * 0.35:.0f} {b - h * 0.5:.0f} {x + a / 2:.0f} {b:.0f}Z'
            )
        x += paso * (0.6 + 0.8 * rnd.random())
    return ''.join(d)


def lejos_del_tronco(x, margen):
    return min(abs(x - TRONCO), W - abs(x - TRONCO)) > margen


def lugares(n, margen):
    xs = []
    while len(xs) < n:
        x = rnd.uniform(40, W - 40)
        if lejos_del_tronco(x, margen) and all(abs(x - o) > 70 for o in xs):
            xs.append(x)
    return xs


def helecho(x):
    """tallo curvo con hojitas a los dos lados"""
    b = y(frente(x)) + 2
    h = rnd.uniform(72, 118)
    lado = rnd.choice((-1, 1))
    tallo, hojas = [], []
    puntos = []
    for i in range(13):
        t = i / 12
        px = x + lado * h * 0.45 * t * t
        py = b - h * math.sin(t * math.pi * 0.5)
        puntos.append((px, py))
    tallo.append('M' + 'L'.join(f'{px:.0f} {py:.0f}' for px, py in puntos))
    for i in range(2, 12):
        px, py = puntos[i]
        largo = (1 - i / 13) * h * 0.32 + 4
        for s in (-1, 1):
            hx = px + s * largo * 0.85
            hy = py - largo * 0.35
            hojas.append(f'M{px:.0f} {py:.0f}Q{(px + hx) / 2:.0f} {hy - 4:.0f} {hx:.0f} {hy:.0f}Q{(px + hx) / 2:.0f} {hy + 3:.0f} {px:.0f} {py + 2:.0f}Z')
    return ''.join(tallo), ''.join(hojas)


def flor(x, color):
    b = y(frente(x)) + 2
    h = rnd.uniform(40, 86)
    inc = rnd.uniform(-10, 10)
    cx, cy = x + inc, b - h
    tallo = f'M{x:.0f} {b:.0f}Q{x + inc * 0.1:.0f} {b - h * 0.6:.0f} {cx:.0f} {cy:.0f}'
    # dos hojitas en el tallo
    hy = b - h * 0.35
    hoja = f'M{x:.0f} {hy:.0f}Q{x + 9:.0f} {hy - 9:.0f} {x + 15:.0f} {hy - 6:.0f}Q{x + 8:.0f} {hy:.0f} {x:.0f} {hy + 2:.0f}Z'
    r = rnd.uniform(5, 7.2)
    giro = rnd.random() * TAU
    petalos = ''.join(
        f'<circle cx="{cx + r * 0.95 * math.cos(giro + k * TAU / 5):.1f}" cy="{cy + r * 0.95 * math.sin(giro + k * TAU / 5):.1f}" r="{r * 0.62:.1f}"/>'
        for k in range(5)
    )
    return tallo, hoja, f'<g fill="{color}">{petalos}</g><circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r * 0.4:.1f}" fill="#f5b971"/>'


def arbusto(x):
    b = y(frente(x)) + 6
    s = rnd.uniform(1.3, 1.9)
    bolas = [(-26, -8, 16), (-10, -20, 20), (10, -24, 22), (28, -12, 17), (0, -6, 20)]
    return ''.join(f'<circle cx="{x + dx * s:.0f}" cy="{b + dy * s:.0f}" r="{r * s:.0f}"/>' for dx, dy, r in bolas)


def piedra(x):
    b = y(frente(x)) + 5
    a, h = rnd.uniform(22, 44), rnd.uniform(13, 24)
    cuerpo = f'M{x - a:.0f} {b:.0f}C{x - a:.0f} {b - h:.0f} {x - a * 0.3:.0f} {b - h * 1.2:.0f} {x + a * 0.2:.0f} {b - h:.0f}C{x + a * 0.8:.0f} {b - h * 0.8:.0f} {x + a:.0f} {b - h * 0.3:.0f} {x + a:.0f} {b:.0f}Z'
    brillo = f'M{x - a * 0.75:.0f} {b - h * 0.55:.0f}C{x - a * 0.5:.0f} {b - h * 1.05:.0f} {x:.0f} {b - h * 1.1:.0f} {x + a * 0.35:.0f} {b - h * 0.95:.0f}'
    return cuerpo, brillo


def piedritas():
    """guijarros en la tierra, apenas visibles"""
    d = []
    for _ in range(140):
        x = rnd.uniform(0, W)
        arriba = y(frente(x)) + 10
        if arriba >= G - 4:
            continue
        py = rnd.uniform(arriba, G - 3)
        rx, ry = rnd.uniform(1.5, 4.5), rnd.uniform(1, 2.4)
        d.append(f'<ellipse cx="{x:.0f}" cy="{py:.0f}" rx="{rx:.1f}" ry="{ry:.1f}"/>')
    return ''.join(d)


atras_d, atras_borde = perfil(atras)
frente_d, frente_borde = perfil(frente)
pasto_atras = pasto(atras, 10, 20, 5, 0.75)
pasto_frente = pasto(frente, 6, 40, 6, 0.9)

tallos, hojas, flores = [], [], []
for x in lugares(8, 260):
    t, h = helecho(x)
    tallos.append(t)
    hojas.append(h)
for i, x in enumerate(lugares(28, 110)):
    t, h, f = flor(x, FLORES[i % len(FLORES)])
    tallos.append(t)
    hojas.append(h)
    flores.append(f)
arbustos = ''.join(arbusto(x) for x in lugares(5, 420))
piedras = [piedra(x) for x in lugares(7, 160)]

svg = (
    '<!-- Suelo de "Bajo el mismo arbol" (scripts/suelo-comunidad.py) -->'
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {G}" width="{W}" height="{G}">'
    # lomas de atrás, con la luz de la luna en el borde
    f'<path fill="{LOMA}" d="{atras_d}"/><path fill="{LOMA}" d="{pasto_atras}"/>'
    f'<path fill="none" stroke="{LUNA}" stroke-opacity=".28" stroke-width="2" d="{atras_borde}"/>'
    # suelo de enfrente
    f'<g fill="{NOCHE}">{arbustos}<path d="{frente_d}"/><path d="{pasto_frente}"/><path d="{"".join(hojas)}"/></g>'
    f'<path fill="none" stroke="{NOCHE}" stroke-width="3" stroke-linecap="round" d="{"".join(tallos)}"/>'
    f'<path fill="none" stroke="{LUNA}" stroke-opacity=".16" stroke-width="1.5" d="{frente_borde}"/>'
    + ''.join(f'<path fill="#06172b" d="{c}"/><path fill="none" stroke="{LUNA}" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round" d="{b}"/>' for c, b in piedras)
    + f'<g opacity=".9">{"".join(flores)}</g>'
    f'<g fill="#0a2036" opacity=".7">{piedritas()}</g>'
    '</svg>'
)
salida = RAIZ / 'src/assets/brand/web/comunidad-suelo.svg'
salida.write_text(svg, encoding='utf8')
print('bytes', len(svg))
