import { useRef, type CSSProperties } from 'react'
import { useScrollEffect } from '@/hooks/useScrollEffect'

/* luciérnagas sobre las lomas: left %, bottom %, duración y retraso */
const LUCES = [
  [12, 34, 13, 0],
  [27, 52, 11, 3],
  [46, 28, 15, 6],
  [63, 46, 12, 1.5],
  [81, 38, 14, 4.5],
] as const

/*
 * Parallax de las lomas, como las capas del hero: la de más lejos se queda más atrás mientras la página sube.
 * Solo transform; lejos de la pantalla no se mide nada (useScrollEffect).
 */
function parallax(el: HTMLElement, r: DOMRect) {
  const subida = Math.max(0, -r.top)
  el.querySelectorAll<HTMLElement>('[data-k]').forEach((capa) => {
    capa.style.transform = `translate3d(0, ${(subida * Number(capa.dataset.k)).toFixed(1)}px, 0)`
  })
}

/**
 * El horizonte de las páginas interiores: tres lomas en silueta con la luz de su página (--tinte) detrás,
 * neblina y luciérnagas. Es la misma noche del hero y del árbol, en pequeño; se funde con el cielo de abajo.
 */
export function Horizonte({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollEffect(ref, parallax)
  return (
    <div ref={ref} aria-hidden="true" data-anima className={`horizonte pointer-events-none ${className}`}>
      <div className="horizonte-luz absolute inset-0" data-k="0.45" />
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" className="absolute inset-0 size-full" data-k="0.3">
        <path className="loma-lejos" d="M0 230C160 190 300 175 460 200S760 245 940 205 1240 160 1440 195V360H0Z" />
      </svg>
      <div className="niebla" style={{ '--d': '70s' } as CSSProperties} />
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" className="absolute inset-0 size-full" data-k="0.16">
        <path className="loma-media" d="M0 270C180 240 340 250 520 262S860 300 1040 268 1300 236 1440 258V360H0Z" />
      </svg>
      <svg viewBox="0 0 1440 360" preserveAspectRatio="none" className="absolute inset-0 size-full" data-k="0.06">
        <path className="loma-cerca" d="M0 312C200 292 420 300 640 310S1000 330 1200 306 1380 296 1440 300V360H0Z" />
      </svg>
      {LUCES.map(([x, y, d, delay]) => (
        <span
          key={x}
          className="luciernaga"
          style={
            {
              left: `${x}%`,
              bottom: `${y}%`,
              '--d': `${d}s`,
              '--delay': `${delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
