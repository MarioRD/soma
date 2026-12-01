import { useEffect, useState } from 'react'

const GESTOS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const

/**
 * Para efectos pesados que no son el contenido (la aurora WebGL): se encienden con el primer gesto de la
 * persona (mover el cursor, tocar, hacer scroll, una tecla) o, si no hay ninguno, después de `espera` ms
 * cuando el navegador esté libre. Así no compiten con la carga ni con la hidratación.
 */
export function useDespierta(espera = 6000) {
  const [despierta, setDespierta] = useState(false)
  useEffect(() => {
    let idle = 0
    const encender = () => setDespierta(true)
    // tras el gesto, se espera a un momento libre: encender WebGL a media animación la entrecortaría
    const ya = () => {
      quitar()
      idle = window.requestIdleCallback ? window.requestIdleCallback(encender, { timeout: 1500 }) : (setTimeout(encender, 300) as unknown as number)
    }
    const quitar = () => {
      clearTimeout(t)
      GESTOS.forEach((g) => removeEventListener(g, ya))
    }
    const t = setTimeout(ya, espera)
    GESTOS.forEach((g) => addEventListener(g, ya, { passive: true, once: true }))
    return () => {
      quitar()
      window.cancelIdleCallback?.(idle)
    }
  }, [espera])
  return despierta
}
