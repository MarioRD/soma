import { Suspense } from 'react'
import { NightSky } from '@/components/effects/NightSky'
import { BarraScroll } from '@/components/BarraScroll'
import { Consent } from '@/components/Consent'
import { Footer } from '@/components/sections/Footer'
import { Nav } from '@/components/sections/Nav'
import { useAmbient } from '@/hooks/useAmbient'
import type { Route } from '@/lib/routes'
import type { Pagina } from '@/pages/cargar'

/** Sitio multipágina: cada ruta se prerenderiza a su propio HTML (scripts/prerender.mjs). */
export default function App({ route, Pagina }: { route: Route; Pagina: Pagina }) {
  useAmbient()

  return (
    <>
      <a
        href="#contenido"
        className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-full bg-candle-200 px-5 py-3 font-semibold text-night-950 focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      {/* la portada trae su propio cielo en capas (Hero) */}
      {route.page !== 'home' && <NightSky />}
      <Suspense fallback={null}>
        <Nav current={route.path} />
      </Suspense>
      <main id="contenido">
        <Pagina route={route} />
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      <Consent />
      <BarraScroll />
    </>
  )
}
