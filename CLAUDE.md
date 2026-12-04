# Soma · landing page

Landing de Soma (psicología, psicoterapia con hipnosis ericksoniana, constelaciones familiares). Todo el contenido visible va en español.

## Stack
- Vite + React 19 + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`, tokens en `src/index.css` con `@theme`).
- Animación: CSS (incluidas animaciones ligadas al scroll, `animation-timeline: view()`, clase `entra`) y rAF propio; sin librerías de animación. Scroll suave: `lenis`.
- Fuentes self-hosted: Fraunces (títulos, `font-serif`) y Manrope (texto, `font-sans`).
- Alias `@/` → `src/`.

## Concepto visual
Anochecer y atardeceres relajantes, auroras boreales, estrellas, parallax, glassmorphism / liquid glass (utilidad `glass`).
Paleta: `night-*` (fondo), `moon-*` (índigo de la luna), `aurora-*` (verde-turquesa), `glacier-500`, `dusk-400` (cálido, poco uso), `starlight` (texto).
Marca en `src/assets/brand/web/` (WebP y SVG): `firma.webp` / `firma-sm.webp` (firma manuscrita), `lidia.webp` / `lidia-sm.webp` (foto recortada), `mascota.webp`, `familiar-barranco.svg` (`scripts/barranco.py`), `comunidad-arbol.svg` (árbol del logo trazado a resolución completa, `scripts/arbol-comunidad.py`), `comunidad-suelo.svg` (`scripts/suelo-comunidad.py`), `estrellas-*.svg` (`node scripts/svg-estaticos.mjs`, desde `src/lib/estrellas.ts`). Favicon: `public/favicon.ico` y `apple-touch-icon.png` (logo a color). El árbol vectorizado está en `src/lib/arbol-marca.ts`. Los originales PNG (logo, firma, póster) se quitaron del proyecto; siguen en el historial de git (antes del commit que los borró).

## Sitio multipágina
- Rutas en `src/lib/routes.ts`; contenido de cada página dedicada en `src/content/servicios.ts`; datos del negocio en `src/lib/content.ts`.
- `npm run build` prerenderiza cada ruta a `dist/<ruta>/index.html` con su `<head>` (`src/lib/seo.ts`: título, canonical, OG, JSON-LD) y genera `sitemap.xml`, `robots.txt`, `llms.txt` y `404.html` (`scripts/prerender.mjs`).
- Cada tipo de página es un archivo JS aparte (`src/pages/cargar.ts`; el prerender usa imports directos en `entry-server.tsx` y añade `modulepreload`). En la portada, cada bloque va en `<Suspense>` (`PorPartes`) para hidratarse por partes.
- Enlaces internos siempre con `to('/ruta/')` (`src/lib/url.ts`) por la base de GitHub Pages.
- Variables de build: `BASE_PATH`, `VITE_SITE_URL` (dominio), `VITE_GA_ID` (Analytics, con consentimiento).
- Contenido clínico: `revisado` solo con fecha real de revisión de la Mtra. Lidia.

## Estructura
- `src/components/effects/` auroras, estrellas, parallax, glass (canvas/WebGL aislados aquí).
- `src/components/sections/` secciones; `src/pages/` páginas. Las interiores abren con `Encabezado` y toman su color de `src/lib/tinte.ts`.
- `src/components/ui/` piezas pequeñas reutilizables.
- `src/hooks/`, `src/lib/`.
- `servidor-citas/` Cloudflare Worker + D1 de la agenda (comparte `src/lib/agenda.ts`). Pruebas: `node servidor-citas/prueba/prueba.ts`.

## Reglas
- Respetar `prefers-reduced-motion`: todo efecto debe tener versión estática.
- Efectos pesados (canvas/WebGL) con `React.lazy` y pausados fuera de viewport.
- HTML semántico, un solo `h1`, contraste AA, foco visible.
- Textos con tono de conversación de confianza: sin dos puntos ni punto y coma en el texto visible.
- Para agendar, el texto visible dice "Agenda tu cita" (botones y enlaces) y no menciona WhatsApp; el enlace sí abre WhatsApp (`whatsappUrl`).
- CSS: no escribir `-webkit-backdrop-filter` a mano (Lightning CSS lo añade; si se escribe, quita el estándar y Chrome no desenfoca). Alturas ligadas al scroll en `svh`/`lvh`, nunca `dvh`.
- Nunca líneas de acento en el borde izquierdo de contenedores, tarjetas, listas o citas (`border-l-*`, `border-left`). Para marcar elementos de una lista, la viñeta `punto-luz`.
- Sin datos inventados (teléfonos, testimonios, precios): usar marcadores `TODO` hasta tenerlos.
- Comandos: `npm run dev`, `npm run build`, `npm run lint`. En Git Bash, para probar el build con base: `MSYS_NO_PATHCONV=1 BASE_PATH=/soma/ npm run build` (si no, la ruta base se convierte a una ruta de Windows).

## Skills del proyecto (`.claude/skills/`)
Diseño: `hallmark`, `frontend-design`, `make-interfaces-feel-better`. Web moderna: `modern-web-guidance`. Motion: `motion-foundations/patterns/advanced`. React/Vite: `react-patterns`, `react-performance`, `vite-patterns`. A11y: `accessibility`, `frontend-a11y`. SEO: `seo`. Pruebas en navegador: `webapp-testing`.
