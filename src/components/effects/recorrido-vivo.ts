/**
 * Parte viva del recorrido del infinito (se carga aparte, solo cerca de la pantalla y sin reduced-motion):
 * - Escenario fijo de una pantalla con paso por gestos: cada gesto (rueda, dedo o teclado) lleva la cámara
 *   a la parada siguiente en un vuelo continuo; los fondos se funden de una escena a otra y cada tarjeta
 *   entra con un fundido. En los extremos, el scroll sale normal. Puntos para saltar a cada parada.
 * - Cinta ∞ en WebGL (sin librerías), fija en el espacio: la cámara vuela junto a ella como un dron, de
 *   cerca, y en la última parada se aleja para mostrarla completa, de frente.
 * - Juguetes 3D de goma (infantil), fuegos artificiales (adolescentes), luciérnagas (pareja).
 * Todo se pausa fuera de pantalla o cuando su escena no se ve. Devuelve una función que lo detiene y limpia.
 */
import { getLenis } from '@/lib/lenis'

type V3 = [number, number, number]

/** Un juguete está agarrado: la cámara no se acomoda mientras tanto. */
let arrastrando = false
/** Suelta el juguete agarrado (si el botón ya no está apretado pero no llegó el pointerup). */
let soltarJuguete: (() => void) | null = null

export function iniciar(raiz: HTMLElement) {
  raiz.setAttribute('data-js-vivo', '')
  const esc = escenario(raiz)
  const paradas: (() => void)[] = [esc.parar]
  const canvas = raiz.querySelector<HTMLCanvasElement>('[data-cinta]')
  if (canvas) {
    const p = cinta(canvas, esc)
    if (p) {
      paradas.push(p)
      raiz.setAttribute('data-js-cinta', '') // con la cinta viva, el ∞ estático del final sobra
    }
  }
  const tramo = (id: string) => raiz.querySelector<HTMLElement>(`[data-tramo="${id}"]`)
  const fuegosCanvas = tramo('adolescentes')?.querySelector<HTMLCanvasElement>('[data-fuegos]')
  if (fuegosCanvas) paradas.push(fuegos(fuegosCanvas))
  const infantil = tramo('infantil')
  if (infantil) paradas.push(juguetes(raiz, infantil))
  const bichos = tramo('pareja')?.querySelector<HTMLCanvasElement>('[data-luciernagas]')
  if (bichos) paradas.push(luciernagas(bichos))
  return () => {
    paradas.forEach((p) => p())
    raiz.removeAttribute('data-js-vivo')
    raiz.removeAttribute('data-gl')
    raiz.removeAttribute('data-js-cinta')
  }
}

/**
 * Ejecuta `cuadro` en cada frame mientras `el` esté en pantalla y, si está dentro de una escena, mientras
 * esa escena se vea (en el escenario fijo todas están en pantalla, una encima de otra).
 */
function mientrasVisible(el: Element, cuadro: (t: number) => void) {
  const tramo = el.closest('[data-tramo]')
  let raf = 0
  let activo = false
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop)
    if (!tramo?.hasAttribute('data-oculta')) cuadro(t)
  }
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !activo) {
      activo = true
      raf = requestAnimationFrame(loop)
    } else if (!e.isIntersecting && activo) {
      activo = false
      cancelAnimationFrame(raf)
    }
  })
  io.observe(el)
  return () => {
    io.disconnect()
    cancelAnimationFrame(raf)
  }
}

const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const paso = (x: number) => {
  const k = limitar(x, 0, 1)
  return k * k * (3 - 2 * k)
}

/* ═════════════════════════ Escenario: scroll → cámara, fundidos, tarjetas y puntos ═════════════════════════ */

/** Duración (s) del vuelo de una parada a la siguiente con un gesto. */
const DURACION = 1.25
/** Suavizado de la cámara (s): recorre ~63 % de lo que le falta en este tiempo. */
const SUAVIZADO = 0.2
/** Tras un gesto, la inercia de la rueda o el trackpad se ignora hasta una pausa de este tamaño (ms)… */
const PAUSA_MS = 260
/** …o hasta que el trackpad vuelva a acelerar: la inercia solo frena, un gesto nuevo empuja más fuerte
 * (velocidad en px/ms al menos este múltiplo de la de antes, dos eventos seguidos). */
const ACELERA = 1.6
/** Con la barra de scroll: sin moverla durante este tiempo (ms), la cámara se asienta en una parada. */
const ASENTAR_MS = 170

type Escenario = {
  /** Progreso suavizado: 0 = primera parada … n-1 = la vista completa. */
  progreso: () => number
  /** Sin suavizar: negativo mientras el escenario llega, mayor que n-1 cuando se va. */
  crudo: () => number
  /** Se llama en cada frame, después de actualizar el progreso. */
  cada: (f: (ps: number, t: number) => void) => void
  parar: () => void
}

