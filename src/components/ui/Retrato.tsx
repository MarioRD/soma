import lidia from '@/assets/brand/web/lidia.webp'
import lidiaSm from '@/assets/brand/web/lidia-sm.webp'
import { PSICOLOGA } from '@/lib/content'

/**
 * Foto de la Mtra. Lidia recortada (fondo transparente) sobre una luna como la del logo.
 * La cabeza sale por arriba del círculo; los hombros se recortan con él (máscara en .retrato-foto).
 * `prioridad`: cuando es la imagen principal de la página (arriba del todo), carga sin esperar.
 */
export function Retrato({ className = '', prioridad = false }: { className?: string; prioridad?: boolean }) {
  return (
    <figure className={`retrato group relative ${className}`}>
      <div aria-hidden="true" className="retrato-luna absolute inset-x-0 bottom-0 aspect-square rounded-full" />
      <img
        src={lidia}
        srcSet={`${lidiaSm} 420w, ${lidia} 686w`}
        sizes="(min-width: 390px) 15rem, 62vw"
        width={686}
        height={980}
        alt={`${PSICOLOGA.completo}, psicóloga`}
        loading={prioridad ? 'eager' : 'lazy'}
        fetchPriority={prioridad ? 'high' : 'auto'}
        decoding="async"
        className="retrato-foto relative block h-auto w-full"
      />
    </figure>
  )
}
