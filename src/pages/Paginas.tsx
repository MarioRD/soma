import type { CSSProperties } from 'react'
import { Buscador } from '@/components/Buscador'
import { AgendaCitas } from '@/components/sections/AgendaCitas'
import { AgendarCta } from '@/components/sections/AgendarCta'
import { Encabezado } from '@/components/sections/Encabezado'
import { ButtonLink } from '@/components/ui/Button'
import { FaqList } from '@/components/ui/FaqList'
import { Retrato } from '@/components/ui/Retrato'
import { ServicioLink } from '@/components/ui/ServicioLink'
import { byKind, type Kind } from '@/content/servicios'
import { DIRECCION, PREGUNTAS, PSICOLOGA, SITE, whatsappUrl } from '@/lib/content'
import type { Route } from '@/lib/routes'
import { CONTAINER } from '@/lib/ui'
import { to } from '@/lib/url'

/* los títulos de sección con el brillo y la entrada de la portada */
const H2 = 'shine entra text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.08] font-normal [overflow-wrap:break-word]'
/** Escalonado de las entradas (las de más de 5 ya no esperan más). */
const escalon = (i: number) => ({ '--i': Math.min(i, 5) }) as CSSProperties
/** Título que acompaña a su contenido al bajar (pantallas anchas), como las escenas fijas de la portada. */
const PEGADO = 'lg:sticky lg:top-32 lg:self-start'

/* ───────────── /como-te-ayudo/ ───────────── */

const GRUPOS: { kind: Kind; titulo: string; texto: string }[] = [
  {
    kind: 'area',
    titulo: 'Lo que atendemos',
    texto: 'Si reconoces lo que vives en alguno de estos temas, ahí te contamos cómo lo trabajamos.',
  },
  {
    kind: 'publico',
    titulo: 'Para quién',
    texto: 'Niñas, niños, adolescentes, adultos, parejas y familias.',
  },
  {
    kind: 'enfoque',
    titulo: 'Enfoques',
    texto: 'Las herramientas con las que trabaja Soma.',
  },
  {
    kind: 'modalidad',
    titulo: 'Modalidades',
    texto: 'En consultorio en Tultitlán o por videollamada.',
  },
  {
    kind: 'empresa',
    titulo: 'Empresas',
    texto: 'Salud mental en el trabajo y NOM-035.',
  },
]

