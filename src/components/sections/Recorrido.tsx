import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import arbolFamiliar from '@/assets/brand/web/familiar-arbol.svg'
import mascota from '@/assets/brand/web/mascota.webp'
import { Stars } from '@/components/effects/Stars'
import { bySlug, type Servicio } from '@/content/servicios'
import { to } from '@/lib/url'

/**
 * "El infinito": un solo objeto 3D, una cinta ancha en forma de ∞, y una cámara que vuela junto a ella
 * con el scroll, como un dron, mostrando un tramo a la vez (infantil, adolescentes, individual, pareja,
 * familiar); al final se aleja y el ∞ aparece completo, de frente, con la terapia en línea debajo.
 *
 * Todo el contenido es HTML normal y prerenderizado. Sin JS o con reduced-motion las seis escenas quedan
 * quietas, una tras otra, con el ∞ completo al final. La parte viva (escenario fijo, cámara, cinta WebGL,
 * juguetes, fuegos, luciérnagas) se carga aparte (recorrido-vivo.ts) al acercarse. Guía: README.md.
 */

type Tono = 'claro' | 'oscuro'
type Lugar = 'derecha' | 'centro' | 'abajo-derecha' | 'izquierda'

/**
 * Las seis escenas, en orden (las paradas de cámara de recorrido-vivo.ts siguen este orden).
 * `lugar`: dónde va la tarjeta en escritorio; en celular siempre va abajo. `claro`: fondo claro (la barra
 * de navegación se oscurece encima).
 */
const ESCENAS: { id: string; slug: string; tono: Tono; lugar: Lugar; claro?: boolean }[] = [
  { id: 'infantil', slug: 'terapia-infantil', tono: 'claro', lugar: 'derecha', claro: true },
  { id: 'adolescentes', slug: 'terapia-adolescentes', tono: 'oscuro', lugar: 'centro' },
  { id: 'individual', slug: 'terapia-individual', tono: 'oscuro', lugar: 'abajo-derecha' },
  { id: 'pareja', slug: 'terapia-de-pareja', tono: 'oscuro', lugar: 'derecha' },
  { id: 'familiar', slug: 'terapia-familiar', tono: 'claro', lugar: 'izquierda' },
  { id: 'final', slug: 'terapia-en-linea', tono: 'oscuro', lugar: 'centro' },
]

const TARJETA: Record<Tono, string> = {
  claro: 'bg-starlight/60 text-night-900 ring-1 ring-starlight/70 shadow-[0_20px_60px_-30px_var(--color-night-900)]',
  oscuro: 'bg-night-950/35 text-starlight ring-1 ring-starlight/20 shadow-[0_20px_60px_-30px_var(--color-night-950)]',
}

// En celular la tarjeta va abajo, sin tapar todo el listón; en escritorio, donde la escena deja sitio
const LUGAR: Record<Lugar, string> = {
  derecha: 'sm:top-1/2 sm:right-[7%] sm:bottom-auto sm:left-auto sm:translate-x-0 sm:-translate-y-1/2',
  centro: 'sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2',
  'abajo-derecha': 'sm:right-[7%] sm:bottom-[9%] sm:left-auto sm:translate-x-0',
  izquierda: 'sm:top-1/2 sm:left-[7%] sm:bottom-auto sm:translate-x-0 sm:-translate-y-1/2',
}

function Tarjeta({ s, tono, lugar }: { s: Servicio; tono: Tono; lugar: Lugar }) {
  const claro = tono === 'claro'
  return (
    <div
      data-tarjeta
      className={`absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-20 w-[min(26rem,calc(100%-2.5rem))] -translate-x-1/2 ${LUGAR[lugar]}`}
    >
      <article className={`rounded-[1.75rem] p-6 backdrop-blur-xl sm:p-8 ${TARJETA[tono]}`}>
        <h3 className="text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight font-normal">{s.titulo}</h3>
        <p className={`mt-4 text-[1.02rem] leading-relaxed ${claro ? 'text-night-800' : 'text-moon-100'}`}>{s.lead}</p>
        <a
          href={to(`/${s.slug}/`)}
          className={`mt-5 inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-1 underline-offset-4 ${claro ? 'text-moon-700 hover:text-night-900' : 'text-candle-200 hover:text-starlight'}`}
        >
          Leer más<span className="sr-only"> sobre {s.titulo.toLowerCase()}</span>
        </a>
      </article>
    </div>
  )
}

