/**
 * Servidor de citas de Soma (Cloudflare Worker + D1).
 *
 *   GET  /ocupadas      horas ya apartadas (solo instantes, sin datos de nadie)
 *   POST /citas         aparta una hora { inicio, lugar, nombre, telefono } → 201 | 400 | 409 | 429
 *   GET  /panel         página de la Mtra. Lidia para ver, cancelar y bloquear horas (usuario "lidia" + ADMIN_CLAVE)
 *   cron cada 5 min     recordatorio "Tu cita es en x tiempo" (unos 30 min antes) y limpieza de citas de hace más de 30 días
 *
 * Cada cita nueva también se apunta en el Google Calendar de la Mtra. Lidia (calendario.ts) y se borra de ahí
 * si la Mtra. Lidia la cancela desde el panel.
 *
 * Las reglas de horario son las mismas de la web (src/lib/agenda.ts).
 */
import {
  AGENDA,
  digitos,
  esLugar,
  fechaLarga,
  hora,
  horaValida,
  LUGARES,
  resumenCita,
  ventanaAgenda,
  type Lugar,
} from '../../src/lib/agenda.ts'
import { borrarEvento, crearEvento, type EnvCalendario } from './calendario.ts'

/* lo mínimo de D1 que usamos (así no depende de @cloudflare/workers-types) */
interface Sentencia {
  bind(...v: unknown[]): Sentencia
  run(): Promise<unknown>
  all<T>(): Promise<{ results: T[] }>
  first<T>(): Promise<T | null>
}
export interface Env extends EnvCalendario {
  DB: { prepare(sql: string): Sentencia }
  ORIGENES: string
  MAPS_URL: string
  ADMIN_CLAVE: string
  WA_TOKEN?: string
  WA_NUMERO_ID?: string
  LIDIA_TEL?: string
}
interface Contexto {
  waitUntil(p: Promise<unknown>): void
}
type Cita = {
  id: number
  inicio: number
  lugar: Lugar
  nombre: string
  telefono: string
  bloqueo: number
  recordada: number
  gcal: string | null
}

const MIN = 60_000
/** Cuánto antes de la sesión sale el recordatorio (el cron corre cada 5 min, así llega entre 25 y 30 min antes). */
const RECORDATORIO = 30 * MIN
const DIA = 24 * 60 * MIN
const DIRECCION = 'Calle Gruta, Unidad Morelos 3ra Sección, San Pablo de las Salinas, Tultitlán'

const json = (datos: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  })

function cors(req: Request, env: Env): Record<string, string> {
  const origen = req.headers.get('origin') ?? ''
  const permitidos = env.ORIGENES.split(',').map((o) => o.trim())
  return permitidos.includes(origen)
    ? { 'access-control-allow-origin': origen, 'access-control-allow-headers': 'content-type', vary: 'origin' }
    : {}
}

async function huella(texto: string, sal: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sal}:${texto}`))
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/* ───────────── WhatsApp (Cloud API de Meta, plantillas aprobadas) ───────────── */

async function whatsapp(env: Env, tel: string, plantilla: string, valores: string[]) {
  if (!env.WA_TOKEN || !env.WA_NUMERO_ID || !tel) return false
  const r = await fetch(`https://graph.facebook.com/v21.0/${env.WA_NUMERO_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WA_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: `52${tel}`,
      type: 'template',
      template: {
        name: plantilla,
        language: { code: 'es_MX' },
        components: [
          // Meta no acepta saltos de línea dentro de los valores
          { type: 'body', parameters: valores.map((text) => ({ type: 'text', text: text.replace(/\s+/g, ' ') })) },
        ],
      },
    }),
  })
  if (!r.ok) console.error('whatsapp', plantilla, r.status, await r.text())
  return r.ok
}

const primerNombre = (n: string) => n.trim().split(/\s+/)[0]

function bienvenida(env: Env, c: Pick<Cita, 'inicio' | 'lugar' | 'nombre' | 'telefono'>) {
  const comoLlegar =
    c.lugar === 'consultorio'
      ? `Te esperamos en ${DIRECCION}. Así llegas ${env.MAPS_URL}`
      : 'Antes de tu sesión te enviaremos el enlace de la videollamada.'
  return Promise.all([
    whatsapp(env, c.telefono, 'cita_bienvenida', [primerNombre(c.nombre), resumenCita(c.inicio, c.lugar), comoLlegar]),
    env.LIDIA_TEL
      ? whatsapp(env, digitos(env.LIDIA_TEL), 'cita_nueva', [c.nombre, c.telefono, resumenCita(c.inicio, c.lugar)])
      : null,
  ])
}

/* ───────────── API pública ───────────── */

async function ocupadas(env: Env) {
  const { desde, hasta } = ventanaAgenda(Date.now())
  const { results } = await env.DB.prepare('SELECT inicio FROM citas WHERE inicio >= ? AND inicio < ?')
    .bind(desde - DIA, hasta)
    .all<{ inicio: number }>()
  return results.map((r) => r.inicio)
}