function escenario(raiz: HTMLElement): Escenario {
  const etapa = raiz.querySelector<HTMLElement>('[data-escenario]') ?? raiz
  const tramos = [...raiz.querySelectorAll<HTMLElement>('[data-tramo]')]
  const n = tramos.length
  const escenas = tramos.map((tramo) => {
    // la tarjeta se anima en el <article> (el vidrio): con opacidad en un padre, su desenfoque no vería el fondo
    const t = tramo.querySelector<HTMLElement>(':scope > [data-tarjeta]')
    return {
    tramo,
    fondo: tramo.querySelector<HTMLElement>(':scope > [data-capa="fondo"]'),
    frente: tramo.querySelector<HTMLElement>(':scope > [data-capa="frente"]'),
    tarjeta: t?.querySelector<HTMLElement>('article') ?? t,
    claro: tramo.hasAttribute('data-claro'),
    antes: { f: -1, fr: -1, c: -1, y: NaN, oculta: false },
    }
  })
  const puntos = [...raiz.querySelectorAll<HTMLElement>('[data-punto]')]
  // largo de cada escena en px: 100svh (no cambia con la barra del celular, ver .recorrido en index.css)
  const sonda = document.createElement('div')
  sonda.setAttribute('aria-hidden', 'true')
  sonda.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none'
  raiz.append(sonda)
  let largo = sonda.offsetHeight || etapa.offsetHeight || innerHeight
  const alto = () => largo
  // dentro de un cuadro se mide una sola vez, antes de escribir estilos: medir después de escribir obligaba al
  // navegador a recalcular todos los estilos a media tarea (era la mayor parte de los tirones del vuelo)
  let enCuadro: number | null = null
  const crudo = () => enCuadro ?? -raiz.getBoundingClientRect().top / alto()
  const inicio = () => raiz.getBoundingClientRect().top + scrollY
  let ps = limitar(crudo(), 0, n - 1)
  const fijo = import.meta.env.DEV ? (window as unknown as { __ps?: number }) : null // para afinar: __ps = 2.5

  // fondo de la escena k: entra mientras la cámara vuela desde la anterior; el frente y la tarjeta,
  // solo cerca de su parada
  const opFondo = (k: number, p: number) => (k === 0 ? 1 : paso((p - (k - 0.85)) / 0.7))
  const opFrente = (k: number, p: number) => paso(1 - (Math.abs(p - k) - 0.1) / 0.4)
  const opTarjeta = (k: number, p: number) => paso(1 - (Math.abs(p - k) - 0.06) / 0.3)

  let activa = -1
  let navClara = false
  const aplicar = () => {
    const r = crudo()
    const llegada = paso((r + 0.55) / 0.45) // la primera tarjeta entra mientras el escenario llega
    let tope = 0
    for (let k = 0; k < n; k++) if (opFondo(k, ps) > 0.999) tope = k
    let arriba = 0
    for (let k = 0; k < n; k++) {
      const e = escenas[k]
      const f = k < tope ? 0 : opFondo(k, ps) // debajo de un fondo opaco no hace falta pintar
      const fr = opFrente(k, ps)
      const c = opTarjeta(k, ps) * (k === 0 ? llegada : 1)
      if (f >= 0.5) arriba = k
      const a = e.antes
      if (e.fondo && Math.abs(f - a.f) > 0.002) {
        e.fondo.style.opacity = f >= 0.999 ? '' : f.toFixed(3)
        e.fondo.style.visibility = f > 0.001 ? '' : 'hidden'
        a.f = f
      }
      if (e.frente && Math.abs(fr - a.fr) > 0.002) {
        e.frente.style.opacity = fr >= 0.999 ? '' : fr.toFixed(3)
        e.frente.style.visibility = fr > 0.001 ? '' : 'hidden'
        a.fr = fr
      }
      if (e.tarjeta) {
        const y = Math.round((k - ps) * 70 * (1 - c * 0.5))
        if (Math.abs(c - a.c) > 0.002 || y !== a.y) {
          e.tarjeta.style.opacity = c >= 0.999 ? '' : c.toFixed(3)
          e.tarjeta.style.transform = y ? `translate3d(0, ${y}px, 0)` : ''
          e.tarjeta.style.pointerEvents = c > 0.5 ? '' : 'none'
          a.c = c
          a.y = y
        }
      }
      // escena que no se ve: sus efectos se pausan (la tarjeta sigue en el orden del Tab)
      const oculta = f <= 0.001 && fr <= 0.001 && c <= 0.001
      if (oculta !== a.oculta) {
        e.tramo.toggleAttribute('data-oculta', oculta)
        a.oculta = oculta
      }
    }
    const k = limitar(Math.round(ps), 0, n - 1)
    if (k !== activa) {
      activa = k
      tramos.forEach((t, i) => t.toggleAttribute('data-activa', i === k))
      puntos.forEach((p, i) => (i === k ? p.setAttribute('aria-current', 'step') : p.removeAttribute('aria-current')))
    }
    // la barra de navegación se oscurece sobre la escena clara que se ve (Recorrido.tsx)
    const clara = escenas[arriba].claro
    if (clara !== navClara || !raiz.dataset.navLista) {
      navClara = clara
      raiz.dataset.navLista = '1'
      escenas.forEach((e, i) => e.tramo.toggleAttribute('data-nav-claro', e.claro && i === arriba))
      raiz.dispatchEvent(new Event('recorrido:nav'))
    }
  }

  /* ── ir a una parada (gestos, puntos, foco, asentarse) ── */
  const tactil = matchMedia('(pointer: coarse)').matches
  const html = document.documentElement
  let animando = false
  let esperarPausa = false
  let pendiente = 0 // gestos nuevos que llegaron a media animación (con signo, hasta 2): se cumplen al terminar
  let turno = 0
  let tFin = 0
  const irA = (k: number) => {
    const destino = inicio() + limitar(k, 0, n - 1) * alto()
    const dist = Math.abs(destino - scrollY) / alto()
    if (dist < 0.002) return
    const dur = limitar(DURACION + (dist - 1) * 0.3, 0.7, 2.2)
    const yo = ++turno
    animando = true
    esperarPausa = true
    if (tactil) html.style.overflow = 'hidden' // corta la inercia del dedo
    const fin = () => {
      if (yo !== turno) return
      turno++
      animando = false
      ultimo = performance.now()
      if (tactil) html.style.overflow = ''
      if (pendiente) {
        const d = Math.sign(pendiente)
        pendiente -= d
        const otro = decidir(d)
        if (typeof otro === 'number') irA(otro)
        else pendiente = 0
      }
    }
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(destino, { duration: dur, easing: suave, lock: true, force: true, onComplete: fin })
    else animarScroll(destino, dur * 1000, fin)
    clearTimeout(tFin)
    tFin = window.setTimeout(fin, dur * 1000 + 400)
  }

  /** Cerca de una parada (dentro del escenario). */
  const alineada = (r: number) => r > -0.01 && r < n - 1 + 0.01 && Math.abs(r - Math.round(r)) < 0.01
  /** Destino de un gesto en dirección d (1 = bajar): parada, 'salir' (en los extremos) o null (scroll normal). */
  const decidir = (d: number): number | 'salir' | null => {
    const r = crudo()
    if (r < -0.6 || r > n - 1 + 0.6) return null
    if (alineada(r)) {
      const k = Math.round(r)
      if ((d > 0 && k === n - 1) || (d < 0 && k === 0)) return 'salir'
      return k + d
    }
    if (r < 0) return d > 0 ? 0 : null
    if (r > n - 1) return d < 0 ? n - 1 : null
    return d > 0 ? Math.ceil(r) : Math.floor(r)
  }

  // cuándo se movió el scroll por última vez y hacia dónde (la rueda avisa antes de que Lenis mueva nada)
  let ultimo = performance.now()
  let ultimaRueda = 0
  /*
   * ¿Gesto nuevo o inercia del anterior? En Mac la inercia dura 2–3 s y solo frena; un gesto nuevo vuelve a
   * acelerar (o cambia de sentido). Se mide en velocidad (px/ms) y no en deltaY: cuando la página está ocupada
   * Chrome junta varios eventos en uno, y su deltaY sumado parecía un empujón.
   */
  let vMedia = 0
  let subidas = 0
  let sentido = 0
  // el gesto que lanzó el vuelo sigue acelerando unos eventos (su rampa): la detección se arma cuando frena
  let armado = true
  let vPico = 0
  const gestoNuevo = (dy: number, dt: number) => {
    const s = Math.sign(dy)
    // piso de 16 ms: eventos que llegan juntos (página ocupada, trackpads de 120 Hz) no parecen más rápidos
    const v = Math.abs(dy) / Math.min(Math.max(dt, 16), 50)
    const giro = sentido !== 0 && s !== sentido && Math.abs(dy) >= 4
    sentido = s
    if (!armado) {
      vPico = Math.max(vPico, v)
      if (v < vPico * 0.85) armado = true
      vMedia = v
      subidas = 0
      return giro
    }
    subidas = Math.abs(dy) >= 6 && v > 0.3 && v > vMedia * ACELERA ? subidas + 1 : 0
    vMedia = vMedia * 0.7 + v * 0.3
    return giro || subidas >= 2
  }
  const lanzado = () => {
    armado = false
    vPico = 0
  }
  let dir = 0
  let rAntes = crudo()
  let tocando = false
  const movio = (d: number) => {
    if (d) dir = Math.sign(d)
    ultimo = performance.now()
  }

  // rueda o trackpad: un gesto = una parada; su inercia se ignora hasta que haya una pausa
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return // zoom
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
    // la hora del evento (cuando el trackpad lo generó), no la de ahora: si la página se trabó un momento,
    // la inercia que esperaba en la fila no debe parecer un gesto nuevo
    const ahora = e.timeStamp || performance.now()
    const pausa = ahora - ultimaRueda
    ultimaRueda = ahora
    if (pausa >= PAUSA_MS) {
      vMedia = subidas = sentido = 0
      armado = true
    }
    const nuevo = dy ? gestoNuevo(dy, pausa) : false
    if (dy) movio(dy)
    // un juguete "agarrado" sin ningún botón apretado: se perdió el pointerup (p. ej. clic derecho con dos dedos)
    if (arrastrando && e.buttons === 0) soltarJuguete?.()
    const r = crudo()
    if (!animando && (r < -0.6 || r > n - 1 + 0.6)) return
    const frenar = () => {
      if (e.cancelable) e.preventDefault()
      e.stopPropagation() // Lenis no lo recibe
    }
    if (arrastrando) return frenar()
    if (animando) {
      // un gesto nuevo a media animación no se pierde: la siguiente parada se pide al llegar
      if (nuevo && esperarPausa) {
        const s = Math.sign(dy)
        pendiente = Math.sign(pendiente) === -s ? s : limitar(pendiente + s, -2, 2)
        lanzado() // ese gesto nuevo también tiene su rampa
      }
      return frenar()
    }
    if (Math.abs(dy) < 2) return r >= -0.01 && r <= n - 1 + 0.01 ? frenar() : undefined
    if (esperarPausa) {
      if (pausa < PAUSA_MS && !nuevo) return frenar()
      esperarPausa = false
    }
    const destino = decidir(Math.sign(dy))
    if (destino === null || destino === 'salir') return // sale con el scroll suave normal
    frenar()
    lanzado()
    irA(destino)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const el = e.target as HTMLElement | null
    if (el?.closest?.('input, textarea, select, [contenteditable]')) return
    if (e.key === ' ' && el?.closest?.('button')) return // el espacio activa el botón
    const abajo = /^(ArrowDown|PageDown)$/.test(e.key) || (e.key === ' ' && !e.shiftKey)
    const arriba = /^(ArrowUp|PageUp)$/.test(e.key) || (e.key === ' ' && e.shiftKey)
    if (!abajo && !arriba) {
      if (e.key === 'End' || e.key === 'Home') movio(e.key === 'End' ? 1 : -1)
      return
    }
    movio(abajo ? 1 : -1)
    if (animando && crudo() > -0.6 && crudo() < n - 1 + 0.6) return e.preventDefault()
    const destino = decidir(abajo ? 1 : -1)
    if (destino === null || destino === 'salir') return
    e.preventDefault()
    irA(destino)
  }

  // dedo: al pasar 40 px en una dirección cambia de parada; en los extremos, el scroll nativo sale
  let t0 = 0
  let tDecidido = false
  let tCaptura = false
  let tHecho = false
  const onTouchStart = (e: TouchEvent) => {
    tocando = true
    t0 = e.touches[0]?.clientY ?? 0
    tDecidido = tCaptura = tHecho = false
  }
  const onTouchMove = (e: TouchEvent) => {
    if (arrastrando || animando) {
      if (e.cancelable && (arrastrando || tCaptura || crudo() > -0.6)) e.preventDefault()
      return
    }
    const dy = t0 - (e.touches[0]?.clientY ?? t0)
    if (!tDecidido) {
      if (dy === 0) return
      tDecidido = true
      const d = decidir(Math.sign(dy))
      tCaptura = d !== null && d !== 'salir'
    }
    if (!tCaptura) return
    if (e.cancelable) e.preventDefault()
    if (!tHecho && Math.abs(dy) > 40) {
      tHecho = true
      const destino = decidir(Math.sign(dy))
      if (typeof destino === 'number') irA(destino)
    }
  }
  const onTouchEnd = () => {
    tocando = false
    ultimo = performance.now()
  }
  const onResize = () => {
    const antes = largo
    largo = sonda.offsetHeight || etapa.offsetHeight || innerHeight
    if (largo !== antes) dir = 0 // si cambió el alto de verdad (no la barra del celular), a la parada más cercana
  }
  const onClick = (e: MouseEvent) => {
    const p = (e.target as Element).closest<HTMLElement>('[data-punto]')
    if (!p) return
    e.preventDefault()
    pendiente = 0
    irA(Number(p.dataset.punto))
  }
  const onFocus = (e: FocusEvent) => {
    // con el teclado: al enfocar el enlace de otra escena, la cámara vuela hasta ella
    const k = tramos.indexOf((e.target as Element).closest<HTMLElement>('[data-tramo]') as HTMLElement)
    if (k >= 0 && k !== activa) {
      pendiente = 0
      irA(k)
    }
  }

  /**
   * Si el scroll queda a media escena (barra de scroll, inercia del dedo que entra al escenario, cambio de
   * tamaño…), la cámara sigue hasta la parada hacia la que iba. Al llegar (o al volver desde abajo) cerca del
   * escenario, entra a la primera (o a la última) parada; saliendo, nada.
   */
  const asentar = () => {
    const r = crudo()
    if (Math.abs(r - rAntes) * alto() > 0.5) {
      movio(r - rAntes)
      rAntes = r
    }
    if (animando || tocando || arrastrando) return
    if (r < -0.6 || r > n - 1 + 0.6 || alineada(r)) return
    // en táctil la inercia se corta de inmediato; con la barra de scroll se espera a que se suelte
    if (!tactil && performance.now() - ultimo < ASENTAR_MS) return
    if (r < 0) {
      if (r > -0.35 && dir > 0) irA(0)
      return
    }
    if (r > n - 1) {
      if (r < n - 1 + 0.35 && dir < 0) irA(n - 1)
      return
    }
    irA(dir > 0 ? Math.ceil(r) : dir < 0 ? Math.floor(r) : Math.round(r))
  }

  const subs: ((ps: number, t: number) => void)[] = []
  let tAntes = 0
  const cuadro = (t: number) => {
    const dt = Math.min(0.1, (t - (tAntes || t)) / 1000)
    tAntes = t
    enCuadro = null
    enCuadro = crudo()
    const meta = fijo?.__ps ?? limitar(enCuadro, 0, n - 1)
    ps += (meta - ps) * (1 - Math.exp(-dt / SUAVIZADO))
    if (Math.abs(meta - ps) < 1e-4) ps = meta
    aplicar()
    for (const f of subs) f(ps, t)
    asentar()
    enCuadro = null
  }

  addEventListener('wheel', onWheel, { passive: false, capture: true })
  addEventListener('keydown', onKey)
  addEventListener('touchstart', onTouchStart, { passive: true })
  addEventListener('touchmove', onTouchMove, { passive: false })
  addEventListener('touchend', onTouchEnd, { passive: true })
  addEventListener('touchcancel', onTouchEnd, { passive: true })
  addEventListener('resize', onResize)
  raiz.addEventListener('click', onClick)
  raiz.addEventListener('focusin', onFocus)
  aplicar()
  const parar = mientrasVisible(raiz, cuadro)

  return {
    progreso: () => ps,
    crudo,
    cada: (f) => subs.push(f),
    parar: () => {
      parar()
      clearTimeout(tFin)
      html.style.overflow = ''
      removeEventListener('wheel', onWheel, { capture: true })
      removeEventListener('keydown', onKey)
      removeEventListener('touchstart', onTouchStart)
      removeEventListener('touchmove', onTouchMove)
      removeEventListener('touchend', onTouchEnd)
      removeEventListener('touchcancel', onTouchEnd)
      removeEventListener('resize', onResize)
      raiz.removeEventListener('click', onClick)
      raiz.removeEventListener('focusin', onFocus)
      sonda.remove()
      delete raiz.dataset.navLista
      for (const e of escenas) {
        for (const el of [e.fondo, e.frente, e.tarjeta]) el?.removeAttribute('style')
        e.tramo.removeAttribute('data-oculta')
        e.tramo.removeAttribute('data-activa')
        e.tramo.toggleAttribute('data-nav-claro', e.claro)
      }
      puntos.forEach((p) => p.removeAttribute('aria-current'))
      raiz.dispatchEvent(new Event('recorrido:nav'))
    },
  }
}

