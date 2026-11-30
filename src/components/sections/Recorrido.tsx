import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import mascota from '@/assets/brand/web/mascota.webp'
import nube from '@/assets/brand/web/nube.webp'
import { Stars } from '@/components/effects/Stars'
import { bySlug, type Servicio } from '@/content/servicios'
import { HUB_PATH } from '@/lib/routes'
import { buttonClass } from '@/lib/ui'
import { to } from '@/lib/url'

/**
 * "El infinito": recorrido por una cinta 3D en forma de ∞, fija en su lugar; la cámara viaja por ella
 * a través de cinco escenas (infantil, adolescentes, individual, pareja, familiar) y al final se aleja
 * para verla completa, con cada escena marcada en su punto del ∞.
 *
 * Cada escena ocupa la pantalla y se pasa de una a otra con un solo gesto (efecto "página completa").
 * Todo el contenido es HTML normal y prerenderizado. La parte viva (cinta WebGL, juguetes 3D, fuegos
 * artificiales, nubes, paso entre escenas) se carga aparte (recorrido-vivo.ts) al acercarse, y nunca
 * con reduced-motion: entonces las escenas quedan estáticas, una tras otra, con scroll normal.
 */

type Tono = 'claro' | 'oscuro'

const TARJETA: Record<Tono, string> = {
  claro: 'bg-starlight/60 text-night-900 ring-1 ring-starlight/70 shadow-[0_20px_60px_-30px_var(--color-night-900)]',
  oscuro: 'bg-night-950/35 text-starlight ring-1 ring-starlight/20 shadow-[0_20px_60px_-30px_var(--color-night-950)]',
}

// Desktop: todas las tarjetas a la derecha. Celular: abajo, o arriba si lo importante de la escena está abajo.
const LUGAR_TARJETA = 'left-1/2 -translate-x-1/2 sm:top-1/2 sm:right-[7%] sm:bottom-auto sm:left-auto sm:translate-x-0 sm:-translate-y-1/2'

