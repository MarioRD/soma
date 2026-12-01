import type { CSSProperties, ReactNode } from 'react'
import { Horizonte } from '@/components/effects/Horizonte'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import type { Route } from '@/lib/routes'
import { tinte } from '@/lib/tinte'
import { CONTAINER } from '@/lib/ui'

/**
 * Encabezado de las páginas interiores: migas, titular con el brillo de la portada (entra sin pasar por
 * transparente, cuenta para el LCP), una frase, sus acciones y, al pie, el horizonte en parallax con la luz de
 * la página. `aparte` va a la derecha en pantallas anchas (la foto de Lidia).
 */
export function Encabezado({
  route,
  title,
  lead,
  children,
  aparte,
}: {
  route: Route
  title: string
  lead?: string
  children?: ReactNode
  aparte?: ReactNode
}) {
  return (
    <header className="relative isolate overflow-clip" style={{ '--tinte': tinte(route.path) } as CSSProperties}>
      <div
        className={`${CONTAINER} relative z-10 pt-32 pb-[clamp(8rem,17vw,14rem)] sm:pt-40 ${aparte ? 'grid items-end gap-12 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : ''}`}
      >
        <div>
          {route.crumbs && <Breadcrumbs crumbs={route.crumbs} />}
          <h1 className="shine rise-titulo mt-8 max-w-[20ch] text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[1.04] font-normal tracking-[-0.015em] [overflow-wrap:break-word]">
            {title}
          </h1>
          {lead && (
            <p
              className="rise mt-6 max-w-[56ch] text-lg leading-relaxed text-moon-100 sm:text-xl"
              style={{ '--delay': '0.15s' } as CSSProperties}
            >
              {lead}
            </p>
          )}
          {children && (
            <div className="rise mt-9" style={{ '--delay': '0.3s' } as CSSProperties}>
              {children}
            </div>
          )}
        </div>
        {aparte}
      </div>
      <Horizonte className="absolute inset-x-0 bottom-0 h-[clamp(9rem,22vw,19rem)]" />
    </header>
  )
}
