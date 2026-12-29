import type { Demo } from './material.ts'
import type { Base, Mano } from './esqueleto.ts'

/** Qué hace cada mano cuando no coge nada. `L` o `R` si es solo una. La palma se apoya en una superficie a esa altura; el resto quedan sueltas */
const PALMA: Record<string, [lados: string, alto: number]> = {
  flexiones: ['LR', 0.04], 'flexiones-declinadas': ['LR', 0.04], 'flexiones-inclinadas': ['LR', 4.5], 'flexiones-diamante': ['LR', 0.2], 'flexiones-pica': ['LR', 0.04], 'trx-pica': ['LR', 0.04], 'trx-escalador': ['LR', 0.04], 'plancha-lateral': ['L', 0.04],
  'puente-gluteo': ['LR', 0.2], 'puente-una': ['LR', 0.2], 'trx-femoral': ['LR', 0.2], 'patada-cuadrupedia': ['LR', 0.2], 'perro-pajaro': ['R', 0.2], 'elevacion-piernas-tumbado': ['LR', 0.2], 'crunch-inverso': ['LR', 0.2], 'remo-manc': ['R', 4.5], 'patada-triceps': ['R', 4.5],
}
const SUELTA: Record<string, string> = {
  'lateral-polea': 'R', 'plancha-lateral': 'R', 'serrato-polea': 'R', 'rotacion-externa': 'R', 'rotacion-interna': 'R', 'extension-lumbar': 'LR', 'trx-remo-una-mano': 'R', 'curl-bayesiano': 'R', 'remo-polea-una': 'R', 'triceps-una': 'R', 'abduccion-polea': 'L', 'aduccion-polea': 'L',
  'curl-concentrado': 'R', 'crunch-suelo': 'LR', 'curl-nordico': 'LR', superman: 'LR', 'press-landmine': 'R', 'curl-scott-manc': 'R', ghr: 'LR', 'sentadilla-pared': 'LR', 'sentadilla-libre': 'LR', 'gemelo-una': 'R', 'tibial-pared': 'LR', 'bicho-muerto': 'LR', hueco: 'LR', bicicleta: 'LR',
  'crunch-declinado': 'LR', 'inclinacion-lateral': 'L', 'paseo-maleta': 'R',
}
/** Cuánto se separan las manos del cuerpo, hacia fuera y hacia delante, en decímetros, para que las mancuernas pasen junto al muslo sin tocarlo (medido con `tools/maniqui/choques.mts`) */
const APARTA: Record<string, [fuera: number, delante: number]> = { 'bulgara': [0.65, 0], 'curl-inclinado': [1.23, 0], 'curl-mancuernas': [0.58, 0], 'curl-martillo': [0.59, 0], 'elevacion-lateral': [0.22, 0], 'elevacion-lateral-sentado': [0.76, 0], 'encogimientos': [0.54, 0], 'gemelo-una': [0.55, 0], 'inclinacion-lateral': [1.42, 0], 'pajaros-manc': [0.3, 0], 'paseo-granjero': [0.64, 0], 'paseo-maleta': [0.63, 0], 'patada-triceps': [0.97, 0], 'peso-muerto-mancuernas': [1.05, 0], 'remo-apoyado-manc': [0.5, 0.75], 'remo-manc': [0.6, 0], 'remo-mancuernas': [0.65, 0], 'rumano-mancuernas': [0.25, 0.75], 'sentadilla-sumo-pesa': [0, 0.5], 'subida-cajon': [0.73, 0], 'subida-lateral': [1.65, 0], 'zancada-inversa': [0.81, 0], 'zancada-lateral': [0.36, 0], 'zancadas': [0.83, 0] }
export const conManos = (id: string, d: Demo): Demo => {
  const pa = PALMA[id], su = SUELTA[id], ap = APARTA[id]; if (!pa && !su && !ap) return d
  const una = (m: Mano, l: string): Mano => pa?.[0].includes(l) ? { ...m, p: [m.p[0], pa[1], m.p[2]], dedos: 'abierta', cara: [0, -1, 0] } : id === 'perro-pajaro' && l === 'L' ? { ...m, dedos: 'abierta' } : su?.includes(l) ? { ...m, dedos: 'suelta' } : ap ? { ...m, p: [m.p[0] + (l === 'L' ? ap[0] : -ap[0]), m.p[1], m.p[2] + ap[1]] } : m
  return { ...d, postura: (k) => { const p = d.postura(k); return { ...p, manos: (b: Base) => { const h = p.manos(b), [i, z] = Array.isArray(h) ? h : [h, null]; return z ? [una(i, 'L'), una(z, 'R')] : una(i, 'L') } } } }
}
