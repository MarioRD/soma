/**
 * Campo de estrellas (determinista). Se dibuja en cinco SVG estáticos (scripts/svg-estaticos.mjs):
 * uno con las estrellas fijas y cuatro con las que titilan, cada uno a su ritmo.
 * Así el cielo no agrega cientos de nodos al HTML: son cinco capas con imagen de fondo.
 */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export const GRUPOS = 4 // capas que titilan

const STARS = (() => {
  const r = rng(7)
  return Array.from({ length: 180 }, (_, i) => ({
    x: r() * 160,
    y: Math.pow(r(), 1.6) * 100, // más densas arriba
    s: r() < 0.08 ? 1.6 : 0.4 + r() * 0.8,
    g: i % 3 === 0 ? i % GRUPOS : -1, // -1 = fija
  }))
})()

const n2 = (n: number) => Number(n.toFixed(2)).toString()

/** SVG de un grupo (-1 = fijas, 0…3 = las que titilan). Blanco estelar (#f4f6ff). */
export function estrellasSvg(g: number) {
  const lista = STARS.filter((st) => st.g === g)
  const puntos = lista
    .map((st) => `<circle cx="${n2(st.x)}" cy="${n2(st.y)}" r="${n2(st.s * 0.09)}"${g < 0 ? ` opacity="${n2(0.35 + st.s * 0.3)}"` : ''}/>`)
    .join('')
  // las estrellas grandes tienen cruz de luz
  const cruces = lista
    .filter((st) => st.s > 1.5)
    .map((st) => `M${n2(st.x - 0.9)} ${n2(st.y)}h1.8M${n2(st.x)} ${n2(st.y - 0.9)}v1.8`)
    .join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" fill="#f4f6ff">' +
    puntos +
    (cruces ? `<path d="${cruces}" stroke="#f4f6ff" stroke-width=".06" stroke-linecap="round"/>` : '') +
    '</svg>'
  )
}
