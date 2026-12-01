import { useRef, type CSSProperties } from 'react'
import firma from '@/assets/brand/web/firma-sm.webp'
import { LiquidGlass } from '@/components/effects/LiquidGlass'
import { ButtonLink } from '@/components/ui/Button'
import { HUB_PATH } from '@/lib/routes'
import { to } from '@/lib/url'

const NAV_LINKS = [
  { path: HUB_PATH, label: 'Cómo te ayudo' },
  { path: '/mtra-lidia-dorantes/', label: 'Sobre Lidia' },
  { path: '/empresas-nom-035/', label: 'Empresas' },
  { path: '/preguntas/', label: 'Preguntas' },
]

/**
 * Menú móvil con la Popover API nativa: funciona sin hidratar React y cierra con Esc / clic fuera.
 * Es del mismo vidrio que la barra, se despliega de arriba abajo y desenfoca la página detrás (.velo-menu)
 * para que se lea. Todo en CSS (index.css, "Menú móvil").
 */
export function Nav({ current }: { current: string }) {
  const navRef = useRef<HTMLElement>(null)
  return (
    <header className="fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-50 px-3">
      <LiquidGlass target={navRef} radius={40} />
      <nav
        ref={navRef}
        aria-label="Principal"
        className="glass mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full py-2 pr-2 pl-5"
      >
        <a href={to('/')} className="shrink-0 rounded-md py-1" aria-label="Soma, ir al inicio">
          <img src={firma} alt="" width={110} height={36} className="h-8 w-auto" />
        </a>
        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.path}>
              <a
                href={to(l.path)}
                aria-current={current === l.path ? 'page' : undefined}
                className="rounded-full px-4 py-2 text-[0.95rem] text-mist transition-colors duration-200 hover:text-starlight aria-[current=page]:text-candle-200"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <ButtonLink href={to('/agendar/')} className="min-h-11 px-5 text-[0.95rem]">
            Agendar
          </ButtonLink>
          <button
            type="button"
            popoverTarget="menu-movil"
            aria-label="Abrir menú"
            className="boton-menu grid size-11 place-items-center rounded-full text-starlight ring-1 ring-starlight/20 ring-inset transition-colors duration-200 hover:bg-starlight/10 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 overflow-visible">
              <path className="linea-1" d="M4 8h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path className="linea-2" d="M4 16h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </nav>

      <div aria-hidden="true" className="velo-menu lg:hidden" />
      <div id="menu-movil" popover="auto" className="menu-movil m-0 rounded-[1.75rem] p-3 text-starlight">
        <ul className="grid gap-1">
          {[{ path: '/', label: 'Inicio' }, ...NAV_LINKS, { path: '/agendar/', label: 'Agenda tu cita' }].map((l, i) => (
            <li key={l.path} style={{ '--i': i } as CSSProperties}>
              <a
                href={to(l.path)}
                aria-current={current === l.path ? 'page' : undefined}
                className="flex min-h-12 items-center rounded-2xl px-4 font-serif text-lg transition-colors duration-200 hover:bg-starlight/10 aria-[current=page]:text-candle-200"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
