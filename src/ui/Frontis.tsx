import { useState } from 'react'
import { VER_PORTADA } from '../dominio/fotos-sayago.ts'
import './frontis.css'

/** La foto que recibe a quien llega: vertical en el móvil, apaisada en el ordenador. Es lo primero que se pide; hasta que llega, el fondo es el mismo negro de la foto. */
export function Frontis() {
  const [lista, pon] = useState(false), de = (forma: string, anchos: number[], t: string) => anchos.map((a) => `/foto/portada/${VER_PORTADA}/${forma}-${a}.${t} ${a}w`).join(', '), ancha = '(min-width: 900px)'
  return <picture className="frontis" data-lista={lista || undefined}>
    {(['avif', 'webp'] as const).map((t) => <source key={t} media={ancha} type={`image/${t}`} srcSet={de('ancha', [1280, 1920], t)} sizes="100vw" />)}
    <source type="image/avif" srcSet={de('alta', [640, 1080], 'avif')} sizes="100vw" />
    <img src={`/foto/portada/${VER_PORTADA}/alta-1080.webp`} srcSet={de('alta', [640, 1080], 'webp')} sizes="100vw" alt="" fetchPriority="high" draggable={false} ref={(e) => { if (e?.complete && e.naturalWidth && !lista) pon(true) }} onLoad={() => pon(true)} />
  </picture>
}
