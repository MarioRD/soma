/**
 * Reglas de la agenda de la Mtra. Lidia (horas de la Ciudad de México).
 * TODO: cuando exista el servidor (Cloudflare Worker + Google Calendar), quitar de `horasLibres` las horas
 * ocupadas en su calendario y crear ahí la cita. Mientras, la cita se envía como mensaje y ella la confirma.
 */

export type Lugar = 'consultorio' | 'linea'

export const AGENDA = {
  zona: 'America/Mexico_City',
  /** México no cambia de horario desde 2022: UTC−6 todo el año. */
  desfaseUtc: -6,
  /** Primera y última hora en que puede empezar una sesión (dura de 50 min a 1 h y termina a las 8 p. m.). */
  primera: 11,
  ultima: 19,
  /** Todos los días de la semana (0 = domingo). */
  dias: [0, 1, 2, 3, 4, 5, 6],
  /** Anticipación mínima para agendar, en minutos. */
  anticipacion: { linea: 60, consultorio: 180 } satisfies Record<Lugar, number>,
  /** Días que se muestran hacia adelante. */
  alcance: 14,
} as const

export const LUGARES: Record<Lugar, { nombre: string; detalle: string; frase: string }> = {
  consultorio: {
    nombre: 'En el consultorio',
    detalle: 'San Pablo de las Salinas, Tultitlán',
    frase: 'en el consultorio',
  },
  linea: { nombre: 'En línea', detalle: 'Por videollamada, desde donde estés', frase: 'en línea' },
}

export type Dia = { clave: string; fecha: Date; horas: Date[] }

const H = 3_600_000

/** Fecha (año, mes, día) de hoy en la Ciudad de México. */
function hoyLocal(ahora: Date) {
  const l = new Date(ahora.getTime() + AGENDA.desfaseUtc * H)
  return { y: l.getUTCFullYear(), m: l.getUTCMonth(), d: l.getUTCDate() }
}

/** Una hora local de la Ciudad de México como instante real. */
const instante = (y: number, m: number, d: number, h: number) => new Date(Date.UTC(y, m, d, h - AGENDA.desfaseUtc))

/** Los días con al menos una hora libre según el horario y la anticipación del lugar. */
export function diasLibres(ahora: Date, lugar: Lugar): Dia[] {
  const { y, m, d } = hoyLocal(ahora)
  const limite = ahora.getTime() + AGENDA.anticipacion[lugar] * 60_000
  const dias: Dia[] = []
  for (let i = 0; i < AGENDA.alcance; i++) {
    const fecha = new Date(Date.UTC(y, m, d + i, 12))
    if (!(AGENDA.dias as readonly number[]).includes(fecha.getUTCDay())) continue
    const horas: Date[] = []
    for (let h = AGENDA.primera; h <= AGENDA.ultima; h++) {
      const t = instante(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate(), h)
      if (t.getTime() >= limite) horas.push(t)
    }
    if (horas.length) dias.push({ clave: fecha.toISOString().slice(0, 10), fecha, horas })
  }
  return dias
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { timeZone: AGENDA.zona, ...o })
const F_SEMANA = fmt({ weekday: 'short' })
const F_MES = fmt({ month: 'short' })
const F_LARGA = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const F_HORA = fmt({ hour: 'numeric', minute: '2-digit' })

const sinPunto = (s: string) => s.replace('.', '')

/** "Vie", "4", "dic" para la tira de días. */
export function partesDia(fecha: Date) {
  const semana = sinPunto(F_SEMANA.format(fecha))
  return {
    semana: semana[0].toUpperCase() + semana.slice(1),
    numero: fmt({ day: 'numeric' }).format(fecha),
    mes: sinPunto(F_MES.format(fecha)),
  }
}

/** "jueves 10 de diciembre" */
export const fechaLarga = (fecha: Date) => F_LARGA.format(fecha).replace(',', '')

/** "5 p. m." (las sesiones empiezan en punto, así se lee sin dos puntos) */
export function hora(t: Date) {
  const [h, min] = F_HORA.format(t).split(':')
  const sufijo = /p/i.test(min) ? 'p. m.' : 'a. m.' // sin cortes de línea dentro de la hora
  return min.startsWith('00') ? `${h} ${sufijo}` : `${h}.${min.slice(0, 2)} ${sufijo}`
}

/** Solo dígitos, sin la lada del país si la escribieron. */
export const digitos = (tel: string) => tel.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '')
