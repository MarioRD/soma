/**
 * El servidor de citas en http://localhost:8787 con una base SQLite en memoria (sin Cloudflare ni WhatsApp).
 *   node servidor-citas/prueba/local.ts
 * y la web con VITE_AGENDA_API=http://localhost:8787
 */
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import servidor, { type Env } from '../src/index.ts'

const db = new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
const env: Env = {
  DB: {
    prepare(sql) {
      let v: never[] = []
      const s = {
        bind: (...x: unknown[]) => ((v = x as never[]), s),
        run: async () => db.prepare(sql).run(...v),
        all: async <T,>() => ({ results: db.prepare(sql).all(...v) as T[] }),
        first: async <T,>() => (db.prepare(sql).get(...v) ?? null) as T | null,
      }
      return s
    },
  },
  ORIGENES: 'http://localhost:4792,http://localhost:5173',
  MAPS_URL: 'https://maps.app.goo.gl/8WtT53pfwD4DcDp79',
  ADMIN_CLAVE: 'local',
}

createServer(async (req, res) => {
  const cuerpo: Buffer[] = []
  for await (const c of req) cuerpo.push(c as Buffer)
  const r = await servidor.fetch(
    new Request(`http://localhost:8787${req.url}`, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: ['GET', 'HEAD'].includes(req.method!) ? undefined : Buffer.concat(cuerpo),
    }),
    env,
    { waitUntil: () => {} },
  )
  res.writeHead(r.status, Object.fromEntries(r.headers))
  res.end(Buffer.from(await r.arrayBuffer()))
}).listen(8787, () => console.log('citas en http://localhost:8787 (panel: lidia / local)'))
