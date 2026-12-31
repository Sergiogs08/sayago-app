import { idCuota, masMeses } from '../dominio/cuotas.ts'
import { redactar } from '../dominio/decisiones.ts'
import { DECISION, PLAN_COBRO, PRUEBA } from '../dominio/notas.ts'
import { ALIMENTOS, EJERCICIOS } from '../dominio/biblioteca.ts'
import { dietaDe, diferencias, expediente } from '../dominio/analisis.ts'
import { proponer, rango } from '../dominio/cine.ts'
import { diaSemana, hoy, lunes, sumar, num } from '../dominio/fechas.ts'
import type { Atleta, Clase, Contenidos, Dia, Dieta, ItemRutina, Musculo, Plan, PautaSemana, Registro, Revision, Rutina, Serie, Sesion, Mensaje, Tarea, Figura, Toma } from '../dominio/tipos.ts'

/** Datos inventados. Ninguna persona, medida o historia es real. */
import { PREPARADOR } from './demo-ids.ts'
import { hibrido } from './demoHibrido.ts'
import { MINI1, MINI2, MINI3 } from './demo-video/minis.ts'
import corta1 from './demo-video/sentadilla-corta.webm?url'
import honda from './demo-video/sentadilla-entera.webm?url'
import press from './demo-video/press.webm?url'
import { conSemanas, pautaDescarga, sinBloque } from '../dominio/bloque.ts'
export { hibrido }
const EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((a) => [a.id, a]))
const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

type I = [string, number, number, number, number, number, string?]
const it = (d: string, xs: I[]): ItemRutina[] => xs.map(([ejercicioId, series, repMin, repMax, rir, descanso, nota], i) => ({ id: `${d}-${i + 1}`, ejercicioId, series, repMin, repMax, rir, descanso, ...(nota && { nota }) }))
const TORSO_PIERNA = (d: number[]): Rutina => ({
  nombre: 'Torso y pierna, 4 días', notas: 'Calienta con dos series de aproximación en el primer ejercicio de cada grupo.',
  dias: [
    { id: 'ta', nombre: 'Torso A', dia: d[0], items: it('ta', [['press-banca', 4, 6, 8, 2, 150, 'Pausa de un segundo en el pecho.'], ['remo-barra', 4, 8, 10, 2, 120], ['press-inclinado-manc', 3, 8, 12, 1, 120], ['jalon', 3, 10, 12, 1, 90], ['elevacion-lateral', 4, 12, 15, 1, 60], ['extension-polea', 3, 10, 15, 1, 60]]) },
    { id: 'pa', nombre: 'Pierna A', dia: d[1], items: it('pa', [['sentadilla', 4, 6, 8, 2, 180], ['rumano', 3, 8, 10, 2, 150], ['prensa', 3, 10, 12, 1, 120], ['curl-femoral-sentado', 3, 10, 12, 1, 90], ['gemelo-pie', 4, 10, 15, 1, 60]]) },
    { id: 'tb', nombre: 'Torso B', dia: d[2], items: it('tb', [['dominadas', 4, 6, 10, 2, 150], ['press-hombro-manc', 3, 8, 10, 2, 120], ['remo-polea', 3, 10, 12, 1, 90], ['cruce-polea', 3, 12, 15, 1, 75], ['face-pull', 3, 12, 15, 1, 60], ['curl-inclinado', 3, 10, 12, 1, 60]]) },
    { id: 'pb', nombre: 'Pierna B', dia: d[3], items: it('pb', [['hip-thrust', 4, 8, 10, 2, 150], ['hack', 3, 8, 12, 1, 150], ['curl-femoral-tumbado', 3, 10, 12, 1, 90], ['extension-cuad', 3, 12, 15, 1, 75], ['gemelo-sentado', 3, 12, 15, 1, 60], ['crunch-polea', 3, 10, 15, 1, 60]]) },
  ],
})
const CUERPO_ENTERO = (d: number[]): Rutina => ({
  nombre: 'Cuerpo entero, 3 días', notas: 'Prioridad: aprender la técnica. Si dudas, baja el peso.',
  dias: [
    { id: 'a', nombre: 'Día A', dia: d[0], items: it('a', [['prensa', 3, 10, 12, 3, 120], ['press-maquina', 3, 10, 12, 3, 90], ['jalon', 3, 10, 12, 3, 90], ['curl-femoral-sentado', 2, 12, 15, 3, 75], ['elevacion-lateral', 2, 12, 15, 2, 60]]) },
    { id: 'b', nombre: 'Día B', dia: d[1], items: it('b', [['rumano', 3, 10, 12, 3, 120], ['remo-polea', 3, 10, 12, 3, 90], ['press-inclinado-manc', 3, 10, 12, 3, 90], ['extension-cuad', 2, 12, 15, 2, 75], ['crunch-polea', 2, 12, 15, 2, 60]]) },
    { id: 'c', nombre: 'Día C', dia: d[2], items: it('c', [['hip-thrust', 3, 10, 12, 3, 120], ['press-hombro-manc', 3, 10, 12, 3, 90], ['remo-manc', 3, 10, 12, 3, 90], ['gemelo-pie', 3, 12, 15, 2, 60], ['curl-martillo', 2, 12, 15, 2, 60]]) },
  ],
})
const CINCO = (d: number[]): Rutina => ({
  nombre: 'Empuje, tirón y pierna, 5 días', notas: 'Semana de carga. Anota siempre el RIR real.',
  dias: [
    { id: 'e1', nombre: 'Empuje', dia: d[0], items: it('e1', [['press-inclinado-manc', 4, 6, 10, 1, 150], ['press-maquina', 3, 8, 12, 1, 120], ['cruce-polea', 3, 12, 15, 0, 75], ['lateral-polea', 4, 12, 15, 0, 60], ['extension-cabeza', 4, 10, 12, 1, 75]]) },
    { id: 't1', nombre: 'Tirón', dia: d[1], items: it('t1', [['remo-barra', 4, 6, 10, 1, 150], ['jalon', 3, 8, 12, 1, 120], ['pullover-polea', 3, 12, 15, 0, 75], ['pajaros', 4, 12, 15, 0, 60], ['curl-inclinado', 4, 8, 12, 1, 75]]) },
    { id: 'p1', nombre: 'Pierna', dia: d[2], items: it('p1', [['sentadilla', 4, 5, 8, 2, 180], ['curl-femoral-sentado', 4, 8, 12, 1, 90], ['extension-cuad', 4, 10, 15, 0, 90], ['abduccion', 3, 12, 15, 1, 60], ['gemelo-pie', 4, 8, 12, 0, 75]]) },
    { id: 'to', nombre: 'Torso', dia: d[3], items: it('to', [['press-banca', 4, 6, 8, 1, 150], ['dominadas', 4, 6, 10, 1, 150], ['elevacion-lateral', 4, 12, 15, 0, 60], ['extension-polea', 3, 10, 15, 0, 60], ['curl-barra', 3, 8, 12, 1, 60]]) },
    { id: 'p2', nombre: 'Glúteo e isquios', dia: d[4], items: it('p2', [['rumano', 4, 6, 10, 2, 150], ['bulgara', 3, 8, 12, 1, 120], ['curl-femoral-tumbado', 3, 10, 12, 0, 90], ['gemelo-sentado', 4, 12, 15, 0, 60], ['crunch-polea', 4, 10, 15, 1, 60]]) },
  ],
})

