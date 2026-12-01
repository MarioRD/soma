import { useRef, type CSSProperties } from 'react'
import copa from '@/assets/brand/web/comunidad-arbol.svg'
import { Redes } from '@/components/ui/Redes'
import { useScrollEffect } from '@/hooks/useScrollEffect'
import { CONTAINER } from '@/lib/ui'

const CREENCIAS = ['Aquí nadie llega tarde.', 'Lo que callas también cuenta.', 'Sanar no es olvidar, es aprender a ver de noche.']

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
      <div ref={ref} className="comunidad-cielo relative">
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
      </div>

      {/* en la tierra */}
      <div className="relative bg-night-950">
        <div className={`${CONTAINER} relative pt-[clamp(3rem,8vw,6rem)] pb-16`}>
          <p className="entra mx-auto max-w-[36ch] text-center text-[clamp(1.3rem,2.3vw,1.7rem)] leading-snug text-starlight">
            Soma también es una comunidad, <span className="text-candle-200">personas que eligieron mirarse con más calma.</span>
          </p>
          <div className="mt-16 grid items-center gap-12 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
            <Redes className="entra justify-center md:justify-start" />
            <ul className="grid gap-7">
              {CREENCIAS.map((c, i) => (
                <li
                  key={c}
                  className="entra border-l-2 border-candle-500/60 pl-6 font-serif text-[clamp(1.5rem,2.8vw,2.4rem)] leading-[1.15] text-starlight"
                  style={{ '--i': i } as CSSProperties}
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