/**
 * Una escena: el fondo va detrás de la cinta y el frente delante (sin JS, apiladas como pantallas;
 * con el recorrido vivo, superpuestas en el escenario fijo y fundidas según el scroll).
 */
function Tramo({ id, claro, fondo, frente, children }: { id: string; claro?: boolean; fondo: ReactNode; frente?: ReactNode; children: ReactNode }) {
  return (
    <div id={`escena-${id}`} data-tramo={id} data-claro={claro ? '' : undefined} data-nav-claro={claro ? '' : undefined} className="tramo">
      <div data-capa="fondo" className={`absolute inset-0 fondo-${id}`}>
        {fondo}
      </div>
      {frente && (
        <div data-capa="frente" className="pointer-events-none absolute inset-0 z-20">
          {frente}
        </div>
      )}
      {children}
    </div>
  )
}

/* ───────────── Infantil: juguetes de goma (SVG de respaldo; con JS se dibujan en 3D) ───────────── */

const rg = (id: string, a: string, b: string, c: string) => (
  <radialGradient id={id} cx="35%" cy="28%" r="78%">
    <stop offset="0" stopColor={a} />
    <stop offset="0.5" stopColor={b} />
    <stop offset="1" stopColor={c} />
  </radialGradient>
)

const BRILLO = <ellipse cx="34" cy="28" rx="13" ry="8" fill="#fff" opacity=".55" transform="rotate(-30 34 28)" />

const FORMAS = {
  esfera: (
    <>
      <defs>{rg('f-esfera', '#e3d6ff', '#9a6af2', '#4f2fa8')}</defs>
      <circle cx="50" cy="50" r="46" fill="url(#f-esfera)" />
      {BRILLO}
    </>
  ),
  pelota: (
    <>
      <defs>{rg('f-pelota', '#ffd3c9', '#ff8a72', '#b8463f')}</defs>
      <circle cx="50" cy="50" r="44" fill="url(#f-pelota)" />
      {BRILLO}
    </>
  ),
  menta: (
    <>
      <defs>{rg('f-menta', '#d4fff3', '#4fd1b8', '#1f8a78')}</defs>
      <circle cx="50" cy="50" r="44" fill="url(#f-menta)" />
      {BRILLO}
    </>
  ),
  cilindro: (
    <>
      <defs>{rg('f-cil', '#ffd0df', '#f07fa6', '#a83d68')}</defs>
      <rect x="14" y="16" width="72" height="72" rx="20" fill="url(#f-cil)" />
      {BRILLO}
    </>
  ),
  cubo: (
    <>
      <path d="M50 8 88 28 50 48 12 28Z" fill="#9dbcff" />
      <path d="M12 28 50 48v44L12 72Z" fill="#5b7cf0" />
      <path d="M88 28 50 48v44l38-20Z" fill="#3b5bc0" />
    </>
  ),
  cono: (
    <>
      <defs>{rg('f-cono', '#ffe7b3', '#ffb23f', '#d9791c')}</defs>
      <path d="M50 8c4 0 6 3 8 7l28 60c4 9-6 15-36 15S10 84 14 75l28-60c2-4 4-7 8-7Z" fill="url(#f-cono)" />
      {BRILLO}
    </>
  ),
  dona: (
    <>
      <defs>{rg('f-dona', '#c9f6ff', '#3fc6d8', '#1d7f99')}</defs>
      <path d="M50 6a44 44 0 1 1 0 88 44 44 0 0 1 0-88Zm0 28a16 16 0 1 0 0 32 16 16 0 0 0 0-32Z" fill="url(#f-dona)" fillRule="evenodd" />
      {BRILLO}
    </>
  ),
}

type Forma = keyof typeof FORMAS

