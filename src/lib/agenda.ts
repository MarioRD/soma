/**
 * Reglas de la agenda de la Mtra. Lidia (horas de la Ciudad de México). Las usan la página /agendar/ y el
 * servidor de citas (servidor-citas/), así los dos calculan las mismas horas. Sin dependencias del navegador.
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
  /** Días que se pueden agendar hacia adelante (hoy incluido). */
  alcance: 28,
} as const

export const LUGARES: Record<Lugar, { nombre: string; detalle: string; frase: string }> = {
  consultorio: {
    nombre: 'En el consultorio',
    detalle: 'San Pablo de las Salinas, Tultitlán',
    frase: 'en el consultorio',
  },
  linea: { nombre: 'En línea', detalle: 'Por videollamada, desde donde estés', frase: 'en línea' },
}

export const esLugar = (x: unknown): x is Lugar => x === 'consultorio' || x === 'linea'

export type Hora = { t: number; libre: boolean }
export type Dia = { clave: string; fecha: Date; horas: Hora[]; libre: boolean }

const H = 3_600_000
const DIA = 24 * H

/** Fecha (año, mes, día) de hoy en la Ciudad de México. */
function hoyLocal(ahora: number) {
  const l = new Date(ahora + AGENDA.desfaseUtc * H)
  return { y: l.getUTCFullYear(), m: l.getUTCMonth(), d: l.getUTCDate() }
}

/** Una hora local de la Ciudad de México como instante real (ms). */
const instante = (y: number, m: number, d: number, h: number) => Date.UTC(y, m, d, h - AGENDA.desfaseUtc)

/**
 * Los días del alcance con sus horas. Una hora está libre si cumple la anticipación del lugar y nadie la ha
 * tomado (`ocupadas`, instantes en ms). Un día está libre si le queda al menos una hora libre.
 */
export function agenda(ahora: number, lugar: Lugar, ocupadas: ReadonlySet<number> = new Set()): Dia[] {
  const { y, m, d } = hoyLocal(ahora)
  const limite = ahora + AGENDA.anticipacion[lugar] * 60_000
  const dias: Dia[] = []
  for (let i = 0; i < AGENDA.alcance; i++) {
    // las 12 del día en UTC: sirve para nombrar la fecha sin que el desfase la cambie de día
    const fecha = new Date(Date.UTC(y, m, d + i, 12))
    const abre = (AGENDA.dias as readonly number[]).includes(fecha.getUTCDay())
    const horas: Hora[] = []
    for (let h = AGENDA.primera; abre && h <= AGENDA.ultima; h++) {
      const t = instante(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate(), h)
      if (t >= limite) horas.push({ t, libre: !ocupadas.has(t) })
    }
    dias.push({ clave: fecha.toISOString().slice(0, 10), fecha, horas, libre: horas.some((x) => x.libre) })
  }
  return dias
}

/** ¿Se puede agendar en `t` desde `lugar` ahora mismo? (lo revisa el servidor antes de apartar) */
export const horaValida = (ahora: number, lugar: Lugar, t: number) =>
  agenda(ahora, lugar).some((d) => d.horas.some((h) => h.t === t))

/** Desde cuándo y hasta cuándo puede haber citas que mostrar (para pedir las ocupadas). */
export const ventanaAgenda = (ahora: number) => ({ desde: ahora, hasta: ahora + (AGENDA.alcance + 1) * DIA })

/** Casilla del calendario: un día del alcance, un día del mes que ya pasó (solo su número) o un hueco. */
export type Casilla = Dia | { pasado: number } | null

/** Los días del alcance acomodados por mes en semanas de lunes a domingo. */
export function meses(dias: Dia[]) {
  const grupos: { clave: string; titulo: string; casillas: Casilla[] }[] = []
  for (const dia of dias) {
    const clave = dia.clave.slice(0, 7)
    let g = grupos.at(-1)
    if (!g || g.clave !== clave) {
      g = { clave, titulo: F_MES_ANIO.format(dia.fecha).replace(' de ', ' '), casillas: [] }
      const n = dia.fecha.getUTCDate()
      const primero = new Date(Date.UTC(dia.fecha.getUTCFullYear(), dia.fecha.getUTCMonth(), 1, 12))
      // huecos hasta la columna del día 1 (lunes = 0) y los días del mes que ya pasaron
      g.casillas.push(...Array<null>((primero.getUTCDay() + 6) % 7).fill(null))
      for (let k = 1; k < n; k++) g.casillas.push({ pasado: k })
      grupos.push(g)
    }
    g.casillas.push(dia)
  }
  return grupos
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { timeZone: AGENDA.zona, ...o })
const F_MES_ANIO = fmt({ month: 'long', year: 'numeric' })
const F_LARGA = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const F_HORA = fmt({ hour: 'numeric', minute: '2-digit' })
const F_NUM = fmt({ day: 'numeric' })

export const numeroDia = (fecha: Date) => F_NUM.format(fecha)

/** "jueves 10 de diciembre" */
export const fechaLarga = (t: number | Date) => F_LARGA.format(t).replace(',', '')

/** "5 p. m." (las sesiones empiezan en punto, así se lee sin dos puntos; sin cortes de línea dentro) */
export function hora(t: number | Date) {
  const [h, min] = F_HORA.format(t).split(':')
  const sufijo = /p/i.test(min) ? 'p. m.' : 'a. m.'
  return min.startsWith('00') ? `${h} ${sufijo}` : `${h}.${min.slice(0, 2)} ${sufijo}`
}

/** "domingo 6 de diciembre a las 3 p. m., en línea" */
export const resumenCita = (t: number, lugar: Lugar) => `${fechaLarga(t)} a las ${hora(t)}, ${LUGARES[lugar].frase}`

/** Solo dígitos, sin la lada del país si la escribieron. */
export const digitos = (tel: string) => tel.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '')
