"""Atardecer en el mar (escena de terapia familiar del recorrido), trazado en SVG por codigo.
Colores: malva, coral, naranja, sol amarillo y mar violeta; palmeras que enmarcan, montes en el horizonte,
rocas en primer plano y nubes en franjas.
Uso: python scripts/atardecer.py src/assets/brand/web  ->  atardecer-cielo.svg, atardecer-mar.svg (1600x900,
mismo encuadre), atardecer-izq.svg y atardecer-der.svg (palmeras y rocas, 620x1300)."""
import math, random, sys
OUT = sys.argv[1]

# ── paleta ──
CIELO = [(0, '#561b5c'), (.22, '#73225f'), (.42, '#992c66'), (.6, '#c03f68'), (.75, '#df5c5c'), (.87, '#f07d4b'), (.95, '#f8a148'), (1, '#fcc257')]
MAR = [(0, '#f9a94a'), (.05, '#f28846'), (.18, '#df6753'), (.42, '#b44468'), (.72, '#852d66'), (1, '#5b1f5c')]
SOL_A, SOL_B = '#fff6a8', '#ffd447'
MONTE, MONTE_LUZ, MONTE_LEJOS = '#8a3570', '#b44f78', '#a9477a'
SIL = '#3b1140'      # siluetas del frente (palmeras)
SIL2 = '#4f1850'     # frondas de atrás
ROCA, ROCA_MED, ROCA_LUZ, ROCA_BORDE = '#45144a', '#5e1f58', '#7f2d62', '#c4566c'
TRONCO_LUZ = '#6a2559'

W, H, HZ = 1600, 900, 620
SOL = (880, 112)

def f(v):
    return f'{v:.0f}' if abs(v - round(v)) < 0.05 else f'{v:.1f}'

def poli(pts):
    return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts) + 'Z'

def bez(p0, p1, p2, t):
    return ((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1])

def dbez(p0, p1, p2, t):
    x = 2*(1-t)*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0]); y = 2*(1-t)*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1])
    m = math.hypot(x, y) or 1
    return x/m, y/m

