import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Stars } from '@/components/effects/Stars'
import { useDespierta } from '@/hooks/useDespierta'
import { useScrollEffect } from '@/hooks/useScrollEffect'
import type { CapaId } from '@/lib/escena'
import { escenaSSR } from '@/lib/escena-ssr'

// Medidas del paisaje (src/lib/escena.ts). Aquí como constante para que el generador
// del paisaje no viaje en el JS del navegador: solo se usa al prerenderizar.
const VIEWBOX = '0 0 2200 900'

const Aurora = lazy(() => import('@/components/effects/Aurora'))

/**
 * Hero en capas (parallax): cada capa baja a su ritmo mientras la página sube.
 * --k = cuánto "se queda atrás" la capa (1 = fija en el cielo, 0 = se mueve con la página).
 * El primer plano es night-950, el mismo color que la sección siguiente: el paisaje se funde con la página.
 */
const capas = new WeakMap<HTMLElement, { el: HTMLElement; k: number }[]>()
let ultimo = -1
function parallax(el: HTMLElement, r: DOMRect) {
  const sy = Math.round(Math.min(Math.max(-r.top, 0), r.height))
  if (sy === ultimo) return
  ultimo = sy
  // el transform va directo a cada capa: cambiar una variable en la sección obligaba a recalcular el estilo
  // de todo el hero (y sus SVG) en cada cuadro de scroll, y se sentía trabado
  let lista = capas.get(el)
  if (!lista) {
    lista = [...el.querySelectorAll<HTMLElement>('.capa')].map((c) => ({ el: c, k: Number(c.style.getPropertyValue('--k')) || 0 }))
    capas.set(el, lista)
  }
  for (const c of lista) if (c.k) c.el.style.transform = `translate3d(0,${(sy * c.k).toFixed(1)}px,0)`
}

function Capa({ k, id, className = '' }: { k: number; id: CapaId; className?: string }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    // Sin prerender (npm run dev) el SVG llega vacío: se dibuja aquí.
    // Con prerender ya viene en el HTML y React no lo toca al hidratar.
    const el = ref.current
    if (el && !el.firstChild) import('@/lib/escena').then((m) => (el.innerHTML = m.escena(id)))
  }, [id])
  return (
    <div aria-hidden="true" className={`capa ${className}`} style={{ '--k': k } as CSSProperties}>
      <svg
        ref={ref}
        viewBox={VIEWBOX}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        dangerouslySetInnerHTML={{ __html: import.meta.env.SSR ? escenaSSR(id) : '' }}
        suppressHydrationWarning
      />
    </div>
  )
}

function Niebla({ k, top, d, className = '' }: { k: number; top: string; d: string; className?: string }) {
  return (
    <div aria-hidden="true" className="capa" style={{ '--k': k } as CSSProperties}>
      <div className={`niebla ${className}`} style={{ top, '--d': d } as CSSProperties} />
    </div>
  )
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  // la aurora WebGL llega con el primer gesto (o sola, más tarde): no compite con la carga; la de CSS cubre
  const despierta = useDespierta()
  // y solo con el hero en pantalla: si la persona ya bajó, no se enciende a media página
  const [aurora, setAurora] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!despierta || !el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setAurora(true)
      io.disconnect()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [despierta])
  useScrollEffect(ref, parallax)

  return (
    <section ref={ref} data-anima id="inicio" aria-labelledby="titulo" className="hero relative h-svh min-h-152 overflow-clip">
      {/* cielo: degradado, estrellas que titilan y aurora */}
      <div aria-hidden="true" className="capa cielo" style={{ '--k': 0.92 } as CSSProperties}>
        <Stars />
        <div className="aurora-static absolute inset-x-0 top-0 h-[60%]" />
        {aurora && (
          <Suspense fallback={null}>
            <Aurora className="absolute inset-x-0 top-0 h-[62%] w-full" />
          </Suspense>
        )}
      </div>

      {/* k más separados entre capas = parallax más notorio (también en celular) */}
      <Capa k={0.9} id="m1" className="montes" />
      <Capa k={0.84} id="m2" className="montes" />
      <Niebla k={0.8} top="34%" d="120s" className="opacity-60" />
      <Capa k={0.76} id="m3" className="montes" />
      <Capa k={0.68} id="m4" className="montes" />
      <Niebla k={0.64} top="44%" d="110s" className="opacity-70" />

      {/* el titular vive entre las cordilleras y el bosque: al bajar, el bosque pasa por delante */}
      <div className="capa grid justify-items-center px-5 pt-[clamp(6.5rem,19svh,11rem)]" style={{ '--k': 0.6 } as CSSProperties}>
        <h1
          id="titulo"
          className="shine rise-titulo h-fit max-w-[16ch] text-center text-[clamp(2.6rem,6.2vw,5.25rem)] leading-[1.02] font-normal tracking-[-0.02em]"
        >
          Psicología Soma, una luz en tu noche
        </h1>
      </div>

      <Capa k={0.48} id="b1" />
      <Niebla k={0.4} top="56%" d="80s" className="opacity-80" />
      <Capa k={0.28} id="b2" />
      <Niebla k={0.2} top="66%" d="140s" className="opacity-60" />
      <Capa k={0.12} id="b3" />
      <Capa k={0} id="primerPlano" className="suelo text-night-950" />

      {/* texto del primer plano: se mueve con la página */}
      <div className="absolute inset-x-0 bottom-0 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <p
          className="rise mx-auto max-w-[34ch] text-center text-[1.05rem] leading-relaxed text-moon-100 sm:text-lg"
          style={{ '--delay': '160ms' } as CSSProperties}
        >
          Psicoterapia, hipnosis ericksoniana y constelaciones familiares
        </p>
      </div>
    </section>
  )
}
