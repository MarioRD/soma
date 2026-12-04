import type { Lugar } from './agenda'

/**
 * Conversación con el servidor de citas (servidor-citas/). Su dirección va en VITE_AGENDA_API al construir el
 * sitio. Sin ella, la agenda funciona sin bloquear horas y la cita se envía como mensaje (modo sin servidor).
 */
const API = (import.meta.env.VITE_AGENDA_API as string | undefined)?.replace(/\/$/, '')

export const hayServidor = !!API

/** Los instantes (ms) ya apartados en el alcance de la agenda. */
export async function ocupadas(): Promise<Set<number>> {
  if (!API) return new Set()
  const r = await fetch(`${API}/ocupadas`, { cache: 'no-store' })
  if (!r.ok) throw new Error(`ocupadas ${r.status}`)
  const { ocupadas } = (await r.json()) as { ocupadas: number[] }
  return new Set(ocupadas)
}

export type Resultado = 'ok' | 'ocupada' | 'invalida' | 'error'

export async function reservar(cita: { inicio: number; lugar: Lugar; nombre: string; telefono: string }) {
  try {
    const r = await fetch(`${API}/citas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cita),
    })
    if (r.ok) return 'ok'
    return r.status === 409 ? 'ocupada' : r.status === 400 ? 'invalida' : 'error'
  } catch {
    return 'error'
  }
}