def grad(id_, stops, y0, y1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{id_}" x1="0" y1="{y0}" x2="0" y2="{y1}" gradientUnits="userSpaceOnUse">{s}</linearGradient>'

# ═════════════ cielo: degradado, sol, nubes en franjas y montes ═════════════
random.seed(5)

def franja(x, y, w, h):
    """Nube larga y fina de ilustración: lomo suave arriba, base recta."""
    r = h / 2
    return (f'M{f(x)} {f(y)}H{f(x+w)}a{f(r)} {f(r)} 0 0 0 {f(-r*1.2)} {f(-h*0.9)}'
            f'C{f(x+w*0.7)} {f(y-h*1.5)} {f(x+w*0.45)} {f(y-h*1.1)} {f(x+w*0.35)} {f(y-h)}'
            f'C{f(x+w*0.2)} {f(y-h*0.95)} {f(x+r*2)} {f(y-h*0.7)} {f(x)} {f(y)}Z')

nubes = []
for y, x, w, h, c, o in [
    (88, -60, 760, 16, '#7d2a6a', .55), (128, 520, 900, 13, '#8a2f6c', .5), (150, 1180, 520, 18, '#8a2f6c', .45),
    (212, 120, 620, 12, '#a43a6d', .5), (246, 860, 820, 15, '#a83c6c', .45), (300, -40, 520, 14, '#bd4a6c', .45),
    (338, 1060, 600, 12, '#c8506a', .45), (392, 380, 700, 11, '#d6606a', .4), (446, 1180, 480, 10, '#e47364', .4),
    (470, -20, 560, 12, '#e06a62', .38), (520, 520, 360, 8, '#f08c5a', .35), (548, 1240, 420, 9, '#f6a05a', .35),
]:
    nubes.append(f'<path fill="{c}" fill-opacity="{o}" d="{franja(x, y, w, h)}"/>')
    # brillo cálido en la base de cada franja (como en la referencia)
    nubes.append(f'<rect x="{f(x+w*0.12)}" y="{f(y-2)}" width="{f(w*0.7)}" height="2.4" rx="1.2" fill="#ffc07a" fill-opacity="{o*0.55:.2f}"/>')

def cordillera(x0, x1, picos, base=HZ + 4, lado=1):
    """Montes con la ladera que mira al sol más clara (lado = 1: el sol a la derecha)."""
    pts = [(x0, base)] + picos + [(x1, base)]
    sombra = poli(pts)
    luz = []
    for (px, py), (qx, qy) in zip(pts, pts[1:]):
        # tramo de ladera que mira al sol
        if (lado > 0 and qy > py) or (lado < 0 and qy < py):
            if (lado > 0 and qy > py):
                a, b = (px, py), (qx, qy)
            else:
                a, b = (qx, qy), (px, py)
            m = ((a[0]+b[0])/2 - lado*18, (a[1]+b[1])/2 + 10)
            luz.append(poli([a, b, (b[0] - lado*30, b[1]), m]))
    return sombra, ''.join(luz)

lejos_i = poli([(-20, HZ+4), (90, 586), (180, 600), (300, 566), (420, 596), (520, 584), (640, HZ+4)])
lejos_d = poli([(1040, HZ+4), (1150, 590), (1260, 572), (1380, 592), (1500, 560), (1620, 596), (1620, HZ+4)])
mi_s, mi_l = cordillera(-20, 560, [(60, 600), (150, 572), (230, 584), (330, 548), (430, 590), (500, 602)], lado=1)
md_s, md_l = cordillera(1080, 1620, [(1150, 604), (1240, 580), (1330, 556), (1420, 586), (1520, 552), (1620, 576)], lado=-1)

sx, sr = SOL
cielo = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">'
    '<defs>'
    + grad('c', CIELO, 0, HZ)
    + f'<radialGradient id="h" cx="{sx}" cy="{HZ}" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe27a" stop-opacity=".85"/><stop offset=".25" stop-color="#ffb35a" stop-opacity=".45"/><stop offset=".6" stop-color="#f07d4b" stop-opacity=".12"/><stop offset="1" stop-color="#f07d4b" stop-opacity="0"/></radialGradient>'
    + f'<linearGradient id="s" x1="0" y1="{HZ-sr}" x2="0" y2="{HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{SOL_A}"/><stop offset="1" stop-color="{SOL_B}"/></linearGradient>'
    '</defs>'
    f'<rect width="{W}" height="{H}" fill="url(#c)"/>'
    f'<circle cx="{sx}" cy="{HZ}" r="620" fill="url(#h)"/>'
    + ''.join(nubes)
    + f'<circle cx="{sx}" cy="{HZ}" r="{sr*1.55:.0f}" fill="#ffd86a" fill-opacity=".14"/>'
    f'<circle cx="{sx}" cy="{HZ}" r="{sr*1.25:.0f}" fill="#ffe27a" fill-opacity=".22"/>'
    f'<circle cx="{sx}" cy="{HZ}" r="{sr}" fill="url(#s)"/>'
    f'<path fill="{MONTE_LEJOS}" fill-opacity=".7" d="{lejos_i}{lejos_d}"/>'
    f'<path fill="{MONTE}" d="{mi_s}{md_s}"/>'
    f'<path fill="{MONTE_LUZ}" d="{mi_l}{md_l}"/>'
    f'<rect y="{HZ}" width="{W}" height="{H-HZ}" fill="{MAR[0][1]}"/>'
    '</svg>'
)