const JUGUETES: { forma: Forma; left: string; top: string; size: string }[] = [
  { forma: 'cilindro', left: '6%', top: '15%', size: 'clamp(4.5rem,9vw,7.5rem)' },
  { forma: 'esfera', left: '3%', top: '46%', size: 'clamp(4rem,7vw,6rem)' },
  { forma: 'cubo', left: '17%', top: '38%', size: 'clamp(4rem,7.5vw,6.5rem)' },
  { forma: 'dona', left: '73%', top: '7%', size: 'clamp(4.5rem,8vw,7rem)' },
  { forma: 'pelota', left: '61%', top: '16%', size: 'clamp(3.5rem,6vw,5rem)' },
  { forma: 'cono', left: '86%', top: '12%', size: 'clamp(4rem,7vw,6rem)' },
  { forma: 'menta', left: '42%', top: '68%', size: 'clamp(3rem,5vw,4.5rem)' },
]

function Juguete({ forma, left, top, size }: (typeof JUGUETES)[number]) {
  return (
    <div data-juguete={forma} aria-hidden="true" className="juguete absolute" style={{ left, top, width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full overflow-visible drop-shadow-[0_14px_18px_var(--color-kid-shadow)]">
        {FORMAS[forma]}
      </svg>
    </div>
  )
}

/* ───────────── Familiar: atardecer en el mar ───────────── */

// Una familia de gaviotas (dos grandes y dos pequeñas) que cruza el cielo despacio
/** Azar determinista: el mismo HTML en el servidor y en el cliente. */
function azar(semilla: number) {
  let x = semilla
  return () => (x = (x * 16807) % 2147483647) / 2147483647
}
const r1 = (n: number) => Math.round(n * 10) / 10

/* ───────────── Individual: destellos que cambian de color despacio ───────────── */

// cada destello son cuatro capas de color que se funden una en otra (solo opacidad: barato y suave);
// van delante de la cinta, translúcidos, para que su luz también la bañe
const DESTELLOS = [
  { clase: '-top-[10%] -left-[8%] size-[min(48rem,110vw)]', retraso: 0 },
  { clase: 'top-[30%] -right-[10%] size-[min(44rem,100vw)]', retraso: -11 },
  { clase: '-bottom-[18%] left-[22%] size-[min(40rem,95vw)]', retraso: -23 },
]

function Destellos() {
  return (
    <div aria-hidden="true" className="destellos absolute inset-0 overflow-hidden">
      {DESTELLOS.map((d, i) => (
        <div key={i} className={`destello absolute ${d.clase}`} style={{ '--retraso': `${d.retraso}s` } as CSSProperties}>
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  )
}

/* ───────────── Pareja: luciérnagas ───────────── */

// sin JS (o sin movimiento) quedan quietas; con la parte viva vuelan en un lienzo (recorrido-vivo.ts)
const LUCIERNAGAS = (() => {
  const a = azar(7)
  return Array.from({ length: 16 }, () => ({ x: r1(6 + a() * 88), y: r1(10 + a() * 80), s: r1(0.6 + a() * 0.7) }))
})()

function Luciernagas() {
  return (
    <>
      <div aria-hidden="true" className="luciernagas-quietas absolute inset-0">
        {LUCIERNAGAS.map((l, i) => (
          <span key={i} style={{ left: `${l.x}%`, top: `${l.y}%`, scale: l.s }} />
        ))}
      </div>
      <canvas data-luciernagas aria-hidden="true" className="absolute inset-0 size-full" />
    </>
  )
}

/* ───────────── Familiar: cielo del logo con estrellas que titilan ───────────── */

// como en el logo: puntos cuadrados, sueltos o en grupitos de dos y tres
const ESTRELLAS = (() => {
  const a = azar(23)
  return Array.from({ length: 120 }, () => {
    const n = a() < 0.45 ? 1 : a() < 0.6 ? 2 : 3
    const t = a() < 0.3 ? 4 : 3
    const extra = Array.from({ length: n - 1 }, (_, k) => `${(k + 1) * (t + 2) * (a() < 0.5 ? 1 : -1)}px ${(k + 1) * (t + 1)}px 0 0 currentColor`)
    return {
      x: r1(a() * 100),
      y: r1(a() * 92),
      t,
      sombra: extra.join(','),
      dur: r1(2.4 + a() * 4),
      ret: r1(-a() * 6),
    }
  })
})()

function Estrellas() {
  return (
    <div aria-hidden="true" className="titilan absolute inset-0 text-starlight">
      {ESTRELLAS.map((e, i) => (
        <i
          key={i}
          style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.t, height: e.t, boxShadow: e.sombra || undefined, '--dur': `${e.dur}s`, '--ret': `${e.ret}s` } as CSSProperties}
        />
      ))}
    </div>
  )
}

// Ojo: el color debe usarse también en CSS o en una clase; Tailwind solo emite las variables que encuentra
const stop = (offset: string, color: string, opacity = 1) => <stop offset={offset} style={{ stopColor: `var(--color-${color})`, stopOpacity: opacity }} />

/* ───────────── Final ───────────── */

/** ∞ estático (sin movimiento): la misma lemniscata que recorre la cinta 3D. */
const LEMNISCATA = (() => {
  const pts: string[] = []
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2
    const s = Math.sin(t)
    const d = 1 + s * s
    pts.push(`${(200 + (170 * Math.cos(t)) / d).toFixed(1)} ${(100 + (170 * s * Math.cos(t)) / d).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
})()

function InfinitoEstatico() {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 200" className="infinito-estatico absolute top-[31%] left-1/2 w-[min(30rem,60vw)] -translate-1/2">
      <defs>
        <linearGradient id="inf-nacar" x1="0" y1="0" x2="1" y2="0">
          {stop('0', 'moon-300')}
          {stop('.35', 'glacier-500')}
          {stop('.65', 'aurora-500')}
          {stop('1', 'moon-500')}
        </linearGradient>
      </defs>
      <path d={LEMNISCATA} fill="none" stroke="url(#inf-nacar)" strokeWidth="22" strokeLinejoin="round" />
      <path d={LEMNISCATA} fill="none" className="stroke-candle-200" strokeOpacity=".4" strokeWidth="2" transform="translate(0 -8)" />
    </svg>
  )
}

/* ───────────── Recorrido ───────────── */

const s = (slug: string) => bySlug(slug)!
const tarjeta = (i: number) => <Tarjeta s={s(ESCENAS[i].slug)} tono={ESCENAS[i].tono} lugar={ESCENAS[i].lugar} />

export function Recorrido() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let parar: (() => void) | undefined
    let cancelado = false
    // la parte viva se descarga solo cuando el recorrido está a una pantalla de distancia
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        import('@/components/effects/recorrido-vivo').then((m) => {
          if (!cancelado) parar = m.iniciar(el)
        })
      },
      { rootMargin: '100% 0px' },
    )
    io.observe(el)
    return () => {
      cancelado = true
      io.disconnect()
      parar?.()
    }
  }, [])

  useEffect(() => {
    // sobre lo claro (la llegada a infantil, infantil, pareja) la barra de navegación se oscurece para
    // conservar el contraste; se observa una línea a la altura de la barra, sin escuchar el scroll.
    // Con el recorrido vivo las escenas están superpuestas: recorrido-vivo.ts deja `data-nav-claro` solo
    // en la escena que se ve y avisa con el evento "recorrido:nav".
    const el = ref.current
    if (!el) return
    const observados = document.querySelectorAll('[data-nav-claro], [data-tramo]')
    const html = document.documentElement
    const encima = new Set<Element>()
    const recalcular = () => html.toggleAttribute('data-nav-oscura', [...encima].some((e) => e.hasAttribute('data-nav-claro')))
    let io: IntersectionObserver | undefined
    const observar = () => {
      io?.disconnect()
      encima.clear()
      io = new IntersectionObserver(
        (es) => {
          for (const e of es) {
            if (e.isIntersecting) encima.add(e.target)
            else encima.delete(e.target)
          }
          recalcular()
        },
        { rootMargin: `-40px 0px -${Math.max(0, innerHeight - 41)}px 0px` },
      )
      observados.forEach((c) => io?.observe(c))
    }
    observar()
    addEventListener('resize', observar)
    el.addEventListener('recorrido:nav', recalcular)
    return () => {
      io?.disconnect()
      removeEventListener('resize', observar)
      el.removeEventListener('recorrido:nav', recalcular)
      html.removeAttribute('data-nav-oscura')
    }
  }, [])

  const final = s('terapia-en-linea')

  return (
    <div ref={ref} className="recorrido relative" style={{ '--escenas': ESCENAS.length } as CSSProperties}>
      <div data-escenario className="escenario">
        {/* la cinta: con el recorrido vivo queda entre el fondo y el frente de cada escena */}
        <canvas data-cinta aria-hidden="true" className="cinta-lienzo pointer-events-none" />

        <Tramo
          id="infantil"
          claro
          fondo={null}
          frente={
            <>
              {JUGUETES.map((j, i) => (
                <Juguete key={i} {...j} />
              ))}
              <div data-mascota aria-hidden="true" className="cuerpo absolute w-[clamp(7rem,13vw,11rem)]" style={{ left: '27%', top: '18%' }}>
                <img src={mascota} alt="" width={354} height={360} loading="lazy" decoding="async" draggable={false} className="w-full drop-shadow-[0_18px_22px_var(--color-kid-shadow)]" />
              </div>
            </>
          }
        >
          {tarjeta(0)}
        </Tramo>

        <Tramo id="adolescentes" fondo={<canvas data-fuegos aria-hidden="true" className="absolute inset-0 size-full" />}>
          {tarjeta(1)}
        </Tramo>

        <Tramo id="individual" fondo={null} frente={<Destellos />}>
          {tarjeta(2)}
        </Tramo>

        <Tramo id="pareja" fondo={null} frente={<Luciernagas />}>
          {tarjeta(3)}
        </Tramo>

        <Tramo
          id="familiar"
          fondo={<Estrellas />}
          frente={
            // el árbol de la marca sobre su loma, como en el logo
            <img
              src={arbolFamiliar}
              alt=""
              width={581}
              height={1000}
              loading="lazy"
              decoding="async"
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-[58%] w-auto max-w-none translate-x-[30%] landscape:h-full landscape:translate-x-0"
            />
          }
        >
          {tarjeta(4)}
        </Tramo>

        <Tramo
          id="final"
          fondo={
            <>
              <Stars />
              <InfinitoEstatico />
            </>
          }
        >
          {/* la revelación: el ∞ completo arriba y, debajo, la terapia en línea (sin tarjeta encima del símbolo) */}
          <div data-tarjeta className="texto-final absolute inset-x-0 bottom-[max(2.5rem,8svh)] z-20 mx-auto grid max-w-[40rem] justify-items-center px-6 text-center">
            <h3 className="text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-normal text-balance text-starlight">{final.titulo}</h3>
            <p className="mt-4 max-w-[34rem] text-[clamp(1.02rem,1.3vw,1.12rem)] leading-relaxed text-pretty text-starlight/90">{final.lead}</p>
            <a
              href={to(`/${final.slug}/`)}
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-candle-200 underline decoration-1 underline-offset-4 hover:text-starlight"
            >
              Leer más<span className="sr-only"> sobre la terapia psicológica en línea</span>
            </a>
          </div>
        </Tramo>

        {/* navegación por puntos: la escena actual y un salto suave a cualquier parada */}
        <nav aria-label="Escenas del infinito" className="puntos absolute top-1/2 right-1 z-30 -translate-y-1/2 flex-col sm:right-4">
          {ESCENAS.map((e, i) => (
            <button key={e.id} type="button" data-punto={i} aria-label={s(e.slug).nombre} className="punto grid size-8 cursor-pointer place-items-center rounded-full transition-transform duration-150 active:scale-90 disabled:cursor-default disabled:opacity-40" />
          ))}
        </nav>
      </div>
    </div>
  )
}
