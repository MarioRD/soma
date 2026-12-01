import type { CSSProperties } from 'react'
import { SITE } from '@/lib/content'

/* Iconos de 24 × 24: trazos (Instagram, YouTube) y rellenos (TikTok, Facebook) */
const ICONOS = {
  Instagram: (
    <>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" />
    </>
  ),
  TikTok: (
    <path
      fill="currentColor"
      d="M16.6 3h-3.2v12.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.1 6.1 0 1 0 5.2 6.1V9a7.6 7.6 0 0 0 4.4 1.4V7.2A4.4 4.4 0 0 1 16.6 3Z"
    />
  ),
  YouTube: (
    <>
      <rect x="2.4" y="5.4" width="19.2" height="13.2" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path fill="currentColor" d="M10.2 9.1v5.8l5-2.9z" />
    </>
  ),
  Facebook: (
    <path
      fill="currentColor"
      d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.6V21z"
    />
  ),
} as const

type Red = keyof typeof ICONOS

/* el color de la placa de atrás: degradados de la paleta (azules hacia verde aurora o morado) */
const REDES: { nombre: Red; href: string; de: string; a: string }[] = [
  { nombre: 'Instagram', href: SITE.social.instagram, de: 'var(--color-moon-500)', a: 'var(--color-teen-500)' },
  { nombre: 'TikTok', href: SITE.social.tiktok, de: 'var(--color-kid-300)', a: 'var(--color-teen-500)' },
  { nombre: 'YouTube', href: SITE.social.youtube, de: 'var(--color-moon-700)', a: 'var(--color-aurora-400)' },
  { nombre: 'Facebook', href: SITE.social.facebook, de: 'var(--color-glacier-500)', a: 'var(--color-aurora-500)' },
]

/**
 * Redes sociales como iconos de vidrio: una placa de color inclinada detrás y un vidrio esmerilado delante.
 * Las que aún no tienen enlace no son enlaces (TODO en content.ts).
 */
export function Redes({ className = '' }: { className?: string }) {
  return (
    <ul aria-label="Redes sociales" className={`flex flex-wrap gap-x-6 gap-y-9 sm:gap-x-9 sm:gap-y-10 ${className}`}>
      {REDES.map((r) => {
        const contenido = (
          <>
            <span aria-hidden="true" className="icono-red-placa" />
            <span aria-hidden="true" className="icono-red-vidrio">
              <svg viewBox="0 0 24 24" className="size-6 sm:size-7">
                {ICONOS[r.nombre]}
              </svg>
            </span>
            <span className="icono-red-nombre">
              {r.nombre}
              {!r.href && <span className="sr-only">, enlace pendiente</span>}
            </span>
          </>
        )
        const estilo = { '--de': r.de, '--a': r.a } as CSSProperties
        return (
          <li key={r.nombre}>
            {r.href ? (
              <a href={r.href} target="_blank" rel="noopener" className="icono-red" style={estilo}>
                {contenido}
              </a>
            ) : (
              <span className="icono-red" data-todo style={estilo} title={`${r.nombre}, enlace pendiente`}>
                {contenido}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