# ═════════════ mar: degradado, línea del horizonte, reflejos del sol y orilla ═════════════
random.seed(11)
reflejos = []
for k in range(22):
    y = HZ + 6 + k * (k + 6) * 0.5
    h = 2 + k * 0.24
    abre = 60 + k * 15
    for j in range(2):
        w = sr * 2 * (0.3 + random.random() * 0.7) * (26 - k) / 26
        c = '#fff1a0' if k < 6 else '#ffd15a' if k < 13 else '#f8a94e'
        reflejos.append(f'<rect x="{f(sx - w/2 + (random.random()-.5)*abre)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(h/2)}" fill="{c}" fill-opacity="{max(.18, .9 - k*.032):.2f}"/>')
    # brillos sueltos en el resto del agua
    for _ in range(2):
        reflejos.append(f'<rect x="{f(random.random()*W)}" y="{f(y+3)}" width="{f(30 + random.random()*110)}" height="{f(h*0.7)}" rx="{f(h*0.35)}" fill="#f6a05e" fill-opacity=".22"/>')
orilla = f'M0 {H}V842C220 828 420 852 640 846S1080 826 1300 840 1520 850 {W} 838V{H}Z'
espuma = 'M0 842C220 828 420 852 640 846S1080 826 1300 840 1520 850 1600 838'
mar = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">'
    '<defs>' + grad('m', MAR, HZ, H) + '</defs>'
    f'<rect y="{HZ}" width="{W}" height="{H-HZ}" fill="url(#m)"/>'
    f'<rect x="{sx-230}" y="{HZ}" width="460" height="3" rx="1.5" fill="#fff6c0"/>'
    + ''.join(reflejos)
    + f'<path fill="{ROCA_MED}" d="{orilla}"/>'
    f'<path fill="none" stroke="#f4a070" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round" d="{espuma}"/>'
    '</svg>'
)

# ═════════════ palmeras y rocas (frente), en unidades de pantalla: alto 1000, horizonte en y = 689 ═════════════
def fronda(c, ang, L, caida, n=26, ancho=0.24, rnd=random):
    """Hoja de palma: nervio curvo que cae por su peso y foliolos finos en sierra a los dos lados."""
    a = math.radians(ang)
    d = (math.cos(a), math.sin(a))
    p0 = c
    p1 = (c[0] + d[0]*L*0.55, c[1] + d[1]*L*0.55 - L*0.22)
    p2 = (c[0] + d[0]*L, c[1] + d[1]*L + caida*L)
    up, dn = [], []
    for i in range(n):
        s = 0.08 + 0.9*i/(n-1)
        x, y = bez(p0, p1, p2, s)
        tx, ty = dbez(p0, p1, p2, s)
        nx, ny = ty, -tx
        if ny > 0: nx, ny = -nx, -ny
        ln = L*ancho*math.sin(math.pi*min(1.0, s*1.03))**0.5*(1 - 0.25*s)*(0.8 + 0.35*rnd.random())
        xv, yv = bez(p0, p1, p2, max(0.0, s - 0.022))
        up += [(xv + nx*1.6, yv + ny*1.6), (x + nx*ln*0.5 + tx*ln*0.7, y + ny*ln*0.5 + ty*ln*0.7 + ln*0.35)]
        dn += [(xv - nx*1.6, yv - ny*1.6), (x - nx*ln*0.75 + tx*ln*0.55, y - ny*ln*0.75 + ty*ln*0.55 + ln*0.8)]
    tx, ty = dbez(p0, p1, p2, 0)
    nx, ny = ty, -tx
    if ny > 0: nx, ny = -nx, -ny
    pts = [(p0[0] + nx*3, p0[1] + ny*3)] + up + [p2]
    for k in range(len(dn) - 1, -1, -2):
        pts += [dn[k], dn[k-1]]
    pts.append((p0[0] - nx*3, p0[1] - ny*3))
    return poli(pts)

