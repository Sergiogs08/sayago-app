import { useState } from 'react'
import { FOTOS, rutaToma, type Tema } from '../dominio/fotos-sayago.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { MiniEj } from '../escena/Escena.tsx'
import { tieneDemo, VER_FOTO } from '../maniqui/indice.ts'

const TEMA: Record<string, Tema> = { 'trepa-cuerda': 'cuerda', 'trepa-cuerda-sentado': 'cuerda', 'barra-suelo-cabeza': 'fuerza', 'salto-horizontal': 'oposicion', paleado: 'oposicion', 'subida-cargas': 'oposicion', 'equilibrio-barra': 'oposicion', 'arrastre-maniqui': 'oposicion' }
export const rutaFoto = (id: string) => `/maniqui/foto${VER_FOTO}/${id}.webp`
/** El ejercicio tal cual es, con su aparato: un fotograma de la demostración (tools/maniqui/fotos.cjs). Los que crea el preparador no tienen plató y enseñan la figura con el músculo encendido */
export function FotoEj({ ej, grande }: { ej?: Ejercicio; grande?: boolean }) {
  const [sin, pon] = useState(false)
  // las pruebas de oposición no se han rodado en el plató: van con una foto del tema, no con una demostración que no existe
  const tema = ej && TEMA[ej.id]; if (tema) return <img className={'foto-ej' + (grande ? ' grande' : '')} src={rutaToma(FOTOS.find((f) => f.temas.includes(tema))!.id, 480, 'webp')} alt="" width={288} height={216} loading="lazy" decoding="async" style={{ objectFit: 'cover' }} />
  if (!ej || sin || !tieneDemo(ej.id)) return <MiniEj ej={ej} />
  return <img className={'foto-ej' + (grande ? ' grande' : '')} src={rutaFoto(ej.id)} alt="" width={288} height={216} loading="lazy" decoding="async" onError={() => pon(true)} />
}