function animarScroll(destino: number, ms: number, fin: () => void) {
  const desde = scrollY
  const t0 = performance.now()
  const avanzar = (t: number) => {
    const k = Math.min(1, (t - t0) / ms)
    window.scrollTo(0, desde + (destino - desde) * suave(k))
    if (k < 1) requestAnimationFrame(avanzar)
    else fin()
  }
  requestAnimationFrame(avanzar)
}

/* ═════════════════════════ Álgebra mínima ═════════════════════════ */

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const ARRIBA: V3 = [0, 1, 0]

function perspectiva(fov: number, asp: number, near: number, far: number) {
  const f = 1 / Math.tan(fov / 2)
  const nf = 1 / (near - far)
  return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]
}
function mirar(ojo: V3, obj: V3, arriba: V3) {
  const z = norm(sub(ojo, obj))
  const x = norm(cross(arriba, z))
  const y = cross(z, x)
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, ojo), -dot(y, ojo), -dot(z, ojo), 1]
}
/** Producto de matrices 4×4 por columnas. */
function mul4(a: number[], b: number[]) {
  const o = new Array<number>(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
/** Producto de matrices 3×3 por columnas. */
function mul3(a: number[], b: number[]) {
  const o = new Array<number>(9)
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]
  return o
}
/** Inversa transpuesta de una 3×3 por columnas (matriz de normales). */
function normales3(m: number[]) {
  // m por columnas → filas: [m0 m3 m6; m1 m4 m7; m2 m5 m8]
  const [a, d, g, b, e, h, c, f, i] = m
  const A = e * i - f * h
  const B = -(d * i - f * g)
  const C = d * h - e * g
  const det = a * A + b * B + c * C || 1
  // (M⁻¹)ᵀ = cofactores / det; se devuelve por columnas
  const cof = [A, B, C, -(b * i - c * h), a * i - c * g, -(a * h - b * g), b * f - c * e, -(a * f - c * d), a * e - b * d]
  // cof está por filas (fila r = cofactores de la fila r): pasar a columnas
  return [cof[0], cof[3], cof[6], cof[1], cof[4], cof[7], cof[2], cof[5], cof[8]].map((x) => x / det)
}

function programa(gl: WebGLRenderingContext, vs: string, fs: string) {
  const sh = (tipo: number, src: string) => {
    const s = gl.createShader(tipo)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs))
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null
}
function buffer(gl: WebGLRenderingContext, datos: Float32Array | Uint16Array, indices = false) {
  const b = gl.createBuffer()!
  const tipo = indices ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER
  gl.bindBuffer(tipo, b)
  gl.bufferData(tipo, datos, gl.STATIC_DRAW)
  return b
}

/* ═════════════════════════ Cinta ∞ (WebGL) ═════════════════════════ */

const A = 7 // medio ancho del ∞ (de punta a punta mide 2·A)
const ALTO = 2.4 // media separación vertical en el cruce: las dos vueltas pasan una sobre otra sin tocarse
/** Medio ancho de la cinta: súbelo para un listón más ancho (en las paradas llena más pantalla). */
const ANCHO = 1.15
const GROSOR = 0.16 // medio grosor: la cinta es un sólido con bordes redondos
const GIRO = 0.5 // medias vueltas por recorrido: 0.5 = cinta de Möbius, infinita de verdad
const FASE = 2.86 // dónde la cinta queda plana, cara arriba (en la primera parada); con el giro, en otros tramos se ve de canto

function curva(t: number): V3 {
  const s = Math.sin(t)
  const c = Math.cos(t)
  const d = 1 + s * s
  return [(A * c) / d, ALTO * s, (A * s * c) / d]
}
const tangente = (t: number) => norm(sub(curva(t + 1e-3), curva(t - 1e-3)))

/** Marco de la cinta en t: tangente, ancho (con el giro de Möbius) y normal de su cara. */
function marco(t: number) {
  const T = tangente(t)
  const S = norm(cross(T, ARRIBA))
  const U = cross(S, T)
  const th = GIRO * (t - FASE)
  const D = add(mul(S, Math.cos(th)), mul(U, Math.sin(th)))
  return { T, D, N: cross(D, T) }
}

/** Sección transversal: rectángulo con extremos redondos (estadio), con normales. */
function seccion() {
  const a = ANCHO
  const b = GROSOR
  const P = 6
  const Q = 8
  const pts: [number, number, number, number][] = []
  for (let k = 0; k < P; k++) pts.push([-(a - b) + (2 * (a - b) * k) / P, b, 0, 1])
  for (let k = 0; k < Q; k++) {
    const g = Math.PI / 2 - (Math.PI * k) / Q
    pts.push([a - b + b * Math.cos(g), b * Math.sin(g), Math.cos(g), Math.sin(g)])
  }
  for (let k = 0; k < P; k++) pts.push([a - b - (2 * (a - b) * k) / P, -b, 0, -1])
  for (let k = 0; k < Q; k++) {
    const g = -Math.PI / 2 - (Math.PI * k) / Q
    pts.push([-(a - b) + b * Math.cos(g), b * Math.sin(g), Math.cos(g), Math.sin(g)])
  }
  return pts
}

function geometriaCinta(n: number) {
  const sec = seccion()
  const R = sec.length
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2
    const c = curva(t)
    const { D, N } = marco(t)
    for (const [x, y, nx, ny] of sec) {
      pos.push(...add(c, add(mul(D, x), mul(N, y))))
      nor.push(...add(mul(D, nx), mul(N, ny)))
      uv.push(i / n, x / ANCHO)
    }
    if (i < n)
      for (let k = 0; k < R; k++) {
        const a = i * R + k
        const b = i * R + ((k + 1) % R)
        idx.push(a, a + R, b, b, a + R, b + R)
      }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) }
}

const VS_CINTA = `attribute vec3 aP;attribute vec3 aN;attribute vec2 aUV;
uniform mat4 uVP;
varying vec3 vP;varying vec3 vN;varying vec2 vUV;
void main(){vP=aP;vN=aN;vUV=aUV;gl_Position=uVP*vec4(aP,1.);}`

