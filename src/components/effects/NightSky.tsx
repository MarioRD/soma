import { lazy, Suspense } from 'react'
import { useDespierta } from '@/hooks/useDespierta'
import { Stars } from './Stars'

const Aurora = lazy(() => import('./Aurora'))

/**
 * Fondo fijo de las páginas interiores: el mismo cielo de azul noche a morado de la portada (de Lidia al árbol),
 * con estrellas y la aurora violeta (WebGL, en diferido). La luz cálida la pone el horizonte de cada página.
 * Sin JS o sin WebGL queda la aurora de CSS.
 */
export function NightSky() {
  // la aurora WebGL llega con el primer gesto (o sola, más tarde): no compite con la carga ni con el LCP
  const aurora = useDespierta()

  return (
    <div aria-hidden="true" data-anima className="cielo-noche pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora-violeta absolute inset-x-0 top-0 h-[60vh]" />
      <Stars />
      {aurora && (
        <Suspense fallback={null}>
          {/* en páginas interiores la aurora acompaña sin competir con el texto */}
          <Aurora tono="morada" className="absolute inset-x-0 top-0 h-[75vh] w-full opacity-60" />
        </Suspense>
      )}
    </div>
  )
}
