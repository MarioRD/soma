/**
 * Color de cada página interior, tomado de su escena en el recorrido del ∞ de la portada: así una página de
 * servicio se reconoce como la misma noche, con su propia luz. Lo usan el resplandor del horizonte y los
 * destellos de las tarjetas (--tinte).
 */
const TINTES: Record<string, string> = {
  'terapia-infantil': 'var(--color-kid-500)',
  'terapia-adolescentes': 'var(--color-teen-500)',
  'terapia-individual': 'var(--color-bruma-500)',
  'terapia-de-pareja': 'var(--color-luciernaga)',
  'terapia-familiar': 'var(--color-calm-500)',
  'hipnosis-ericksoniana': 'var(--color-aurora-400)',
  'constelaciones-familiares': 'var(--color-calm-500)',
  'terapia-en-linea': 'var(--color-glacier-500)',
  'psicologa-en-tultitlan': 'var(--color-candle-500)',
  'empresas-nom-035': 'var(--color-glacier-500)',
  'mtra-lidia-dorantes': 'var(--color-candle-500)',
  agendar: 'var(--color-candle-500)',
}

export const tinte = (slug: string) => TINTES[slug.replace(/\//g, '')] ?? 'var(--color-moon-500)'