function dieta(kg: number, kcalKg: number): Dieta {
  const f = (kg * kcalKg) / 2450, g = (n: number) => Math.round((n * f) / 5) * 5
  const base = (extra: number, pre: string) => [
    { id: pre + 'des', nombre: 'Desayuno', hora: '08:00', items: [{ id: '1', alimentoId: 'avena', gramos: g(70 + extra * 0.2), cambios: [{ alimentoId: 'pan', gramos: g(105) }, { alimentoId: 'crema-arroz', gramos: g(72) }] }, { id: '2', alimentoId: 'whey', gramos: 30 }, { id: '3', alimentoId: 'frutos-rojos', gramos: 100 }, { id: '4', alimentoId: 'nueces', gramos: g(15) }] },
    { id: pre + 'com', nombre: 'Comida', hora: '14:00', items: [{ id: '1', alimentoId: 'pollo', gramos: g(180), cambios: [{ alimentoId: 'pavo', gramos: g(180) }, { alimentoId: 'merluza', gramos: g(240) }] }, { id: '2', alimentoId: 'arroz', gramos: g(80 + extra * 0.3), cambios: [{ alimentoId: 'pasta', gramos: g(80) }, { alimentoId: 'patata', gramos: g(360) }] }, { id: '3', alimentoId: 'judias', gramos: 200 }, { id: '4', alimentoId: 'aceite', gramos: 10 }] },
    { id: pre + 'mer', nombre: 'Merienda', hora: '18:00', nota: extra ? 'Una hora u hora y media antes de entrenar.' : undefined, items: [{ id: '1', alimentoId: 'yogur-griego', gramos: 250 }, { id: '2', alimentoId: 'platano', gramos: 120 }, ...(extra ? [{ id: '3', alimentoId: 'tortitas', gramos: g(extra * 0.5) }] : [{ id: '4', alimentoId: 'almendras', gramos: g(20) }])] },
    { id: pre + 'cen', nombre: 'Cena', hora: '21:30', items: [{ id: '1', alimentoId: 'salmon', gramos: g(150), cambios: [{ alimentoId: 'huevo', gramos: 180 }, { alimentoId: 'ternera', gramos: g(190) }] }, { id: '2', alimentoId: 'patata', gramos: g(250) }, { id: '3', alimentoId: 'ensalada', gramos: 200 }, { id: '4', alimentoId: 'aceite', gramos: 10 }] },
  ]
  return { nombre: 'Dieta por tipo de día', notas: 'Pesa los alimentos en crudo. Verdura libre.', dias: [{ id: 'ent', nombre: 'Día de entreno', cuando: 'entreno', comidas: base(70, 'e-') }, { id: 'des', nombre: 'Día de descanso', cuando: 'descanso', comidas: base(0, 'd-') }] }
}
/** Menú de lunes a domingo, con una cena libre el sábado */
function menuSemanal(kg: number, kcalKg: number, entrenos: number[]): Dieta {
  const f = (kg * kcalKg) / 2450, g = (n: number) => Math.round((n * f) / 5) * 5
  type C = [string, number][]
  const DES: C[] = [[['avena', 70], ['whey', 30], ['frutos-rojos', 120], ['leche', 250]], [['pan', 90], ['huevo', 120], ['pavo-loncheado', 80], ['naranja', 180]], [['avena', 70], ['huevo', 120], ['platano', 120], ['crema-cacahuete', 15]]]
  const COM: C[] = [[['pollo', 180], ['arroz', 85], ['verdura', 200], ['aceite', 10]], [['ternera', 170], ['pasta', 90], ['verdura', 200], ['aceite', 10]], [['pollo', 180], ['pasta', 90], ['tomate-triturado', 150], ['aceite', 10]], [['lomo-cerdo', 170], ['arroz', 85], ['brocoli', 200], ['aceite', 10]]]
  const MER: C[] = [[['yogur-griego', 250], ['avena', 40], ['manzana', 180]], [['pan-molde', 84], ['pavo-loncheado', 80], ['manzana', 180]], [['yogur-griego', 250], ['platano', 120], ['crema-cacahuete', 15]]]
  const CEN: C[] = [[['salmon', 150], ['patata', 280], ['verdura', 200]], [['merluza', 220], ['patata', 300], ['tomate', 200], ['aceite', 15]], [['ternera-picada', 160], ['patata', 280], ['verdura', 200]], [['pollo', 170], ['patata', 280], ['ensalada', 200], ['aceite', 12]]]
  const VERDE = new Set(['verdura', 'brocoli', 'tomate', 'ensalada', 'frutos-rojos', 'aceite'])
  /** lo que el preparador deja cambiar, y cuánto por cada gramo */
  const OTRO: Record<string, [string, number][]> = { pasta: [['arroz', 0.91], ['patata', 4.2]], arroz: [['pasta', 1.1], ['patata', 4.6]], pollo: [['pavo', 0.96], ['merluza', 1.35]] }
  const items = (c: C, e: number) => c.map(([alimentoId, n], i) => ({ id: String(i + 1), alimentoId, gramos: VERDE.has(alimentoId) ? n : g(n * (e && ['avena', 'arroz', 'pasta', 'pan'].includes(alimentoId) ? 1.15 : 1)) })).map((i) => ({ ...i, ...(OTRO[i.alimentoId] && { cambios: OTRO[i.alimentoId]!.map(([alimentoId, k]) => ({ alimentoId, gramos: g(i.gramos * k) })) }) }))

  return { nombre: 'Menú de lunes a domingo', notas: 'Pasta, arroz y avena en seco. Carne, pescado, patata y verdura en crudo.', dias: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((nombre, i) => {
    const e = entrenos.includes(i + 1) ? 1 : 0, q = 's' + (i + 1)
    return { id: q, nombre, cuando: 'siempre' as const, dias: [i + 1], comidas: [
      { id: q + '-des', nombre: 'Desayuno', hora: '08:00', items: items(DES[i % 3]!, e) }, { id: q + '-com', nombre: 'Comida', hora: '14:00', items: items(COM[i % 4]!, e) },
      { id: q + '-mer', nombre: e ? 'Antes de entrenar' : 'Merienda', hora: '18:00', items: items(MER[i % 3]!, e), ...(e && { nota: 'Una hora u hora y media antes.' }) },
      i === 5 ? { id: q + '-cen', nombre: 'Cena', hora: '21:30', items: [], libre: true, nota: 'Disfruta. Una comida, no un día entero.' } : { id: q + '-cen', nombre: 'Cena', hora: '21:30', items: items(CEN[i % 4]!, e) }] } }) }
}
const FUERA: [string, number, boolean?][] = [['pizza', 360, true], ['cerveza', 200], ['helado', 120], ['hamburguesa-completa', 250, true], ['cafe-leche', 180], ['platano', 120], ['sushi', 360, true], ['tarta-queso', 130], ['vino', 125]]
const VOL = (k: number): Partial<Record<Musculo, [number, number]>> => Object.fromEntries((Object.entries({
  pecho_superior: [5, 12], pecho_medio: [8, 16], dorsal: [10, 18], trapecio_medio: [8, 16], trapecio_superior: [2, 10], lumbar: [2, 8], manguito: [2, 6], deltoides_anterior: [5, 12], deltoides_lateral: [8, 18], deltoides_posterior: [6, 14],
  biceps: [6, 14], braquial: [4, 10], triceps: [6, 14], abdomen: [3, 10], gluteo_mayor: [8, 16], gluteo_medio: [2, 8], cuadriceps: [9, 16], isquios: [8, 14], aductores: [3, 10], gemelos: [6, 14], soleo: [3, 10],
}) as [Musculo, [number, number]][]).map(([m, [a, b]]) => [m, [Math.round(a * k), Math.round(b * k)]]))