// Los colores del sitio: índigo de la luna → azul glaciar → verde aurora → índigo, con luz de vela en los bordes
const FS_CINTA = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uCam;uniform float uT;uniform vec2 uNiebla;uniform vec2 uBorde;
varying vec3 vP;varying vec3 vN;varying vec2 vUV;
vec3 paleta(float u){
  u=fract(u)*4.;
  vec3 a=vec3(.46,.5,.9),b=vec3(.2,.55,.9),c=vec3(.16,.76,.68),d=vec3(.33,.42,.84);
  if(u<1.)return mix(a,b,u);if(u<2.)return mix(b,c,u-1.);if(u<3.)return mix(c,d,u-2.);return mix(d,a,u-3.);
}
void main(){
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vP);
  if(dot(N,V)<0.)N=-N;
  float nv=clamp(dot(N,V),0.,1.);
  float fr=pow(1.-nv,2.2);
  vec3 L=normalize(vec3(.35,1.,.45));
  float dif=.62+.38*clamp(dot(N,L),0.,1.)+.1*nv;
  float bajo=smoothstep(0.,-1.,N.y)*.14;
  float spec=pow(clamp(dot(reflect(-L,N),V),0.,1.),28.);
  vec3 base=paleta(vUV.x*2.+uT*.004);
  vec3 iri=.5+.5*cos(6.2832*(fr*1.1+vUV.x*3.+vec3(0.,.33,.67)));
  vec3 col=base*(dif-bajo)+iri*.1*fr+vec3(1.,.91,.76)*(spec*.55+fr*.3);
  col=mix(col,vec3(1.,.91,.76),smoothstep(.86,1.,abs(vUV.y))*.45);
  float d=length(uCam-vP);
  float a=.96*(1.-smoothstep(uNiebla.x,uNiebla.y,d));
  if(uBorde.y>.5)a*=smoothstep(0.,uBorde.y,uBorde.x-gl_FragCoord.y);
  gl_FragColor=vec4(clamp(col,0.,1.)*a,a);
}`

/* ═════════════════════════ Cámara: un dron que vuela junto a la cinta ═════════════════════════ */

type Parada = {
  /** Punto del ∞ que se muestra (parámetro de la lemniscata, en radianes; pasar de 2π sigue de largo). */
  t: number
  /**
   * Dónde está la cámara alrededor de la cinta, en grados: 0 = a su derecha (según su avance), 90 = encima,
   * 180 = a su izquierda. Entre 10 y 60 (o 120 y 170): de costado, un poco arriba, mirándola en diagonal.
   * Entre paradas puede pasar por arriba, pero lejos: nunca la atraviesa.
   */
  angulo: number
  /** Distancia de la cámara al eje de la cinta (siempre mayor que ANCHO: va junto a ella, no sobre ella). */
  distancia: number
  /** Dónde va la cámara a lo largo de la cinta respecto al punto (− atrás, + adelante), en radianes. */
  atras: number
  /** Hacia qué punto de la cinta mira, a lo largo de ella (+ adelante), en radianes. */
  mira: number
  /** Apertura vertical (rad): menos es más cerca. */
  fov: number
  /** Corre la imagen en pantalla (−1…1 = media pantalla) para dejar sitio a la tarjeta. */
  ex: number
  ey: number
}

/**
 * Paradas 1–5 de la cámara, una por escena y en orden (la 6 es VISTA_FINAL). Entre una y otra la cámara
 * vuela en una sola toma por una trayectoria paralela a la cinta, desplazada a un costado.
 * `h`: pantallas horizontales; `v`: verticales (celular), con la tarjeta abajo y la cinta arriba.
 * Para acercar la cámara: baja `distancia` (o `fov`). Para un listón más ancho: sube ANCHO.
 */
const PARADAS: Record<'h' | 'v', Parada[]> = {
  h: [
    { t: 3.7, angulo: 120, distancia: 3.8, atras: -0.15, mira: 0.35, fov: 0.8, ex: -0.34, ey: 0.02 }, // 1 infantil: un tramo curvo, la cinta a la izquierda
    { t: 4.712, angulo: 74, distancia: 8.2, atras: -0.06, mira: 0.15, fov: 0.98, ex: 0.1, ey: 0 }, // 2 adolescentes: el cruce en X, en diagonal desde arriba
    { t: 6.2, angulo: 45, distancia: 5.8, atras: -0.04, mira: 0.15, fov: 0.85, ex: -0.05, ey: 0.32 }, // 3 individual: la curva amplia, arriba
    { t: 7.1, angulo: 55, distancia: 4.2, atras: -0.2, mira: 0.45, fov: 0.8, ex: -0.34, ey: 0 }, // 4 pareja: el lazo derecho se curva hacia el centro
    { t: 8.9, angulo: 40, distancia: 3.85, atras: -0.04, mira: 0.2, fov: 0.88, ex: 0.28, ey: 0 }, // 5 familiar: el otro lazo, saliendo en diagonal
  ],
  v: [
    { t: 3.7, angulo: 124, distancia: 3.33, atras: 0.13, mira: -0.15, fov: 1.13, ex: 0, ey: 0.32 },
    { t: 4.712, angulo: 74, distancia: 8.5, atras: 0.15, mira: -0.15, fov: 1.25, ex: 0, ey: 0.32 },
    { t: 6.2, angulo: 35, distancia: 3.25, atras: 0, mira: 0.15, fov: 1.25, ex: 0, ey: 0.38 },
    { t: 7.1, angulo: 48.9, distancia: 3.8, atras: -0.2, mira: 0.5, fov: 1.09, ex: 0, ey: 0.32 },
    { t: 8.9, angulo: 55, distancia: 3.55, atras: -0.36, mira: -0.02, fov: 1.06, ex: 0, ey: 0.32 },
  ],
}

/** Parada 6, la revelación: el ∞ completo y de frente (un poco desde arriba: se siente 3D). */
const VISTA_FINAL = {
  elev: 1.22, // ángulo sobre el plano del ∞ (π/2 = justo desde arriba)
  ancho: { h: 0.42, v: 0.7 }, // fracción del ancho de la pantalla que ocupa el ∞ (deja aire al texto)
  fov: { h: 0.72, v: 1.0 },
  // dónde queda en pantalla (−1…1): en horizontal a la derecha (el texto va a la izquierda); en vertical, arriba
  ex: { h: 0.4, v: 0 },
  ey: { h: 0.02, v: 0.42 },
}

/** Niebla (inicio y fin, en unidades del ∞) en los acercamientos: lo lejano se desvanece, solo se ven fragmentos. */
const NIEBLA_CERCA: [number, number] = [14, 30]

if (import.meta.env.DEV) Object.assign(window, { __paradas: PARADAS, __vistaFinal: VISTA_FINAL }) // afinar desde la consola

/** Interpolación cúbica monótona por las paradas (Fritsch–Butland): vuelo continuo, sin pasarse de largo. */
function cubica(v: number[], x: number) {
  const n = v.length
  if (n === 1) return v[0]
  const i = limitar(Math.floor(x), 0, n - 2)
  const u = limitar(x - i, 0, 1)
  const d = (k: number) => v[k + 1] - v[k]
  const m = (k: number) => {
    if (k === 0) return d(0)
    if (k === n - 1) return d(n - 2)
    const a = d(k - 1)
    const b = d(k)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const u2 = u * u
  const u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * m(i) + (-2 * u3 + 3 * u2) * v[i + 1] + (u3 - u2) * m(i + 1)
}

/** Costado horizontal de la cinta en t (a la derecha de su avance): el dron se desplaza hacia aquí. */
function costado(t: number): V3 {
  const T = tangente(t)
  return norm(cross(norm([T[0], 0, T[2]]), ARRIBA))
}

type Toma = { ojo: V3; obj: V3; fov: number; ex: number; ey: number }

/** Toma del dron en una parada (o entre dos, con los valores ya interpolados). */
function dron(p: Parada): Toma {
  const te = p.t + p.atras
  const a = (p.angulo * Math.PI) / 180
  const ojo = add(curva(te), mul(add(mul(costado(te), Math.cos(a)), mul(ARRIBA, Math.sin(a))), p.distancia))
  return { ojo, obj: curva(p.t + p.mira), fov: p.fov, ex: p.ex, ey: p.ey }
}

/** Mezcla dos tomas alejándose en un solo movimiento: la distancia cambia en escala logarítmica. */
function alejar(a: Toma, b: Toma, k: number): Toma {
  const obj = mix(a.obj, b.obj, k)
  const da = sub(a.ojo, a.obj)
  const db = sub(b.ojo, b.obj)
  const la = Math.hypot(...da)
  const lb = Math.hypot(...db)
  const dir = norm(mix(mul(da, 1 / la), mul(db, 1 / lb), k))
  const dist = Math.exp(Math.log(la) + (Math.log(lb) - Math.log(la)) * k)
  return { ojo: add(obj, mul(dir, dist)), obj, fov: a.fov + (b.fov - a.fov) * k, ex: a.ex + (b.ex - a.ex) * k, ey: a.ey + (b.ey - a.ey) * k }
}

/** Proyección en perspectiva con la imagen corrida (ex, ey) en pantalla. */
function proyeccion(fov: number, asp: number, ex: number, ey: number) {
  const p = perspectiva(fov, asp, 0.1, 160)
  p[8] = -ex
  p[9] = -ey
  return p
}

function cinta(canvas: HTMLCanvasElement, esc: Escenario) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) return null
  const prog = programa(gl, VS_CINTA, FS_CINTA)
  if (!prog) return null
  gl.useProgram(prog)
  const g = geometriaCinta(720)
  const atributo = (nombre: string, datos: Float32Array, k: number) => {
    buffer(gl, datos)
    const loc = gl.getAttribLocation(prog, nombre)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, k, gl.FLOAT, false, 0, 0)
  }
  atributo('aP', g.pos, 3)
  atributo('aN', g.nor, 3)
  atributo('aUV', g.uv, 2)
  buffer(gl, g.idx, true)
  const uVP = gl.getUniformLocation(prog, 'uVP')
  const uCam = gl.getUniformLocation(prog, 'uCam')
  const uT = gl.getUniformLocation(prog, 'uT')
  const uNiebla = gl.getUniformLocation(prog, 'uNiebla')
  const uBorde = gl.getUniformLocation(prog, 'uBorde')
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)

  const movil = matchMedia('(pointer: coarse)').matches
  let asp = 1
  // resolución adaptable: si los cuadros van lentos (GPU integrada, pantalla Retina), baja un escalón
  // en celular la cinta llena la pantalla de cerca: con menos de 2 se veía pixeleada (y no baja de ahí)
  // en computadora (horizontal) también nítida: hasta 2x y nunca menos de 1.5x (o la del monitor, si es menor)
  let tope = movil ? 3 : 2
  const piso = Math.min(devicePixelRatio || 1, movil ? 2 : 1.5)
  const medir = () => {
    const dpr = Math.min(devicePixelRatio || 1, tope)
    const cw = canvas.clientWidth
    const ch = canvas.clientHeight
    canvas.width = Math.round(cw * dpr)
    canvas.height = Math.round(ch * dpr)
    asp = cw / Math.max(1, ch)
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  medir()
  const ro = new ResizeObserver(medir)
  ro.observe(canvas)

  // la vista final se mueve un poco con el cursor: se siente el volumen del ∞
  let mx = 0
  let my = 0
  let sx = 0
  let sy = 0
  const onMove = (e: PointerEvent) => {
    mx = (e.clientX / innerWidth) * 2 - 1
    my = (e.clientY / innerHeight) * 2 - 1
  }
  addEventListener('pointermove', onMove, { passive: true })

  /** Vista completa: distancia justa para que el ∞ ocupe VISTA_FINAL.ancho de la pantalla. */
  const vistaFinal = (vertical: boolean, tiempo: number): Toma => {
    const fov = VISTA_FINAL.fov[vertical ? 'v' : 'h']
    const d = (A + ANCHO * 0.6) / (VISTA_FINAL.ancho[vertical ? 'v' : 'h'] * Math.tan(fov / 2) * asp)
    const yaw = Math.sin(tiempo * 0.2) * 0.08 + sx * 0.16
    const elev = VISTA_FINAL.elev + sy * 0.06
    const ojo: V3 = [Math.sin(yaw) * Math.cos(elev) * d, Math.sin(elev) * d, Math.cos(yaw) * Math.cos(elev) * d]
    return { ojo, obj: [0, 0, 0], fov, ex: VISTA_FINAL.ex[vertical ? 'v' : 'h'], ey: VISTA_FINAL.ey[vertical ? 'v' : 'h'] }
  }

  const ultimo = PARADAS.h.length // la parada de la vista completa (5)
  let msAntes = 0
  let suma = 0
  let cuenta = 0
  const vigilar = (ms: number) => {
    const dt = ms - msAntes
    msAntes = ms
    if (dt <= 0 || dt > 250) return // pestaña en pausa o recién vuelta: no cuenta
    suma += dt
    if (++cuenta < 40) return
    const medio = suma / cuenta
    suma = cuenta = 0
    const actual = Math.min(devicePixelRatio || 1, tope)
    if (medio > 22 && actual > piso) {
      tope = Math.max(piso, actual - (actual > 1 ? 0.5 : 0.25))
      medir()
    }
  }
  const cuadro = (ps: number, ms: number) => {
    vigilar(ms)
    const tiempo = ms / 1000
    sx += (mx - sx) * 0.04
    sy += (my - sy) * 0.04
    const vertical = asp < 0.9
    const ps5 = PARADAS[vertical ? 'v' : 'h']
    // paradas 1–5: el dron, con cada valor interpolado por las paradas
    const x = Math.min(ps, ultimo - 1)
    const campo = (k: keyof Parada) => cubica(ps5.map((p) => p[k]), x)
    let toma = dron({ t: campo('t'), angulo: campo('angulo'), distancia: campo('distancia'), atras: campo('atras'), mira: campo('mira'), fov: campo('fov'), ex: campo('ex'), ey: campo('ey') })
    // parada 6: se aleja en un solo movimiento hasta ver el ∞ completo
    const k = suave(limitar(ps - (ultimo - 1), 0, 1))
    const fin = vistaFinal(vertical, tiempo)
    if (k > 0) toma = alejar(toma, fin, k)
    const vp = mul4(proyeccion(toma.fov, asp, toma.ex, toma.ey), mirar(toma.ojo, toma.obj, ARRIBA))
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(uVP, false, new Float32Array(vp))
    gl.uniform3fv(uCam, toma.ojo)
    gl.uniform1f(uT, tiempo)
    const lejos = Math.hypot(...fin.ojo)
    gl.uniform2f(uNiebla, NIEBLA_CERCA[0] + (lejos * 1.4 - NIEBLA_CERCA[0]) * k, NIEBLA_CERCA[1] + (lejos * 2.4 - NIEBLA_CERCA[1]) * k)
    // al llegar, el borde de arriba del lienzo aún está en pantalla: la cinta aparece desvanecida, sin corte
    const r = esc.crudo()
    gl.uniform2f(uBorde, canvas.height, r < 0 ? Math.min(-r, 0.6) * canvas.height : 0)
    gl.drawElements(gl.TRIANGLES, g.idx.length, gl.UNSIGNED_SHORT, 0)
  }
  esc.cada(cuadro)
  return () => {
    ro.disconnect()
    removeEventListener('pointermove', onMove)
  }
}

/* ═════════════════════════ Fuegos artificiales (adolescentes) ═════════════════════════ */

const COLORES = ['#7df5da', '#ffe7c2', '#f5b971', '#9b7bf0', '#f48fb1', '#6ec6ff', '#ffd98a', '#ff8fd0', '#b4f27a']

/** Chispa suave de un color, pintada una sola vez: dibujarla es mucho más barato que arc + fill. */
function chispa(color: string, nucleo = 0.25) {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')
  if (g) {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, '#fff')
    r.addColorStop(nucleo, color)
    r.addColorStop(Math.min(0.9, nucleo * 2), `${color}55`)
    r.addColorStop(1, `${color}00`)
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  }
  return c
}

type Estallido = 'peonia' | 'anillo' | 'sauce' | 'palmera' | 'crepitante' | 'doble'
const ESTALLIDOS: Estallido[] = ['peonia', 'peonia', 'doble', 'anillo', 'sauce', 'palmera', 'crepitante']

type Chispa = {
  x: number
  y: number
  vx: number
  vy: number
  vida: number // de 1 a 0
  baja: number // vida que pierde por segundo
  roce: number // frenado por cuadro (a 60 fps)
  peso: number // cuánto le afecta la gravedad
  r: number
  img: HTMLCanvasElement
  estela?: boolean // deja chispas detrás (cohetes, palmera)
  truena?: boolean // al apagarse revienta en chispitas (crepitante)
  titila?: boolean
  cohete?: Estallido // si es un cohete: el estallido que hará arriba
  c1?: number
  c2?: number
}

function fuegos(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const sprites = COLORES.map((c) => chispa(c))
  const dorado = sprites[6]
  const blanco = chispa('#ffffff')
  const destello = chispa('#fff1d6', 0.08)
  const ligero = matchMedia('(pointer: coarse)').matches || innerWidth < 640 // celular: menos chispas
  const TOPE = ligero ? 1100 : 2600
  const dpr = Math.min(devicePixelRatio || 1, ligero ? 1.25 : 1.5)
  let w = 0
  let h = 0
  let escala = 1
  let tam = 1
  const medir = () => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    escala = Math.min(w, h) / 800 // el tamaño de los estallidos sigue al de la pantalla
    tam = 0.65 + 0.35 * Math.min(1, escala)
  }
  medir()
  const ro = new ResizeObserver(medir)
  ro.observe(canvas)

  const azar = (a: number, b: number) => a + Math.random() * (b - a)
  const color = () => Math.floor(Math.random() * COLORES.length)
  let ps: Chispa[] = []
  let nuevas: Chispa[] = []
  let cola: { t: number; x: number }[] = []

  const cohete = (x: number) => {
    const meta = h * azar(0.08, 0.46)
    const vy = -Math.sqrt(2 * h * 0.55 * (h + 10 - meta)) // sube justo hasta la altura del estallido
    const cohete = ESTALLIDOS[Math.floor(Math.random() * ESTALLIDOS.length)]
    nuevas.push({ x, y: h + 10, vx: azar(-30, 30) * escala, vy, vida: 1, baja: 0, roce: 1, peso: 0, r: 2.2, img: dorado, estela: true, cohete, c1: color(), c2: color() })
  }

  const estallar = (p: Chispa) => {
    const k = (n: number) => Math.round(n * (ligero ? 0.6 : 1))
    const V = 420 * escala
    const img1 = sprites[p.c1 ?? 0]
    const img2 = sprites[p.c2 ?? 1]
    const sale = (vx: number, vy: number, extra: Partial<Chispa> = {}) =>
      nuevas.push({ x: p.x, y: p.y, vx, vy, vida: 1, baja: azar(0.5, 0.62), roce: 0.965, peso: 1, r: 2.4, img: img1, ...extra })
    // dirección al azar sobre una esfera, vista de frente: el estallido se ve lleno, más denso al centro
    const esfera = (n: number, v: number, extra: (i: number) => Partial<Chispa>) => {
      for (let i = 0; i < n; i++) {
        const z = azar(-1, 1)
        const a = azar(0, Math.PI * 2)
        const s = Math.sqrt(1 - z * z) * v * azar(0.92, 1.04)
        sale(Math.cos(a) * s, Math.sin(a) * s, extra(i))
      }
    }
    switch (p.cohete) {
      case 'peonia':
        esfera(k(120), V, (i) => ({ img: i % 3 ? img1 : img2 }))
        break
      case 'crepitante':
        esfera(k(100), V, () => ({ truena: true, titila: true }))
        break
      case 'doble':
        esfera(k(90), V, () => ({}))
        esfera(k(45), V * 0.5, () => ({ img: img2 }))
        break
      case 'anillo': {
        const giro = azar(0, Math.PI)
        const incl = azar(0.3, 0.85)
        const n = k(72)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          const x = Math.cos(a) * V
          const y = Math.sin(a) * V * incl
          sale(x * Math.cos(giro) - y * Math.sin(giro), x * Math.sin(giro) + y * Math.cos(giro))
        }
        esfera(k(24), V * 0.3, () => ({ img: img2 }))
        break
      }
      case 'sauce':
        esfera(k(100), V * 0.75, () => ({ img: dorado, baja: azar(0.28, 0.36), roce: 0.95, peso: 0.75, r: 2, titila: true }))
        break
      case 'palmera': {
        const n = 9
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + azar(-0.12, 0.12)
          sale(Math.cos(a) * V * 1.05, Math.sin(a) * V * 1.05 - V * 0.2, { img: dorado, r: 3.2, estela: true, baja: 0.45, roce: 0.97, peso: 1.1 })
        }
        break
      }
    }
    // destello del estallido
    nuevas.push({ x: p.x, y: p.y, vx: 0, vy: 0, vida: 0.9, baja: 6, roce: 1, peso: 0, r: 12 * escala + 6, img: destello })
  }

  let proximo = 0
  let gran = 0
  let antes = 0
  const programar = (t: number) => {
    // al entrar (o volver) a la escena: una salva de bienvenida
    if (!antes || t - antes > 400) {
      for (let i = 0; i < 3; i++) cola.push({ t: t + i * 160, x: w * (0.2 + i * 0.3 + azar(-0.06, 0.06)) })
      proximo = t + 700
      gran = t + azar(7000, 9000)
    }
    if (t >= gran) {
      // gran final: una ráfaga de cohetes a lo ancho
      const n = ligero ? 4 : 7
      for (let i = 0; i < n; i++) cola.push({ t: t + i * 140, x: w * (0.08 + (0.84 * (i + 0.5)) / n) })
      gran = t + azar(9000, 13000)
    }
    if (t >= proximo) {
      const salva = Math.random() < 0.3 ? 2 + Math.floor(Math.random() * 3) : 1
      for (let i = 0; i < salva; i++) cola.push({ t: t + i * azar(90, 200), x: w * azar(0.06, 0.94) })
      proximo = t + (ligero ? azar(650, 1200) : azar(380, 900))
    }
    if (cola.length && ps.length < TOPE) {
      const quedan: typeof cola = []
      for (const c of cola) {
        if (c.t <= t) cohete(c.x)
        else quedan.push(c)
      }
      cola = quedan
    }
  }

  const cuadro = (t: number) => {
    const dt = Math.min(0.05, (t - (antes || t)) / 1000)
    programar(t)
    antes = t
    // estela: borra un poco cada cuadro en lugar de todo
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    const g = h * 0.12
    const vivos: Chispa[] = []
    for (const p of ps) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.cohete) {
        p.vy += h * 0.55 * dt
        if (p.vy >= 0) {
          estallar(p)
          continue
        }
      } else {
        const f = p.roce ** (dt * 60)
        p.vx *= f
        p.vy = p.vy * f + g * p.peso * dt
        p.vida -= p.baja * dt
        if (p.vida <= 0) {
          if (p.truena && ps.length < TOPE)
            for (let i = 0; i < 2; i++) nuevas.push({ x: p.x, y: p.y, vx: azar(-70, 70), vy: azar(-70, 70), vida: 1, baja: 3, roce: 0.9, peso: 0.3, r: 1.6, img: blanco })
          continue
        }
      }
      if (p.estela && ps.length < TOPE)
        nuevas.push({ x: p.x, y: p.y, vx: p.vx * 0.1 + azar(-12, 12), vy: p.vy * 0.1 + azar(-12, 12), vida: 0.8, baja: 2.4, roce: 0.94, peso: 0.4, r: 1.4, img: dorado })
      ctx.globalAlpha = Math.min(1, p.titila && p.vida < 0.45 ? p.vida * azar(0.3, 1.6) : p.vida)
      // la chispa se estira en la dirección en que va, tanto como avanzó en este cuadro: estela continua
      const s = p.r * 4.5 * tam
      const v = Math.hypot(p.vx, p.vy)
      const avance = v * dt
      if (avance > 1) {
        const cx = p.vx / v
        const sy = p.vy / v
        ctx.setTransform(dpr * cx, dpr * sy, -dpr * sy, dpr * cx, dpr * (p.x - p.vx * dt * 0.5), dpr * (p.y - p.vy * dt * 0.5))
        ctx.drawImage(p.img, -(s + avance) / 2, -s / 2, s + avance, s)
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.drawImage(p.img, p.x - s / 2, p.y - s / 2, s, s)
      }
      vivos.push(p)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
    ps = nuevas.length ? vivos.concat(nuevas) : vivos
    nuevas = []
  }
  const parar = mientrasVisible(canvas, cuadro)
  return () => {
    parar()
    ro.disconnect()
  }
}

/* ═════════════════════════ Juguetes 3D de goma (infantil) ═════════════════════════ */

type Malla = { pos: number[]; nor: number[]; idx: number[] }

/** Superficie de revolución: perfil (r, y) del polo de abajo al de arriba; normales por diferencias. */
function torno(perfil: [number, number][], seg = 40): Malla {
  const m: Malla = { pos: [], nor: [], idx: [] }
  const k = perfil.length
  const nr = perfil.map((_, j) => {
    const a = perfil[Math.max(0, j - 1)]
    const b = perfil[Math.min(k - 1, j + 1)]
    const tr = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tr, ty) || 1
    return [ty / l, -tr / l]
  })
  for (let s = 0; s <= seg; s++) {
    const f = (s / seg) * Math.PI * 2
    const c = Math.cos(f)
    const si = Math.sin(f)
    for (let j = 0; j < k; j++) {
      m.pos.push(perfil[j][0] * c, perfil[j][1], perfil[j][0] * si)
      m.nor.push(nr[j][0] * c, nr[j][1], nr[j][0] * si)
      if (s < seg && j < k - 1) {
        const a = s * k + j
        m.idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k)
      }
    }
  }
  return m
}

const arco = (cx: number, cy: number, r: number, a0: number, a1: number, pasos: number) =>
  Array.from({ length: pasos + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / pasos
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number]
  })
const recta = (a: [number, number], b: [number, number], pasos: number) =>
  Array.from({ length: pasos }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / pasos, a[1] + ((b[1] - a[1]) * i) / pasos] as [number, number])

const esfera = () => torno(arco(0, 0, 1, -Math.PI / 2, Math.PI / 2, 28))

function cilindro() {
  const R = 0.74
  const H = 0.72
  const rr = 0.26
  return torno([
    ...recta([0, -H], [R - rr, -H], 5),
    ...arco(R - rr, -H + rr, rr, -Math.PI / 2, 0, 8),
    ...recta([R, -H + rr], [R, H - rr], 6).slice(1),
    ...arco(R - rr, H - rr, rr, 0, Math.PI / 2, 8),
    ...recta([R - rr, H], [0, H], 5).slice(1),
    [0, H],
  ])
}

function cono() {
  const yb = -0.62
  const rb = 0.2
  const cb: [number, number] = [0.82 - rb, yb + rb]
  const rt = 0.15
  const ct: [number, number] = [0, 0.9 - rt]
  const d: [number, number] = [ct[0] - cb[0], ct[1] - cb[1]]
  const beta = Math.atan2(d[1], d[0])
  const alfa = beta - Math.acos((rb - rt) / Math.hypot(d[0], d[1])) // normal del lado inclinado
  const p1: [number, number] = [cb[0] + rb * Math.cos(alfa), cb[1] + rb * Math.sin(alfa)]
  const p2: [number, number] = [ct[0] + rt * Math.cos(alfa), ct[1] + rt * Math.sin(alfa)]
  return torno([
    ...recta([0, yb], [cb[0], yb], 5),
    ...arco(cb[0], cb[1], rb, -Math.PI / 2, alfa, 8),
    ...recta(p1, p2, 8).slice(1),
    ...arco(ct[0], ct[1], rt, alfa, Math.PI / 2, 8),
  ])
}

function dona(R = 0.64, r = 0.34, s1 = 44, s2 = 22): Malla {
  const m: Malla = { pos: [], nor: [], idx: [] }
  for (let i = 0; i <= s1; i++) {
    const u = (i / s1) * Math.PI * 2
    for (let j = 0; j <= s2; j++) {
      const v = (j / s2) * Math.PI * 2
      m.pos.push((R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u))
      m.nor.push(Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u))
      if (i < s1 && j < s2) {
        const a = i * (s2 + 1) + j
        m.idx.push(a, a + s2 + 1, a + 1, a + 1, a + s2 + 1, a + s2 + 2)
      }
    }
  }
  return m
}

/** Cubo de esquinas redondas: cubo subdividido llevado a su forma redondeada. */
function cubo(rr = 0.3, div = 14): Malla {
  const m: Malla = { pos: [], nor: [], idx: [] }
  const s = 0.7
  const caras: [V3, V3, V3][] = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ]
  const reparto = (x: number) => Math.sign(x) * Math.abs(x) ** 0.7 // más puntos cerca de las aristas
  const lim = s - rr
  for (const [nn, u, v] of caras) {
    const base = m.pos.length / 3
    for (let i = 0; i <= div; i++)
      for (let j = 0; j <= div; j++) {
        const a = reparto((i / div) * 2 - 1)
        const b = reparto((j / div) * 2 - 1)
        const p = mul(add(nn, add(mul(u, a), mul(v, b))), s)
        const dentro: V3 = [limitar(p[0], -lim, lim), limitar(p[1], -lim, lim), limitar(p[2], -lim, lim)]
        const nrm = norm(sub(p, dentro))
        m.pos.push(...add(dentro, mul(nrm, rr)))
        m.nor.push(...nrm)
        if (i < div && j < div) {
          const k = base + i * (div + 1) + j
          m.idx.push(k, k + div + 1, k + 1, k + 1, k + div + 1, k + div + 2)
        }
      }
  }
  return m
}

const VS_JUGUETE = `attribute vec3 aP;attribute vec3 aN;
uniform mat4 uP;uniform mat4 uM;uniform mat3 uNM;
varying vec3 vN;
void main(){vN=uNM*aN;gl_Position=uP*uM*vec4(aP,1.);}`

// Goma/vinil de juguete: color saturado, sombra profunda, un brillo suave y otro nítido de barniz
const FS_JUGUETE = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uC;
varying vec3 vN;
void main(){
  vec3 N=normalize(vN);vec3 V=vec3(0.,0.,1.);
  vec3 L=normalize(vec3(-.45,.7,.6));
  float dif=clamp((dot(N,L)+.45)/1.45,0.,1.);
  vec3 H=normalize(L+V);
  float nh=max(dot(N,H),0.);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 col=mix(uC*uC*.55,uC*1.06,dif);
  col+=vec3(1.)*(pow(nh,90.)*.8+pow(nh,12.)*.16);
  col+=mix(uC,vec3(1.),.6)*rim*.3;
  col+=uC*.14*max(-N.y,0.);
  gl_FragColor=vec4(min(col,1.),1.);
}`

