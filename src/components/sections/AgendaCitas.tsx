import { useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { buttonClass } from '@/lib/ui'
import { diasLibres, digitos, fechaLarga, hora, LUGARES, partesDia, type Lugar } from '@/lib/agenda'
import { whatsappUrl } from '@/lib/content'
import { to } from '@/lib/url'

/* Opción elegible: radio nativo (teclado y lector de pantalla de serie) con la etiqueta como ficha de vidrio */
const FICHA =
  'relative flex cursor-pointer items-center justify-center rounded-2xl text-starlight ring-1 ring-starlight/15 ring-inset transition-[background-color,box-shadow,color] duration-300 ease-(--ease-soft) hover:bg-starlight/8 hover:ring-starlight/35 has-checked:bg-candle-200/14 has-checked:text-candle-50 has-checked:shadow-[0_0_32px_-10px_var(--color-candle-500)] has-checked:ring-candle-200/70 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-candle-200'
const LEYENDA = 'font-serif text-xl text-starlight sm:text-2xl'
const CAMPO =
  'mt-2 block min-h-12 w-full rounded-2xl bg-night-950/40 px-4 text-lg text-starlight ring-1 ring-starlight/20 ring-inset placeholder:text-mist/70 focus:ring-candle-200/70 focus:outline-none aria-invalid:ring-dusk-400'

type Fase = 'datos' | 'listo'
/* el reloj por minuto: las horas que ya no alcanzan la anticipación se van solas */
const minutoActual = () => Math.floor(Date.now() / 60_000)
const cadaMinuto = (avisa: () => void) => {
  const t = setInterval(avisa, 15_000)
  return () => clearInterval(t)
}

/**
 * Agenda de la página /agendar/. El paciente elige lugar, día y hora, y en una ventana deja su nombre y un
 * teléfono. Las horas salen de las reglas de `lib/agenda.ts`. Al confirmar se abre el mensaje con la cita para la
 * Mtra. Lidia (TODO: con el servidor, la cita se crea en su Google Calendar sin pasar por el mensaje).
 */
export function AgendaCitas() {
  const id = useId()
  // la fecha de hoy solo existe en el navegador (el HTML prerenderizado no sabe qué día es)
  const minuto = useSyncExternalStore(cadaMinuto, minutoActual, () => 0)
  const ahora = useMemo(() => (minuto ? new Date(minuto * 60_000) : null), [minuto])
  const [lugar, setLugar] = useState<Lugar>('consultorio')
  const [dia, setDia] = useState<string | null>(null)
  const [cita, setCita] = useState<number | null>(null)
  const [fase, setFase] = useState<Fase>('datos')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [error, setError] = useState('')
  const ventana = useRef<HTMLDialogElement>(null)

  const dias = useMemo(() => (ahora ? diasLibres(ahora, lugar) : []), [ahora, lugar])
  const elegido = dias.find((d) => d.clave === dia) ?? dias[0]
  const horaCita = cita !== null && elegido?.horas.some((h) => h.getTime() === cita) ? new Date(cita) : null
  const resumen = horaCita ? `${fechaLarga(horaCita)} a las ${hora(horaCita)}, ${LUGARES[lugar].frase}` : ''

  const abrir = () => {
    setFase('datos')
    setError('')
    ventana.current?.showModal()
  }

  const confirmar = (e: FormEvent) => {
    e.preventDefault()
    if (!horaCita) return
    const n = nombre.trim()
    const tel = digitos(telefono)
    if (n.length < 2) return setError('nombre')
    if (tel.length !== 10) return setError('telefono')
    // en el mismo clic, para que el navegador no lo bloquee
    window.open(
      whatsappUrl(
        `Hola, soy ${n}. Me gustaría agendar una cita ${LUGARES[lugar].frase} el ${fechaLarga(horaCita)} a las ${hora(horaCita)}. Mi teléfono es ${tel}.`,
      ),
      '_blank',
      'noopener',
    )
    setFase('listo')
  }

  return (
    <div className="lantern rounded-4xl p-6 sm:p-10">
      <fieldset>
        <legend className={LEYENDA}>¿Dónde te gustaría tu sesión?</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(Object.keys(LUGARES) as Lugar[]).map((l) => (
            <label key={l} className={`${FICHA} min-h-20 flex-col items-start px-5 py-4 text-left`}>
              <input
                type="radio"
                name={`${id}-lugar`}
                value={l}
                checked={lugar === l}
                onChange={() => setLugar(l)}
                className="sr-only"
              />
              <span className="text-lg font-semibold">{LUGARES[l].nombre}</span>
              <span className="text-[0.95rem] text-mist">{LUGARES[l].detalle}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-10">
        <legend className={LEYENDA}>¿Qué día?</legend>
        {/* reserva el alto antes de saber la fecha: sin saltos al hidratar */}
        <div className="-mx-6 mt-4 flex min-h-[5.5rem] snap-x gap-2 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0 sm:pb-0">
          {dias.map((d) => {
            const p = partesDia(d.fecha)
            return (
              <label key={d.clave} className={`${FICHA} min-h-20 w-16 shrink-0 snap-start flex-col sm:w-auto`}>
                <input
                  type="radio"
                  name={`${id}-dia`}
                  value={d.clave}
                  checked={elegido?.clave === d.clave}
                  onChange={() => setDia(d.clave)}
                  className="sr-only"
                />
                <span className="text-sm text-mist">{p.semana}</span>
                <span className="font-serif text-2xl tabular-nums">{p.numero}</span>
                <span className="text-xs text-mist">{p.mes}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="mt-10">
        <legend className={LEYENDA}>¿A qué hora?</legend>
        <div className="mt-4 grid min-h-12 grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {elegido?.horas.map((h) => (
            <label key={h.getTime()} className={`${FICHA} min-h-12 text-[0.98rem] tabular-nums`}>
              <input
                type="radio"
                name={`${id}-hora`}
                value={h.getTime()}
                checked={cita === h.getTime()}
                onChange={() => setCita(h.getTime())}
                className="sr-only"
              />
              {hora(h)}
            </label>
          ))}
        </div>
        <p className="mt-4 text-[0.95rem] text-mist">Las sesiones duran de 50 minutos a una hora.</p>
      </fieldset>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
        <button type="button" className={buttonClass('primary')} disabled={!horaCita} onClick={abrir}>
          Agenda tu cita
        </button>
        <p aria-live="polite" className="text-moon-100">
          {horaCita ? `Elegiste el ${resumen}` : 'Elige un día y una hora'}
        </p>
      </div>

      <dialog
        ref={ventana}
        aria-labelledby={`${id}-titulo`}
        className="ventana-cita lantern rounded-4xl p-7 sm:p-10"
        onClose={() => fase === 'listo' && (setCita(null), setNombre(''), setTelefono(''))}
      >
        {fase === 'datos' ? (
          <form onSubmit={confirmar} noValidate>
            <h2 id={`${id}-titulo`} className="shine text-[clamp(1.8rem,5vw,2.4rem)] leading-tight font-normal">
              ¿Con quién tenemos el gusto?
            </h2>
            <p className="mt-3 text-moon-100">Tu cita es el {resumen}.</p>

            <label className="mt-7 block">
              <span className="text-[0.95rem] text-mist">Tu nombre</span>
              <input
                className={CAMPO}
                name="nombre"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                required
                value={nombre}
                onChange={(e) => (setNombre(e.target.value), setError(''))}
                aria-invalid={error === 'nombre' || undefined}
                aria-describedby={error === 'nombre' ? `${id}-error` : undefined}
              />
            </label>
            <label className="mt-5 block">
              <span className="text-[0.95rem] text-mist">Un teléfono para confirmarte</span>
              <input
                className={CAMPO}
                name="telefono"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                enterKeyHint="send"
                placeholder="10 dígitos"
                required
                value={telefono}
                onChange={(e) => (setTelefono(e.target.value), setError(''))}
                aria-invalid={error === 'telefono' || undefined}
                aria-describedby={error === 'telefono' ? `${id}-error` : undefined}
              />
            </label>
            <p id={`${id}-error`} role="alert" className="mt-3 min-h-6 text-[0.95rem] text-candle-200">
              {error === 'nombre' && 'Escribe tu nombre, por favor.'}
              {error === 'telefono' && 'El teléfono lleva 10 dígitos.'}
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <button type="submit" className={buttonClass('primary')}>
                Confirmar mi cita
              </button>
              <button type="button" className={buttonClass('ghost')} onClick={() => ventana.current?.close()}>
                Volver
              </button>
            </div>
            <p className="mt-6 text-sm text-mist">
              Solo usamos tus datos para tu cita.{' '}
              <a href={to('/aviso-de-privacidad/')} className="underline underline-offset-4 hover:text-starlight">
                Aviso de privacidad
              </a>
            </p>
          </form>
        ) : (
          <div>
            <h2 id={`${id}-titulo`} className="shine text-[clamp(1.8rem,5vw,2.4rem)] leading-tight font-normal">
              ¡Gracias, {nombre.trim().split(' ')[0]}!
            </h2>
            <p className="mt-4 text-lg text-moon-100">
              Elegiste el {resumen}. Envía el mensaje que se abrió para apartar tu lugar y la Mtra. Lidia te confirmará
              la cita.
            </p>
            <button type="button" className={`${buttonClass('ghost')} mt-8`} onClick={() => ventana.current?.close()}>
              Cerrar
            </button>
          </div>
        )}
      </dialog>
    </div>
  )
}