const BASE: Record<string, number> = { 'press-banca': 0.95, 'remo-barra': 0.85, 'press-inclinado-manc': 0.36, jalon: 0.8, 'elevacion-lateral': 0.13, 'extension-polea': 0.35, sentadilla: 1.25, rumano: 1.15, prensa: 2.3, 'curl-femoral-sentado': 0.62, 'gemelo-pie': 1.1, dominadas: 0.08, 'press-hombro-manc': 0.3, 'remo-polea': 0.78, 'cruce-polea': 0.2, 'face-pull': 0.28, 'curl-inclinado': 0.14, 'hip-thrust': 1.5, hack: 1.2, 'curl-femoral-tumbado': 0.5, 'extension-cuad': 0.7, 'gemelo-sentado': 0.55, 'crunch-polea': 0.5, 'press-maquina': 0.85, 'remo-manc': 0.38, 'curl-martillo': 0.17, 'lateral-polea': 0.09, 'extension-cabeza': 0.28, 'pullover-polea': 0.32, pajaros: 0.45, abduccion: 0.7, 'curl-barra': 0.4, bulgara: 0.26 }

interface Perfil { id: string; n: string; kg: number; fuerza: number; nivel: Atleta['nivel']; fase: Atleta['fase']; obj: string; rutina: (d: number[]) => Rutina; dias: number[]; adh: number; mejora: number; frena?: number; peso: number; ritmo: [number, number]; kcal: number; sem: number; parado?: number; dietaAdh: number; rev: 'pendiente' | 'respondida' | 'falta'; est?: Partial<Revision>; comp?: string; lim?: string }

