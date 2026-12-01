import Lenis from 'lenis'
import { useEffect } from 'react'
import { setLenis } from '@/lib/lenis'

/**
 * Efectos de ambiente de toda la página (solo cliente):
 * - La luz de los faroles (.lantern) sigue al cursor: escribe --lx / --ly.
 * - Scroll suave con Lenis con mouse o trackpad (desactivado con prefers-reduced-motion y en táctil).
 */
export function useAmbient() {
  useEffect(() => {
    let current: HTMLElement | null = null
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = (e.target as Element | null)?.closest<HTMLElement>('.lantern') ?? null
      if (current && current !== el) {
        current.style.removeProperty('--lx')
        current.style.removeProperty('--ly')
      }
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--lx', `${((e.clientX - r.left) / r.width) * 100}%`)
      el.style.setProperty('--ly', `${((e.clientY - r.top) / r.height) * 100}%`)
    }
    document.addEventListener('pointermove', onMove, { passive: true })

    // las animaciones que nunca terminan (estrellas, neblina, luciérnagas, destellos) se pausan cuando su
    // sección está fuera de pantalla: seguir corriendo ahí obligaba a recalcular estilos en cada cuadro
    const fuera = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.toggleAttribute('data-fuera-de-vista', !e.isIntersecting)),
      { rootMargin: '15% 0px' },
    )
    document.querySelectorAll('[data-anima]').forEach((el) => fuera.observe(el))

    let lenis: Lenis | null = null
    let raf = 0
    // solo con mouse o trackpad: en el celular el scroll nativo es el más fluido (Lenis no suaviza el dedo y
    // su bucle de cada cuadro solo gastaba batería)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({ anchors: { offset: -24 }, lerp: 0.1 })
      setLenis(lenis)
      const tick = (t: number) => {
        lenis?.raf(t)
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    return () => {
      document.removeEventListener('pointermove', onMove)
      fuera.disconnect()
      cancelAnimationFrame(raf)
      lenis?.destroy()
      setLenis(null)
    }
  }, [])
}
