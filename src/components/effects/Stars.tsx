import type { CSSProperties } from 'react'
import e0 from '@/assets/brand/web/estrellas-0.svg'
import e1 from '@/assets/brand/web/estrellas-1.svg'
import e2 from '@/assets/brand/web/estrellas-2.svg'
import e3 from '@/assets/brand/web/estrellas-3.svg'
import fijas from '@/assets/brand/web/estrellas-fijas.svg'

/* las fijas y cuatro grupos que titilan, cada uno a su ritmo (SVG de scripts/svg-estaticos.mjs) */
const CAPAS = [
  { img: fijas },
  { img: e0, d: '4.2s', delay: '0s' },
  { img: e1, d: '5.6s', delay: '-1.8s' },
  { img: e2, d: '3.6s', delay: '-0.9s' },
  { img: e3, d: '6.4s', delay: '-3.1s' },
]

/**
 * Campo de estrellas: cinco capas con el SVG de fondo (cubren la pantalla: Chrome no las cuenta para el LCP).
 * La animación va sobre cada capa completa (opacidad en el compositor): el cielo no se repinta en cada cuadro.
 */
export function Stars() {
  return (
    <>
      {CAPAS.map((c, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={i ? 'estrellas twinkle will-change-[opacity]' : 'estrellas'}
          style={{ '--img': `url("${c.img}")`, '--d': c.d, '--delay': c.delay } as CSSProperties}
        />
      ))}
    </>
  )
}
