import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Stars } from './Stars'

const Aurora = lazy(() => import('./Aurora'))

/**
 * Cielo de noche fijo para todo lo que sigue al buscador: se ve en el final del recorrido (el ∞ completo),
 * detrás de Lidia, el consultorio, las preguntas y el árbol, sin cortes entre secciones. Las escenas del
 * recorrido con fondo propio lo tapan. Es una capa sticky de una pantalla (no position: fixed), así que
 * funciona dentro de content-visibility. overflow: clip (no crea scroll, el sticky sigue) evita que se asome
 * debajo del grupo, en la sección de agendar.
 * La aurora WebGL (en violetas) se prepara en un momento libre al acercarse y solo se anima cuando el cielo se
 * ve: en el ∞ final o de Lidia en adelante (marcado con data-cielo-visible). Antes, y sin WebGL, queda la de CSS.
 */
export function CieloNoche({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [activa, setActiva] = useState(false)
  const [montada, setMontada] = useState(false)
  const [listo, setListo] = useState(false) // sin JS el cielo siempre se ve

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fin = el.querySelector('[data-tramo="final"]')
    const resto = el.querySelector('[data-cielo-visible]')
    let finVisible = false
    let restoVisible = false
    const calcular = () => {
      setActiva((finVisible && !fin?.hasAttribute('data-oculta')) || restoVisible)
      setListo(true)
    }
    // la aurora se prepara (contexto WebGL, shader, primer dibujo) en un momento libre en cuanto el grupo se
    // acerca, no al llegar al ∞ final: ahí, a media animación, costaba unos 200 ms de golpe
    let espera = 0
    const cerca = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        cerca.disconnect()
        const ric = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300))
        espera = ric(() => setMontada(true), { timeout: 4000 })
      },
      { rootMargin: '50% 0px' },
    )
    cerca.observe(el)
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.target === fin) finVisible = e.isIntersecting
        else restoVisible = e.isIntersecting
      }
      calcular()
    })
    if (fin) io.observe(fin)
    if (resto) io.observe(resto)
    // con el recorrido vivo, la escena final está siempre "en pantalla" (escenario fijo): manda data-oculta
    const mo = new MutationObserver(calcular)
    if (fin) mo.observe(fin, { attributes: true, attributeFilter: ['data-oculta'] })
    return () => {
      io.disconnect()
      mo.disconnect()
      cerca.disconnect()
      ;(window.cancelIdleCallback ?? clearTimeout)(espera)
    }
  }, [])

  return (
    <div ref={ref} className="relative isolate overflow-clip">
      {/* data-tapado: mientras las escenas opacas del recorrido lo cubren no se dibuja (estrellas, aurora y su
          desenfoque se recalculaban en cada cuadro del vuelo sin que se vieran). mb-[-100lvh]: no ocupa alto */}
      <div
        aria-hidden="true"
        data-anima
        data-tapado={listo && !activa ? '' : undefined}
        className="cielo-noche sticky top-0 -z-10 mb-[-100lvh] h-lvh overflow-hidden"
      >
        <Stars />
        <div className="aurora-violeta absolute inset-x-0 top-0 h-[60%]" />
        {montada && (
          <Suspense fallback={null}>
            <Aurora tono="morada" pausada={!activa} className="absolute inset-x-0 top-0 h-[75%] w-full opacity-75" />
          </Suspense>
        )}
      </div>
      {children}
    </div>
  )
}
