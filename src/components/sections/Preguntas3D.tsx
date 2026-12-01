import { useEffect, useRef } from 'react'
import { PREGUNTAS } from '@/lib/content'
import { to } from '@/lib/url'

/** Las cinco preguntas del inicio, en este orden (las respuestas viven en src/lib/content.ts). */
const ORDEN = [
  '¿Cómo sé qué terapia es para mí?',
  '¿Las sesiones son presenciales o en línea?',
  '¿Atienden a niños y adolescentes?',
  '¿Con la hipnosis pierdo el control?',
  '¿Lo que hable es confidencial?',
]
const ITEMS = ORDEN.map((q) => PREGUNTAS.find((p) => p.q === q)).filter(
  (p): p is { q: string; a: string } => !!p && (import.meta.env.DEV || !p.a.startsWith('TODO')),
)
/** Dónde flota cada tarjeta alrededor del título (ver .p3d-tarjeta[data-pos] en index.css). */
const POS = ['arriba-izq', 'arriba-der', 'abajo-izq', 'abajo-der', 'abajo-centro']

/*
 * Tramo de scroll de cada tarjeta, en fracciones del recorrido de la sección (0–1). Escalonados: a lo más
 * dos abiertas a la vez y nunca vecinas. Dentro de su tramo (t de 0 a 1) la tarjeta:
 *   0 → ENFOQUE   llega de lejos (pequeña, desenfocada, tenue) y cerrada
 *   ENFOQUE → SALIDA   en el plano focal: nítida y abierta para leerla
 *   SALIDA → 1    pasa de largo hacia ti y se desvanece
 */
const ENFOQUE = 0.3
const SALIDA = 0.78
const LEJOS = -900 // px en Z al llegar
/* en celular todas pasan por el mismo lugar, debajo del título: una a la vez, sin abiertas juntas */
const TRAMOS = { pc: { inicio: 0.03, paso: 0.145, largo: 0.4 }, movil: { inicio: 0.02, paso: 0.17, largo: 0.3 } }

const limitar = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b)
const salir = (x: number) => 1 - (1 - x) ** 3

/** Con movimiento: el scroll mueve las tarjetas en 3D y las abre solas. Devuelve cómo detenerlo. */
function vivo(sec: HTMLElement, movil: boolean) {
  const { inicio: INICIO, paso: PASO, largo: LARGO } = movil ? TRAMOS.movil : TRAMOS.pc
  const tarjetas = [...sec.querySelectorAll<HTMLDetailsElement>('[data-p3d]')]
  // un clic manda sobre el scroll para esa tarjeta, hasta que sale de su tramo
  const manual = tarjetas.map(() => false)
  const clics = tarjetas.map((d, i) => {
    const f = () => (manual[i] = true)
    d.querySelector('summary')?.addEventListener('click', f)
    return f
  })

  let raf = 0
  const cuadro = () => {
    raf = 0
    const r = sec.getBoundingClientRect()
    const vh = innerHeight
    if (r.bottom < -vh || r.top > vh * 2) return
    const p = limitar(-r.top / Math.max(1, r.height - vh), 0, 1)
    tarjetas.forEach((d, i) => {
      const t = (p - (INICIO + i * PASO)) / LARGO
      let z: number
      let blur: number
      let op: number
      if (t <= 0 || t >= 1) {
        z = t <= 0 ? LEJOS : 340
        blur = 6
        op = 0
        manual[i] = false
      } else if (t < ENFOQUE) {
        const e = salir(t / ENFOQUE)
        z = LEJOS * (1 - e)
        blur = 6 * (1 - e)
        op = Math.min(t / 0.06, 1) * (0.3 + 0.7 * e)
      } else if (t < SALIDA) {
        z = (70 * (t - ENFOQUE)) / (SALIDA - ENFOQUE)
        blur = 0
        op = 1
      } else {
        const e = (t - SALIDA) / (1 - SALIDA)
        z = 70 + 270 * e * e
        blur = 5 * e
        op = 1 - e
      }
      d.style.transform = `translate3d(0,0,${z.toFixed(1)}px)`
      // en celular sin desenfoque (caro en cada cuadro); la que viene hacia ti pasa por delante de la que llega
      if (movil) d.style.zIndex = String(Math.round(z + 1000))
      else d.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none'
      d.style.opacity = op.toFixed(3)
      d.toggleAttribute('data-fuera', op < 0.12)
      const abierta = t >= ENFOQUE && t < SALIDA + 0.05
      if (!manual[i] && d.open !== abierta) d.open = abierta
    })
  }
  const pedir = () => {
    if (!raf) raf = requestAnimationFrame(cuadro)
  }
  cuadro()
  addEventListener('scroll', pedir, { passive: true })
  addEventListener('resize', pedir)
  return () => {
    cancelAnimationFrame(raf)
    removeEventListener('scroll', pedir)
    removeEventListener('resize', pedir)
    tarjetas.forEach((d, i) => {
      d.querySelector('summary')?.removeEventListener('click', clics[i])
      d.style.transform = d.style.filter = d.style.opacity = d.style.zIndex = ''
      d.removeAttribute('data-fuera')
    })
  }
}

/**
 * Preguntas frecuentes en profundidad: el título se queda al centro y las preguntas llegan desde el fondo,
 * se enfocan y se abren solas mientras se baja, y siguen de largo. Hover = enfoque; clic = abrir/cerrar.
 * En celular, igual pero una a la vez debajo del título. Con reduced-motion: una lista de acordeones normales
 * (<details>). El acomodo en 3D es CSS; aquí solo se mueve, y solo cuando la sección se acerca a la pantalla.
 */
export function Preguntas3D() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const sec = ref.current
    if (!sec) return
    const mq = matchMedia('(prefers-reduced-motion: no-preference)')
    const ancho = matchMedia('(min-width: 768px)')
    let parar: (() => void) | null = null
    let cerca = false
    const aplicar = () => {
      parar?.()
      parar = mq.matches && cerca ? vivo(sec, !ancho.matches) : null
    }
    // nada se mide ni se escucha hasta que la sección se acerca (no compite con la carga de la página)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting === cerca) return
        cerca = e.isIntersecting
        aplicar()
      },
      { rootMargin: '100% 0px' },
    )
    io.observe(sec)
    mq.addEventListener('change', aplicar)
    ancho.addEventListener('change', aplicar)
    return () => {
      io.disconnect()
      mq.removeEventListener('change', aplicar)
      ancho.removeEventListener('change', aplicar)
      parar?.()
    }
  }, [])

  return (
    <section ref={ref} aria-labelledby="preguntas-titulo" className="p3d">
      <div className="p3d-escena">
        <div className="p3d-titulo">
          <h2 id="preguntas-titulo" className="shine entra max-w-[12ch] text-center text-[clamp(2.4rem,5vw,4.4rem)] leading-[1.04] font-normal tracking-[-0.015em]">
            Lo que suelen preguntarnos
          </h2>
          <a href={to('/preguntas/')} className="entra mt-5 text-candle-200 underline decoration-1 underline-offset-4 hover:text-starlight">
            Todas las preguntas
          </a>
        </div>
        <div className="p3d-capa">
          {ITEMS.map((f, i) => (
            <details key={f.q} data-p3d data-pos={POS[i]} className="p3d-tarjeta">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-5 px-5 py-4 font-serif text-[1.12rem] leading-snug text-candle-50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg aria-hidden="true" viewBox="0 0 24 24" className="p3d-mas size-5 shrink-0 text-candle-200">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                </svg>
              </summary>
              <p className="px-5 pb-5 text-[0.98rem] leading-relaxed text-moon-100">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
