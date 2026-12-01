import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Stars } from './Stars'

const Aurora = lazy(() => import('./Aurora'))

/**
 * Cielo de noche fijo para varias secciones seguidas: estrellas y aurora que se quedan quietas mientras el
 * contenido pasa por encima. Es una capa sticky de una pantalla (no position: fixed), así que funciona
 * dentro de content-visibility y termina donde termina el grupo.
 * La aurora WebGL llega solo cuando el grupo se acerca a la pantalla; antes (y sin WebGL) queda la de CSS.
 */
export function CieloNoche({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [aurora, setAurora] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setAurora(true)
        io.disconnect()
      },
      { rootMargin: '50% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className="relative isolate">
      <div aria-hidden="true" className="cielo-noche sticky top-0 -z-10 -mb-[100lvh] h-lvh overflow-hidden">
        <Stars />
        <div className="aurora-static absolute inset-x-0 top-0 h-[60%]" />
        {aurora && (
          <Suspense fallback={null}>
            <Aurora className="absolute inset-x-0 top-0 h-[75%] w-full opacity-80" />
          </Suspense>
        )}
      </div>
      {children}
    </div>
  )
}
