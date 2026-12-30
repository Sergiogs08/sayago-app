import type { Ejercicios, Expediente } from '../dominio/analisis.ts'
import { arena } from './estado.ts'
import { piezaDe } from './ui/forjado.ts'
import { fotoMedalla } from './ui/piezas.tsx'

/** Lo de Arena que hay que tener sin cobertura: las medallas ya ganadas y la sala de la temporada en curso. Lo que falta por ganar se ve igual en silueta */
export function paraLlevar(x: Expediente, ej: Ejercicios, ref: string): { medallas: string[]; marca: string[] } {
  const a = arena(x, ej, ref), t = a.temporadas.find((q) => q.abierta && !q.f) ?? a.temporadas.at(-1)
  return { medallas: a.medallas.filter((m) => m.ya).flatMap((m) => fotoMedalla(piezaDe(m)) || []), marca: [...(t ? [`/marca/vitrina-${t.t.id}-480.webp`, `/marca/vitrina-${t.t.id}-832.webp`] : []), '/marca/objeto-barra.webp'] }
}
