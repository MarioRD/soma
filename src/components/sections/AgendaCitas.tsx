import {
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import { buttonClass } from '@/lib/ui'
import {
  agenda,
  digitos,
  fechaLarga,
  hora,
  LUGARES,
  meses,
  numeroDia,
  resumenCita,
  type Lugar,
} from '@/lib/agenda'
import { hayServidor, ocupadas as pedirOcupadas, reservar } from '@/lib/agenda-api'
import { DIRECCION, whatsappUrl } from '@/lib/content'
import { pausarScroll } from '@/lib/lenis'
import { to } from '@/lib/url'

type Paso = 'dia' | 'hora' | 'datos' | 'listo'
const PASOS: Paso[] = ['dia', 'hora', 'datos']
const SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/* el reloj por minuto: las horas que ya no alcanzan la anticipación se van solas */
const minutoActual = () => Math.floor(Date.now() / 60_000)
const cadaMinuto = (avisa: () => void) => {
  const t = setInterval(avisa, 15_000)
  return () => clearInterval(t)
}

const TITULO = 'shine mt-3 text-[clamp(1.6rem,6vw,2.1rem)] leading-tight font-normal'
const CAMPO =
  'mt-1.5 block min-h-12 w-full rounded-2xl bg-night-950/40 px-4 text-lg text-starlight ring-1 ring-starlight/20 ring-inset placeholder:text-mist/70 focus:ring-candle-200/70 focus:outline-none aria-invalid:ring-dusk-400'

const ICONOS: Record<Lugar, ReactNode> = {
  consultorio: <path d="M4 20V10l8-6 8 6v10M9.5 20v-5.5h5V20M3 20h18" strokeLinecap="round" strokeLinejoin="round" />,
  linea: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="3" />
      <path d="m16 10.5 5-3v9l-5-3" strokeLinejoin="round" />
    </>
  ),
}

/** "20261206T210000Z" para el enlace de Google Calendar del paciente */
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '')
const telLegible = (tel: string) => digitos(tel).replace(/(\d{2})(\d{4})(\d{4})/, '$1 $2 $3')

/**
 * Agenda de /agendar/. El paciente elige lugar y en una ventana sigue tres pasos (día, hora, nombre y celular).
 * Con servidor (VITE_AGENDA_API) las horas tomadas no se pueden elegir, la cita se aparta al confirmar y le llega
 * un mensaje de bienvenida. Sin servidor, al confirmar se abre el mensaje con la cita para la Mtra. Lidia.
 */