export function Hub({ route }: { route: Route }) {
  return (
    <>
      <Encabezado route={route} title="Cómo te puedo ayudar">
        <Buscador id="buscador-hub" />
      </Encabezado>
      {GRUPOS.map((g) => (
        <section key={g.kind} aria-labelledby={`g-${g.kind}`} className="pt-16 sm:pt-24">
          <div className={CONTAINER}>
            <h2 id={`g-${g.kind}`} className={`${H2} max-w-[18ch]`}>
              {g.titulo}
            </h2>
            <p className="entra mt-3 max-w-[56ch] text-moon-100">{g.texto}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {byKind(g.kind).map((s, i) => (
                <li key={s.slug} className="entra" style={escalon(i)}>
                  <ServicioLink s={s} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
      <AgendarCta />
    </>
  )
}

/* ───────────── /mtra-lidia-dorantes/ ───────────── */

export function Sobre({ route }: { route: Route }) {
  return (
    <>
      <Encabezado
        route={route}
        title={PSICOLOGA.completo}
        lead="Psicóloga clínica y maestra en Psicoterapia Ericksoniana. En Soma acompaña a niñas, niños, adolescentes, adultos, parejas y familias, en consultorio en Tultitlán y en línea."
        aparte={<Retrato prioridad className="w-[min(15rem,62vw)] justify-self-center md:justify-self-end" />}
      />

      <section aria-labelledby="formacion" className="py-16 sm:py-20">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
          <h2 id="formacion" className={`${H2} ${PEGADO} max-w-[12ch]`}>
            Formación
          </h2>
          <dl className="lantern entra grid gap-7 rounded-4xl p-7 sm:p-10">
            {PSICOLOGA.formacion.map((f) => (
              <div key={f.grado} className="punto-luz grid gap-1">
                <dt className="font-serif text-2xl">{f.grado}</dt>
                <dd className="text-moon-100">
                  {f.institucion}, {f.anio}
                </dd>
              </div>
            ))}
            <div className="punto-luz grid gap-1">
              <dt className="font-serif text-2xl">Cédula profesional {PSICOLOGA.cedula}</dt>
              <dd className="text-moon-100">
                Expedida por la Secretaría de Educación Pública.{' '}
                <a
                  href={PSICOLOGA.verificarCedula}
                  target="_blank"
                  rel="noopener"
                  className="text-candle-200 underline decoration-1 underline-offset-4 hover:text-starlight"
                >
                  Verifícala en el Registro Nacional de Profesionistas
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="enfoque" className="py-16 sm:py-20">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
          <h2 id="enfoque" className={`${H2} ${PEGADO} max-w-[12ch]`}>
            Cómo trabaja
          </h2>
          <div className="grid gap-6">
            <p className="entra max-w-[62ch] text-[1.08rem] leading-relaxed text-moon-100">
              Su base es la psicoterapia clínica. Su especialidad, la psicoterapia ericksoniana, una forma de trabajar
              que parte de los recursos de cada persona y usa la conversación, las metáforas y la hipnosis para
              facilitar el cambio. También integra las constelaciones familiares para mirar los vínculos.
            </p>
            {/* TODO: unas líneas en primera persona de Lidia: por qué eligió esta profesión y qué cuida en cada sesión */}
            <ul className="flex flex-wrap gap-2">
              {byKind('enfoque').map((s, i) => (
                <li key={s.slug} className="entra" style={escalon(i)}>
                  <a
                    href={to(`/${s.slug}/`)}
                    className="inline-flex min-h-10 items-center rounded-full px-4 text-[0.95rem] ring-1 ring-starlight/20 ring-inset transition-colors duration-200 hover:bg-starlight/10"
                  >
                    {s.nombre}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <AgendarCta />
    </>
  )
}

/* ───────────── /preguntas/ ───────────── */

export function PreguntasPage({ route }: { route: Route }) {
  return (
    <>
      <Encabezado route={route} title="Preguntas frecuentes" lead="Lo que conviene saber antes de tu primera sesión." />
      <section aria-label="Preguntas" className="pb-8">
        <div className={CONTAINER}>
          <div className="max-w-3xl">
            <FaqList faqs={PREGUNTAS} />
          </div>
        </div>
      </section>
      <AgendarCta />
    </>
  )
}

/* ───────────── /agendar/ ───────────── */

/* la luz de vela y la de la luna, moviéndose despacio dentro de cada tarjeta */
const DESTELLO_A = {
  background: 'var(--color-candle-500)',
  width: '55%',
  aspectRatio: '1',
  top: '-25%',
  right: '-15%',
  opacity: 0.35,
  '--d': '12s',
} as CSSProperties
const DESTELLO_B = {
  background: 'var(--color-moon-500)',
  width: '55%',
  aspectRatio: '1',
  bottom: '-30%',
  left: '-15%',
  opacity: 0.4,
  '--d': '14s',
  '--delay': '-4s',
} as CSSProperties

export function AgendarPage({ route }: { route: Route }) {
  return (
    <>
      <Encabezado
        route={route}
        title="Agenda tu primera sesión"
        lead="Elige dónde, qué día y a qué hora. Solo te pedimos tu nombre y tu celular."
      />
      <section aria-labelledby="donde" className="pb-16">
        <div className={CONTAINER}>
          <h2 id="donde" className="shine entra mb-6 font-serif text-[clamp(1.6rem,3vw,2.2rem)] font-normal">
            ¿Dónde te gustaría tu sesión?
          </h2>
          <AgendaCitas />
        </div>
      </section>
      <section aria-label="Otras formas de contacto" className="pb-24">
        <div className={`${CONTAINER} grid gap-5 md:grid-cols-2`}>
          <article className="lantern con-destellos entra flex flex-col gap-5 rounded-4xl p-7 sm:p-10">
            <span aria-hidden="true" className="destello" style={DESTELLO_A} />
            <h2 className="shine text-3xl font-normal">¿Prefieres escribirnos?</h2>
            <p className="font-serif text-4xl tabular-nums">{SITE.telefono}</p>
            <p className="text-moon-100">
              Cuéntanos qué te gustaría trabajar y buscamos juntos un horario. Puedes escribir aunque aún no sepas qué
              terapia necesitas.
            </p>
            <div className="mt-auto pt-2">
              <ButtonLink href={whatsappUrl()} target="_blank" rel="noopener" variant="ghost">
                Escríbenos
              </ButtonLink>
            </div>
          </article>
          <article
            className="lantern con-destellos entra flex flex-col gap-5 rounded-4xl p-7 sm:p-10"
            style={escalon(1)}
          >
            <span aria-hidden="true" className="destello" style={DESTELLO_B} />
            <h2 className="shine text-3xl font-normal">Consultorio</h2>
            <address className="leading-relaxed text-moon-100 not-italic">{DIRECCION}</address>
            <dl className="grid gap-3 text-[0.97rem]">
              <div>
                <dt className="text-mist">Horario</dt>
                <dd>{SITE.hours || 'Por confirmar'}</dd>
              </div>
              <div>
                <dt className="text-mist">Correo</dt>
                <dd>{SITE.email.endsWith('example.com') ? 'Por confirmar' : SITE.email}</dd>
              </div>
            </dl>
            <div className="mt-auto pt-2">
              <ButtonLink href={SITE.mapsUrl} target="_blank" rel="noopener" variant="ghost">
                Abrir en Google Maps
              </ButtonLink>
            </div>
          </article>
        </div>
      </section>
    </>
  )
}

/* ───────────── /aviso-de-privacidad/ ───────────── */

export function Privacidad({ route }: { route: Route }) {
  const P = 'max-w-[68ch] leading-relaxed text-moon-100'
  return (
    <>
      <Encabezado route={route} title="Aviso de privacidad" />
      <section aria-label="Aviso de privacidad" className="pb-24">
        <div className={`${CONTAINER} grid gap-6`}>
          <p
            role="note"
            className="max-w-[68ch] rounded-2xl bg-dusk-600/15 p-5 text-starlight ring-1 ring-dusk-400/30 ring-inset"
          >
            Borrador de trabajo. Debe revisarlo un profesional jurídico antes de publicar el sitio en su dominio
            definitivo.
          </p>
          <h2 className="shine entra mt-4 text-2xl font-normal">Responsable</h2>
          <p className={P}>
            {PSICOLOGA.completo} (Soma Psicología), con domicilio en {DIRECCION}, es responsable del tratamiento de tus
            datos personales.
          </p>
          <h2 className="shine entra mt-4 text-2xl font-normal">Datos que tratamos y para qué</h2>
          <p className={P}>
            Nombre y medios de contacto, y la información que decidas compartir sobre tu motivo de consulta, para
            agendar y brindarte atención psicológica. La información de salud se considera dato personal sensible y se
            trata con confidencialidad y medidas de seguridad reforzadas.
          </p>
          <h2 className="shine entra mt-4 text-2xl font-normal">Al agendar en este sitio</h2>
          <p className={P}>
            Guardamos tu nombre, tu celular, el lugar, el día y la hora de tu cita. Los usamos solo para apartar tu
            lugar, enviarte la confirmación y un recordatorio por mensaje, y para que la Mtra. Lidia pueda llamarte.
            No te pedimos el motivo de consulta. Borramos estos datos de la agenda 30 días después de tu cita.
          </p>
          <h2 className="shine entra mt-4 text-2xl font-normal">Estadísticas del sitio</h2>
          <p className={P}>
            Si lo aceptas, usamos Google Analytics para conocer de forma agregada cómo se usa este sitio. Puedes
            rechazarlo sin que cambie tu experiencia.
          </p>
          <h2 className="shine entra mt-4 text-2xl font-normal">Tus derechos</h2>
          <p className={P}>
            Puedes acceder, rectificar, cancelar u oponerte al tratamiento de tus datos (derechos ARCO) escribiendo al
            {SITE.telefono}. {/* TODO: correo para derechos ARCO y fecha de última actualización */}
          </p>
        </div>
      </section>
    </>
  )
}

/* ───────────── 404 ───────────── */

export function NotFound() {
  return (
    <section className="relative isolate grid min-h-[86svh] place-items-center overflow-clip pt-32 pb-16">
      <div className={`${CONTAINER} text-center`}>
        <h1 className="shine rise-titulo text-[clamp(2.5rem,5vw,4rem)] font-normal">Esta página no existe</h1>
        <p className="rise mx-auto mt-5 max-w-[40ch] text-lg text-moon-100">Quizá buscabas algo de esto</p>
        <div className="mx-auto mt-8 flex max-w-xl justify-center text-left">
          <Buscador id="buscador-404" />
        </div>
        <div className="mt-10">
          <ButtonLink href={to('/')} variant="ghost">
            Volver al inicio
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
