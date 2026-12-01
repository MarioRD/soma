/* eslint-disable react/only-export-components -- entrada de build, no participa en fast refresh */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import type { Pagina } from './pages/cargar'
import { Home } from './pages/Home'
import { AgendarPage, Hub, NotFound, PreguntasPage, Privacidad, Sobre } from './pages/Paginas'
import { ServicioRuta } from './pages/ServicioPage'
import { SERVICIOS, KIND_LABEL } from './content/servicios'
import { DIRECCION, PSICOLOGA, SITE } from './lib/content'
import { escena } from './lib/escena'
import { registrarEscena } from './lib/escena-ssr'
import { NOT_FOUND, ROUTES, type Route } from './lib/routes'
import { headHtml } from './lib/seo'

// el paisaje del hero se dibuja solo aquí, en el build
registrarEscena(escena)

// las mismas páginas que src/pages/cargar.ts, aquí con imports directos
const PAGINAS: Record<Route['page'], Pagina> = {
  home: Home,
  servicio: ServicioRuta,
  hub: Hub,
  sobre: Sobre,
  preguntas: PreguntasPage,
  agendar: AgendarPage,
  privacidad: Privacidad,
  notfound: NotFound,
}

/** Usado solo en el build por scripts/prerender.mjs */
export function render(route: Route) {
  return {
    html: renderToString(
      <StrictMode>
        <App route={route} Pagina={PAGINAS[route.page]} />
      </StrictMode>,
    ),
    head: headHtml(route),
  }
}

export { DIRECCION, KIND_LABEL, NOT_FOUND, PSICOLOGA, ROUTES, SERVICIOS, SITE }
