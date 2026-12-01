import { useRef, type CSSProperties } from 'react'
import copa from '@/assets/brand/web/comunidad-arbol.svg'
import suelo from '@/assets/brand/web/comunidad-suelo.svg'
import { Redes } from '@/components/ui/Redes'
import { useScrollEffect } from '@/hooks/useScrollEffect'
import { CONTAINER } from '@/lib/ui'

const CREENCIAS = ['Aquí nadie llega tarde.', 'Lo que callas también cuenta.', 'Sanar no es olvidar, es aprender a ver de noche.']

/* luciérnagas sobre el pasto: left %, bottom en % del alto del suelo, duración y retraso */
const LUCIERNAGAS = [
  [8, 70, 13, 0],
  [19, 120, 11, 4],
  [31, 60, 15, 7],
  [64, 90, 12, 2],
  [76, 140, 14, 6],
  [88, 75, 10, 3],
  [45, 150, 16, 9],
] as const

/*
 * Parallax del título, como el del hero: va detrás del árbol y baja más despacio que la página,
 * así la copa sube y pasa por delante de las letras. Solo transform (en el compositor), sin repintar.
 */
const RITMO = 0.55
function parallax(el: HTMLElement, r: DOMRect, vh: number) {
  const titulo = el.querySelector<HTMLElement>('[data-titulo-arbol]')
  if (!titulo) return
  const avance = Math.min(Math.max(vh * 0.35 - r.top, 0), r.height * 0.6)
  titulo.style.transform = `translate3d(0, ${(avance * RITMO).toFixed(1)}px, 0)`
}

/**
 * Pertenencia: el árbol del logo bajo el cielo fijo de la página (CieloNoche, sin cortes con lo anterior)
 * y, en la tierra, lo que Soma cree y dónde encontrarse.
 */
export function Comunidad() {
  const ref = useRef<HTMLDivElement>(null)
  useScrollEffect(ref, parallax)

  return (
    <section id="comunidad" aria-labelledby="comunidad-titulo" className="relative overflow-clip">
      <div ref={ref} data-anima className="comunidad-cielo relative">
        {/* la luna detrás de la copa: una luz local que se funde con el cielo fijo */}
        <div aria-hidden="true" className="comunidad-luna pointer-events-none absolute inset-0" />
        <h2
          id="comunidad-titulo"
          data-titulo-arbol
          className="relative z-0 mx-auto max-w-[12ch] px-5 pt-[clamp(6rem,14vw,10rem)] text-center text-[clamp(3rem,9vw,7.5rem)] leading-[0.98] font-semibold tracking-[-0.02em] will-change-transform"
        >
          <span className="shine entra inline-block">Bajo el mismo árbol</span>
        </h2>
        {/* la copa pasa por delante del título; su alto (1795 × 1614) es el de la escena */}
        <img
          src={copa}
          alt=""
          width={1795}
          height={1614}
          loading="lazy"
          decoding="async"
          className="relative left-1/2 z-10 mt-[clamp(-9rem,-12vw,-3rem)] block h-auto w-[min(74rem,165vw)] max-w-none -translate-x-1/2"
        />
        {/* el suelo: lomas, pasto, plantitas y piedras (scripts/suelo-comunidad.py), delante del tronco */}
        <div
          aria-hidden="true"
          className="comunidad-suelo pointer-events-none absolute inset-x-0 -bottom-px z-20"
          style={{ '--img': `url("${suelo}")` } as CSSProperties}
        >
          {LUCIERNAGAS.map(([x, y, d, delay]) => (
            <span
              key={x}
              className="luciernaga"
              style={{ left: `${x}%`, bottom: `${y}%`, '--d': `${d}s`, '--delay': `${delay}s` } as CSSProperties}
            />
          ))}
        </div>
      </div>

      {/* en la tierra */}
      <div className="comunidad-tierra relative">
        <div className={`${CONTAINER} relative pt-[clamp(3rem,7vw,5rem)] pb-20`}>
          <div className="mx-auto max-w-2xl text-center">
            <p className="entra font-serif text-[clamp(1.9rem,3.6vw,2.8rem)] leading-tight text-starlight">Soma también es una comunidad</p>
            <p className="entra mt-3 text-lg leading-relaxed text-moon-100" style={{ '--i': 1 } as CSSProperties}>
              Personas que eligieron mirarse con más calma.
            </p>
          </div>
          <ul className="mt-12 grid gap-5 md:grid-cols-3">
            {CREENCIAS.map((c, i) => (
              <li
                key={c}
                className="lantern entra flex flex-col items-center gap-4 rounded-4xl px-7 py-8 text-center"
                style={{ '--i': i } as CSSProperties}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 text-candle-200 drop-shadow-[0_0_8px_var(--color-candle-500)]">
                  <path fill="currentColor" d="M12 2c.5 4.9 2.6 7.5 8 10-5.4 2.5-7.5 5.1-8 10-.5-4.9-2.6-7.5-8-10 5.4-2.5 7.5-5.1 8-10Z" />
                </svg>
                <span className="font-serif text-[clamp(1.35rem,2vw,1.65rem)] leading-snug text-balance text-starlight">{c}</span>
              </li>
            ))}
          </ul>
          <div className="mt-20 text-center">
            <p className="entra text-lg text-moon-100">Encuéntranos también en redes</p>
            <Redes className="entra mt-9 justify-center" />
          </div>
        </div>
      </div>
    </section>
  )
}
