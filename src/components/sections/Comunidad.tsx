import type { CSSProperties } from 'react'
import copa from '@/assets/brand/web/comunidad-arbol.svg'
import raices from '@/assets/brand/web/comunidad-raices.svg'
import { Stars } from '@/components/effects/Stars'
import { Redes } from '@/components/ui/Redes'
import { CONTAINER } from '@/lib/ui'

const CREENCIAS = [
  'Aquí nadie llega tarde.',
  'Lo que callas también cuenta.',
  'Sanar no es olvidar: es aprender a ver de noche.',
]

/* La copa y las raíces comparten ancho y posición: el tronco de una cae justo en el nacimiento de las otras */
const ARBOL = 'pointer-events-none absolute left-1/2 block h-auto w-[min(74rem,165vw)] max-w-none -translate-x-1/2'

/**
 * Pertenencia: arriba la copa del árbol de la marca bajo un cielo con estrellas y aurora;
 * al bajar, bajo tierra, sus raíces de luz sostienen lo que Soma cree y dónde encontrarse.
 */
export function Comunidad() {
  return (
    <section id="comunidad" aria-labelledby="comunidad-titulo" className="relative overflow-clip">
      {/* la copa: el cielo sube del negro de la noche al azul del logo detrás del árbol */}
      <div className="comunidad-cielo relative">
        <div aria-hidden="true" className="comunidad-astros absolute inset-0">
          <Stars />
          <div className="aurora-static absolute inset-x-0 top-[12%] h-[45%]" />
        </div>
        <h2
          id="comunidad-titulo"
          className="shine entra relative z-10 mx-auto max-w-[14ch] px-5 pt-[clamp(7rem,16vw,11rem)] text-center text-[clamp(2.6rem,6vw,5rem)] leading-[1.02] font-normal tracking-[-0.015em]"
        >
          Bajo el mismo árbol
        </h2>
        {/* la copa en el flujo: su alto (894 × 600) es el de la escena; el título queda sobre ella */}
        <img src={copa} alt="" width={894} height={600} loading="lazy" decoding="async" className="relative left-1/2 mt-[clamp(-3rem,-4vw,-1rem)] block h-auto w-[min(74rem,165vw)] max-w-none -translate-x-1/2" />
      </div>

      {/* bajo tierra: las raíces y lo que sostienen */}
      <div className="relative bg-night-950">
        <img src={raices} alt="" width={894} height={760} loading="lazy" decoding="async" className={`raices top-0 ${ARBOL}`} />
        <div className={`${CONTAINER} relative pt-[clamp(5rem,12vw,9rem)] pb-16`}>
          <p className="entra sobre-raices mx-auto max-w-[36ch] text-center text-[clamp(1.3rem,2.3vw,1.7rem)] leading-snug text-starlight">
            Soma también es una comunidad: <span className="text-candle-200">personas que eligieron mirarse con más calma.</span>
          </p>
          <div className="mt-16 grid items-center gap-12 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
            <Redes className="entra justify-center md:justify-start" />
            <ul className="sobre-raices grid gap-7">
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
