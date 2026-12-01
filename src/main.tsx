import '@fontsource-variable/fraunces'
import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { cargarPagina } from './pages/cargar'
import { matchRoute } from './lib/routes'
import { stripBase } from './lib/url'

const route = matchRoute(stripBase(window.location.pathname))
const root = document.getElementById('root')!
// el código de la página llega aparte (y precargado): hay que tenerlo antes de hidratar
const Pagina = await cargarPagina(route)
const app = (
  <StrictMode>
    <App route={route} Pagina={Pagina} />
  </StrictMode>
)

// En producción cada página viene prerenderizada (SEO / agentes) y se hidrata. En dev se monta normal.
if (root.hasChildNodes()) {
  hydrateRoot(root, app)
} else {
  document.title = route.title
  createRoot(root).render(app)
}
