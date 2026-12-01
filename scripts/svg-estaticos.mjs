/**
 * Dibuja una vez las capas de estrellas (antes eran cientos de <circle> en el HTML de cada cielo) y las deja
 * como archivos en src/assets/brand/web/. Así el navegador maqueta e hidrata menos nodos y las imágenes
 * se guardan en caché entre páginas.
 * Uso: node scripts/svg-estaticos.mjs   (volver a correrlo si cambia src/lib/estrellas.ts)
 */
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const salida = new URL('../src/assets/brand/web/', import.meta.url)
try {
  const { estrellasSvg, GRUPOS } = await vite.ssrLoadModule('/src/lib/estrellas.ts')
  for (let g = -1; g < GRUPOS; g++) {
    const nombre = g < 0 ? 'estrellas-fijas.svg' : `estrellas-${g}.svg`
    const svg = estrellasSvg(g)
    writeFileSync(new URL(nombre, salida), svg)
    console.log(nombre, svg.length)
  }
} finally {
  await vite.close()
}
