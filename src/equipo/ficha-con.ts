import type { Atleta, Inicial } from '../dominio/tipos.ts'

const NIVEL: Record<NonNullable<Inicial['experiencia']>, Atleta['nivel']> = { nada: 'principiante', menos1: 'principiante', de1a3: 'intermedio', mas3: 'avanzado' }
/** De las respuestas a la ficha, sin pisar lo que el preparador ya hubiera escrito */
export function fichaCon(f: Atleta, i: Inicial): Atleta {
  const lim = [i.lesiones, i.salud].filter(Boolean).join('. ').slice(0, 1000)
  return { ...f, ...(!f.objetivo && i.meta && { objetivo: i.meta }), ...(!f.limitaciones && lim && { limitaciones: lim }), ...(!f.alturaCm && i.alturaCm && { alturaCm: i.alturaCm }), ...(!f.sexo && i.sexo && { sexo: i.sexo }), ...(!f.nacimiento && i.nacimiento && { nacimiento: i.nacimiento }), ...(f.nivel === 'principiante' && i.experiencia && { nivel: NIVEL[i.experiencia] }), ...(!f.competicion && f.fase === 'preparación' && i.para && { competicion: i.para }) }
}
