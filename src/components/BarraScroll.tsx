import { useEffect, useRef } from 'react'
import { getLenis } from '@/lib/lenis'

/**
 * Barra de scroll de vidrio: flota sobre la página (la nativa ocupa su propio carril y no puede ser
 * traslúcida). Solo con mouse (pointer: fine); en celular queda la nativa, que ya flota.
 * Sin JS se ve la nativa con los colores de index.css. Es decorativa (aria-hidden): teclado y lectores de
 * pantalla siguen usando el scroll normal de la página.
 */
export function BarraScroll() {
  const carril = useRef<HTMLDivElement>(null)
  const pulgar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const c = carril.current
    const p = pulgar.current
    if (!c || !p || !matchMedia('(pointer: fine)').matches) return
    const html = document.documentElement
    html.setAttribute('data-barra', '')

    let alto = 0 // del pulgar
    let recorrido = 0 // lo que puede moverse el pulgar
    let maximo = 0 // scroll máximo de la página
    const medir = () => {
      const vh = innerHeight
      maximo = Math.max(1, html.scrollHeight - vh)
      const largo = c.clientHeight
      alto = Math.max(44, (largo * vh) / html.scrollHeight)
      recorrido = largo - alto
      p.style.height = `${alto}px`
      c.toggleAttribute('hidden', html.scrollHeight <= vh + 1)
      mover()
    }
    let raf = 0
    // la posición se lee en el evento de scroll (con los estilos al día); leerla dentro del cuadro, después de
    // que otras animaciones escribieran estilos, obligaba al navegador a recalcularlos a media tarea
    let y = scrollY
    const mover = () => {
      raf = 0
      p.style.transform = `translate3d(0,${((y / maximo) * recorrido).toFixed(1)}px,0)`
    }
    const onScroll = () => {
      y = scrollY
      if (!raf) raf = requestAnimationFrame(mover)
    }
    const ir = (y: number, suave: boolean) => {
      const lenis = getLenis()
      if (lenis) lenis.scrollTo(y, { immediate: !suave, force: true })
      else scrollTo({ top: y, behavior: suave ? 'smooth' : 'instant' })
    }

    // arrastrar el pulgar
    let desde = -1
    let inicio = 0
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      if (e.target === p) {
        desde = e.clientY
        inicio = scrollY
        p.setPointerCapture(e.pointerId)
        c.setAttribute('data-arrastre', '')
      } else {
        // clic en el carril: salta a ese punto
        const r = c.getBoundingClientRect()
        ir(((e.clientY - r.top - alto / 2) / recorrido) * maximo, true)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (desde < 0) return
      ir(inicio + ((e.clientY - desde) / recorrido) * maximo, false)
    }
    const onUp = () => {
      desde = -1
      c.removeAttribute('data-arrastre')
    }

    const ro = new ResizeObserver(medir)
    ro.observe(document.body)
    addEventListener('resize', medir)
    addEventListener('scroll', onScroll, { passive: true })
    c.addEventListener('pointerdown', onDown)
    p.addEventListener('pointermove', onMove)
    p.addEventListener('pointerup', onUp)
    p.addEventListener('pointercancel', onUp)
    medir()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('resize', medir)
      removeEventListener('scroll', onScroll)
      c.removeEventListener('pointerdown', onDown)
      p.removeEventListener('pointermove', onMove)
      p.removeEventListener('pointerup', onUp)
      p.removeEventListener('pointercancel', onUp)
      html.removeAttribute('data-barra')
    }
  }, [])

  return (
    <div ref={carril} aria-hidden="true" className="barra-scroll">
      <div ref={pulgar} className="barra-pulgar" />
    </div>
  )
}