const VS_SOMBRA = `attribute vec2 aQ;
uniform mat4 uP;uniform vec2 uCentro;uniform vec2 uRadio;
varying vec2 vQ;
void main(){vQ=aQ;gl_Position=uP*vec4(uCentro+aQ*uRadio,-1500.,1.);}`
const FS_SOMBRA = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vQ;
void main(){float a=pow(1.-smoothstep(0.,1.,length(vQ)),2.)*.2;gl_FragColor=vec4(vec3(.22,.16,.42)*a,a);}`

const MALLAS: Record<string, () => Malla> = { esfera, pelota: esfera, menta: esfera, cilindro, cono, dona, cubo }
const COLOR_JUGUETE: Record<string, V3> = {
  esfera: [0.6, 0.42, 0.95],
  pelota: [1, 0.54, 0.45],
  menta: [0.31, 0.82, 0.72],
  cilindro: [0.94, 0.5, 0.65],
  cubo: [0.36, 0.49, 0.94],
  cono: [1, 0.7, 0.25],
  dona: [0.25, 0.78, 0.85],
}

type Cuerpo = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  q: number[] // cuaternión (x, y, z, w)
  w: V3 // velocidad angular (rad/s)
  wReposo: V3
  jig: number // vaivén de la goma tras un golpe
  jv: number
  jx: number
  jy: number
  fase: number
  agarrado: boolean
  px: number
  py: number
  pt: number
  ox: number
  oy: number
  forma?: string
  el?: HTMLElement // cuerpo DOM (la mascota, o los juguetes SVG si no hay WebGL)
  cx0: number // centro original del elemento DOM
  cy0: number
  ang: number
}

function cuat(eje: V3, ang: number) {
  const s = Math.sin(ang / 2)
  const e = norm(eje)
  return [e[0] * s, e[1] * s, e[2] * s, Math.cos(ang / 2)]
}
function cuatMul(a: number[], b: number[]) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ]
}
function cuatMat(q: number[]) {
  const [x, y, z, w] = q
  return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]
}
/** Estiramiento de goma: `sp` a lo largo del eje (ux, uy), `sq` en perpendicular (2×2 por columnas). */
function estirar(ux: number, uy: number, sp: number, sq: number) {
  const k = sp - sq
  return [sq + k * ux * ux, k * ux * uy, k * ux * uy, sq + k * uy * uy]
}
const mul2 = (a: number[], b: number[]) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3]]

function juguetes(raiz: HTMLElement, tramo: HTMLElement) {
  const figs = [...tramo.querySelectorAll<HTMLElement>('[data-juguete]')]
  const mascota = tramo.querySelector<HTMLElement>('[data-mascota]')
  const azar = (() => {
    let s = 11
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  })()

  // WebGL para los juguetes; sin él, los SVG hacen de cuerpos DOM
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'pointer-events-none absolute inset-0 size-full'
  const capa = mascota?.parentElement ?? tramo.querySelector('[data-capa="frente"]') ?? tramo
  capa.insertBefore(canvas, mascota ?? capa.firstChild)
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
  const progJ = gl && programa(gl, VS_JUGUETE, FS_JUGUETE)
  const progS = gl && programa(gl, VS_SOMBRA, FS_SOMBRA)
  const conGL = !!(gl && progJ && progS)
  if (!conGL) canvas.remove()
  else raiz.setAttribute('data-gl', '')

  const mallas = new Map<string, { p: WebGLBuffer; n: WebGLBuffer; i: WebGLBuffer; k: number }>()
  if (conGL && gl) {
    for (const f of new Set(figs.map((el) => el.dataset.juguete ?? 'esfera'))) {
      const m = (MALLAS[f] ?? esfera)()
      mallas.set(f, { p: buffer(gl, new Float32Array(m.pos)), n: buffer(gl, new Float32Array(m.nor)), i: buffer(gl, new Uint16Array(m.idx), true), k: m.idx.length })
    }
  }
  const quad = conGL && gl ? buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])) : null

  const local = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const t = tramo.getBoundingClientRect()
    return { x: r.left - t.left + r.width / 2, y: r.top - t.top + r.height / 2, w: r.width }
  }
  const crear = (el: HTMLElement, forma?: string): Cuerpo => {
    const { x, y, w } = local(el)
    const eje: V3 = [azar() - 0.5, azar() - 0.5, azar() - 0.5]
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      r: w / 2,
      q: cuatMul(cuat([1, 0, 0], 0.5 + azar() * 0.5), cuat([0, 1, 0], azar() * 6)),
      w: [0, 0, 0],
      wReposo: mul(norm(eje), 0.25 + azar() * 0.25),
      jig: 0,
      jv: 0,
      jx: 0,
      jy: 1,
      fase: azar() * 6,
      agarrado: false,
      px: 0,
      py: 0,
      pt: 0,
      ox: 0,
      oy: 0,
      forma,
      el: conGL && forma ? undefined : el,
      cx0: x,
      cy0: y,
      ang: 0,
    }
  }
  const cuerpos: Cuerpo[] = figs.map((el) => crear(el, el.dataset.juguete))
  if (mascota) {
    const c = crear(mascota)
    c.r *= 0.88
    c.q = [0, 0, 0, 1]
    c.wReposo = [0, 0, 0]
    cuerpos.push(c) // la mascota va al final: está encima de los juguetes
  }

  let W = tramo.clientWidth
  let H = tramo.clientHeight
  const medir = () => {
    const nw = tramo.clientWidth
    const nh = tramo.clientHeight
    for (const c of cuerpos) {
      c.x *= nw / W
      c.y *= nh / H
      if (c.el) {
        const l = local(c.el)
        // el elemento se movió con el maquetado: su centro original es el actual menos el desplazamiento
        const dx = c.el.style.transform ? c.x - c.cx0 : 0
        const dy = c.el.style.transform ? c.y - c.cy0 : 0
        c.cx0 = l.x - dx
        c.cy0 = l.y - dy
      }
    }
    W = nw
    H = nh
    if (conGL && gl) {
      const dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
  }
  medir()
  const ro = new ResizeObserver(medir)
  ro.observe(tramo)

  /* ── agarrar y lanzar ── */
  let agarrado: Cuerpo | null = null
  const enTramo = (e: PointerEvent) => {
    const r = tramo.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const tocado = (x: number, y: number) => [...cuerpos].reverse().find((c) => Math.hypot(c.x - x, c.y - y) < c.r * 1.05)
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return // clic derecho (o dos dedos en el trackpad): no agarra
    if ((e.target as Element).closest('a, article')) return
    const [x, y] = enTramo(e)
    const c = tocado(x, y)
    if (!c) return
    e.preventDefault()
    tramo.setPointerCapture(e.pointerId)
    agarrado = c
    arrastrando = true
    c.agarrado = true
    c.ox = c.x - x
    c.oy = c.y - y
    c.px = x
    c.py = y
    c.pt = performance.now()
    c.vx = c.vy = 0
    c.jv += 3 // se aprieta al agarrarlo
    c.jx = 0
    c.jy = 1
    tramo.style.cursor = 'grabbing'
  }
  const move = (e: PointerEvent) => {
    const [x, y] = enTramo(e)
    const c = agarrado
    if (!c) {
      if (e.pointerType === 'mouse') tramo.style.cursor = tocado(x, y) ? 'grab' : ''
      return
    }
    const ahora = performance.now()
    const dt = Math.max(8, ahora - c.pt) / 1000
    c.vx = c.vx * 0.4 + ((x - c.px) / dt) * 0.6
    c.vy = c.vy * 0.4 + ((y - c.py) / dt) * 0.6
    c.px = x
    c.py = y
    c.pt = ahora
    c.x = x + c.ox
    c.y = y + c.oy
  }
  const up = () => {
    const c = agarrado
    if (!c) return
    agarrado = null
    arrastrando = false
    c.agarrado = false
    if (performance.now() - c.pt > 90) c.vx = c.vy = 0 // lo soltó quieto
    const v = Math.hypot(c.vx, c.vy)
    if (v > 2600) {
      c.vx *= 2600 / v
      c.vy *= 2600 / v
    }
    // gira al lanzarlo, como una pelota de goma
    const giro = Math.min(9, (v / c.r) * 0.35)
    if (v > 1) c.w = add(mul(norm([-c.vy, -c.vx, 0]), giro), [0, 0, -c.vx * 0.002])
    tramo.style.cursor = ''
  }
  tramo.addEventListener('pointerdown', down)
  tramo.addEventListener('pointermove', move)
  tramo.addEventListener('pointerup', up)
  tramo.addEventListener('pointercancel', up)
  tramo.addEventListener('lostpointercapture', up)
  soltarJuguete = up

  const golpe = (c: Cuerpo, nx: number, ny: number, fuerza: number) => {
    c.jv += Math.min(fuerza * 0.003, 4)
    c.jx = nx
    c.jy = ny
  }

  let antes = 0
  const cuadro = (t: number) => {
    const dt = Math.min(1 / 30, (t - (antes || t)) / 1000)
    antes = t
    for (const c of cuerpos) {
      // vaivén de la goma (resorte amortiguado)
      c.jv += (-220 * c.jig - 7 * c.jv) * dt
      c.jig = limitar(c.jig + c.jv * dt, -0.28, 0.28)
      if (!c.agarrado) {
        // flotan: sin gravedad, con un vaivén suave y fricción del aire
        c.vy += Math.sin(t / 1400 + c.fase) * 10 * dt
        c.vx += Math.cos(t / 1900 + c.fase) * 6 * dt
        const f = Math.pow(0.35, dt)
        c.vx *= f
        c.vy *= f
        c.x += c.vx * dt
        c.y += c.vy * dt
        if (c.x < c.r) {
          c.x = c.r
          golpe(c, 1, 0, Math.abs(c.vx))
          c.vx = Math.abs(c.vx) * 0.75
        }
        if (c.x > W - c.r) {
          c.x = W - c.r
          golpe(c, 1, 0, Math.abs(c.vx))
          c.vx = -Math.abs(c.vx) * 0.75
        }
        if (c.y < c.r) {
          c.y = c.r
          golpe(c, 0, 1, Math.abs(c.vy))
          c.vy = Math.abs(c.vy) * 0.75
        }
        if (c.y > H - c.r) {
          c.y = H - c.r
          golpe(c, 0, 1, Math.abs(c.vy))
          c.vy = -Math.abs(c.vy) * 0.75
        }
      }
      c.w = mix(c.w, c.wReposo, 1 - Math.exp(-dt * 0.7))
      const dq = cuatMul([c.w[0], c.w[1], c.w[2], 0], c.q)
      c.q = c.q.map((v, i) => v + 0.5 * dt * dq[i])
      const l = Math.hypot(c.q[0], c.q[1], c.q[2], c.q[3]) || 1
      c.q = c.q.map((v) => v / l)
      c.ang += c.w[2] * dt
    }
    // choques entre juguetes (círculos), con rebote de goma
    for (let i = 0; i < cuerpos.length; i++)
      for (let j = i + 1; j < cuerpos.length; j++) {
        const a = cuerpos[i]
        const b = cuerpos[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 1
        const m = a.r * 0.92 + b.r * 0.92 - d
        if (m <= 0) continue
        const nx = dx / d
        const ny = dy / d
        const wa = a.agarrado ? 0 : b.agarrado ? 1 : 0.5
        a.x -= nx * m * wa
        a.y -= ny * m * wa
        b.x += nx * m * (1 - wa)
        b.y += ny * m * (1 - wa)
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
        if (rv < 0) {
          const imp = -rv * 0.9
          if (!a.agarrado) {
            a.vx -= nx * imp * (b.agarrado ? 1 : 0.5)
            a.vy -= ny * imp * (b.agarrado ? 1 : 0.5)
          }
          if (!b.agarrado) {
            b.vx += nx * imp * (a.agarrado ? 1 : 0.5)
            b.vy += ny * imp * (a.agarrado ? 1 : 0.5)
          }
          golpe(a, nx, ny, imp)
          golpe(b, nx, ny, imp)
        }
      }

    /* ── dibujo ── */
    const deformar = (c: Cuerpo, yArriba: boolean) => {
      // estirado en la dirección del movimiento + aplastado por el último golpe
      const v = Math.hypot(c.vx, c.vy)
      const e = Math.min(v / 2600, 0.2)
      const sg = yArriba ? -1 : 1
      const sv = v > 1 ? estirar(c.vx / v, (sg * c.vy) / v, 1 + e, 1 / Math.sqrt(1 + e)) : [1, 0, 0, 1]
      const sj = estirar(c.jx, sg * c.jy, 1 - c.jig, 1 + c.jig * 0.5)
      return mul2(sv, sj)
    }
    for (const c of cuerpos) {
      if (!c.el) continue
      const s = deformar(c, false)
      const k = c.agarrado ? 1.06 : 1
      c.el.style.transform = `translate3d(${(c.x - c.cx0).toFixed(1)}px, ${(c.y - c.cy0).toFixed(1)}px, 0) matrix(${(s[0] * k).toFixed(3)}, ${(s[1] * k).toFixed(3)}, ${(s[2] * k).toFixed(3)}, ${(s[3] * k).toFixed(3)}, 0, 0) rotate(${(-c.ang).toFixed(3)}rad)`
    }
    if (!conGL || !gl || !progJ || !progS || !quad) return
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const P = new Float32Array([2 / W, 0, 0, 0, 0, 2 / H, 0, 0, 0, 0, -1 / 2000, 0, -1, -1, 0, 1])
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // sombras suaves, abajo a la derecha (la luz viene de arriba a la izquierda)
    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(progS)
    gl.uniformMatrix4fv(gl.getUniformLocation(progS, 'uP'), false, P)
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    const aQ = gl.getAttribLocation(progS, 'aQ')
    gl.enableVertexAttribArray(aQ)
    gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0)
    const uCentro = gl.getUniformLocation(progS, 'uCentro')
    const uRadio = gl.getUniformLocation(progS, 'uRadio')
    for (const c of cuerpos) {
      if (c.el) continue
      gl.uniform2f(uCentro, c.x + c.r * 0.14, H - (c.y + c.r * 0.55))
      gl.uniform2f(uRadio, c.r * 1.1, c.r * 0.85)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    gl.disableVertexAttribArray(aQ)

    // juguetes
    gl.enable(gl.DEPTH_TEST)
    gl.useProgram(progJ)
    gl.uniformMatrix4fv(gl.getUniformLocation(progJ, 'uP'), false, P)
    const uM = gl.getUniformLocation(progJ, 'uM')
    const uNM = gl.getUniformLocation(progJ, 'uNM')
    const uC = gl.getUniformLocation(progJ, 'uC')
    const aP = gl.getAttribLocation(progJ, 'aP')
    const aN = gl.getAttribLocation(progJ, 'aN')
    gl.enableVertexAttribArray(aP)
    gl.enableVertexAttribArray(aN)
    for (const c of cuerpos) {
      if (c.el || !c.forma) continue
      const m = mallas.get(c.forma)
      if (!m) continue
      const s2 = deformar(c, true)
      const sz = 1 / Math.sqrt(Math.abs(s2[0] * s2[3] - s2[1] * s2[2]) || 1)
      const k = c.r * 0.95 * (c.agarrado ? 1.06 : 1)
      const L = mul3([s2[0], s2[1], 0, s2[2], s2[3], 0, 0, 0, sz], cuatMat(c.q))
      const M = [L[0] * k, L[1] * k, L[2] * k, 0, L[3] * k, L[4] * k, L[5] * k, 0, L[6] * k, L[7] * k, L[8] * k, 0, c.x, H - c.y, 0, 1]
      gl.uniformMatrix4fv(uM, false, new Float32Array(M))
      gl.uniformMatrix3fv(uNM, false, new Float32Array(normales3(L)))
      gl.uniform3fv(uC, COLOR_JUGUETE[c.forma] ?? [0.6, 0.6, 0.9])
      gl.bindBuffer(gl.ARRAY_BUFFER, m.p)
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, m.n)
      gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
      gl.drawElements(gl.TRIANGLES, m.k, gl.UNSIGNED_SHORT, 0)
    }
    gl.disableVertexAttribArray(aP)
    gl.disableVertexAttribArray(aN)
  }
  const parar = mientrasVisible(tramo, cuadro)
  return () => {
    parar()
    ro.disconnect()
    tramo.removeEventListener('pointerdown', down)
    tramo.removeEventListener('pointermove', move)
    tramo.removeEventListener('pointerup', up)
    tramo.removeEventListener('pointercancel', up)
    tramo.removeEventListener('lostpointercapture', up)
    if (soltarJuguete === up) soltarJuguete = null
    canvas.remove()
    arrastrando = false
  }
}

/* ═════════════════════════ Luciérnagas (pareja) ═════════════════════════ */

/**
 * Luciérnagas que van de aquí a allá: cada una cambia de rumbo poco a poco, se enciende y se apaga a su
 * ritmo y se aparta un poco del cursor o del dedo.
 */
function luciernagas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const ligero = matchMedia('(pointer: coarse)').matches || innerWidth < 700
  const dpr = 1 // luces suaves: no hace falta más resolución
  const brillos = [chispa('#f1f7a0', 0.3), chispa('#ffe7c2', 0.3), chispa('#d9f99d', 0.3)]
  let w = 1
  let h = 1
  const medir = () => {
    w = canvas.clientWidth || 1
    h = canvas.clientHeight || 1
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  medir()
  const ro = new ResizeObserver(medir)
  ro.observe(canvas)
  const bichos = Array.from({ length: ligero ? 18 : 34 }, () => ({
    x: Math.random(),
    y: 0.08 + Math.random() * 0.86,
    rumbo: Math.random() * Math.PI * 2,
    giro: 0,
    vel: 0.018 + Math.random() * 0.02, // fracción del ancho por segundo
    fase: Math.random() * Math.PI * 2,
    ritmo: 0.5 + Math.random() * 0.7,
    tam: 7 + Math.random() * 6,
    brillo: brillos[Math.floor(Math.random() * brillos.length)],
    ex: 0,
    ey: 0,
  }))
  let px = -1e5
  let py = -1e5
  const tramo = canvas.closest<HTMLElement>('[data-tramo]') ?? canvas
  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    px = e.clientX - r.left
    py = e.clientY - r.top
  }
  const salir = () => {
    px = py = -1e5
  }
  tramo.addEventListener('pointermove', onPointer, { passive: true })
  tramo.addEventListener('pointerleave', salir)
  let antes = 0
  const cuadro = (t: number) => {
    const dt = Math.min(0.05, (t - (antes || t)) / 1000)
    antes = t
    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    for (const b of bichos) {
      // rumbo errante: el giro cambia despacio, y cerca de los bordes vuelve hacia el centro
      b.giro += (Math.random() - 0.5) * 2.4 * dt
      b.giro *= 0.97
      const cx = 0.5 - b.x
      const cy = 0.5 - b.y
      if (b.x < 0.04 || b.x > 0.96 || b.y < 0.06 || b.y > 0.94) b.giro += Math.sign(Math.sin(Math.atan2(cy, cx) - b.rumbo)) * 1.5 * dt
      b.rumbo += b.giro * dt * 3
      b.x += Math.cos(b.rumbo) * b.vel * dt
      b.y += Math.sin(b.rumbo) * b.vel * dt * (w / h)
      // se aparta del cursor
      const dx = b.x * w - px
      const dy = b.y * h - py
      const d = Math.hypot(dx, dy) || 1
      const k = d < 120 ? (1 - d / 120) * 60 : 0
      b.ex += ((dx / d) * k - b.ex) * 0.08
      b.ey += ((dy / d) * k - b.ey) * 0.08
      // se enciende y se apaga: un pulso suave con largos ratos a media luz
      const p = Math.sin(t / 1000 * b.ritmo * 2 + b.fase)
      const luz = 0.18 + 0.82 * Math.max(0, p) ** 2
      const s = b.tam * (0.7 + 0.5 * luz)
      ctx.globalAlpha = luz
      ctx.drawImage(b.brillo, b.x * w + b.ex - s / 2, b.y * h + b.ey - s / 2, s, s)
      ctx.globalAlpha = luz * 0.45
      ctx.drawImage(b.brillo, b.x * w + b.ex - s * 1.75, b.y * h + b.ey - s * 1.75, s * 3.5, s * 3.5)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  const parar = mientrasVisible(canvas, cuadro)
  return () => {
    parar()
    ro.disconnect()
    tramo.removeEventListener('pointermove', onPointer)
    tramo.removeEventListener('pointerleave', salir)
    ctx.clearRect(0, 0, w, h)
  }
}
