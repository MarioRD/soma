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
    const ya = () => {
      quitar()
      setDespierta(true)
    }
    const quitar = () => {
      clearTimeout(t)
      window.cancelIdleCallback?.(idle)
      GESTOS.forEach((g) => removeEventListener(g, ya))
    }
    const t = setTimeout(() => {
      idle = window.requestIdleCallback ? window.requestIdleCallback(ya, { timeout: 1000 }) : (setTimeout(ya, 0) as unknown as number)
    }, espera)
    GESTOS.forEach((g) => addEventListener(g, ya, { passive: true, once: true }))
    return quitar
  }, [espera])
  return despierta
}