export function AgendaCitas() {
  const id = useId()
  const minuto = useSyncExternalStore(cadaMinuto, minutoActual, () => 0)
  const [lugar, setLugar] = useState<Lugar>('consultorio')
  const [paso, setPaso] = useState<Paso>('dia')
  const [dia, setDia] = useState<string | null>(null)
  const [cita, setCita] = useState<number | null>(null)
  /** la cita ya apartada (deja de estar libre, por eso va aparte) */
  const [reservada, setReservada] = useState<number | null>(null)
  const [mes, setMes] = useState(0)
  const [tomadas, setTomadas] = useState<Set<number>>(() => new Set())
  const [cargando, setCargando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState<'' | 'nombre' | 'telefono'>('')
  const ventana = useRef<HTMLDialogElement>(null)

  const dias = useMemo(() => (minuto ? agenda(minuto * 60_000, lugar, tomadas) : []), [minuto, lugar, tomadas])
  const calendario = useMemo(() => meses(dias), [dias])
  const elegido = dias.find((d) => d.clave === dia && d.libre)
  const horaCita = elegido?.horas.find((h) => h.t === cita && h.libre)?.t ?? null
  const mesVisible = calendario[Math.min(mes, calendario.length - 1)]

  const actualizar = async () => {
    if (!hayServidor) return
    setCargando(true)
    try {
      setTomadas(await pedirOcupadas())
    } catch {
      setAviso('No pudimos revisar los horarios. Intenta de nuevo en un momento.')
    } finally {
      setCargando(false)
    }
  }

  const abrir = (l: Lugar) => {
    if (l !== lugar) setCita(null)
    setLugar(l)
    setPaso('dia')
    setAviso('')
    setError('')
    ventana.current?.showModal()
    pausarScroll(true)
    void actualizar()
  }
  const cerrar = () => ventana.current?.close()

  const alCerrar = () => {
    pausarScroll(false)
    if (paso === 'listo') {
      setDia(null)
      setCita(null)
      setNombre('')
      setTelefono('')
      setPaso('dia')
    }
  }

  const confirmar = async (e: FormEvent) => {
    e.preventDefault()
    if (horaCita === null || enviando) return
    const n = nombre.trim().replace(/\s+/g, ' ')
    const tel = digitos(telefono)
    if (n.length < 2) return setError('nombre')
    if (tel.length !== 10) return setError('telefono')

    if (!hayServidor) {
      // en el mismo clic, para que el navegador no lo bloquee
      window.open(
        whatsappUrl(
          `Hola, soy ${n}. Me gustaría agendar una cita ${LUGARES[lugar].frase} el ${fechaLarga(horaCita)} a las ${hora(horaCita)}. Mi teléfono es ${tel}.`,
        ),
        '_blank',
        'noopener',
      )
      setReservada(horaCita)
      return setPaso('listo')
    }

    setEnviando(true)
    const r = await reservar({ inicio: horaCita, lugar, nombre: n, telefono: tel })
    setEnviando(false)
    if (r === 'ok') {
      setReservada(horaCita)
      setTomadas((s) => new Set(s).add(horaCita))
      return setPaso('listo')
    }
    if (r === 'ocupada' || r === 'invalida') {
      setCita(null)
      setPaso('hora')
      setAviso('Alguien acaba de apartar esa hora. Elige otra, por favor.')
      return void actualizar()
    }
    setAviso('No pudimos apartar tu cita. Intenta de nuevo en un momento.')
  }

  const n = PASOS.indexOf(paso)

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(LUGARES) as Lugar[]).map((l, i) => (
          <button
            key={l}
            type="button"
            onClick={() => abrir(l)}
            aria-haspopup="dialog"
            className="ficha entra flex min-h-28 items-center gap-5 rounded-4xl p-6 text-left sm:min-h-36 sm:p-8"
            style={{ '--i': i } as CSSProperties}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              className="size-10 shrink-0 sm:size-12"
            >
              {ICONOS[l]}
            </svg>
            <span className="grid gap-1">
              <span className="font-serif text-2xl sm:text-[1.7rem]">{LUGARES[l].nombre}</span>
              <span className="text-[0.95rem] text-mist">{LUGARES[l].detalle}</span>
            </span>
          </button>
        ))}
      </div>

      <dialog
        ref={ventana}
        aria-labelledby={`${id}-titulo`}
        className="ventana-cita lantern rounded-4xl p-6 sm:p-8"
        data-lenis-prevent
        onClose={alCerrar}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-[0.95rem] text-mist">
            {LUGARES[lugar].nombre}
            {n >= 0 && <span className="sr-only">, paso {n + 1} de 3</span>}
          </p>
          <div className="flex items-center gap-3">
            {n >= 0 && (
              <span aria-hidden="true" className="flex gap-1.5">
                {PASOS.map((p, k) => (
                  <span
                    key={p}
                    className={`h-1.5 rounded-full transition-[width,background-color] duration-500 ${k === n ? 'w-5 bg-candle-200' : k < n ? 'w-1.5 bg-candle-200/60' : 'w-1.5 bg-starlight/25'}`}
                  />
                ))}
              </span>
            )}
            <button
              type="button"
              aria-label="Cerrar"
              onClick={cerrar}
              className="-mr-2 grid size-10 place-items-center rounded-full text-mist transition-colors hover:bg-starlight/10 hover:text-starlight"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" stroke="currentColor" strokeWidth="1.6">
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {paso === 'dia' && (
          <div key="dia" className="paso-cita">
            <h2 id={`${id}-titulo`} className={TITULO}>
              ¿Qué día te acomoda?
            </h2>
            {mesVisible && (
              <fieldset className="mt-4" aria-busy={cargando}>
                <legend className="sr-only">Días con horarios</legend>
                <div className="flex min-h-10 items-center justify-between">
                  <p className="font-serif text-lg text-starlight first-letter:uppercase">{mesVisible.titulo}</p>
                  {calendario.length > 1 && (
                    <span className="flex gap-1">
                      {[-1, 1].map((dir) => (
                        <button
                          key={dir}
                          type="button"
                          aria-label={dir < 0 ? 'Mes anterior' : 'Mes siguiente'}
                          disabled={dir < 0 ? mes === 0 : mes >= calendario.length - 1}
                          onClick={() => setMes((m) => m + dir)}
                          className="grid size-10 place-items-center rounded-full text-starlight transition-colors hover:bg-starlight/10 disabled:opacity-30"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="size-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                          >
                            <path
                              d={dir < 0 ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ))}
                    </span>
                  )}
                </div>
                <div aria-hidden="true" className="mt-2 grid grid-cols-7 text-center text-xs text-mist">
                  {SEMANA.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-7 gap-1.5">
                  {mesVisible.casillas.map((c, k) =>
                    c === null ? (
                      <span key={k} />
                    ) : 'pasado' in c ? (
                      <span key={k} aria-hidden="true" className="grid h-11 place-items-center text-mist/35 tabular-nums">
                        {c.pasado}
                      </span>
                    ) : (
                      <label
                        key={c.clave}
                        className="ficha grid h-11 place-items-center rounded-xl text-[1.05rem] tabular-nums"
                      >
                        <input
                          type="radio"
                          name={`${id}-dia`}
                          value={c.clave}
                          disabled={!c.libre}
                          checked={elegido?.clave === c.clave}
                          onChange={() => (setDia(c.clave), setCita(null))}
                          aria-label={fechaLarga(c.fecha) + (c.libre ? '' : ', sin horarios')}
                          className="sr-only"
                        />
                        {numeroDia(c.fecha)}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>
            )}
            <p role="status" className="mt-2 min-h-6 text-[0.95rem] text-candle-200">
              {aviso}
            </p>
            <Pie>
              <button
                type="button"
                className={buttonClass('primary')}
                disabled={!elegido}
                onClick={() => (setPaso('hora'), setAviso(''))}
              >
                Siguiente
              </button>
            </Pie>
          </div>
        )}

        {paso === 'hora' && elegido && (
          <div key="hora" className="paso-cita">
            <h2 id={`${id}-titulo`} className={TITULO}>
              ¿A qué hora?
            </h2>
            <p className="mt-2 text-moon-100 first-letter:uppercase">{fechaLarga(elegido.fecha)}</p>
            <fieldset className="mt-5" aria-busy={cargando}>
              <legend className="sr-only">Horarios del {fechaLarga(elegido.fecha)}</legend>
              <div className="grid grid-cols-3 gap-2">
                {elegido.horas.map((h) => (
                  <label key={h.t} className="ficha grid min-h-12 place-items-center rounded-2xl tabular-nums">
                    <input
                      type="radio"
                      name={`${id}-hora`}
                      value={h.t}
                      disabled={!h.libre}
                      checked={horaCita === h.t}
                      onChange={() => (setCita(h.t), setAviso(''))}
                      aria-label={hora(h.t) + (h.libre ? '' : ', ocupada')}
                      className="sr-only"
                    />
                    {hora(h.t)}
                  </label>
                ))}
              </div>
            </fieldset>
            <p role="status" className="mt-2 min-h-6 text-[0.95rem] text-candle-200">
              {aviso}
            </p>
            <Pie>
              <button
                type="button"
                className={buttonClass('primary')}
                disabled={horaCita === null}
                onClick={() => (setPaso('datos'), setAviso(''))}
              >
                Siguiente
              </button>
              <button type="button" className={buttonClass('ghost')} onClick={() => setPaso('dia')}>
                Atrás
              </button>
            </Pie>
          </div>
        )}

        {paso === 'datos' && horaCita !== null && (
          <form key="datos" className="paso-cita" onSubmit={confirmar} noValidate>
            <h2 id={`${id}-titulo`} className={TITULO}>
              ¿Con quién tenemos el gusto?
            </h2>
            <p className="mt-2 text-moon-100">Tu cita es el {resumenCita(horaCita, lugar)}.</p>

            <label className="mt-5 block">
              <span className="text-[0.95rem] text-mist">Tu nombre</span>
              <input
                className={CAMPO}
                name="nombre"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={80}
                required
                value={nombre}
                onChange={(e) => (setNombre(e.target.value), setError(''))}
                aria-invalid={error === 'nombre' || undefined}
                aria-describedby={error === 'nombre' ? `${id}-error` : undefined}
              />
            </label>
            <label className="mt-4 block">
              <span className="text-[0.95rem] text-mist">Tu celular</span>
              <input
                className={CAMPO}
                name="telefono"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                enterKeyHint="send"
                placeholder="10 dígitos"
                maxLength={20}
                required
                value={telefono}
                onChange={(e) => (setTelefono(e.target.value), setError(''))}
                aria-invalid={error === 'telefono' || undefined}
                aria-describedby={error === 'telefono' ? `${id}-error` : undefined}
              />
            </label>
            <p id={`${id}-error`} role="alert" className="mt-2 min-h-6 text-[0.95rem] text-candle-200">
              {error === 'nombre' && 'Escribe tu nombre, por favor.'}
              {error === 'telefono' && 'El celular lleva 10 dígitos.'}
              {!error && aviso}
            </p>
            <Pie>
              <button type="submit" className={buttonClass('primary')} aria-disabled={enviando || undefined}>
                {enviando ? 'Apartando tu cita…' : 'Confirmar mi cita'}
              </button>
              <button type="button" className={buttonClass('ghost')} onClick={() => setPaso('hora')}>
                Atrás
              </button>
            </Pie>
            <p className="mt-4 text-sm text-mist">
              Solo usamos tus datos para tu cita.{' '}
              <a href={to('/aviso-de-privacidad/')} className="underline underline-offset-4 hover:text-starlight">
                Aviso de privacidad
              </a>
            </p>
          </form>
        )}

        {paso === 'listo' && reservada !== null && (
          <div key="listo" className="paso-cita">
            <h2 id={`${id}-titulo`} className={TITULO}>
              {hayServidor ? '¡Felicidades' : '¡Ya casi'}, {nombre.trim().split(/\s+/)[0]}!
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-moon-100">
              Tu cita es el <strong className="font-semibold text-starlight">{resumenCita(reservada, lugar)}</strong>.
            </p>
            {lugar === 'consultorio' && <p className="mt-3 text-[0.95rem] text-mist">{DIRECCION}</p>}
            <p className="mt-3 leading-relaxed text-moon-100">
              {hayServidor
                ? `Te enviamos un mensaje de bienvenida al ${telLegible(telefono)}. Un rato antes de tu sesión te pediremos que confirmes tu asistencia.`
                : 'Envía el mensaje que se abrió para apartar tu lugar y la Mtra. Lidia te confirmará la cita.'}
            </p>
            <Pie>
              <button type="button" className={buttonClass('primary')} onClick={cerrar}>
                Listo
              </button>
              {hayServidor && (
                <a
                  className={buttonClass('ghost')}
                  target="_blank"
                  rel="noopener"
                  href={`https://calendar.google.com/calendar/render?${new URLSearchParams({
                    action: 'TEMPLATE',
                    text: 'Sesión en Soma',
                    dates: `${utc(reservada)}/${utc(reservada + 3_600_000)}`,
                    details: 'Con la Mtra. Lidia Dorantes',
                    ...(lugar === 'consultorio' ? { location: DIRECCION } : {}),
                  })}`}
                >
                  Guardar en mi calendario
                </a>
              )}
            </Pie>
          </div>
        )}
      </dialog>
    </>
  )
}

/** Botones al pie de cada paso: el principal primero. */
function Pie({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex flex-wrap gap-3">{children}</div>
}
