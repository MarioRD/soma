/**
 * Prueba local del servidor de citas sin Cloudflare: D1 imitado con node:sqlite, WhatsApp interceptado.
 *   node servidor-citas/prueba/prueba.ts
 */
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import servidor, { type Env } from '../src/index.ts'
import { agenda } from '../../src/lib/agenda.ts'

const db = new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
const d1: Env['DB'] = {
  prepare(sql) {
    let vals: unknown[] = []
    const s = {
      bind: (...v: unknown[]) => ((vals = v), s),
      run: async () => db.prepare(sql).run(...(vals as never[])),
      all: async <T,>() => ({ results: db.prepare(sql).all(...(vals as never[])) as T[] }),
      first: async <T,>() => (db.prepare(sql).get(...(vals as never[])) ?? null) as T | null,
    }
    return s
  },
}
const enviados: { a: string; plantilla: string; valores: string[] }[] = []
globalThis.fetch = (async (_u: string, init: RequestInit) => {
  const b = JSON.parse(String(init.body))
  enviados.push({ a: b.to, plantilla: b.template.name, valores: b.template.components[0].parameters.map((p: { text: string }) => p.text) })
  return new Response('{}')
}) as typeof fetch

const env: Env = {
  DB: d1,
  ORIGENES: 'https://mariord.github.io',
  MAPS_URL: 'https://maps.app.goo.gl/x',
  ADMIN_CLAVE: 'secreta',
  WA_TOKEN: 't',
  WA_NUMERO_ID: '1',
  LIDIA_TEL: '5500000000',
}
const esperas: Promise<unknown>[] = []
const ctx = { waitUntil: (p: Promise<unknown>) => esperas.push(p) }
const O = { origin: 'https://mariord.github.io' }
const llamar = (ruta: string, init: RequestInit = {}) => servidor.fetch(new Request(`https://citas.test${ruta}`, init), env, ctx)
const agendar = (cuerpo: object, h: Record<string, string> = O) =>
  llamar('/citas', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(cuerpo) })

const libre = agenda(Date.now(), 'linea')[2].horas[3].t
const otra = agenda(Date.now(), 'linea')[3].horas[0].t

let r = await llamar('/ocupadas', { headers: O })
assert.deepEqual(await r.json(), { ocupadas: [] })
assert.equal(r.headers.get('access-control-allow-origin'), O.origin)

r = await agendar({ inicio: libre, lugar: 'linea', nombre: 'Ana  López', telefono: '55 1234 5678' })
assert.equal(r.status, 201, 'agenda')
await Promise.all(esperas)
assert.deepEqual(enviados.map((e) => e.plantilla), ['cita_bienvenida', 'cita_nueva'])
assert.equal(enviados[0].a, '525512345678')
console.log('bienvenida →', enviados[0].valores.join(' | '))

r = await agendar({ inicio: libre, lugar: 'consultorio', nombre: 'Beto', telefono: '5511112222' })
assert.equal(r.status, 409, 'misma hora, otra persona')
r = await agendar({ inicio: libre + 1800_000, lugar: 'linea', nombre: 'Beto', telefono: '5511112222' })
assert.equal(r.status, 400, 'hora fuera del horario')
r = await agendar({ inicio: Date.now() + 10 * 60_000, lugar: 'linea', nombre: 'Beto', telefono: '5511112222' })
assert.equal(r.status, 400, 'sin anticipación')
r = await agendar({ inicio: otra, lugar: 'linea', nombre: 'B', telefono: '5511112222' })
assert.equal(r.status, 400, 'nombre corto')
r = await agendar({ inicio: otra, lugar: 'linea', nombre: 'Beto', telefono: '5511112222' }, {})
assert.equal(r.status, 403, 'sin origen permitido')

// dos personas al mismo tiempo: solo una se queda la hora
const [a, b] = await Promise.all([
  agendar({ inicio: otra, lugar: 'linea', nombre: 'Carla', telefono: '5533334444' }),
  agendar({ inicio: otra, lugar: 'consultorio', nombre: 'Dani', telefono: '5555556666' }),
])
assert.deepEqual([a.status, b.status].sort(), [201, 409], 'carrera')

r = await llamar('/ocupadas', { headers: O })
assert.deepEqual(((await r.json()) as { ocupadas: number[] }).ocupadas.sort(), [libre, otra].sort())

// la web marca esas horas como tomadas
const dias = agenda(Date.now(), 'linea', new Set([libre, otra]))
assert.equal(dias[2].horas[3].libre, false)

// panel
r = await llamar('/panel')
assert.equal(r.status, 401)
const auth = { authorization: 'Basic ' + btoa('lidia:secreta') }
r = await llamar('/panel', { headers: auth })
const html = await r.text()
assert.ok(html.includes('Ana López') && html.includes('Carla') !== html.includes('Dani'), 'panel lista citas')
r = await llamar('/panel/cancelar', { method: 'POST', headers: { ...auth, origin: 'https://otro.sitio' }, body: new URLSearchParams({ id: '1' }) })
assert.equal(r.status, 403, 'panel sin origen propio')
r = await llamar('/panel/cancelar', { method: 'POST', headers: { ...auth, origin: 'https://citas.test' }, body: new URLSearchParams({ id: '1' }) })
assert.equal(r.status, 303)
r = await llamar('/ocupadas', { headers: O })
assert.deepEqual(((await r.json()) as { ocupadas: number[] }).ocupadas, [otra], 'cancelada se libera')
const manana = new Date(agenda(Date.now(), 'linea')[4].fecha).toISOString().slice(0, 10)
r = await llamar('/panel/bloquear', { method: 'POST', headers: { ...auth, origin: 'https://citas.test' }, body: new URLSearchParams({ fecha: manana, hora: 'todo' }) })
assert.equal(r.status, 303)
assert.equal(agenda(Date.now(), 'linea', new Set(((await (await llamar('/ocupadas')).json()) as { ocupadas: number[] }).ocupadas))[4].libre, false, 'día bloqueado')

// recordatorio: una cita que empieza en 20 minutos
db.prepare("INSERT INTO citas (inicio, lugar, nombre, telefono, creada) VALUES (?, 'linea', 'Eva Ruiz', '5577778888', 0)").run(Date.now() + 20 * 60_000)
enviados.length = 0
await servidor.scheduled({}, env, ctx)
await Promise.all(esperas)
assert.equal(enviados.length, 1)
console.log('recordatorio →', enviados[0].plantilla, enviados[0].valores.join(' | '))
enviados.length = 0
await servidor.scheduled({}, env, ctx)
await Promise.all(esperas)
assert.equal(enviados.length, 0, 'un solo recordatorio')

console.log('todo bien')
