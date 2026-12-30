import type { Ejercicios, Expediente } from './analisis.ts'
import { planDeHoy } from './analisis.ts'
import { semanaBloque } from './bloque.ts'
import { diasEntre, sumar } from './fechas.ts'
import { FOTOS, type Foto, type Tema } from './fotos-sayago.ts'
import type { DiaRutina, Musculo, Rutina } from './tipos.ts'

/** Qué se quiere ver en las fotos. Vive en el dispositivo: es un gusto, no un dato del cliente. */
export type Gusto = 'variado' | 'hombre' | 'mujer' | 'material'
export type Momento = 'antes' | 'durante' | 'despues' | 'descanso' | 'pausa' | 'noche'

/** De qué zona es cada músculo. El manguito y los erectores acompañan: no deciden la foto de un día por sí solos. */
const ZONA: Record<Musculo, Tema> = {
  pecho_superior: 'pecho', pecho_medio: 'pecho', dorsal: 'espalda', trapecio_medio: 'espalda', trapecio_superior: 'espalda', lumbar: 'espalda', manguito: 'hombro', deltoides_anterior: 'hombro', deltoides_lateral: 'hombro', deltoides_posterior: 'hombro',
  biceps: 'brazos', braquial: 'brazos', triceps: 'brazos', antebrazo: 'brazos', abdomen: 'core', oblicuos: 'core', serrato: 'core',
  gluteo_mayor: 'gluteo', gluteo_medio: 'gluteo', cuadriceps: 'cuadriceps', isquios: 'femoral', aductores: 'cuadriceps', gemelos: 'pierna', soleo: 'pierna', tibial: 'pierna',
}
const TREN: Partial<Record<Tema, 'torso' | 'pierna'>> = { pecho: 'torso', espalda: 'torso', hombro: 'torso', brazos: 'torso', gluteo: 'pierna', cuadriceps: 'pierna', femoral: 'pierna', pierna: 'pierna' }

/** El volumen manda, no el nombre del día: series de cada zona, contando enteras las del músculo principal */
export function reparto(d: Pick<DiaRutina, 'items'>, ej: Ejercicios) {
  const z = new Map<Tema, number>(); let total = 0
  for (const i of d.items) { const m = ej.get(i.ejercicioId)?.primarios[0]; if (!m) continue; const t = ZONA[m]; z.set(t, (z.get(t) ?? 0) + i.series); total += i.series }
  return { total, zonas: [...z].map(([t, n]) => ({ t, n, k: n / total })).sort((a, b) => b.n - a.n) }
}
/** Lo que representa el día, de lo más ajustado a lo más general. Una zona manda si se lleva casi la mitad; si no, la foto es de conjunto. */
export function temasDe(d: Pick<DiaRutina, 'items'>, ej: Ejercicios): Tema[] {
  const { zonas, total } = reparto(d, ej); if (!total) return ['gimnasio']
  const de = (tren: 'torso' | 'pierna') => zonas.reduce((a, z) => a + (TREN[z.t] === tren ? z.k : 0), 0), arriba = de('torso'), abajo = de('pierna'), r: Tema[] = [], pon = (...t: Tema[]) => { for (const q of t) if (!r.includes(q)) r.push(q) }
  const uno = zonas[0]!, k = (t: Tema) => zonas.find((z) => z.t === t)?.k ?? 0, tira = k('espalda') > 0 && k('pecho') < 0.15, empuja = k('pecho') + k('hombro') >= 0.5 && k('espalda') < 0.15
  if (uno.k >= 0.45) pon(uno.t)
  if (arriba >= 0.25 && abajo >= 0.25) pon('completo')
  if (abajo >= 0.7) pon(uno.t, 'pierna'); else if (arriba >= 0.6) { if (empuja) pon(uno.t, 'pecho'); else if (tira && uno.t !== 'brazos') pon('espalda'); pon('torso', uno.t) }
  pon(uno.t, 'gimnasio'); return r
}
/** Otra forma de entrenar que no pasa por las pesas. Sale del objetivo que ha escrito el preparador y de lo que pone el día. */
const DISCIPLINA: [RegExp, Tema][] = [[/\b(oposici|bomber|policia|guardia civil|pruebas fisicas|circuito de agilidad)/, 'oposicion'], [/\b(cuerda|trepa)/, 'cuerda'], [/\b(nataci|nadar|piscina)/, 'natacion'], [/\b(correr|carrera|running|maraton|10k|5k|series de \d+ ?m)/, 'carrera'], [/\b(bici|ciclis|spinning|bicicleta)/, 'cardio'], [/\b(calisten|dominadas|street workout)/, 'espalda'], [/\b(recuperaci|movilidad|estiramient|yoga)/, 'calma'], [/\b(powerlifting|fuerza maxima)/, 'fuerza']]
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const disciplinaDe = (t: string): Tema | null => DISCIPLINA.find(([r]) => r.test(llano(t)))?.[1] ?? null

/** Lo que persigue, para la foto de Progreso: sale del objetivo escrito por el preparador. Si no dice nada reconocible, trabajo de cuerpo entero. */
export function temasObjetivo(t: string): Tema[] {
  const q = llano(t), d = disciplinaDe(t); return d ? [d, 'completo'] : /\bfuerza\b/.test(q) ? ['fuerza', 'completo'] : /(perder|bajar|grasa|definir|definicion|adelgaz)/.test(q) ? ['cardio', 'completo'] : /(masa|volumen|hipertrofia|musculo|ganar)/.test(q) ? ['torso', 'completo'] : ['completo']
}
const cuenta = (t: string) => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
/** Primero que venga a cuento, luego a quién se quiere ver y, entre esas, las que enseñan un ejercicio que de verdad se hace hoy.
    La misma para el mismo día y estado, y otra la semana que viene: el turno lo da el calendario, sin guardar nada. */
