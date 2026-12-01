import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // En GitHub Pages el sitio vive en /<repo>/ (lo define el workflow); en local y en el dominio final, '/'
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    // el prerender lo usa para precargar el JS de cada página (scripts/prerender.mjs) y luego lo borra
    manifest: true,
    // los SVG nunca como data: URI. Van en variables CSS (--img de las estrellas) y Chrome vuelve a procesar
    // la URL completa en cada recálculo de estilos; con el titileo eso era en cada cuadro
    assetsInlineLimit: (archivo) => (archivo.endsWith('.svg') ? false : undefined),
  },
})