def tronco(base, top, ctrl, w0, w1, n=22):
    """Tronco curvo y afinado, con los anillos marcados como trazos (lado iluminado más claro)."""
    izq, der, anillos, luz = [], [], [], []
    for i in range(n + 1):
        t = i/n
        x, y = bez(base, ctrl, top, t)
        tx, ty = dbez(base, ctrl, top, t)
        nx, ny = -ty, tx
        w = (w0 + (w1 - w0)*t**0.8)/2 * (1 + 0.6*max(0, 0.1 - t)/0.1)
        izq.append((x + nx*w, y + ny*w)); der.append((x - nx*w, y - ny*w))
        luz.append((x + nx*w*0.15, y + ny*w*0.15))
        if 0 < i < n:
            # anillo: un arco corto de lado a lado
            a, b = (x + nx*w*0.95, y + ny*w*0.95), (x - nx*w*0.95, y - ny*w*0.95)
            m = (x + tx*w*0.35, y + ty*w*0.35)
            anillos.append(f'M{f(a[0])} {f(a[1])}Q{f(m[0])} {f(m[1])} {f(b[0])} {f(b[1])}')
    cuerpo = poli(izq + der[::-1])
    return cuerpo, poli(luz + der[::-1]), ''.join(anillos)

def palmera(base, top, ctrl, w0, w1, hojas, atras=(), lado=1, rnd=random):
    cuerpo, cara, anillos = tronco(base, top, ctrl, w0, w1)
    fr_atras = ''.join(fronda(top, a, L, c, rnd=rnd) for a, L, c in atras)
    fr = ''.join(fronda(top, a, L, c, rnd=rnd) for a, L, c in hojas)
    r = w1*1.3
    copa = f'M{f(top[0]-r)} {f(top[1])}a{f(r)} {f(r)} 0 1 0 {f(2*r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2*r)} 0Z'
    cocos = ''
    for dx, dy in ((-w1*0.8, w1*1.4), (w1*0.7, w1*1.5), (0, w1*1.9)):
        rc = w1*0.6
        cx, cy = top[0] + dx, top[1] + dy
        cocos += f'M{f(cx-rc)} {f(cy)}a{f(rc)} {f(rc)} 0 1 0 {f(2*rc)} 0a{f(rc)} {f(rc)} 0 1 0 {f(-2*rc)} 0Z'
    return (f'<path fill="{SIL2}" d="{fr_atras}"/>'
            f'<path fill="{SIL}" d="{cuerpo}"/>'
            f'<path fill="{TRONCO_LUZ}" fill-opacity=".55" d="{cara}"/>'
            f'<path fill="none" stroke="{SIL}" stroke-width="2.2" stroke-linecap="round" d="{anillos}"/>'
            f'<path fill="{SIL}" d="{fr}{copa}{cocos}"/>')

def roca(contorno, facetas, bordes):
    """Roca de ilustración: silueta oscura, caras iluminadas por el sol y un filo cálido."""
    return (f'<path fill="{ROCA}" d="{poli(contorno)}"/>'
            + f'<path fill="{ROCA_MED}" d="{"".join(poli(p) for p in facetas[0])}"/>'
            + f'<path fill="{ROCA_LUZ}" d="{"".join(poli(p) for p in facetas[1])}"/>'
            + f'<path fill="none" stroke="{ROCA_BORDE}" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="{"".join("M" + "L".join(f"{f(x)} {f(y)}" for x, y in b) for b in bordes)}"/>')

def hojas_anchas(x, y, s, angs, rnd=random):
    """Hojas grandes de arbusto (como en la esquina de la referencia 1), con su nervio."""
    d, nervios = [], []
    for a in angs:
        r = math.radians(a)
        L = s*(110 + rnd.random()*40)
        w = L*0.22
        dx, dy = math.cos(r), math.sin(r)
        px, py = -dy, dx
        tip = (x + dx*L, y + dy*L + L*0.12)
        c1 = (x + dx*L*0.45 + px*w, y + dy*L*0.45 + py*w)
        c2 = (x + dx*L*0.45 - px*w, y + dy*L*0.45 - py*w)
        d.append(f'M{f(x)} {f(y)}Q{f(c1[0])} {f(c1[1])} {f(tip[0])} {f(tip[1])}Q{f(c2[0])} {f(c2[1])} {f(x)} {f(y)}Z')
        nervios.append(f'M{f(x)} {f(y)}Q{f(x + dx*L*0.5)} {f(y + dy*L*0.5 + L*0.03)} {f(tip[0])} {f(tip[1])}')
    return (f'<path fill="{SIL}" d="{"".join(d)}"/>'
            f'<path fill="none" stroke="{TRONCO_LUZ}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round" d="{"".join(nervios)}"/>')

