/**
 * Google Calendar con una cuenta de servicio (sin librerías: JWT firmado con WebCrypto).
 *
 * La cuenta de servicio no tiene calendario propio: escribe en el de cada psicólogo (hoy mtra.lidia@psico-soma.com), que se comparte con
 * su correo (…@….iam.gserviceaccount.com) con permiso "Hacer cambios en eventos".
 *
 *   GOOGLE_CUENTA  secreto con el JSON completo de la clave (npx wrangler secret put GOOGLE_CUENTA < clave.json)
 *   GCAL_ID        id del calendario, normalmente el correo de la cuenta (mtra.lidia@psico-soma.com)
 *
 * Sin esos dos valores todo funciona igual y simplemente no se crean eventos.
 */
import { AGENDA, LUGARES, type Lugar } from '../../src/lib/agenda.ts'

export interface EnvCalendario {
  GOOGLE_CUENTA?: string
  GCAL_ID?: string
}

type Cuenta = { client_email: string; private_key: string; token_uri?: string }

const ALCANCE = 'https://www.googleapis.com/auth/calendar.events'
const API = 'https://www.googleapis.com/calendar/v3/calendars'
/** Duración del evento en el calendario (la sesión dura de 50 min a 1 h). */
const DURACION = 60 * 60_000

const b64url = (bytes: Uint8Array | string) => {
  const b = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function pemABytes(pem: string) {
  const base = pem.replace(/-----[^-]+-----/g, '').replace(/\\n|\s/g, '')
  return Uint8Array.from(atob(base), (c) => c.charCodeAt(0))
}

/* un token dura una hora; se reutiliza mientras el Worker siga vivo */
let cache: { token: string; vence: number; correo: string } | null = null

async function token(cuenta: Cuenta) {
  const ahora = Math.floor(Date.now() / 1000)
  if (cache && cache.correo === cuenta.client_email && cache.vence > ahora + 60) return cache.token
  const aud = cuenta.token_uri ?? 'https://oauth2.googleapis.com/token'
  const sinFirma = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(
    JSON.stringify({ iss: cuenta.client_email, scope: ALCANCE, aud, iat: ahora, exp: ahora + 3600 }),
  )}`
  const llave = await crypto.subtle.importKey(
    'pkcs8',
    pemABytes(cuenta.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const firma = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', llave, new TextEncoder().encode(sinFirma)))
  const r = await fetch(aud, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${sinFirma}.${b64url(firma)}`,
    }),
  })
  if (!r.ok) throw new Error(`token google ${r.status} ${await r.text()}`)
  const d = (await r.json()) as { access_token: string; expires_in: number }
  cache = { token: d.access_token, vence: ahora + d.expires_in, correo: cuenta.client_email }
  return d.access_token
}

function configuracion(env: EnvCalendario) {
  if (!env.GOOGLE_CUENTA || !env.GCAL_ID) return null
  return { cuenta: JSON.parse(env.GOOGLE_CUENTA) as Cuenta, calendario: encodeURIComponent(env.GCAL_ID) }
}

/** Hora local de la Ciudad de México en formato RFC 3339 ("2026-12-10T17:00:00-06:00"). */
function rfc3339(t: number) {
  const l = new Date(t + AGENDA.desfaseUtc * 3_600_000).toISOString().slice(0, 19)
  const h = Math.abs(AGENDA.desfaseUtc).toString().padStart(2, '0')
  return `${l}${AGENDA.desfaseUtc < 0 ? '-' : '+'}${h}:00`
}

/** Crea el evento de una cita. Devuelve el id del evento, o null si no hay calendario configurado o falló. */
export async function crearEvento(
  env: EnvCalendario,
  c: { inicio: number; lugar: Lugar; nombre: string; telefono: string },
): Promise<string | null> {
  const conf = configuracion(env)
  if (!conf) return null
  try {
    const r = await fetch(`${API}/${conf.calendario}/events`, {
      method: 'POST',
      headers: { authorization: `Bearer ${await token(conf.cuenta)}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        summary: `Sesión · ${c.nombre} (${LUGARES[c.lugar].frase})`,
        description: `Paciente ${c.nombre}\nCelular ${c.telefono}\nWhatsApp https://wa.me/52${c.telefono}\nAgendada desde psico-soma.com`,
        location: c.lugar === 'consultorio' ? 'Consultorio Soma, San Pablo de las Salinas, Tultitlán' : 'Videollamada',
        start: { dateTime: rfc3339(c.inicio), timeZone: AGENDA.zona },
        end: { dateTime: rfc3339(c.inicio + DURACION), timeZone: AGENDA.zona },
        colorId: c.lugar === 'consultorio' ? '9' : '2',
      }),
    })
    if (!r.ok) {
      console.error('calendario crear', r.status, await r.text())
      return null
    }
    return ((await r.json()) as { id: string }).id
  } catch (e) {
    console.error('calendario crear', e)
    return null
  }
}

/** Borra el evento de una cita cancelada (si ya no existe, no pasa nada). */
export async function borrarEvento(env: EnvCalendario, id: string | null | undefined) {
  const conf = configuracion(env)
  if (!conf || !id) return
  try {
    const r = await fetch(`${API}/${conf.calendario}/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${await token(conf.cuenta)}` },
    })
    if (!r.ok && r.status !== 404 && r.status !== 410) console.error('calendario borrar', r.status, await r.text())
  } catch (e) {
    console.error('calendario borrar', e)
  }
}