function Tarjeta({ s, tono, arriba = false }: { s: Servicio; tono: Tono; arriba?: boolean }) {
  const claro = tono === 'claro'
  return (
    <div className={`absolute z-20 w-[min(26rem,calc(100%-2.5rem))] ${arriba ? 'top-[max(5.25rem,10svh)]' : 'bottom-6'} ${LUGAR_TARJETA}`}>
      <article className={`tarjeta rounded-[1.75rem] p-6 backdrop-blur-xl sm:p-8 ${TARJETA[tono]}`}>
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

function Tramo({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  return (
    <div data-tramo={id} className={`tramo relative h-dvh overflow-clip ${className}`}>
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
    <div data-juguete={forma} aria-hidden="true" className="juguete absolute z-20" style={{ left, top, width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full overflow-visible drop-shadow-[0_14px_18px_var(--color-kid-shadow)]">
        {FORMAS[forma]}
      </svg>
    </div>
  )
}

/* ───────────── Familiar: atardecer acogedor con una casa encendida ───────────── */

const AVES = Array.from({ length: 9 }, (_, i) => ({
  x: (i % 3) * 28 + Math.floor(i / 3) * 9,
  y: Math.floor(i / 3) * 14 + (i % 3) * 4,
  s: 0.75 + ((i * 37) % 10) / 24,
  d: `${0.8 + ((i * 13) % 7) / 18}s`,
}))

function Aves() {
  return (
    <svg aria-hidden="true" viewBox="0 0 110 60" className="aves pointer-events-none absolute top-[14%] left-0 z-20 w-[min(26rem,60vw)] text-sunset-hill-900/75">
      {AVES.map((a, i) => (
        <g key={i} transform={`translate(${a.x} ${a.y}) scale(${a.s})`}>
          <g className="ala" style={{ '--d': a.d } as CSSProperties}>
            <path d="M0 0Q-5-5-11-2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M0 0Q5-5 11-2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}

const stop = (offset: string, color: string, opacity = 1) => <stop offset={offset} style={{ stopColor: `var(--color-${color})`, stopOpacity: opacity }} />

// Mismo lienzo para el cielo (detrás de la cinta) y el paisaje (delante): coinciden en cualquier pantalla
const LIENZO = { viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMax slice' } as const

const SOL = { x: 820, y: 668 }

/** Cielo del atardecer: degradado cálido, sol a medio ocultar, rayos y nubes encendidas desde abajo. */
function Cielo() {
  return (
    <svg aria-hidden="true" {...LIENZO} className="absolute inset-0 size-full">
      <defs>
        <linearGradient id="at-cielo" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'sunset-900')}
          {stop('.2', 'sunset-800')}
          {stop('.4', 'sunset-700')}
          {stop('.55', 'sunset-600')}
          {stop('.64', 'sunset-500')}
          {stop('.7', 'sunset-400')}
          {stop('.75', 'sunset-200')}
          {stop('.8', 'sunset-100')}
        </linearGradient>
        <radialGradient id="at-halo">
          {stop('0', 'candle-50', 0.95)}
          {stop('.16', 'sunset-200', 0.7)}
          {stop('.45', 'sunset-400', 0.25)}
          {stop('1', 'sunset-400', 0)}
        </radialGradient>
        <radialGradient id="at-sol">
          {stop('0', 'candle-50')}
          {stop('.7', 'sunset-100')}
          {stop('1', 'sunset-200')}
        </radialGradient>
        <linearGradient id="at-nube" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'sunset-700', 0.45)}
          {stop('.6', 'sunset-500', 0.8)}
          {stop('1', 'sunset-200', 0.95)}
        </linearGradient>
        <linearGradient id="at-rayo" x1="0" y1="1" x2="0" y2="0">
          {stop('0', 'candle-50', 0.5)}
          {stop('1', 'candle-50', 0)}
        </linearGradient>
        <filter id="at-suave" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <rect width="1600" height="900" fill="url(#at-cielo)" />
      <g opacity=".14">
        {[
          [120, 0, 260],
          [460, 0, 580],
          [780, 0, 880],
          [1120, 0, 1250],
          [1600, 60, 1600],
        ].map(([a, y, b], i) => (
          <polygon key={i} points={`${SOL.x},${SOL.y} ${a},${y} ${b},${i === 4 ? 230 : y}`} fill="url(#at-rayo)" />
        ))}
      </g>
      <circle cx={SOL.x} cy={SOL.y} r="560" fill="url(#at-halo)" />
      <circle cx={SOL.x} cy={SOL.y} r="92" fill="url(#at-sol)" />

      <g filter="url(#at-suave)" fill="url(#at-nube)">
        <path d="M220 318c80-34 180-40 260-30 84-16 204-14 300 16-96 20-284 30-560 14Z" />
        <path d="M980 232c80-26 190-28 270-18 72-12 170-6 214 14-92 18-344 24-484 4Z" />
        <path d="M560 452c60-18 160-22 230-12 52-8 130-4 160 12-90 14-290 16-390 0Z" />
        <path d="M1160 410c50-14 120-16 170-8 40-6 96-2 120 10-70 12-200 12-290-2Z" />
        <path d="M80 540c50-12 130-14 190-6 40-6 90-2 112 8-80 10-210 10-302-2Z" />
      </g>
    </svg>
  )
}

const CHISPAS = [
  [430, 846],
  [540, 870],
  [600, 826],
  [790, 862],
  [900, 836],
  [1040, 872],
  [1190, 848],
  [1320, 864],
]

/** Paisaje delante de la cinta: lomas en bruma y, en la cercana, una casa encendida, árboles y una cerca. */
function Loma() {
  return (
    <svg aria-hidden="true" {...LIENZO} className="pointer-events-none absolute inset-0 z-20 size-full">
      <defs>
        <linearGradient id="at-bruma" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'sunset-200', 0)}
          {stop('.5', 'sunset-200', 0.45)}
          {stop('1', 'sunset-200', 0)}
        </linearGradient>
        <linearGradient id="at-lejos" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'sunset-hill-500')}
          {stop('1', 'sunset-600')}
        </linearGradient>
        <linearGradient id="at-medio" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'sunset-hill-600')}
          {stop('1', 'sunset-hill-700')}
        </linearGradient>
        <linearGradient id="at-camino" x1="0" y1="0" x2="0" y2="1">
          {stop('0', 'candle-500', 0.45)}
          {stop('1', 'candle-500', 0.05)}
        </linearGradient>
        <radialGradient id="at-luz">
          {stop('0', 'candle-200', 0.9)}
          {stop('.35', 'candle-500', 0.35)}
          {stop('1', 'candle-500', 0)}
        </radialGradient>
      </defs>

      {/* lomas lejanas en bruma rosa (tapan medio sol) */}
      <path d="M0 672C160 646 320 660 500 650s340-34 520-10 340 28 580 6V900H0Z" fill="url(#at-lejos)" />
      <rect x="0" y="610" width="1600" height="150" fill="url(#at-bruma)" />
      <path d="M0 730c150-30 300-22 460-12s300-28 440-14 300 34 450 8 170-20 250-12V900H0Z" fill="url(#at-medio)" />

      {/* luz cálida que sale de la casa */}
      <ellipse cx="694" cy="772" rx="190" ry="86" fill="url(#at-luz)" opacity=".55" />

      <g className="fill-sunset-hill-900">
        <path d="M0 800C200 768 380 774 560 782s260-22 420-10 320 34 620 4V900H0Z" />
        {/* árbol grande */}
        <rect x="594" y="716" width="8" height="66" />
        <circle cx="598" cy="700" r="32" />
        <circle cx="574" cy="720" r="22" />
        <circle cx="622" cy="718" r="24" />
        {/* casa */}
        <rect x="650" y="740" width="88" height="50" />
        <path d="M636 744l58-46 58 46Z" />
        <rect x="714" y="704" width="11" height="26" />
        {/* arbolito */}
        <rect x="793" y="738" width="6" height="44" />
        <circle cx="796" cy="728" r="18" />
        <circle cx="785" cy="742" r="13" />
        <circle cx="808" cy="741" r="14" />
        {/* cerca */}
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <rect key={k} x={828 + k * 24} y={752 + k * 0.6} width="4" height="24" rx="1" />
        ))}
        <rect x="826" y="757" width="128" height="3" />
        <rect x="826" y="766" width="128" height="3" />
      </g>

      {/* camino iluminado desde la puerta */}
      <path d="M688 790c8 34-34 64-58 110h82c12-44 4-78-12-110Z" fill="url(#at-camino)" />
      <rect x="688" y="764" width="13" height="26" rx="1.5" className="ventana fill-candle-500" />
      <g className="ventana fill-candle-200">
        <rect x="660" y="752" width="16" height="14" rx="1.5" />
        <rect x="712" y="752" width="16" height="14" rx="1.5" />
      </g>
      <g className="humo fill-sunset-100">
        <circle cx="719" cy="698" r="5" />
        <circle cx="719" cy="698" r="5" />
        <circle cx="719" cy="698" r="5" />
      </g>
      <g className="chispas" fill="url(#at-luz)">
        {CHISPAS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="9" style={{ '--delay': `${-i * 0.9}s` } as CSSProperties} />
        ))}
      </g>
    </svg>
  )
}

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
    <svg aria-hidden="true" viewBox="0 0 400 200" className="infinito-estatico absolute top-[62%] left-1/2 w-[min(40rem,86vw)] -translate-1/2 sm:top-1/2">
      <defs>
        <linearGradient id="inf-nacar" x1="0" y1="0" x2="1" y2="0">
          {stop('0', 'moon-300')}
          {stop('.35', 'glacier-500')}
          {stop('.65', 'aurora-300')}
          {stop('1', 'moon-100')}
        </linearGradient>
      </defs>
      <path d={LEMNISCATA} fill="none" stroke="url(#inf-nacar)" strokeWidth="22" strokeLinejoin="round" />
      <path d={LEMNISCATA} fill="none" className="stroke-starlight" strokeOpacity=".35" strokeWidth="2" transform="translate(0 -8)" />
    </svg>
  )
}

