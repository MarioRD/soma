import type { CSSProperties } from 'react'
import { AgendarCta } from '@/components/sections/AgendarCta'
import { Encabezado } from '@/components/sections/Encabezado'
import { ButtonLink } from '@/components/ui/Button'
import { FaqList } from '@/components/ui/FaqList'
import { ServicioLink } from '@/components/ui/ServicioLink'
import { bySlug, byKind, type Servicio } from '@/content/servicios'
import { PSICOLOGA, whatsappUrl } from '@/lib/content'
import type { Route } from '@/lib/routes'
import { tinte } from '@/lib/tinte'
import { CONTAINER } from '@/lib/ui'
import { to } from '@/lib/url'

/* los títulos de sección con el brillo y la entrada de la portada */
const H2 = 'shine entra text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.08] font-normal [overflow-wrap:break-word]'
/** Título que acompaña a su contenido al bajar (pantallas anchas). */
const PEGADO = 'lg:sticky lg:top-32 lg:self-start'
const escalon = (i: number) => ({ '--i': Math.min(i, 5) }) as CSSProperties
/* la luz de la página (--tinte) moviéndose despacio dentro de la tarjeta */
const DESTELLOS = [
  {
    background: 'var(--tinte)',
    width: '45%',
    aspectRatio: '1',
    top: '-30%',
    right: '-10%',
    opacity: 0.45,
    '--d': '13s',
  },
  {
    background: 'var(--color-moon-300)',
    width: '35%',
    aspectRatio: '1',
    bottom: '-35%',
    left: '-8%',
    opacity: 0.25,
    '--d': '16s',
    '--delay': '-5s',
  },
].map((d) => d as CSSProperties)

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

/** Plantilla de página dedicada: un tema, una respuesta clara, un siguiente paso. */
export function ServicioPage({ route, s }: { route: Route; s: Servicio }) {
  const relacionados = (s.enfoques ?? []).map(bySlug).filter((x): x is Servicio => !!x)
  const hermanos = byKind(s.kind)
    .filter((x) => x.slug !== s.slug)
    .slice(0, 3)

  return (
    <>
      <Encabezado route={route} title={s.titulo} lead={s.lead}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink
            href={whatsappUrl(`Hola, me gustaría agendar una sesión en Soma. Me interesa ${s.nombre}.`)}
            target="_blank"
            rel="noopener"
          >
            Agenda tu cita
          </ButtonLink>
          <ButtonLink href={to('/como-te-ayudo/')} variant="ghost">
            Ver otras formas de ayuda
          </ButtonLink>
        </div>
      </Encabezado>

      {s.sientes && (
        <section aria-labelledby="sientes" className="py-16 sm:py-20">
          <div className={CONTAINER}>
            <div
              className="lantern con-destellos rounded-4xl p-7 sm:p-12"
              style={{ '--tinte': tinte(s.slug) } as CSSProperties}
            >
              {DESTELLOS.map((d, i) => (
                <span key={i} aria-hidden="true" className="destello" style={d} />
              ))}
              <h2 id="sientes" className={H2}>
                ¿Te pasa algo de esto?
              </h2>
              <ul className="mt-8 grid gap-x-10 gap-y-5 md:grid-cols-2">
                {s.sientes.map((t, i) => (
                  <li
                    key={t}
                    className="punto-luz entra font-serif text-xl leading-snug sm:text-[1.4rem]"
                    style={escalon(i)}
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="como" className="py-16 sm:py-20">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
          <h2 id="como" className={`${H2} ${PEGADO} max-w-[14ch]`}>
            {s.kind === 'empresa' ? 'Qué ofrecemos' : 'Cómo lo trabajamos'}
          </h2>
          <div className="grid gap-6">
            {s.como.map((p) => (
              <p key={p.slice(0, 24)} className="entra max-w-[62ch] text-[1.08rem] leading-relaxed text-moon-100">
                {p}
              </p>
            ))}
            {s.incluye && (
              <ul className="grid gap-3">
                {s.incluye.map((i, k) => (
                  <li key={i} className="entra flex gap-3 text-[1.05rem] leading-relaxed" style={escalon(k)}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-1 size-5 shrink-0 text-candle-200">
                      <path
                        d="m5 12.5 4.5 4.5L19 7.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {i}
                  </li>
                ))}
              </ul>
            )}
            {relacionados.length > 0 && (
              <div className="entra">
                <h3 className="font-sans text-sm text-mist">Se trabaja con</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {relacionados.map((r) => (
                    <li key={r.slug}>
                      <a
                        href={to(`/${r.slug}/`)}
                        className="inline-flex min-h-10 items-center rounded-full px-4 text-[0.95rem] text-starlight ring-1 ring-starlight/20 ring-inset transition-colors duration-200 hover:bg-starlight/10"
                      >
                        {r.nombre}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {s.nota && (
              <p
                role="note"
                className="entra max-w-[62ch] rounded-2xl bg-dusk-600/15 p-5 text-[0.98rem] leading-relaxed text-starlight ring-1 ring-dusk-400/30 ring-inset"
              >
                {s.nota}
              </p>
            )}
          </div>
        </div>
      </section>

      {s.faqs.length > 0 && (
        <section aria-labelledby="faq" className="py-16 sm:py-20">
          <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
            <h2 id="faq" className={`${H2} ${PEGADO} max-w-[14ch]`}>
              Preguntas sobre {s.nombre.split(' (')[0].toLowerCase()}
            </h2>
            <FaqList faqs={s.faqs} />
          </div>
        </section>
      )}

      <div className={CONTAINER}>
        <p className="text-sm text-mist">
          {s.revisado
            ? `Contenido revisado por la ${PSICOLOGA.completo}, cédula ${PSICOLOGA.cedula}, el ${fecha(s.revisado)}.`
            : `Contenido informativo de Soma. No sustituye una valoración profesional.`}
        </p>
      </div>

      <AgendarCta tema={s.nombre} />

      {hermanos.length > 0 && (
        <section aria-labelledby="mas" className="pb-24">
          <div className={CONTAINER}>
            <h2 id="mas" className="shine entra font-serif text-2xl font-normal">
              También te puede interesar
            </h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {hermanos.map((h, i) => (
                <li key={h.slug} className="entra" style={escalon(i)}>
                  <ServicioLink s={h} detalle={false} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}

/** La página de un servicio a partir de su ruta (para cargar.ts y el prerender). */
export function ServicioRuta({ route }: { route: Route }) {
  return <ServicioPage route={route} s={route.servicio!} />
}