async function agendar(req: Request, env: Env, ctx: Contexto, cabeceras: Record<string, string>) {
  if (Number(req.headers.get('content-length') ?? 0) > 2000) return json({ error: 'grande' }, 413, cabeceras)
  let datos: Record<string, unknown>
  try {
    datos = await req.json()
  } catch {
    return json({ error: 'formato' }, 400, cabeceras)
  }
  const inicio = Number(datos.inicio)
  const lugar = datos.lugar
  const nombre = String(datos.nombre ?? '')
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  const telefono = digitos(String(datos.telefono ?? ''))
  const ahora = Date.now()

  if (!esLugar(lugar) || nombre.length < 2 || nombre.length > 80 || telefono.length !== 10)
    return json({ error: 'datos' }, 400, cabeceras)
  if (!Number.isFinite(inicio) || !horaValida(ahora, lugar, inicio)) return json({ error: 'hora' }, 400, cabeceras)

  // frenos contra abusos: dos citas futuras por celular y tres intentos al día por conexión
  const ip = await huella(req.headers.get('cf-connecting-ip') ?? '', env.ADMIN_CLAVE)
  const porTel = await env.DB.prepare('SELECT COUNT(*) AS n FROM citas WHERE telefono = ? AND inicio > ?')
    .bind(telefono, ahora)
    .first<{ n: number }>()
  const porIp = await env.DB.prepare('SELECT COUNT(*) AS n FROM citas WHERE ip = ? AND creada > ?')
    .bind(ip, ahora - DIA)
    .first<{ n: number }>()
  if ((porTel?.n ?? 0) >= 2 || (porIp?.n ?? 0) >= 3) return json({ error: 'limite' }, 429, cabeceras)

  try {
    await env.DB.prepare('INSERT INTO citas (inicio, lugar, nombre, telefono, creada, ip) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(inicio, lugar, nombre, telefono, ahora, ip)
      .run()
  } catch (e) {
    if (String(e).includes('UNIQUE')) return json({ error: 'ocupada' }, 409, cabeceras)
    throw e
  }
  const cita = { inicio, lugar, nombre, telefono }
  ctx.waitUntil(
    Promise.all([
      bienvenida(env, cita),
      crearEvento(env, cita).then((id) =>
        id ? env.DB.prepare('UPDATE citas SET gcal = ? WHERE inicio = ? AND bloqueo = 0').bind(id, inicio).run() : null,
      ),
    ]),
  )
  return json({ ok: true }, 201, cabeceras)
}

/* ───────────── Recordatorios ───────────── */

async function recordar(env: Env, ahora = Date.now()) {
  // las que empiezan en los próximos 30 minutos y aún no tienen recordatorio (el cron corre cada 5)
  const { results } = await env.DB.prepare(
    'SELECT * FROM citas WHERE bloqueo = 0 AND recordada = 0 AND inicio > ? AND inicio <= ?',
  )
    .bind(ahora, ahora + RECORDATORIO)
    .all<Cita>()
  for (const c of results) {
    const faltan = Math.max(5, Math.round((c.inicio - ahora) / (5 * MIN)) * 5)
    await whatsapp(env, c.telefono, 'cita_recordatorio', [primerNombre(c.nombre), `${faltan} minutos`, hora(c.inicio)])
    await env.DB.prepare('UPDATE citas SET recordada = 1 WHERE id = ?').bind(c.id).run()
  }
  // sin datos personales guardados más de lo necesario
  await env.DB.prepare('DELETE FROM citas WHERE inicio < ?')
    .bind(ahora - 30 * DIA)
    .run()
  return results.length
}

/* ───────────── Panel de la Mtra. Lidia ───────────── */

function autorizado(req: Request, env: Env) {
  const [tipo, valor] = (req.headers.get('authorization') ?? '').split(' ')
  if (tipo !== 'Basic' || !valor || !env.ADMIN_CLAVE) return false
  const [usuario, ...resto] = atob(valor).split(':')
  const clave = resto.join(':')
  // comparación de largo fijo
  const a = new TextEncoder().encode(`${usuario}:${clave}`)
  const b = new TextEncoder().encode(`lidia:${env.ADMIN_CLAVE}`)
  let dif = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++) dif |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return dif === 0
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

async function panel(req: Request, env: Env, url: URL) {
  if (!autorizado(req, env))
    return new Response('Necesitas la clave del panel', {
      status: 401,
      headers: { 'www-authenticate': 'Basic realm="Soma", charset="UTF-8"' },
    })

  if (req.method === 'POST') {
    // solo desde el propio panel (el navegador manda la clave solo, así otro sitio no puede usarla)
    if (req.headers.get('origin') !== url.origin) return new Response('Origen no permitido', { status: 403 })
    const f = await req.formData()
    if (url.pathname === '/panel/cancelar') {
      const id = Number(f.get('id'))
      const c = await env.DB.prepare('SELECT gcal FROM citas WHERE id = ?').bind(id).first<{ gcal: string | null }>()
      await env.DB.prepare('DELETE FROM citas WHERE id = ?').bind(id).run()
      await borrarEvento(env, c?.gcal)
    } else if (url.pathname === '/panel/bloquear') {
      const [y, m, d] = String(f.get('fecha')).split('-').map(Number)
      const h = String(f.get('hora'))
      const horas = h === 'todo' ? range(AGENDA.primera, AGENDA.ultima) : [Number(h)]
      for (const x of horas) {
        if (!y || !m || !d || !(x >= AGENDA.primera && x <= AGENDA.ultima)) continue
        const inicio = Date.UTC(y, m - 1, d, x - AGENDA.desfaseUtc)
        await env.DB.prepare(
          "INSERT OR IGNORE INTO citas (inicio, lugar, nombre, telefono, creada, bloqueo) VALUES (?, 'consultorio', 'Hora bloqueada', '', ?, 1)",
        )
          .bind(inicio, Date.now())
          .run()
      }
    }
    return Response.redirect(`${url.origin}/panel`, 303)
  }

  const { results } = await env.DB.prepare('SELECT * FROM citas WHERE inicio >= ? ORDER BY inicio')
    .bind(Date.now() - 2 * 60 * MIN)
    .all<Cita>()
  let dia = ''
  const filas = results
    .map((c) => {
      const f = fechaLarga(c.inicio)
      const titulo = f !== dia ? `<h2>${esc(f)}</h2>` : ''
      dia = f
      const datos = c.bloqueo
        ? '<span class="tenue">Hora bloqueada</span>'
        : `<strong>${esc(c.nombre)}</strong><span class="tenue">${LUGARES[c.lugar].nombre}</span>
           <span class="acciones"><a href="tel:+52${c.telefono}">Llamar</a><a href="https://wa.me/52${c.telefono}">Mensaje</a></span>`
      return `${titulo}<article><time>${hora(c.inicio)}</time><div>${datos}</div>
        <form method="post" action="/panel/cancelar" onsubmit="return confirm('¿${c.bloqueo ? 'Liberar esta hora' : 'Cancelar esta cita'}?')">
        <input type="hidden" name="id" value="${c.id}"><button>${c.bloqueo ? 'Liberar' : 'Cancelar'}</button></form></article>`
    })
    .join('')

  const opcionesHora = range(AGENDA.primera, AGENDA.ultima)
    .map((h) => `<option value="${h}">${hora(Date.UTC(2026, 0, 1, h - AGENDA.desfaseUtc))}</option>`)
    .join('')

  return new Response(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Citas · Soma</title><style>
body{margin:0;font:16px/1.45 system-ui,sans-serif;background:#0b1026;color:#eef0ff;padding:1.25rem;max-width:40rem;margin-inline:auto}
h1{font-weight:500;font-size:1.6rem;margin:.5rem 0 1rem}h2{font-size:1rem;color:#aeb6d8;font-weight:600;margin:1.6rem 0 .5rem}
h2::first-letter{text-transform:uppercase}
article{display:grid;grid-template-columns:4.5rem 1fr auto;gap:.75rem;align-items:center;padding:.85rem 1rem;border-radius:1rem;background:#ffffff0d;border:1px solid #ffffff1a;margin-bottom:.5rem}
time{font-weight:700;color:#ffe7c2}div{display:grid;gap:.15rem}.tenue{color:#aeb6d8;font-size:.92rem}
.acciones{display:flex;gap:.9rem;margin-top:.2rem}a{color:#ffe7c2}
button,select,input{font:inherit;border-radius:999px;border:1px solid #ffffff33;background:#ffffff12;color:inherit;padding:.5rem .9rem}
button{cursor:pointer}form.bloquear{display:flex;flex-wrap:wrap;gap:.5rem;padding:1rem;border-radius:1rem;background:#ffffff0a}
.vacio{color:#aeb6d8}</style></head><body>
<h1>Citas de Soma</h1>
<form class="bloquear" method="post" action="/panel/bloquear">
<input type="date" name="fecha" required aria-label="Día"><select name="hora" aria-label="Hora"><option value="todo">Todo el día</option>${opcionesHora}</select>
<button>Bloquear</button></form>
${filas || '<p class="vacio">No hay citas próximas.</p>'}
</body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  )
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/* ───────────── Entrada ───────────── */

export default {
  async fetch(req: Request, env: Env, ctx: Contexto) {
    const url = new URL(req.url)
    const cabeceras = cors(req, env)
    if (url.pathname.startsWith('/panel')) return panel(req, env, url)
    if (req.method === 'OPTIONS')
      return new Response(null, {
        status: 204,
        headers: { ...cabeceras, 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400' },
      })
    if (url.pathname === '/ocupadas' && req.method === 'GET') return json({ ocupadas: await ocupadas(env) }, 200, cabeceras)
    if (url.pathname === '/citas' && req.method === 'POST') {
      // solo desde la web de Soma
      if (!cabeceras['access-control-allow-origin']) return json({ error: 'origen' }, 403)
      return agendar(req, env, ctx, cabeceras)
    }
    return json({ error: 'no existe' }, 404, cabeceras)
  },
  async scheduled(_e: unknown, env: Env, ctx: Contexto) {
    ctx.waitUntil(recordar(env))
  },
}
