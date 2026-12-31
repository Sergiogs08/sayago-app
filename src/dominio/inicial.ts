import { corta, DIAS, num } from './fechas.ts'
import { BUSCA, GRUPOS_M } from './borrador.ts'
import type { Inicial } from './tipos.ts'

const EXP = { nada: 'Empieza ahora', menos1: 'Menos de un año', de1a3: 'De uno a tres años', mas3: 'Más de tres años' } as const, LUGAR = { gimnasio: 'Gimnasio', casa: 'En casa', ambos: 'Gimnasio y casa' } as const
/** Las respuestas en pares «pregunta, respuesta», solo las que ha dado. Lo delicado va primero. */
export function INICIAL(i: Inicial): [string, string][] {
  const mins = i.minutos && (i.minutos < 60 ? `${i.minutos} min` : `${Math.floor(i.minutos / 60)} h${i.minutos % 60 ? ` ${i.minutos % 60}` : ''}`)
  return ([
    ['Busca', i.busca && BUSCA[i.busca]], ['Quiere mejorar', i.prioridades?.length ? i.prioridades.map((g) => GRUPOS_M[g].t).join(', ') : undefined], ['Peso', i.peso && `${num(i.peso, 1)} kg`], ['Objetivo', i.meta && `${i.meta}${i.para ? ` (para el ${corta(i.para)})` : ''}`], ['Lesiones', i.lesiones], ['Salud', i.salud], ['Alergias', i.alergias],
    ['Experiencia', i.experiencia && EXP[i.experiencia]], ['Días', i.dias?.length ? `${i.dias.map((q) => DIAS[q - 1]!.toLowerCase()).join(', ')}${mins ? `. ${mins} cada uno` : ''}` : undefined],
    ['Dónde', i.lugar && `${LUGAR[i.lugar]}${i.material ? `. ${i.material}` : ''}`], ['Le gusta', i.gusta], ['No quiere', i.evita],
    ['Comidas', i.comidas && `${i.comidas} al día${i.horario ? `. Entrena por la ${i.horario}`.replace('por la mediodía', 'a mediodía') : ''}`], ['No come', i.noCome],
    ['Trabajo', i.trabajo && i.trabajo.replace(/^./, (q) => q.toUpperCase())], ['Sueño', i.sueno && (i.sueno <= 5 ? '5 h o menos' : i.sueno >= 8 ? '8 h o más' : `${num(i.sueno)} h`)], ['Altura', i.alturaCm && `${i.alturaCm} cm`], ['Sexo', i.sexo && (i.sexo === 'mujer' ? 'Mujer' : 'Hombre')], ['Nació en', i.nacimiento && String(i.nacimiento)], ['Además', i.mas],
  ] as [string, string | undefined][]).filter((q): q is [string, string] => !!q[1])
}