export function elige(temas: Tema[], o: { fecha: string; hueco?: number; ids?: Map<string, number>; gusto?: Gusto; persona?: string }): Foto {
  const { fecha, hueco = 0, ids = new Map<string, number>(), gusto = 'variado', persona = '' } = o
  const deGusto = (xs: Foto[]) => { if (gusto === 'variado') return xs; const a = xs.filter((f) => f.quien === gusto), b = xs.filter((f) => f.quien === 'material'); return a.length ? a : b.length ? b : xs }
  const tema = temas.find((t) => FOTOS.some((f) => f.temas.includes(t))) ?? 'gimnasio', xs = deGusto(FOTOS.filter((f) => f.temas.includes(tema))), peso = (f: Foto) => Math.max(0, ...(f.ejs ?? []).map((e) => ids.get(e) ?? 0)), con = xs.filter((f) => peso(f) > 0)
  // con ejercicios de hoy en la foto mandan esas; las de los que más series llevan salen una de cada dos veces, nunca dos semanas seguidas la misma. Si solo hay una, se turna con las de su zona
  const top = Math.max(0, ...con.map(peso)), unas = con.length === 1 ? con : con.filter((f) => peso(f) === top), otras = (con.length === 1 ? xs : con).filter((f) => !unas.includes(f)), semana = Math.floor(diasEntre('2024-01-01', fecha) / 7)
  const turno = !con.length ? xs : !otras.length ? unas : Array.from({ length: Math.max(unas.length, otras.length) }, (_, i) => i < otras.length ? [unas[i % unas.length]!, otras[i]!] : [unas[i]!]).flat()
  return turno[(semana + hueco + cuenta(persona)) % turno.length]!
}

export interface Portada { foto: Foto; momento: Momento; /** zona que manda, para decirlo con palabras */ tema: Tema }
/** La foto de Hoy: según lo que toca, lo que ya se ha hecho y la hora */
export function portadaDe(x: Pick<Expediente, 'id' | 'ficha'>, r: Rutina | null, ej: Ejercicios, o: { fecha: string; hora: number; abierta?: boolean; /** qué sesión, si no es la del día */ sesion?: string | undefined; hecha?: boolean; parado?: boolean; /** hoy se ha dado por conseguido un objetivo: manda sobre lo demás */ logro?: boolean; gusto?: Gusto }): Portada {
  const base = { fecha: o.fecha, persona: x.id, gusto: o.gusto ?? 'variado' as Gusto }, dia = r && ((o.abierta && r.dias.find((q) => q.id === o.sesion)) || planDeHoy(r, o.fecha)), de = (temas: Tema[], momento: Momento, mas = {}): Portada => ({ foto: elige(temas, { ...base, ...mas }), momento, tema: temas[0]! })
  if (o.logro && !o.abierta) return de(['logro'], 'despues')
  if (o.parado && !o.abierta) return de(['calma', 'descanso'], 'pausa')
  if (!dia) return de(o.hora >= 20 ? ['noche', 'descanso'] : ['descanso'], o.hora >= 20 ? 'noche' : 'descanso', { hueco: diasEntre('2024-01-01', o.fecha) % 7 })
  if (o.hecha && !o.abierta) return de(o.hora >= 20 ? ['noche', 'hecho'] : ['hecho'], o.hora >= 20 ? 'noche' : 'despues', { hueco: r.dias.indexOf(dia) })
  return deDia(r, dia, ej, { ...base, momento: o.abierta ? 'durante' : 'antes' })
}
/** La de una sesión cualquiera: en Entreno y en el calendario, la misma que saldrá en Hoy ese día */
export function deDia(r: Rutina, dia: DiaRutina, ej: Ejercicios, o: { fecha: string; persona: string; gusto: Gusto; momento?: Momento }): Portada {
  const ids = new Map<string, number>(); for (const i of dia.items) ids.set(i.ejercicioId, Math.min(4, Math.max(ids.get(i.ejercicioId) ?? 0, i.series)))
  const otra = disciplinaDe(dia.nombre), descarga = semanaBloque(r, o.fecha)?.descarga, temas: Tema[] = [...(otra ? [otra] : []), ...(descarga ? ['calma' as Tema] : []), ...temasDe(dia, ej)]
  return { foto: elige(temas, { fecha: o.fecha, persona: o.persona, gusto: o.gusto, hueco: r.dias.findIndex((q) => q.id === dia.id), ids: descarga ? new Map() : ids }), momento: o.momento ?? 'antes', tema: temas[0]! }
}
/** Las que verá en los próximos siete días, para tenerlas aunque no haya cobertura: antes, después y de noche */
export function deLaSemana(x: Pick<Expediente, 'id' | 'ficha'>, r: Rutina, ej: Ejercicios, fecha: string, gusto: Gusto = 'variado'): Foto[] {
  const v = new Map<string, Foto>(); for (let i = 0; i < 7; i++) for (const [hora, hecha] of [[9, false], [18, true], [21, true]] as const) { const { foto } = portadaDe(x, r, ej, { fecha: sumar(fecha, i), hora, hecha, gusto }); v.set(foto.id, foto) }
  // y la de la Arena, que cambia cada día igual que la portada
  for (let i = 0; i < 7; i++) { const f = deArena(x.id, sumar(fecha, i)); v.set(f.id, f) }
  return [...v.values()]
}
/** El fondo del nivel en la Arena: material, sin nadie, que no compita con el número */
export const deArena = (persona: string, fecha: string) => elige(['gimnasio'], { fecha, persona, gusto: 'material' })
