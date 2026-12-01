import { lazy, Suspense } from 'react'
import { useDespierta } from '@/hooks/useDespierta'
import { Stars } from './Stars'

const Aurora = lazy(() => import('./Aurora'))

/**
 * Fondo fijo de toda la página: noche + estrellas + atardecer que se desvanece al bajar
 * + aurora WebGL (solo cliente, cargada en diferido).
 * Sin JS o sin WebGL queda un brillo de aurora estático en CSS.
 */
export function NightSky() {
  // la aurora WebGL llega con el primer gesto (o sola, más tarde): no compite con la carga ni con el LCP
  const aurora = useDespierta()

  return (
    <div aria-hidden="true" data-anima className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night-950">
      <div className="sky-dusk absolute inset-0" />
      <div className="aurora-static absolute inset-x-0 top-0 h-[70vh]" />
      <Stars />
      {aurora && (
        <Suspense fallback={null}>
          {/* en páginas interiores la aurora acompaña sin competir con el texto */}
          <Aurora className="absolute inset-x-0 top-0 h-[85vh] w-full opacity-60" />
        </Suspense>
      )}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-night-950 to-transparent" />
    </div>
  )
}