/* ───────────── Recorrido ───────────── */

const ESCENAS = ['terapia-infantil', 'terapia-adolescentes', 'terapia-individual', 'terapia-de-pareja', 'terapia-familiar']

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
    // sobre las escenas claras (infantil, pareja) la barra de navegación se oscurece para conservar el
    // contraste; se observa una línea a la altura de la barra, sin escuchar el scroll
    const el = ref.current
    if (!el) return
    const claros = el.querySelectorAll('[data-tramo="infantil"], [data-tramo="pareja"]')
    const html = document.documentElement
    const encima = new Set<Element>()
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
          html.toggleAttribute('data-nav-oscura', encima.size > 0)
        },
        { rootMargin: `-40px 0px -${Math.max(0, innerHeight - 41)}px 0px` },
      )
      claros.forEach((c) => io?.observe(c))
    }
    observar()
    addEventListener('resize', observar)
    return () => {
      io?.disconnect()
      removeEventListener('resize', observar)
      html.removeAttribute('data-nav-oscura')
    }
  }, [])

  const s = (slug: string) => bySlug(slug)!

  return (
    <div ref={ref} className="recorrido relative">
      {/* la cinta: fija en pantalla mientras dura el recorrido, delante de los fondos y detrás del contenido.
          Ocupa su pantalla en el flujo (la primera escena sube encima con -mt) para despegarse al terminar. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 z-10 h-dvh">
        <canvas data-cinta className="size-full" />
      </div>

      <Tramo id="infantil" className="tramo-infantil -mt-[100dvh]">
        {JUGUETES.map((j, i) => (
          <Juguete key={i} {...j} />
        ))}
        <div data-mascota aria-hidden="true" className="cuerpo absolute z-20 w-[clamp(7rem,13vw,11rem)]" style={{ left: '27%', top: '18%' }}>
          <img src={mascota} alt="" width={354} height={360} loading="lazy" decoding="async" draggable={false} className="w-full drop-shadow-[0_18px_22px_var(--color-kid-shadow)]" />
        </div>
        <Tarjeta s={s('terapia-infantil')} tono="claro" />
      </Tramo>

      <Tramo id="adolescentes" className="tramo-adolescentes">
        <canvas data-fuegos aria-hidden="true" className="absolute inset-0 size-full" />
        <Tarjeta s={s('terapia-adolescentes')} tono="oscuro" />
      </Tramo>

      <Tramo id="individual" className="tramo-individual">
        <div aria-hidden="true" className="respira absolute top-[30%] left-[28%] size-[min(26rem,70vw)] -translate-1/2">
          <span />
          <span />
          <span />
        </div>
        <Tarjeta s={s('terapia-individual')} tono="oscuro" />
      </Tramo>

      <Tramo id="pareja" className="tramo-pareja">
        {/* dos nubes, delante de la cinta: se apartan un poco del cursor o del dedo */}
        <img data-nube src={nube} alt="" width={720} height={328} loading="lazy" decoding="async" aria-hidden="true" className="absolute top-[8%] -left-[18%] z-20 w-[min(34rem,80vw)] sm:top-[5%] sm:-left-[4%] sm:w-[min(34rem,62vw)]" />
        <img data-nube src={nube} alt="" width={720} height={328} loading="lazy" decoding="async" aria-hidden="true" className="absolute top-[17%] -right-[24%] z-20 w-[min(30rem,72vw)] [scale:-1_1] sm:top-[3%] sm:-right-[7%] sm:w-[min(30rem,56vw)]" />
        <Tarjeta s={s('terapia-de-pareja')} tono="claro" />
      </Tramo>

      <Tramo id="familiar" className="tramo-familiar">
        {/* la cinta pasa entre el cielo y las lomas */}
        <Cielo />
        <Loma />
        <Aves />
        <Tarjeta s={s('terapia-familiar')} tono="oscuro" arriba />
      </Tramo>

      <Tramo id="final" className="tramo-final">
        <Stars />
        <InfinitoEstatico />
        {/* en celular cada punto del ∞ lleva su número y la lista de escenas va debajo */}
        <div aria-hidden="true" className="marcas pointer-events-none absolute inset-0 z-20">
          {ESCENAS.map((slug, i) => (
            <span key={slug} data-marca={i}>
              {i + 1}
            </span>
          ))}
        </div>
        {/* cada escena en su punto del ∞ (con JS se colocan sobre la cinta); al pasar o enfocar, su descripción */}
        <ul data-etiquetas aria-label="Las escenas del recorrido" className="etiquetas absolute inset-x-0 top-[16%] z-20 flex flex-wrap justify-center gap-2 px-5">
          {ESCENAS.map((slug, i) => (
            <li key={slug} data-etiqueta={i}>
              <a
                href={to(`/${slug}/`)}
                aria-describedby={`escena-${i}`}
                className="glass inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.95rem] whitespace-nowrap text-starlight transition-colors duration-300 hover:text-candle-200"
              >
                <span className="font-serif text-candle-200 tabular-nums" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {s(slug).nombre}
              </a>
              <span aria-hidden="true" className="punto" />
              <p id={`escena-${i}`} className="detalle">
                {s(slug).lead}
              </p>
            </li>
          ))}
        </ul>
        <div className="absolute inset-x-0 bottom-[max(2.5rem,env(safe-area-inset-bottom))] z-20 grid justify-items-center px-5">
          <a href={to(HUB_PATH)} className={buttonClass('ghost')}>
            Ver todo lo que atendemos
          </a>
        </div>
      </Tramo>
    </div>
  )
}