HP = 1000
# ── izquierda: dos palmeras que se inclinan hacia el mar, sobre rocas ──
rnd = random.Random(21)
izq_w = 620
izq = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -300 {izq_w} {HP + 300}">'
    + palmera((62, 900), (300, 150), (90, 420), 30, 13,
              [(-170, 250, 0.3), (-140, 200, 0.12), (-104, 170, 0.1), (-60, 210, 0.2), (-22, 270, 0.42), (14, 260, 0.62), (44, 210, 0.75), (150, 230, 0.55), (176, 250, 0.45)],
              atras=[(-80, 190, 0.05), (70, 190, 0.7), (120, 210, 0.7)], rnd=rnd)
    + palmera((30, 930), (150, 470), (40, 650), 22, 10,
              [(-178, 190, 0.38), (-130, 150, 0.12), (-80, 140, 0.12), (-36, 180, 0.3), (2, 200, 0.55), (34, 170, 0.72), (160, 170, 0.6)],
              atras=[(-100, 140, 0.1), (100, 150, 0.75)], rnd=rnd)
    + roca([(0, 760), (70, 744), (150, 780), (230, 800), (300, 850), (360, 930), (400, HP), (0, HP)],
           [[[(70, 744), (150, 780), (120, 860), (40, 840)], [(230, 800), (300, 850), (250, 900)]],
            [[(150, 780), (230, 800), (250, 900), (120, 860)], [(300, 850), (360, 930), (290, 950), (250, 900)]]],
           [[(70, 744), (150, 780), (230, 800), (300, 850), (360, 930)]])
    + hojas_anchas(40, 980, 1.0, [-150, -120, -95, -70, -40], rnd=rnd)
    + '</svg>'
)

# ── derecha: un acantilado con una palmera alta que se curva hacia dentro y arbustos de hojas grandes ──
rnd = random.Random(7)
der_w = 620
der = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -300 {der_w} {HP + 300}">'
    + roca([(der_w, 600), (560, 612), (500, 650), (430, 700), (380, 760), (300, 820), (250, 900), (220, HP), (der_w, HP)],
           [[[(560, 612), (500, 650), (520, 720), (590, 700)], [(380, 760), (300, 820), (340, 860), (420, 820)]],
            [[(500, 650), (430, 700), (450, 780), (520, 720)], [(300, 820), (250, 900), (310, 920), (340, 860)]]],
           [[(der_w, 600), (560, 612), (500, 650), (430, 700), (380, 760), (300, 820), (250, 900)]])
    + palmera((560, 640), (330, 110), (560, 300), 30, 13,
              [(-8, 250, 0.3), (-40, 200, 0.12), (-76, 170, 0.1), (-120, 210, 0.2), (-158, 270, 0.42), (166, 260, 0.62), (136, 210, 0.75), (30, 230, 0.55), (4, 250, 0.45)],
              atras=[(-100, 190, 0.05), (110, 190, 0.7), (60, 210, 0.7)], rnd=rnd)
    + palmera((600, 620), (470, 400), (600, 480), 20, 9,
              [(-2, 170, 0.38), (-50, 150, 0.12), (-100, 140, 0.12), (-144, 180, 0.3), (178, 200, 0.55), (146, 170, 0.72), (20, 170, 0.6)],
              atras=[(-80, 140, 0.1), (80, 150, 0.75)], rnd=rnd)
    + hojas_anchas(520, 1000, 1.25, [-160, -135, -110, -88, -64, -40], rnd=rnd)
    + hojas_anchas(330, 1010, 0.8, [-150, -120, -90, -60], rnd=rnd)
    + '</svg>'
)

for nombre, svg in [('cielo', cielo), ('mar', mar), ('izq', izq), ('der', der)]:
    open(f'{OUT}/atardecer-{nombre}.svg', 'w', encoding='ascii').write(svg)
    print(nombre, len(svg))
