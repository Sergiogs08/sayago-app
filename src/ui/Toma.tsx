import { useState } from 'react'
import { rutaToma, type Foto } from '../dominio/fotos-sayago.ts'
import './toma.css'

/** Una foto de la biblioteca de SAYAGO. La primera de la pantalla se pide con prisa; las demás, al acercarse. Si no llega, queda el fondo y no se nota. */
export function Toma({ foto, prisa, medidas = '(min-width: 900px) 54vw, 100vw', clase = '', oculta }: { foto: Foto; prisa?: boolean; /** ancho al que se verá, para bajar la que toca */ medidas?: string; clase?: string; /** acompaña a un texto que ya dice lo mismo */ oculta?: boolean }) {
  const [lista, pon] = useState(''), [falla, ponF] = useState(''), [grande, ponG] = useState('') // sin cobertura solo está guardada la grande: si la que toca no llega, se prueba con esa
  const set = (t: 'avif' | 'webp') => (grande === foto.id ? '' : `${rutaToma(foto.id, 480, t)} 480w, `) + `${rutaToma(foto.id, 832, t)} 832w`
  return <picture className={('toma-foto ' + clase).trim()} data-lista={lista === foto.id || undefined} hidden={falla === foto.id}>
    <source type="image/avif" srcSet={set('avif')} sizes={medidas} />
    <img key={foto.id} src={rutaToma(foto.id, 832, 'webp')} srcSet={set('webp')} sizes={medidas} width={832} height={1040} alt={oculta ? '' : foto.alt} style={{ objectPosition: `50% ${foto.y ?? 40}%` }} fetchPriority={prisa ? 'high' : 'auto'} loading={prisa ? 'eager' : 'lazy'} decoding="async" draggable={false} ref={(e) => { if (e?.complete && e.naturalWidth && lista !== foto.id) pon(foto.id) }} onLoad={() => pon(foto.id)} onError={() => grande === foto.id ? ponF(foto.id) : ponG(foto.id)} />
  </picture>
}
