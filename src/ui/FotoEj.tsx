import { useState } from 'react'
import type { Ejercicio } from '../dominio/tipos.ts'
import { MiniEj } from '../escena/Escena.tsx'
import { tieneDemo, VER_FOTO } from '../maniqui/indice.ts'

export const rutaFoto = (id: string) => `/maniqui/foto${VER_FOTO}/${id}.webp`
/** El ejercicio tal cual es, con su aparato: un fotograma de la demostración (tools/maniqui/fotos.cjs). Los que crea el preparador no tienen plató y enseñan la figura con el músculo encendido */
export function FotoEj({ ej, grande }: { ej?: Ejercicio; grande?: boolean }) {
  const [sin, pon] = useState(false)
  if (!ej || sin || !tieneDemo(ej.id)) return <MiniEj ej={ej} />
  return <img className={'foto-ej' + (grande ? ' grande' : '')} src={rutaFoto(ej.id)} alt="" width={288} height={216} loading="lazy" decoding="async" onError={() => pon(true)} />
}
