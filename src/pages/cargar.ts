import type { ComponentType } from 'react'
import type { Route } from '@/lib/routes'

export type Pagina = ComponentType<{ route: Route }>

/**
 * Cada tipo de página en su propio archivo JS: la portada no descarga el código de las páginas interiores
 * (ni ellas el del recorrido). main.tsx espera la página antes de hidratar; el prerender deja un
 * <link rel="modulepreload"> para que el archivo llegue junto con el JS principal.
 * El prerender (entry-server.tsx) usa su propia lista, con imports directos.
 */
export function cargarPagina(route: Route): Promise<Pagina> {
  switch (route.page) {
    case 'home':
      return import('./Home').then((m) => m.Home)
    case 'servicio':
      return import('./ServicioPage').then((m) => m.ServicioRuta)
    case 'hub':
      return import('./Paginas').then((m) => m.Hub)
    case 'sobre':
      return import('./Paginas').then((m) => m.Sobre)
    case 'preguntas':
      return import('./Paginas').then((m) => m.PreguntasPage)
    case 'agendar':
      return import('./Paginas').then((m) => m.AgendarPage)
    case 'privacidad':
      return import('./Paginas').then((m) => m.Privacidad)
    default:
      return import('./Paginas').then((m) => m.NotFound)
  }
}
