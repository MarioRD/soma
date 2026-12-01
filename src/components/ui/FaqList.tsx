import type { CSSProperties } from 'react'
import type { Faq } from '@/content/servicios'

/**
 * Preguntas con <details> nativo (sin JS), en las tarjetas de vidrio de la portada (.p3d-tarjeta): la respuesta
 * se despliega y el "+" gira. Oculta las que aún tienen TODO en la respuesta… salvo en desarrollo.
 */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  const visibles = faqs.filter((f) => import.meta.env.DEV || !f.a.startsWith('TODO'))
  if (!visibles.length) return null
  return (
    <div className="preguntas">
      {visibles.map((p, i) => (
        <details key={p.q} name="faq" className="p3d-tarjeta entra" style={{ '--i': Math.min(i, 4) } as CSSProperties}>
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-left font-serif leading-snug text-candle-50 [&::-webkit-details-marker]:hidden">
            {p.q}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="p3d-mas size-5 shrink-0 text-candle-200">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </svg>
          </summary>
          <p className="max-w-[62ch] px-6 pb-6 text-[1.05rem] leading-relaxed text-moon-100">{p.a}</p>
        </details>
      ))}
    </div>
  )
}