/** Días que le quedan a la rutina de algunos atletas */
const CADUCA: Record<string, number> = { a01: 24, a06: 5, a11: -2 }
/** Series de muestra: el modelo en 3D de la app, sin ninguna persona real */
export const MUESTRAS: Record<string, string> = { 'a01/muestra-1.webm': corta1, 'a01/muestra-2.webm': honda, 'a01/muestra-3.webm': press, 'a04/muestra-4.webm': press, 'a08/muestra-5.webm': honda, 'a08/muestra-6.webm': corta1 }
export function datosDemo(ref = hoy(), /** con la persona que prepara oposiciones */ conHibrido = false): { registros: Registro[]; mensajes: Mensaje[] } {
  const mensajes: Mensaje[] = []
  const w = (o: number) => ((diaSemana(ref) - 1 + o) % 7) + 1
  const P: Perfil[] = [
    { id: 'a01', n: 'Marcos Vidal', kg: 81.4, fuerza: 1, nivel: 'intermedio', fase: 'definición', obj: 'Perder grasa manteniendo la fuerza en los básicos.', rutina: TORSO_PIERNA, dias: [w(0), w(1), w(3), w(4)], adh: 0.96, mejora: 0.007, peso: -0.5, ritmo: [-0.8, -0.3], kcal: 30, sem: 11, dietaAdh: 0.9, rev: 'respondida' },
    { id: 'a02', n: 'Lucía Ferrer', kg: 58.2, fuerza: 0.86, nivel: 'competición', fase: 'preparación', obj: 'Llegar a su campeonato en bodyfitness natural.', rutina: CINCO, dias: [1, 2, 3, 5, 6], adh: 0.98, mejora: 0.003, frena: 3, peso: -0.7, ritmo: [-0.8, -0.4], kcal: 31, sem: 12, dietaAdh: 0.97, rev: 'pendiente', est: { energia: 2, sueno: 2, agujetas: 4, comentario: 'Semana dura. Los básicos se me han hecho cuesta arriba desde el miércoles.' }, comp: sumar(ref, 58) },
    { id: 'a03', n: 'Daniel Ortega', kg: 88.5, fuerza: 0.95, nivel: 'intermedio', fase: 'volumen', obj: 'Ganar masa en el tren superior.', rutina: TORSO_PIERNA, dias: [1, 2, 4, 5], adh: 0.9, mejora: 0.002, parado: 9, peso: 0.2, ritmo: [0.1, 0.4], kcal: 35, sem: 10, dietaAdh: 0.7, rev: 'falta' },
    { id: 'a04', n: 'Carmen Soto', kg: 64.3, fuerza: 0.6, nivel: 'principiante', fase: 'aprendizaje', obj: 'Crear el hábito y aprender los movimientos.', rutina: CUERPO_ENTERO, dias: [1, 3, 5], adh: 0.93, mejora: 0.016, peso: -0.1, ritmo: [-0.4, 0.2], kcal: 30, sem: 7, dietaAdh: 0.84, rev: 'pendiente', est: { molestias: 'Noto un pinchazo en el hombro derecho al bajar en el press.', comentario: 'Contenta, cada semana me siento más segura.' }, lim: 'Hombro derecho sensible.' },
    { id: 'a05', n: 'Iván Romero', kg: 79, fuerza: 1.12, nivel: 'avanzado', fase: 'volumen', obj: 'Subir el volumen de espalda y pierna.', rutina: CINCO, dias: [1, 2, 4, 5, 6], adh: 0.97, mejora: 0, frena: 6, peso: 0.05, ritmo: [0.15, 0.4], kcal: 36, sem: 12, dietaAdh: 0.92, rev: 'respondida' },
    { id: 'a06', n: 'Nerea Campos', kg: 61.8, fuerza: 0.75, nivel: 'intermedio', fase: 'mantenimiento', obj: 'Mantener el peso y mejorar en dominadas.', rutina: TORSO_PIERNA, dias: [1, 2, 4, 6], adh: 0.5, mejora: 0.004, peso: 0, ritmo: [-0.2, 0.2], kcal: 32, sem: 10, dietaAdh: 0.6, rev: 'respondida' },
    { id: 'a07', n: 'Álvaro Prieto', kg: 74.6, fuerza: 1.05, nivel: 'avanzado', fase: 'definición', obj: 'Bajar grasa sin perder repeticiones.', rutina: CINCO, dias: [1, 2, 3, 5, 6], adh: 0.96, mejora: 0.005, peso: -0.5, ritmo: [-0.8, -0.3], kcal: 30, sem: 9, dietaAdh: 0.95, rev: 'respondida' },
    { id: 'a08', n: 'Elena Navas', kg: 55.4, fuerza: 0.7, nivel: 'intermedio', fase: 'volumen', obj: 'Priorizar glúteo y espalda.', rutina: TORSO_PIERNA, dias: [1, 3, 5, 6], adh: 0.95, mejora: 0.009, peso: 0.25, ritmo: [0.1, 0.4], kcal: 37, sem: 8, dietaAdh: 0.91, rev: 'pendiente', est: { comentario: 'Todo bien. ¿Puedo cambiar la prensa por otro ejercicio? Siempre está ocupada.' } },
    { id: 'a09', n: 'Hugo Medina', kg: 92.1, fuerza: 0.7, nivel: 'principiante', fase: 'definición', obj: 'Bajar peso y moverse más.', rutina: CUERPO_ENTERO, dias: [2, 4, 6], adh: 0.94, mejora: 0.013, peso: -0.6, ritmo: [-1, -0.4], kcal: 25, sem: 6, dietaAdh: 0.86, rev: 'respondida' },
    { id: 'a10', n: 'Sara Molina', kg: 60.7, fuerza: 0.92, nivel: 'competición', fase: 'volumen', obj: 'Temporada de mejora: hombro y espalda.', rutina: CINCO, dias: [1, 2, 3, 5, 6], adh: 0.98, mejora: 0.006, peso: 0.22, ritmo: [0.1, 0.35], kcal: 38, sem: 12, dietaAdh: 0.96, rev: 'respondida' },
    { id: 'a11', n: 'Héctor Gil', kg: 84.2, fuerza: 0.88, nivel: 'intermedio', fase: 'definición', obj: 'Definir para el verano sin prisas.', rutina: TORSO_PIERNA, dias: [1, 2, 4, 5], adh: 0.94, mejora: 0.005, peso: 0.35, ritmo: [-0.8, -0.3], kcal: 28, sem: 9, dietaAdh: 0.8, rev: 'respondida' },
    { id: 'a12', n: 'Paula Rey', kg: 57, fuerza: 0.58, nivel: 'principiante', fase: 'aprendizaje', obj: 'Empezar a entrenar con seguridad.', rutina: CUERPO_ENTERO, dias: [1, 3, 5], adh: 1, mejora: 0.015, peso: 0, ritmo: [-0.3, 0.3], kcal: 32, sem: 4, dietaAdh: 0.9, rev: 'respondida' },
  ]
  const out: Registro[] = []
  const ts = (f: string, h: number, m = 0) => new Date(`${f}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime()
  const poner = <K extends Clase>(clase: K, id: string, atletaId: string | null, datos: Contenidos[K], at: number, autor: string) => { out.push({ clase, id, atletaId, datos, at, autor }) }

  P.forEach((p, n) => {
    const r = azar(101 + n * 77), alta = sumar(lunes(ref), -7 * p.sem), rut = p.rutina(p.dias), die = p.id === 'a01' ? menuSemanal(p.kg, p.kcal, p.dias) : dieta(p.kg, p.kcal), rx = azar(900 + n), ry = azar(5000 + n), litros = Math.round(p.kg * 0.4) / 10
    if (p.id === 'a01') for (const q of rut.dias.slice(0, 3)) q.items[0].video = true
    poner('atleta', p.id, p.id, { nombre: p.n, nivel: p.nivel, fase: p.fase, objetivo: p.obj, alta, ritmo: p.ritmo, volumen: VOL(p.nivel === 'principiante' ? 0.5 : p.nivel === 'intermedio' ? 0.85 : 1.05), pasos: 9000, activo: true, /* el primero, sin elegir: así se ve la pregunta */ ...(n > 0 && { sexo: [1, 3, 5, 7, 9, 11].includes(n) ? 'mujer' as const : 'hombre' as const }), metas: { agua: litros, sueno: 7.5 }, ...(p.comp && { competicion: p.comp }), ...(p.lim && { limitaciones: p.lim }) }, ts(alta, 10), PREPARADOR)

    if (p.id === 'a01') { // un bloque de seis semanas por la cuarta, con todo lo que permite la app
      const fases: [string, string, number, number?][] = [['Referencias', 'Apunta los pesos reales. Esta semana no se fuerza nada.', 2, 3], ['Sobrecarga', 'Sube repeticiones o el mínimo peso, con la misma técnica.', 2], ['Intensificación', 'Entran las técnicas en la última serie de los aislados.', 1, 2], ['Consolidación', 'Aprieta en la última serie de los ejercicios de aislamiento.', 1], ['Pico', 'Es la semana más dura. Descansa bien entre series.', 0, 1]]
      rut.bloque = { inicio: sumar(lunes(ref), -21), semanas: [...fases.map(([nombre, nota]) => ({ nombre, nota })), { nombre: 'Descarga', nota: 'Menos series y sin llegar al fallo. Toca recuperar.', descarga: true }] }
      for (const q of rut.dias) q.items = q.items.map((i, k) => { const aisla = k >= q.items.length - 2, ps: PautaSemana[] = fases.map(([, , rir, rirMax], w) => ({ series: Array.from({ length: i.series }, (_, s) => ({ repMin: i.repMin, repMax: i.repMax, ...(aisla && s === i.series - 1 && w > 1 ? { rir: 0 } : { rir, ...(rirMax && { rirMax }) }) })), ...(aisla && k === q.items.length - 1 && w > 1 && { tecnica: { tipo: w % 2 ? 'myo' : 'rp' } as const }) })); return conSemanas(i, [...ps, pautaDescarga(ps[1]!)]) })
    }

    // Rutina: versión inicial y ajuste a mitad de camino, con su motivo
    const v1: Rutina = p.id === 'a01' ? sinBloque(structuredClone(rut), 1) : structuredClone(rut), cambio = sumar(alta, Math.floor(p.sem / 2) * 7)
    const uno = v1.dias[0].items, sale = uno[uno.length - 1]
    sale.series = Math.max(1, sale.series - 1); v1.dias[1].items[1].repMin += 2; v1.dias[1].items[1].repMax += 2
    const plan = (id: string, tipo: Plan['tipo'], estado: Plan['estado'], version: number, motivo: string, contenido: Plan['contenido'], antes: Plan['contenido'] | null, f: string, basadoEn: string | null) =>
      poner('plan', id, p.id, { tipo, estado, version, motivo, contenido, basadoEn, creado: new Date(ts(f, 9)).toISOString(), ...(estado !== 'borrador' && { aprobado: new Date(ts(f, 10)).toISOString() }), cambios: diferencias(antes, contenido, tipo, EJ, AL), ...(estado === 'activo' && tipo === 'rutina' && (CADUCA[p.id] !== undefined || rut.bloque) && { hasta: rut.bloque ? sumar(rut.bloque.inicio, 41) : sumar(ref, CADUCA[p.id]!) }) }, ts(f, 10), PREPARADOR)
    plan(`${p.id}-r1`, 'rutina', 'anterior', 1, 'Punto de partida según tu nivel, los días que tienes y tu objetivo.', v1, null, alta, null)
    plan(`${p.id}-r2`, 'rutina', 'activo', 2, `Has cumplido bien las primeras semanas. Añado una serie de ${EJ.get(sale.ejercicioId)!.nombre.toLowerCase()} y bajo el rango en ${EJ.get(v1.dias[1].items[1].ejercicioId)!.nombre.toLowerCase()} para que trabajes con más carga.`, rut, v1, cambio, `${p.id}-r1`)
    const d1 = dieta(p.kg, p.kcal + (p.peso < 0 ? 2 : -2))
    plan(`${p.id}-d1`, 'dieta', 'anterior', 1, 'Calorías iniciales calculadas con tu peso y tu actividad. Las ajustaremos con tu evolución.', d1, null, alta, null)
    plan(`${p.id}-d2`, 'dieta', 'activo', 2, p.peso < 0 ? 'El ritmo de bajada se frenó dos semanas seguidas. Recorto un poco los hidratos y mantengo la proteína.' : 'Tu peso no se movía y el objetivo es subir despacio. Aumento algo los hidratos.', die, d1, sumar(cambio, 7), `${p.id}-d1`)
    if (p.id === 'a05') {
      const b = structuredClone(rut); b.dias[0].items[0] = { ...b.dias[0].items[0], ejercicioId: 'press-banca' }; b.dias[1].items[1].series = 4
      plan(`${p.id}-r3`, 'rutina', 'borrador', 0, 'Tres semanas sin mejorar en el press inclinado. Cambio el ejercicio y subo una serie de jalón.', b, rut, sumar(ref, -1), `${p.id}-r2`)
    }

    // Sesiones, peso y comidas
    const ult = sumar(ref, -(p.parado ?? 1)), ini = alta
    let kg = p.kg - (p.peso / 100) * p.kg * p.sem
    for (let f = ini, d = 0; f < ref; f = sumar(f, 1), d++) {
      kg += (p.peso / 100 / 7) * kg
      const entreno = rut.dias.find((x) => x.dia === diaSemana(f)), sem = Math.floor(d / 7)
      const comidas: Record<string, boolean> = {}, m: Record<string, number> = { peso: ts(f, 8), pasos: ts(f, 22) }
      for (const c of dietaDe(die, rut, f)!.comidas) { comidas[c.id] = r() < p.dietaAdh; m['c:' + c.id] = ts(f, 21) }
      const dia: Dia = { fecha: f, comidas, pasos: Math.round(7200 + r() * 4500), m }
      if (rx() < 0.22) { const [al, gr, li] = FUERA[Math.floor(rx() * FUERA.length)]!, a = AL.get(al)!, k = gr / 100, id = `x${d}`; dia.extras = { [id]: { id, nombre: a.nombre, alimentoId: al, gramos: gr, kcal: Math.round(a.kcal * k), p: Math.round(a.p * k), h: Math.round(a.h * k), g: Math.round(a.g * k), ...(li && { libre: true }), at: ts(f, 21) } } }
      if (ry() < p.dietaAdh) {
        const cans = p.id === 'a02' && sem >= p.sem - 2 ? 2 : 0, e10 = (b: number) => Math.max(0, Math.min(10, Math.round(b + (ry() - 0.5) * 3)))
        Object.assign(dia, { agua: Math.round((litros * (0.72 + ry() * 0.42)) * 4) / 4, sueno: Math.round((6.6 + ry() * 1.6 - cans * 0.4) * 2) / 2, calidad: e10(7.2 - cans), energia: e10(7.4 - cans), hambre: e10(p.peso < 0 ? 5.5 : 3), estres: e10(3.6 + cans), digestion: e10(8), molestia: false, dieta: ry() < p.dietaAdh ? 'si' : 'parcial' })
        for (const k of ['agua', 'sueno', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta']) m[k] = ts(f, 22)
      }
      if (r() < 0.86) dia.peso = Math.round((kg + (r() - 0.5) * 0.9) * 10) / 10
      poner('dia', `${p.id}:${f}`, p.id, dia, ts(f, 22), p.id)
      if (!entreno || f > ult || r() > p.adh) continue
      const efSem = p.frena !== undefined ? Math.min(sem, p.sem - p.frena) : sem, cae = p.id === 'a02' && sem >= p.sem - 2 ? 0.94 : 1
      const ser: Record<string, Serie> = {}, t0 = ts(f, 18, 30); let t = t0, o = 0
      for (const i of entreno.items) {
        const e = EJ.get(i.ejercicioId)!, salto = e.salto || 1
        const ideal = p.kg * (BASE[i.ejercicioId] ?? 0.3) * p.fuerza * 0.9 * (1 + p.mejora * efSem) * cae
        const carga = i.ejercicioId === 'dominadas' && p.fuerza < 0.9 ? 0 : Math.max(salto, Math.floor(ideal / salto + 0.2) * salto)
        for (let s = 0; s < i.series; s++) {
          t += (i.descanso + 45) * 1000
          const obj = ideal * (1 + (i.repMin + 1 + i.rir) / 30), reps = carga ? Math.max(3, Math.round(30 * (obj / carga - 1) - i.rir + 0.3 - s * 0.45 + (r() - 0.5) * 0.7)) : Math.round(i.repMin + efSem * 0.25 - s * 0.5 + r())
          const id = `${p.id}-${f}-${i.id}-${s}`
          ser[id] = { id, ejercicioId: i.ejercicioId, itemId: i.id, orden: o++, kg: carga, reps, rir: Math.max(0, i.rir - (cae < 1 ? 1 : 0) + (r() < 0.25 ? 1 : 0) - (r() < 0.2 ? 1 : 0)), at: t }
        }
      }
      const ses: Sesion = { planId: f < cambio.slice(0, 10) ? `${p.id}-r1` : `${p.id}-r2`, diaId: entreno.id, nombre: entreno.nombre, fecha: f, inicio: t0, fin: t + 6e4, esfuerzo: cae < 1 ? 9 : 7 + Math.round(r()), previstas: entreno.items.reduce((a, i) => a + i.series, 0), series: ser, m: { fin: t, esfuerzo: t } }
      poner('sesion', `${p.id}-s-${f}`, p.id, ses, t, p.id)
    }

    // Medidas cada seis semanas. El cuerpo cambia despacio y de acuerdo con lo que hace el peso
    for (let s = 0; s * 7 < p.sem * 7; s += 6) {
      const f = sumar(alta, s * 7), k = Math.sqrt(p.kg / 80), pct = p.peso * s, u = (b: number, dieta: number, mus: number) => Math.round((b * k * (1 + (pct * dieta + p.mejora * 100 * s * mus) / 100) + (ry() - 0.5) * 0.3) * 10) / 10
      const v = { cuello: u(38.5, 0.3, 0.02), hombros: u(121, 0.3, 0.1), pecho: u(103, 0.4, 0.1), 'brazo-d': u(36.4, 0.3, 0.2), 'brazo-i': u(36.1, 0.3, 0.2), 'antebrazo-d': u(29.6, 0.2, 0.1), 'antebrazo-i': u(29.3, 0.2, 0.1), cintura: u(83, 1.1, 0), abdomen: u(87, 1.2, 0), cadera: u(99, 0.6, 0.05), 'muslo-d': u(59, 0.4, 0.15), 'muslo-i': u(58.6, 0.4, 0.15), 'gemelo-d': u(38.2, 0.2, 0.05), 'gemelo-i': u(38, 0.2, 0.05) }
      poner('medida', `${p.id}:med:${f}`, p.id, { fecha: f, v, fotos: {}, m: Object.fromEntries(Object.keys(v).map((q) => ['v:' + q, ts(f, 9)])) }, ts(f, 9), p.id)
      if (p.id !== 'a08' || s + 6 < p.sem) poner('aplazada', `${p.id}:apl:med:${f}`, p.id, { clave: 'med:' + f, hasta: '2099-12-31' }, ts(f, 20), PREPARADOR)
    }

    // Revisiones semanales y respuestas
    const hasta = p.rev === 'falta' ? p.sem - 3 : p.sem - 1
    for (let s = 0; s <= hasta; s++) {
      const semana = sumar(alta, s * 7), ultima = s === hasta, v = (b: number) => Math.max(1, Math.min(5, Math.round(b + (r() - 0.5) * 1.8)))
      const env = ultima ? sumar(ref, -Math.max(1, Math.min(3, diaSemana(ref) - 1))) : sumar(semana, 7), id = `${p.id}-rev-${semana}`
      const rev: Revision = { semana, energia: v(3.8), sueno: v(3.6), hambre: v(p.peso < 0 ? 3.2 : 2), estres: v(2.6), agujetas: v(2.4), dieta: v(1 + p.dietaAdh * 4), molestias: '', comentario: ['Buena semana, he podido con todo.', 'Más cansancio de lo normal el jueves.', 'He subido repeticiones en los básicos.', 'Una comida fuera, el resto según el plan.'][Math.floor(r() * 4)], enviada: new Date(ts(env, 20)).toISOString(), ...(ultima ? p.est : {}) }
      poner('revision', id, p.id, rev, ts(env, 20), p.id)
      if (!(ultima && p.rev === 'pendiente')) poner('respuesta', `${id}-resp`, p.id, { revisionId: id, texto: ['Muy bien. Mantén el plan una semana más y prioriza dormir.', 'Se nota la constancia. Sigue anotando el RIR real de cada serie.', 'Buen trabajo. La semana que viene busca una repetición más en el primer ejercicio.'][s % 3], at: new Date(ts(env, 21, 15)).toISOString() }, ts(env, 21, 15), PREPARADOR)
    }
    if (n < 4) poner('nota', `${p.id}-n1`, p.id, { texto: ['Responde bien a poco volumen de pecho.', 'Vigilar el sueño: es lo primero que se le cae en preparación.', 'Viaja por trabajo a final de mes.', 'Grabar el press para revisar la posición del hombro.'][n], at: new Date(ts(sumar(ref, -12), 12)).toISOString() }, ts(sumar(ref, -12), 12), PREPARADOR)
    // Lo que el preparador guarda para sí: cobros, decisiones y una prueba
    const nota = (id: string, texto: string, f: string) => poner('nota', id, p.id, { texto, at: new Date(ts(f, 12)).toISOString() }, ts(f, 12), PREPARADOR), cada = n % 5 === 3 ? 3 : 1, cuesta = cada === 3 ? 16500 : 6000
    if (p.id !== 'a12') {
      nota(PLAN_COBRO + p.id, JSON.stringify({ centimos: cuesta, meses: cada, desde: alta, concepto: cada === 3 ? 'Asesoría trimestral' : 'Asesoría mensual', ...(p.id === 'a08' && { hasta: sumar(ref, 9) }) }), alta)
      for (let k = 0; ; k++) { const v = masMeses(alta, k * cada); if (v > ref) break; nota(idCuota(p.id, v), JSON.stringify({ centimos: cuesta, vence: v, cobro: p.id === 'a03' && masMeses(alta, (k + 1) * cada) > ref ? '' : [sumar(v, k % 3), sumar(ref, -1)].sort()[0], concepto: cada === 3 ? 'Asesoría trimestral' : 'Asesoría mensual', anulada: false }), v) }
    }
    const sem0 = (k: number) => sumar(lunes(ref), -7 * k)
    if (p.id === 'a05') nota(DECISION + 'a05-1', redactar({ semana: sem0(4), fecha: sumar(ref, -1), accion: 'Ajustar entrenamiento', motivo: 'Lleva tres semanas parado en press inclinado. Bajo dos series de pecho y mantengo cargas para ver si recupera mejor.', planes: 'rutina v2, dieta v2', resultado: '' }), sem0(3))
    if (p.id === 'a07') nota(DECISION + 'a07-1', redactar({ semana: sem0(6), fecha: sem0(3), accion: 'Ajustar nutrición', motivo: 'Baja al ritmo previsto y con hambre moderada. Subo hidratos antes de entrenar sin cambiar el total.', planes: 'rutina v2, dieta v2', resultado: 'Entrena con más energía y el ritmo de bajada sigue igual.' }), sem0(5))
    if (p.id === 'a10') nota(PRUEBA + 'a10-1', JSON.stringify({ hipotesis: 'Con un 20 % más de series de hombro debería notarse en las elevaciones sin perder en los básicos.', opcion: { volumen: 120, musculo: 'deltoides_lateral', semanas: 4 }, que: '120 % de las series de deltoides lateral', mira: 'fuerza', inicio: sem0(4), resultado: '', decision: '' }), sem0(4))
    // Tareas, objetivo y conversación
    const tarea = (id: string, t: Omit<Tarea, 'activa' | 'creada'>, f: string) => poner('tarea', `${p.id}-${id}`, p.id, { ...t, creada: f, activa: true }, ts(f, 11), PREPARADOR)
    tarea('t1', { titulo: 'Caminar 9.000 pasos', repetir: 'diaria' }, sumar(ref, -13))
    for (let f = sumar(ref, -13); f < ref; f = sumar(f, 1)) if (r() < p.adh * 0.85) poner('cumplida', `${p.id}-t1:${f}`, p.id, { tareaId: `${p.id}-t1`, periodo: f, hecha: true, at: new Date(ts(f, 21)).toISOString() }, ts(f, 21), p.id)
    if (n % 3 === 0) tarea('t2', { titulo: 'Grabar una serie de press de lado', detalle: 'La última serie, con el móvil a la altura del banco.', repetir: 'una', para: sumar(ref, n ? -2 : 2) }, sumar(ref, -5))
    if (p.fase === 'definición' || p.fase === 'volumen') poner('objetivo', `${p.id}-o1`, p.id, { tipo: 'peso', titulo: p.peso < 0 ? 'Bajar de peso sin prisa' : 'Subir de peso despacio', desde: Math.round((p.kg - (p.peso / 100) * p.kg * p.sem) * 10) / 10, meta: Math.round((p.kg + (p.peso / 100) * p.kg * 5) * 10) / 10, para: sumar(ref, 35), estado: 'abierto', creado: alta }, ts(alta, 12), PREPARADOR)
    const marca = Math.ceil((p.kg * 0.95 * p.fuerza * 1.02) / 2.5) * 2.5
    if (p.nivel !== 'principiante') poner('objetivo', `${p.id}-o2`, p.id, { tipo: 'marca', titulo: `Press banca ${num(marca, 2)} kg × 5`, ejercicioId: 'press-banca', meta: marca, reps: 5, desde: Math.max(20, Math.round((marca * 0.8) / 2.5) * 2.5), estado: 'abierto', creado: alta }, ts(alta, 12), PREPARADOR)
    const charla: [boolean, string, number, number][] = p.id === 'a01' ? [[false, 'He dejado el press en 72,5 porque la última se me atascó.', -2, 20], [true, 'Bien hecho. Quédate ahí hasta sacar 8 en todas y entonces subimos.', -2, 21], [false, 'Hecho. Mañana me toca torso.', -1, 19], [true, 'Perfecto. Grábame la última serie de press, quiero ver el recorrido.', -1, 22]]
      : p.id === 'a04' ? [[false, 'Me molesta un poco el hombro al bajar en el press. ¿Lo dejo?', -1, 18]] : p.id === 'a08' ? [[true, '¿Qué tal la semana?', -3, 10], [false, 'Muy bien, aunque la prensa siempre está ocupada.', -3, 12]] : []
    charla.forEach(([mio, texto, d, h], i) => mensajes.push({ id: `${p.id}-m${i}`, atletaId: p.id, autorId: mio ? PREPARADOR : p.id, texto, creado: new Date(ts(sumar(ref, d), h)).toISOString(), leido: i === charla.length - 1 ? null : new Date(ts(sumar(ref, d), h, 30)).toISOString() }))
    // Arena: lo que el preparador reconoce a mano y las lecciones leídas
    const FIRMA = 'M22 74Q40 28 46 57Q52 86 59 63Q66 40 73 59Q80 78 88 65Q96 52 104 66Q112 80 119 55Q126 30 132 57Q138 84 147 71Q156 58 164 68Q172 78 181 66Q190 54 199 65Q208 76 218 68Q228 60 249 63L270 66', medalla = (id: string, dias: number, m: { titulo: string; motivo: string; dedicatoria?: string; forma: 'escudo' | 'disco' | 'hexagono' | 'estrella'; metal: 'bronce' | 'plata' | 'oro' }) => { const f = sumar(ref, -dias); poner('reconocimiento', `${p.id}-rec-${id}`, p.id, { tipo: 'medalla', ...m, fecha: f, de: 'Sergio Sayago', firma: FIRMA }, ts(f, 20), PREPARADOR) }
    const valida = (nodo: string, dias: number, nota?: string) => { const f = sumar(ref, -dias); poner('reconocimiento', `${p.id}:maestria:${nodo}`, p.id, { tipo: 'maestria', nodo, fecha: f, de: 'Sergio Sayago', ...(nota && { nota }) }, ts(f, 20), PREPARADOR) }
    const lee = (...ls: string[]) => ls.forEach((l, i) => { const f = sumar(ref, -40 + i * 9); poner('vitrina', `${p.id}:vitrina:lec:${l}`, p.id, { tipo: 'leccion', leccion: l, fecha: f }, ts(f, 21), p.id) })
    if (p.id === 'a01') {
      medalla('1', 38, { titulo: 'Preguntar a tiempo', motivo: 'Bajaste el peso cuando la técnica se rompía, sin que nadie te lo dijera.', forma: 'hexagono', metal: 'plata' })
      medalla('2', 2, { titulo: 'Once semanas', motivo: 'Has sostenido el plan entero en el trimestre más cargado de trabajo que has tenido.', dedicatoria: 'Lo difícil no era la barra, era venir. Y has venido.\nSeguimos.', forma: 'escudo', metal: 'oro' })
      valida('tec:empuje', 30, 'Recorrido completo y escápulas quietas.'); valida('tec:bisagra', 12); lee('rir', 'descarga', 'sueno', 'proteina')
      poner('objetivo', 'a01-o3', p.id, { tipo: 'libre', titulo: 'Seis semanas con el registro completo', estado: 'logrado', logrado: sumar(ref, -20), creado: alta }, ts(sumar(ref, -20), 12), PREPARADOR)
    }
    if (p.id === 'a02') { valida('tec:sentadilla', 21, 'Profundidad estable en las cuatro series.'); lee('rir') }
  })
  // Un alta reciente: ha respondido el cuestionario y todavía no tiene plan
  poner('atleta', 'a13', 'a13', { nombre: 'Olga Marín', nivel: 'principiante', fase: 'mantenimiento', objetivo: '', alta: sumar(ref, -3), ritmo: [-0.3, 0.3], volumen: {}, activo: true }, ts(sumar(ref, -3), 10), PREPARADOR)
  poner('inicial', 'a13:inicial', 'a13', { busca: 'ganar', meta: 'Ganar fuerza y mejorar la espalda y el glúteo.', experiencia: 'de1a3', dias: [1, 2, 4, 5], minutos: 60, lugar: 'gimnasio', prioridades: ['espalda', 'gluteo'], gusta: 'Hip thrust', evita: 'Burpees', lesiones: 'A veces me molesta la rodilla izquierda al bajar mucho', comidas: 4, horario: 'tarde', alergias: 'Lactosa', noCome: 'Coliflor', trabajo: 'sentado', sueno: 7, alturaCm: 165, nacimiento: 1995, sexo: 'mujer', peso: 61.5, enviada: new Date(ts(sumar(ref, -1), 19)).toISOString() }, ts(sumar(ref, -1), 19), 'a13')
  estudioDemo(ref, ts, poner); cineDemo(ref, ts, poner, out)
  if (conHibrido) out.push(...hibrido(ref))
  return { registros: out, mensajes }
}
/** Coaching Studio en marcha: un ciclo a medias en Marcos, otro cerrado en Elena y una serie sin mirar en Carmen */
function estudioDemo(ref: string, ts: (f: string, h: number, m?: number) => number, poner: <K extends Clase>(clase: K, id: string, atletaId: string | null, datos: Contenidos[K], at: number, autor: string) => void) {
  const en = (d: number, h: number, m = 0) => new Date(ts(sumar(ref, d), h, m)).toISOString(), at = (d: number, h: number, m = 0) => ts(sumar(ref, d), h, m)
  const toma = (a: string, n: number, d: number, ejercicioId: string, mini: string, mas: Partial<Toma>) => poner('toma', `${a}-tm${n}`, a, { ejercicioId, archivo: { ruta: `${a}/muestra-${n}.webm`, dur: 8, ancho: 360, alto: 640 }, mini, angulo: 'diagonal', fecha: sumar(ref, d), creada: en(d, 19), lista: en(d, 19, 2), ...mas }, at(d, 19), a)
  const lineas = (y: number): Figura[] => [{ id: 'f1', tipo: 'linea', c: 0, g: 2, p: [1200, y, 7600, y], en: 3, dura: 2 }, { id: 'f2', tipo: 'flecha', c: 1, g: 2, p: [6900, 4600, 6900, y - 200], en: 3, dura: 2 }]
  // Marcos: corregido, le falta volver a grabar; y una serie de press recién llegada
  toma('a01', 1, -6, 'sentadilla', MINI1, { serie: { kg: 100, reps: 6, rir: 2 }, nota: '¿Bajo lo suficiente?' })
  toma('a01', 3, -1, 'press-banca', MINI3, { serie: { kg: 72.5, reps: 7, rir: 1 } })
  poner('correccion', 'a01-co1', 'a01', { ejercicioId: 'sentadilla', tomaId: 'a01-tm1', titulo: 'Un palmo más abajo', texto: 'Te quedas corto. Baja hasta que la cadera pase la rodilla y sube desde ahí, sin rebotar.', errores: ['Poca profundidad'], figuras: lineas(6300), apuntes: [{ id: 'p1', en: 1.2, texto: 'Aquí ya frenas la bajada.' }, { id: 'p2', en: 3, texto: 'La cadera tiene que llegar a esta línea.' }], estado: 'enviada', creada: en(-5, 9), enviada: en(-5, 9, 20), para: sumar(ref, 2), lista: en(-5, 9, 20) }, at(-5, 9, 20), PREPARADOR)
  poner('eco', 'a01-ec1', 'a01', { ejercicioId: 'sentadilla', texto: 'Baja un palmo más y sube sin rebotar.', cuando: 'antes', correccionId: 'a01-co1', activa: true, creada: en(-5, 9, 20), lista: en(-5, 9, 20) }, at(-5, 9, 20), PREPARADOR)
  poner('acuse', 'ac-a01-co1', 'a01', { sobre: 'a01-co1', tipo: 'correccion', primera: en(-5, 13), ultima: en(-4, 18), veces: 2, respuesta: 'entendida', at: en(-5, 13, 2) }, at(-4, 18), 'a01')
  // Carmen: la primera que manda, sin mirar
  toma('a04', 4, -1, 'press-banca', MINI3, { serie: { kg: 25, reps: 9, rir: 3 }, nota: 'No sé si toco bien el pecho.' })
  // Elena: dos vueltas y conseguida
  toma('a08', 6, -34, 'sentadilla', MINI1, { serie: { kg: 47.5, reps: 8, rir: 2 } })
  toma('a08', 5, -20, 'sentadilla', MINI2, { serie: { kg: 47.5, reps: 8, rir: 2 }, de: 'a08-co1', nota: 'Esta vez he bajado más.' })
  poner('correccion', 'a08-co1', 'a08', { ejercicioId: 'sentadilla', tomaId: 'a08-tm6', titulo: 'Baja hasta el final', texto: 'Mismo peso, pero llega abajo. Prefiero dos repeticiones menos y enteras.', errores: ['Poca profundidad'], figuras: lineas(6300), apuntes: [], estado: 'enviada', creada: en(-33, 10), enviada: en(-33, 10, 15), lista: en(-33, 10, 15) }, at(-33, 10, 15), PREPARADOR)
  poner('acuse', 'ac-a08-co1', 'a08', { sobre: 'a08-co1', tipo: 'correccion', primera: en(-33, 14), ultima: en(-19, 11), veces: 3 }, at(-19, 11), 'a08')
  poner('pasaporte', 'a08:pas:sentadilla', 'a08', { ejercicioId: 'sentadilla', criterios: [{ id: 'k1', nombre: 'Profundidad' }, { id: 'k2', nombre: 'Rodillas en línea con el pie' }], mejor: 'a08-tm5', reevaluar: sumar(ref, 22) }, at(-20, 21), PREPARADOR)
  poner('evaluacion', 'a08-ev1', 'a08', { ejercicioId: 'sentadilla', tomaId: 'a08-tm5', correccionId: 'a08-co1', veredicto: 'conseguida', notas: { k1: 3, k2: 2 }, texto: 'Ahora sí. Sube peso con calma y no pierdas esto.', at: en(-20, 21) }, at(-20, 21), PREPARADOR)
  poner('plantilla', 'ind-1', null, { tipo: 'indicacion', nombre: 'Baja un palmo más', creada: sumar(ref, -40), texto: 'Baja un palmo más y sube sin rebotar.', ejercicioId: 'sentadilla', error: 'Poca profundidad' }, at(-40, 10), PREPARADOR)
  poner('plantilla', 'ind-2', null, { tipo: 'indicacion', nombre: 'Hombros atrás', creada: sumar(ref, -30), texto: 'Hombros atrás y abajo antes de sacar la barra.', ejercicioId: 'press-banca', error: 'Hombros adelantados' }, at(-30, 10), PREPARADOR)
}
/** Una revisión montada con sus propios datos, señalada encima. Sin voz: en la demostración nadie habla por el preparador. */
function cineDemo(ref: string, ts: (f: string, h: number, m?: number) => number, poner: <K extends Clase>(clase: K, id: string, atletaId: string | null, datos: Contenidos[K], at: number, autor: string) => void, out: Registro[]) {
  const l = sumar(lunes(ref), -7), at = ts(sumar(ref, -1), 9), cuando = new Date(at).toISOString(), ej = new Map(EJERCICIOS.map((e) => [e.id, e]))
  for (const id of ['a01', 'a08']) {
    const x = expediente(id, out.filter((r) => r.atletaId === id), ref); if (!x) continue
    const escenas = proponer(x, l, ej).filter((e) => e.id !== 'siguiente'), v = escenas.find((e) => e.tipo === 'video')
    escenas.push({ id: 'texto-demo', tipo: 'texto', titulo: 'Para la semana que viene', puntos: ['Mantén los kilos y busca una repetición más en cada serie.', 'Duerme una hora más las noches antes de pierna.'] })
    const figuras: Figura[] = v && id === 'a01' ? [{ id: 'd1', tipo: 'circulo', c: 0, g: 2, p: [5300, 4500, 6500, 5300], en: 0, dura: -1, esc: v.id }] : []
    poner('cine', `${id}-ci1`, id, { titulo: `Semana del ${rango(l)}`, semana: l, escenas, figuras, estado: 'enviada', creada: cuando, enviada: cuando, lista: cuando }, at, PREPARADOR)
  }
}
