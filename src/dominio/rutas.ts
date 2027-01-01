import type { Ejercicios, Expediente } from './analisis.ts'
import { minutosDe, senalesFatiga } from './analisis.ts'
import { finBloque, MAX_SEMANAS } from './bloque.ts'
import { DIAS, diasEntre, lunes, sumar } from './fechas.ts'
import { molestia } from './molestia.ts'
import { CAMINO, ENTORNO } from './notas.ts'
import { balanceBloque, porRenovar, siguienteBloque } from './renovar.ts'
import { MUSCULOS, type Atleta, type Ejercicio, type Equipo, type Grupo, type Inicial, type ItemRutina, type Musculo, type PautaSemana, type Rutina } from './tipos.ts'

/* La biblioteca privada del preparador: bloques ordenados en rutas. Aquí solo hay reglas; el contenido vive en el servidor y solo lo lee su dueño.
   Una plantilla no lleva fechas: dice qué toca cada vez que aparece una sesión. Al darla a alguien se reparte en semanas según los días que entrena. */
export type EstadoFicha = 'valida' | 'revisar' | 'duplicado' | 'incidencia'
export interface FichaBib {
  ref: string; v: number; estado: EstadoFicha; nombre: string; familia: string; ruta: string; /** orden dentro de la ruta; null fuera de ella */ paso: number | null; /** un bloque puede cubrir dos pasos */ hasta?: number; variante?: string
  fase: string; nivel: 0 | 1 | 2 | 3; dias: number[]; sesiones: number; apariciones: number; equipo: Equipo[]; minutos: number; vol: Partial<Record<Musculo, number>>
  /** cuántos ejercicios no traen esfuerzo, llevan algo interpretado, dejan elegir o vienen sin pauta */ avisos: { esfuerzo: number; dudas: number; huecos: number; faltan: number }
  igual?: string; motivo?: string; /** ruta que sigue al acabar esta */ luego?: string
}
export interface ItemBib { id: string; ejercicioId: string; descanso: number; ap: PautaSemana[]; textos?: string[]; nota?: string; grupo?: number; debil?: true }
export interface SesionBib { id: string; nombre: string; foco: string; items: ItemBib[] }
export interface Contenido { sesiones: SesionBib[]; apariciones: number; semanas: { descarga?: boolean; nombre?: string }[]; frecuencias: number[]; huecos: string[]; alternativas: Record<string, string[]> }
export const NIVELES = ['Principiante', 'Intermedio', 'Avanzado', 'Competición'] as const

// ——— Repartir ———
const REPARTO: Record<number, number[]> = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 7] }
/** Los días en que entrena, los más separados que se pueda si le sobran */
export function diasPara(n: number, suyos: number[] = []): number[] {
  const s = [...new Set(suyos)].sort((a, b) => a - b); if (s.length < n) return REPARTO[Math.min(7, Math.max(1, n))]!; if (s.length === n) return s
  let mejor = s.slice(0, n), nota = -1; const prueba = (i: number, xs: number[]) => { if (xs.length === n) { const h = xs.map((d, k) => k ? d - xs[k - 1]! : d + 7 - xs.at(-1)!), q = Math.min(...h) * 10 - Math.max(...h); if (q > nota) { nota = q; mejor = xs } return } for (let k = i; k < s.length; k++) prueba(k + 1, [...xs, s[k]!]) }; prueba(0, []); return mejor
}
/** Las sesiones van por orden y no vuelven a empezar cada lunes: con A y B y tres días sale A B A y luego B A B. Cada ejercicio avanza por las veces que aparece. */
export function desplegar(c: Contenido, dias: number[], inicio: string, nombre: string): Rutina {
  const f = dias.length, n = c.sesiones.length, total = n * c.apariciones, sem = Math.min(MAX_SEMANAS, Math.ceil(total / f)), toca = (w: number, j: number) => { const i = w * f + j; return i < total ? { s: i % n, a: Math.floor(i / n) } : null }
  const nada: PautaSemana = { series: [] }
  return {
    nombre, bloque: { inicio, semanas: Array.from({ length: sem }, (_, w) => { const v = dias.map((_, j) => toca(w, j)).filter((q) => q !== null), d = v.length > 0 && v.every((q) => c.semanas[q.a]?.descarga), t = v.find((q) => c.semanas[q.a]?.nombre); return { ...(d && { descarga: true }), ...(t && { nombre: c.semanas[t.a]!.nombre! }) } }) },
    dias: dias.map((dia, j) => { const cual = Array.from({ length: sem }, (_, w) => toca(w, j)), ss = [...new Set(cual.flatMap((q) => q ? [q.s] : []))], letra = (s: number) => c.sesiones[s]!.nombre
      return { id: `d${j + 1}`, dia, nombre: (ss.length === 1 ? [c.sesiones[ss[0]!]!.nombre, c.sesiones[ss[0]!]!.foco].filter(Boolean).join(': ') : `${letra(ss[0]!)}${ss.slice(1).map((s) => ` / ${letra(s).replace(/^Entreno /, '')}`).join('')}`).slice(0, 60),
        ...(ss.length > 1 && { intro: ss.map((s) => `${letra(s)}${c.sesiones[s]!.foco ? ` (${c.sesiones[s]!.foco.toLowerCase()})` : ''}: ${plural(cual.flatMap((q, w) => q?.s === s ? [w + 1] : []))}.`).join(' ').slice(0, 1500) }),
        items: ss.flatMap((s) => c.sesiones[s]!.items.map((i) => { const semanas = cual.map((q) => q?.s === s ? i.ap[q.a] ?? nada : nada); return itemDe(i, semanas, cual.map((q) => q?.s === s ? i.textos?.[q.a] ?? '' : ''), `${i.id}-${j + 1}`) })) } }),
  }
}
const plural = (w: number[]) => w.length === 1 ? `semana ${w[0]}` : `semanas ${w.slice(0, -1).join(', ')} y ${w.at(-1)}`
function itemDe(i: ItemBib, semanas: PautaSemana[], textos: string[], id: string): ItemRutina {
  const a = semanas.find((p) => p.series.length) ?? semanas[0]!, s = a.series[0] ?? { repMin: 8, repMax: 12, rir: 2 }
  const igual = (p: PautaSemana, q: PautaSemana) => JSON.stringify(p) === JSON.stringify(q)
  return { id, ejercicioId: i.ejercicioId, series: Math.max(1, a.series.length), repMin: s.repMin, repMax: s.repMax, rir: s.rir, descanso: i.descanso, ...(textos.some(Boolean) && { textos }), ...(i.nota && { nota: i.nota }), semanas: semanas.map((p, k) => k && igual(p, semanas[k - 1]!) ? null : p) }
}
/** Series por músculo y semana, de media: una por serie directa y media por indirecta */
export function volumenDe(r: Rutina, ej: Ejercicios): Partial<Record<Musculo, number>> {
  const v: Partial<Record<Musculo, number>> = {}, n = Math.max(1, r.bloque?.semanas.length ?? 1)
  for (const i of r.dias.flatMap((d) => d.items)) { const e = ej.get(i.ejercicioId); if (!e || i.tecnico) continue; let ult: PautaSemana | null = null, s = 0; for (let w = 0; w < n; w++) { ult = i.semanas?.[w] ?? ult; s += i.semanas ? ult?.series.length ?? i.series : i.series } s /= n; for (const m of e.primarios) v[m] = (v[m] ?? 0) + s; for (const m of e.secundarios) v[m] = (v[m] ?? 0) + s / 2 }
  return Object.fromEntries(Object.entries(v).map(([m, q]) => [m, Math.round(q * 2) / 2]))
}
/** Minutos de la sesión media. En una superserie el descanso se reparte. */
export function minutosPlan(c: Contenido): number {
  const ts = c.sesiones.map((s) => minutosDe(s.items.map((i) => { const k = i.grupo ? s.items.filter((q) => q.grupo === i.grupo).length : 1, ap = i.ap.filter((p) => p.series.length); return { series: ap.length ? ap.reduce((a, p) => a + p.series.length, 0) / ap.length : 0, descanso: i.descanso / k + (ap.length ? ap.reduce((a, p) => a + p.series.reduce((b, z) => b + (z.seg?.[1] ?? 0) / (z.seg && z.seg[1] >= 180 ? k : 1), 0) / Math.max(1, p.series.length), 0) / ap.length : 0) } }))); return ts.length ? Math.round(ts.reduce((a, b) => a + b, 0) / ts.length / 5) * 5 : 0
}

// ——— La persona ———
export type Razon = 'veto' | 'prefiere' | 'molesta' | 'falta'
export const RAZONES: Record<Razon | 'hoy', [string, string]> = { veto: ['No lo quiere', 'No se le vuelve a poner'], prefiere: ['Prefiere otro', 'Se cambia cuando haya uno igual de bueno'], molesta: ['Le molesta', 'Se aparta y la propuesta pide tu revisión'], falta: ['No lo hay en su gimnasio', 'Se guarda en ese gimnasio'], hoy: ['Solo esta vez', 'No se recuerda para otros bloques'] }
export interface Gimnasio { id: string; nombre: string; /** sin decir, todo */ equipo?: Equipo[]; /** ejercicios que allí no se pueden hacer */ sin?: string[] }
/** Lo que se recuerda de alguien para los próximos bloques. Solo lo ve el preparador. */
export interface Entorno { gimnasios: Gimnasio[]; actual?: string; ejercicios: Record<string, { razon: Exclude<Razon, 'falta'>; por?: string }> }
/** Qué se ha preparado, de qué bloque salió cada plan y qué se ha descartado */
export interface Camino { hist: { ref: string; v: number; planId: string; at: string }[]; fuera: { ref: string; con: string; at: string }[] }
const lee = <T,>(x: Pick<Expediente, 'notas' | 'id'>, k: string, vacio: T): T => { try { const t = x.notas.find((n) => n.id === k + x.id)?.texto; return t ? { ...vacio, ...JSON.parse(t) as T } : vacio } catch { return vacio } }
export const entornoDe = (x: Pick<Expediente, 'notas' | 'id'>): Entorno => lee(x, ENTORNO, { gimnasios: [], ejercicios: {} })
export const caminoDe = (x: Pick<Expediente, 'notas' | 'id'>): Camino => lee(x, CAMINO, { hist: [], fuera: [] })
/** Cabe en una nota: lo más antiguo se va */
export const escribeCamino = (c: Camino): string => { const q = { ...c, hist: c.hist.slice(-20), fuera: c.fuera.slice(-12) }; while (JSON.stringify(q).length > 2900 && (q.hist.length || q.fuera.length)) (q.hist.length > q.fuera.length ? q.hist : q.fuera).shift(); return JSON.stringify(q) }

const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Lo que carga de más una zona de la que ha hablado: no se quita solo, se avisa */
const ZONAS: [RegExp, string, Musculo[], RegExp][] = [
  [/hombro|manguito|clavicul/, 'el hombro', ['deltoides_anterior'], /press-militar|fondos|remo-menton|press-banca$|dominadas$/], [/lumbar|espalda baja|hernia|ciatica|disco/, 'la zona lumbar', ['lumbar'], /^sentadilla$|peso-muerto|rumano$|remo-barra|buenos-dias|remo-pendlay/],
  [/rodilla|menisco|rotul|ligamento/, 'la rodilla', [], /extension-cuad|sissy|zancada|hack|bulgara|^sentadilla$/], [/codo|epicondil/, 'el codo', [], /press-frances|curl-barra|extension-|fondos/], [/muneca|carpiano/, 'la muñeca', [], /curl-barra|press-banca$|flexiones/], [/cadera|ingle|pubalgia/, 'la cadera', [], /^sentadilla$|bulgara|zancada|peso-muerto-sumo|aduccion/],
]
const NADA = /^\W*(no|nada|ningun[oa]?|sin lesiones|no tengo.*)\W*$/i
const EQUIPOS: [RegExp, Equipo][] = [[/polea/, 'polea'], [/maquina/, 'máquina'], [/multipower|smith/, 'multipower'], [/mancuerna/, 'mancuernas'], [/\bbarra/, 'barra'], [/trx|suspension/, 'suspensión'], [/kettlebell|pesa rusa/, 'pesa rusa']]
/** Qué puede usar: el inventario de su gimnasio manda; si no hay, lo que contó en el cuestionario */
export function puedeUsar(x: Pick<Expediente, 'notas' | 'id' | 'inicial'>): (e: Ejercicio) => boolean {
  const en = entornoDe(x), g = en.gimnasios.find((q) => q.id === en.actual) ?? en.gimnasios[0], t = llano(x.inicial?.material ?? '')
  if (g) return (e) => (!g.equipo || e.equipo === 'peso corporal' || g.equipo.includes(e.equipo)) && !g.sin?.includes(e.id)
  if (x.inicial?.lugar === 'casa') { const hay = new Set<Equipo>(['peso corporal', ...EQUIPOS.flatMap(([re, q]) => re.test(t) ? [q] : [])]); return (e) => hay.has(e.equipo) && (e.equipo !== 'peso corporal' || !/dominadas|remo-invertido|ghr|elevacion-piernas$|elevacion-rodillas|colgado|fondos$/.test(e.id) || /barra de dominad|dominadas|paralelas/.test(t)) }
  const faltan = new Set(EQUIPOS.flatMap(([re, q]) => new RegExp(`(no (tiene|hay|tenemos|tengo)|sin|falta)[^.,]*(${re.source})`).test(t) ? [q] : [])); return (e) => !faltan.has(e.equipo)
}
const solapa = (a: Ejercicio, b: Ejercicio) => { const p = a.primarios.filter((m) => b.primarios.includes(m)).length, s = a.secundarios.filter((m) => b.secundarios.includes(m) || b.primarios.includes(m)).length; return (2 * p) / (a.primarios.length + b.primarios.length) + s / Math.max(2, a.secundarios.length + b.secundarios.length) }
/** Sus veces con lo que hay: primero lo que da la propia plantilla y luego el que trabaja lo mismo, con el mismo tipo de recorrido y sin repetir */
export function relevo(id: string, ej: Ejercicios, vale: (e: Ejercicio) => boolean, tiene: ReadonlySet<string>, dadas: string[] = []): string | null {
  const e = ej.get(id); if (!e) return null; const d = dadas.find((q) => { const z = ej.get(q); return z && vale(z) && !tiene.has(q) }); if (d) return d
  const varios = e.secundarios.length > 1 || e.primarios.length > 1
  return [...ej.values()].filter((q) => q.id !== id && !tiene.has(q.id) && vale(q) && q.primarios.some((m) => m === e.primarios[0])).map((q) => ({ q, n: solapa(e, q) + (q.primarios[0] === e.primarios[0] ? 0.4 : 0) + ((q.secundarios.length > 1 || q.primarios.length > 1) === varios ? 0.5 : 0) + (q.equipo === e.equipo ? 0.15 : 0) })).filter((z) => z.n >= 0.9).sort((a, b) => b.n - a.n || a.q.nombre.localeCompare(b.q.nombre, 'es'))[0]?.q.id ?? null
}
const DE_GRUPO: Record<Grupo, string[]> = { pecho: ['cruce-polea', 'press-maquina', 'aperturas-manc'], espalda: ['jalon', 'remo-polea', 'remo-manc'], hombro: ['elevacion-lateral', 'lateral-polea', 'pajaros-manc'], brazo: ['curl-inclinado', 'extension-polea', 'curl-martillo'], pierna: ['extension-cuad', 'curl-femoral-tumbado', 'prensa'], gluteo: ['hip-thrust', 'abduccion', 'patada-gluteo-polea'] }
export interface Cambio { de: string; a: string | null; por: string }
export interface Adaptada { c: Contenido; cambios: Cambio[]; /** se puede aprobar, pero conviene saberlo */ avisos: string[]; /** hay que mirarlo antes de aprobar */ revisar: string[] }
/** La copia de esa persona: cambia lo que no puede o no quiere hacer y deja lo demás como está. La base no se toca. */
export function adaptar(base: Contenido, x: Expediente, ej: Ejercicios, extra: Record<string, string> = {}): Adaptada {
  const c = structuredClone(base), en = entornoDe(x), puede = puedeUsar(x), no = (id: string) => en.ejercicios[id]?.razon, vale = (e: Ejercicio) => puede(e) && !no(e.id), cambios = new Map<string, Cambio>(), avisos: string[] = [], revisar: string[] = [], nom = (id: string) => ej.get(id)?.nombre ?? 'Un ejercicio'
  const gustos = (x.inicial?.prioridades ?? []) as Grupo[]; let vacios = 0, sinPauta = 0, k = 0
  for (const s of c.sesiones) {
    const tiene = new Set(s.items.map((i) => i.ejercicioId)), quedan: ItemBib[] = []
    for (const i of s.items) {
      if (!i.ap.some((p) => p.series.length)) { sinPauta++; continue }
      if (!i.ejercicioId) { const id = gustos.flatMap((_, n) => DE_GRUPO[gustos[(n + k) % gustos.length]!]).find((q) => !tiene.has(q) && ej.get(q) && vale(ej.get(q)!)); k++; if (!id) { vacios++; continue } i.ejercicioId = id; tiene.add(id); quedan.push(i); continue }
      const mano = extra[i.ejercicioId]; if (mano && ej.has(mano)) { cambios.set(i.ejercicioId, { de: i.ejercicioId, a: mano, por: 'Lo has cambiado tú' }); tiene.add(mano); i.ejercicioId = mano; delete i.textos; quedan.push(i); continue }
      const e = ej.get(i.ejercicioId), r = no(i.ejercicioId), falta = e && !puede(e); if (!e) { revisar.push('Lleva un ejercicio que ya no existe'); continue }
      if (!r && !falta) { quedan.push(i); continue }
      const a = relevo(i.ejercicioId, ej, vale, tiene, base.alternativas[i.id]), por = r === 'molesta' ? 'Le molesta' : r === 'veto' ? 'No lo quiere' : r === 'prefiere' ? 'Prefiere otro' : 'No lo tiene en su gimnasio'
      if (!a && r === 'prefiere') { quedan.push(i); avisos.push(`${nom(i.ejercicioId)} se queda: no hay otro equivalente con su material.`); continue }
      cambios.set(i.ejercicioId, { de: i.ejercicioId, a, por }); if (!a) { revisar.push(`${nom(i.ejercicioId)}: no hay un cambio equivalente con su material. Elígelo tú.`); continue }
      tiene.add(a); i.ejercicioId = a; quedan.push(i)
    }
    s.items = quedan
  }
  c.huecos = []
  if (vacios) avisos.push(`${vacios === 1 ? 'Un hueco' : `${vacios} huecos`} para su punto débil, sin rellenar: no ha dicho qué quiere mejorar.`)
  if (sinPauta) revisar.push(`${sinPauta === 1 ? 'Un ejercicio no trae' : `${sinPauta} ejercicios no traen`} pauta en la hoja original y se ${sinPauta === 1 ? 'ha' : 'han'} quitado.`)
  // lo que ha contado: nunca se decide solo
  const contado = [x.ficha.limitaciones, x.inicial?.lesiones].filter((t): t is string => !!t && !NADA.test(t)).join('. '), z = llano(contado), usa = new Set(c.sesiones.flatMap((s) => s.items.map((i) => i.ejercicioId)))
  if (contado) { const hit = ZONAS.filter(([re]) => re.test(z)).map(([, t, , re]) => [t, [...usa].filter((id) => re.test(id)).map((id) => nom(id).toLowerCase())] as const).filter(([, v]) => v.length); revisar.push(hit.length ? hit.map(([t, v]) => `Ha hablado de ${t} y el bloque lleva ${v.slice(0, 4).join(', ')}.`).join(' ') : `Ha contado: «${contado.slice(0, 160)}».`) }
  const mol = molestia([...x.revisiones].sort((a, b) => b.semana.localeCompare(a.semana))[0]?.molestias); if (mol) revisar.push(`En su última revisión contó «${mol.slice(0, 120)}».`)
  if (Object.values(en.ejercicios).some((q) => q.razon === 'molesta') && [...cambios.values()].some((q) => q.por === 'Le molesta')) revisar.push('Se han apartado ejercicios que le molestan: comprueba que el cambio le va bien.')
  if (x.inicial?.salud && !NADA.test(x.inicial.salud)) revisar.push(`Sobre su salud contó: «${x.inicial.salud.slice(0, 160)}».`)
  return { c, cambios: [...cambios.values()], avisos, revisar: [...new Set(revisar)] }
}

// ——— Elegir ———
export const NIVEL_CONTADO: Record<NonNullable<Inicial['experiencia']>, Atleta['nivel']> = { nada: 'principiante', menos1: 'principiante', de1a3: 'intermedio', mas3: 'avanzado' }
const ORDEN: Atleta['nivel'][] = ['principiante', 'intermedio', 'avanzado', 'competición']
/** El nivel que sale del cuestionario cuando la ficha se ha quedado por debajo. Solo avisa: la ficha la cambia el preparador. */
export function nivelSinPasar(x: Pick<Expediente, 'ficha' | 'inicial'>): Atleta['nivel'] | null { const e = x.inicial?.experiencia, n = e ? NIVEL_CONTADO[e] : null; return n && ORDEN.indexOf(n) > ORDEN.indexOf(x.ficha.nivel) ? n : null }
const nivelDe = (x: Expediente): number => x.ficha.nivel === 'competición' ? 3 : x.ficha.nivel === 'avanzado' ? 2 : x.ficha.nivel === 'intermedio' ? 1 : 0
export const diasDe = (x: Expediente): number[] => x.inicial?.dias?.length ? [...x.inicial.dias].sort((a, b) => a - b) : [...new Set((x.rutina?.contenido.dias ?? []).flatMap((d) => d.dia ? [d.dia] : []))].sort((a, b) => a - b)
/** Cuántos días usar de los que admite: los suyos si caben; si le sobran, los más que pida el bloque */
export const encaje = (f: Pick<FichaBib, 'dias' | 'sesiones'>, n: number): number | null => { const v = f.dias.filter((d) => d <= n); return v.length ? Math.max(...v) : null }
const BUSCA: Record<string, string[]> = { fuerza: ['Fuerza', 'Técnica', 'Híbrido'], ganar: ['Volumen', 'Híbrido', 'Fuerza'], perder: ['Volumen', 'Calidad', 'Híbrido', 'Base'], mantener: ['Volumen', 'Híbrido', 'Base'], oposicion: ['Base', 'Fuerza', 'Híbrido'] }
const REGION: Record<Grupo, string[]> = { pecho: ['Pecho'], espalda: ['Espalda'], hombro: ['Hombro'], brazo: ['Brazo'], pierna: ['Pierna'], gluteo: ['Pierna'] }
export interface Nota { f: FichaBib; n: number; dias: number; porque: string[] }
/** Ordena lo que le encaja. Lo que no puede hacer se queda fuera; lo demás suma o resta. */
export function puntua(f: FichaBib, x: Expediente, ej: Ejercicios): Nota | null {
  const suyos = diasDe(x), nd = suyos.length || Math.max(...f.dias.filter((d) => d <= 4), f.dias[0]!), dias = encaje(f, nd); if (!dias) return null
  const nv = nivelDe(x), min = x.inicial?.minutos, porque: string[] = []; let n = 0
  if (f.nivel > nv) return null; n -= (nv - f.nivel) * 14; if (f.nivel === nv) porque.push(`Es de nivel ${NIVELES[f.nivel].toLowerCase()}`)
  if (min && f.minutos > min * 1.35) return null; if (min) { if (f.minutos <= min + 5) { n += 8; porque.push(`Cabe en sus ${min} minutos`) } else n -= (f.minutos - min) / 2 }
  n += dias === nd ? 12 : -6 * (nd - dias); if (dias === nd && suyos.length) porque.push(`Usa sus ${dias} días`)
  const q = x.inicial?.busca ?? (x.ficha.fase === 'definición' ? 'perder' : x.ficha.fase === 'volumen' ? 'ganar' : x.ficha.fase === 'preparación' ? 'fuerza' : 'mantener'), i = BUSCA[q]!.indexOf(f.fase); if (i >= 0) { n += 12 - i * 4; if (!i) porque.push(`Va con su objetivo`) }
  const puede = puedeUsar(x), equipos = new Set([...ej.values()].filter(puede).map((e) => e.equipo)), faltan = f.equipo.filter((e) => !equipos.has(e)); if (faltan.length > 2) return null; n -= faltan.length * 9
  for (const g of x.inicial?.prioridades ?? []) { const v = Object.entries(f.vol).reduce((a, [m, s]) => a + (REGION[g].includes(MUSCULOS[m as Musculo].region) ? s ?? 0 : 0), 0); n += Math.min(6, v / 6) }
  if (x.ficha.sexo === 'mujer' ? f.variante?.includes('mujer') : !f.variante?.includes('mujer')) n += 3
  n -= f.avisos.dudas * 0.4 + f.avisos.esfuerzo * 0.1; if (f.paso !== null) n -= (f.paso - 1) * 5; else n -= 20
  return { f, n, dias, porque }
}
export type IdVia = 'sigue' | 'empieza' | 'repite' | 'descarga' | 'cambia'
export interface Via { id: IdVia; titulo: string; motivo: string; /** null si no sale de la biblioteca */ ref: string | null; dias?: number }
export interface Propuesta { vias: Via[]; elegida: Via | null; /** por qué no se puede proponer nada todavía */ falta?: string; inicio: string; /** sesiones hechas del bloque de ahora */ hechas?: { n: number; de: number } }
/** Los pasos que siguen a un bloque en su ruta; si se acaba, el principio de la ruta que va detrás */
export function siguientes(ix: FichaBib[], f: FichaBib): FichaBib[] {
  if (f.paso === null) return []; const fin = f.hasta ?? f.paso, sirven = (r: string) => ix.filter((q) => q.ruta === r && q.paso !== null && q.estado !== 'duplicado' && q.estado !== 'incidencia'), en = sirven(f.ruta).filter((q) => q.paso! > fin), p = Math.min(...en.map((q) => q.paso!)); if (en.length) return en.filter((q) => q.paso === p)
  if (!f.luego) return []; const l = sirven(f.luego), p0 = Math.min(...l.map((q) => q.paso!)); return l.filter((q) => q.paso === p0)
}
const HECHO = 0.65
/** Semanas del bloque sin pausas apuntadas: lo que se le podía pedir */
function hechasDe(x: Expediente): { n: number; de: number } | null {
  const r = x.rutina; if (!r?.contenido.bloque) return null; const b = r.contenido.bloque, ids = new Set([r.id]), ss = x.sesiones.filter((s) => s.fin && (ids.has(s.planId) || s.fecha >= b.inicio)); let de = 0
  b.semanas.forEach((_, w) => { for (const d of r.contenido.dias) { if (!d.dia) continue; const f = sumar(b.inicio, w * 7 + d.dia - 1), pausa = x.pausas.some((p) => p.desde <= f && p.hasta >= f); let u: PautaSemana | null = null; const hay = d.items.some((i) => { u = null; for (let k = 0; k <= w; k++) u = i.semanas?.[k] ?? u; return i.semanas ? (u as PautaSemana | null)?.series.length : i.series }); if (hay && !pausa) de++ } })
  return { n: ss.length, de }
}
/** Qué tocaría ahora y con qué se compara. No publica ni guarda nada. */
export function proponer(x: Expediente, ix: FichaBib[], ej: Ejercicios, ref: string): Propuesta {
  const cam = caminoDe(x), r = x.siguiente ?? x.rutina, ren = porRenovar([x], ref, 14).find((p) => p.tipo === 'rutina'), fin = r && (finBloque(r.contenido) ?? r.hasta), inicio = ren ? lunes(sumar(ren.desde, 6)) : (fin && fin >= ref ? lunes(sumar(fin, 7)) : lunes(sumar(ref, 6))), vias: Via[] = [], datos = conDatos(x)
  const fuera = (q: string) => cam.fuera.some((z) => z.ref === q && z.con === datos), valen = ix.filter((f) => f.estado === 'valida' && !fuera(f.ref)), notas = (fs: FichaBib[]) => fs.flatMap((f) => puntua(f, x, ej) ?? []).sort((a, b) => b.n - a.n || a.f.ref.localeCompare(b.f.ref))
  const h = hechasDe(x), aqui = bloqueDe(x, ix, cam), pocas = !!h && h.de > 0 && h.n / h.de < HECHO, fat = r ? senalesFatiga(x, ej, ref) : []
  if (aqui) {
    const s = siguientes(ix, aqui).filter((f) => !fuera(f.ref)), misma = (f: FichaBib) => Number(!!aqui.variante && f.variante === aqui.variante) * 20 + Number(f.dias.some((d) => aqui.dias.includes(d))) * 4, ord = s.map((f) => ({ f, q: puntua({ ...f, paso: 1 }, x, ej) })).sort((a, b) => Number(b.f.estado === 'valida') - Number(a.f.estado === 'valida') || (b.q?.n ?? -99) + misma(b.f) - (a.q?.n ?? -99) - misma(a.f))
    for (const { f, q } of ord.slice(0, 3)) vias.push({ id: 'sigue', ref: f.ref, titulo: f.nombre, motivo: f.ruta === aqui.ruta ? `Es lo que sigue en ${f.familia}: ${paso(aqui)} terminado, toca ${paso(f)}.` : `Ha acabado ${aqui.familia}. Lo que va detrás es ${f.familia}.`, dias: q?.dias ?? encaje(f, diasDe(x).length || f.dias[0]!) ?? f.dias[0]! })
  }
  if (r) vias.push({ id: 'repite', ref: null, titulo: 'Repetir el bloque de ahora, ajustado', motivo: h ? `Ha hecho ${h.n} de ${h.de} entrenos. Sigue igual lo que sube y cambia lo que se ha parado.` : 'Los mismos ejercicios con fechas nuevas.' })
  if (r) vias.push({ id: 'descarga', ref: null, titulo: 'Una semana de descarga antes', motivo: fat.length ? `${fat.map((t) => t[0]!.toUpperCase() + t.slice(1)).join('. ')}.` : 'La de ahora con menos series y más margen.' })
  const otras = notas(valen.filter((f) => f.ref !== aqui?.ref && !vias.some((v) => v.ref === f.ref) && (f.paso === null || f.paso === Math.min(...ix.filter((q) => q.ruta === f.ruta && q.paso !== null).map((q) => q.paso!))) && f.ruta !== aqui?.ruta)), vistas = new Set<string>()
  for (const q of otras) { if (vistas.has(q.f.ruta) || vistas.size >= 4) continue; vistas.add(q.f.ruta); vias.push({ id: r ? 'cambia' : 'empieza', ref: q.f.ref, titulo: q.f.nombre, motivo: `${q.f.familia}. ${q.porque.slice(0, 3).join('. ') || 'Encaja con sus días y su material'}.`, dias: q.dias }) }
  const v = (id: IdVia) => vias.find((q) => q.id === id), elegida = !r ? v('empieza') : pocas ? v('repite') : fat.length >= 2 ? v('descarga') : aqui && v('sigue') ? v('sigue') : aqui ? v('cambia') ?? v('repite') : v('repite')
  if (pocas && elegida) elegida.motivo = `Ha hecho ${h!.n} de ${h!.de} entrenos: todavía no conviene pasar al siguiente.`
  const falta = !ix.length ? 'La biblioteca está vacía o no se ha podido leer.' : !r && !x.inicial?.enviada && !diasDe(x).length ? 'Falta saber qué días entrena: pídele el cuestionario o ponlo tú.' : !vias.some((q) => q.ref) && !r ? 'Ningún bloque encaja con sus días, su nivel, su tiempo y su material. Hazle uno propio.' : undefined
  return { vias, elegida: falta && !r ? null : elegida ?? null, ...(falta && { falta }), inicio, ...(h && { hechas: h }) }
}
export const paso = (f: Pick<FichaBib, 'paso' | 'hasta'>) => f.paso === null ? 'bloque extra' : f.hasta ? `bloques ${f.paso} y ${f.hasta}` : `bloque ${String(f.paso).replace('.5', ', 2ª parte')}`
/** El bloque de la biblioteca del que sale su rutina de ahora, aunque después se haya retocado o repetido */
export function bloqueDe(x: Expediente, ix: FichaBib[], cam = caminoDe(x)): FichaBib | undefined { const r = x.siguiente ?? x.rutina, h = r && cam.hist.findLast((q) => q.planId === r.id || desciende(x, r.id, q.planId)); return h ? ix.find((f) => f.ref === h.ref) : undefined }
/** Lo aprobado viene de un borrador que se retocó: sigue siendo el mismo bloque */
function desciende(x: Expediente, id: string, de: string): boolean { let q = x.planes.find((p) => p.id === id); for (let k = 0; q && k < 20; k++) { if (q.id === de) return true; q = x.planes.find((p) => p.id === q!.basadoEn) } return false }
/** Con qué datos se descartó: mientras no cambien, no se vuelve a sugerir */
export const conDatos = (x: Expediente) => `${x.sesiones.length}|${x.revisiones.length}|${x.inicial?.enviada ?? ''}|${JSON.stringify(entornoDe(x)).length}`

// ——— Preparar ———
export interface Preparada { rutina: Rutina; hasta: string; cambios: Cambio[]; avisos: string[]; revisar: string[]; minutos: number; vol: Partial<Record<Musculo, number>>; semanas: number; sesiones: number }
/** La rutina lista para esa persona, con sus fechas. Lo que hace fuera del gimnasio sigue igual. */
export function preparar(f: FichaBib, base: Contenido, x: Expediente, ej: Ejercicios, o: { dias: number[]; inicio: string; extra?: Record<string, string> }): Preparada {
  const a = adaptar(base, x, ej, o.extra), r = desplegar(a.c, o.dias, o.inicio, `${f.fase}, ${o.dias.length} días`), otras = x.rutina?.contenido.otras, min = minutosPlan(a.c), tope = x.inicial?.minutos, avisos = [...a.avisos], revisar = [...a.revisar]
  if (otras?.length) { r.otras = structuredClone(otras); const choca = o.dias.filter((d) => otras.some((q) => q.dia === d)); if (choca.length) avisos.push(`Coincide con sus otras sesiones ${choca.map((d) => `el ${DIAS[d - 1]!.toLowerCase()}`).join(' y ')}.`) }
  if (tope && min > tope + 5) avisos.push(`Cada sesión sale por unos ${min} minutos y dijo que tiene ${tope}.`)
  if (f.avisos.esfuerzo) avisos.push(`La hoja no dice el esfuerzo en ${f.avisos.esfuerzo === 1 ? 'un ejercicio' : `${f.avisos.esfuerzo} ejercicios`}: van con RIR 2.`)
  if (f.avisos.dudas) avisos.push(`${f.avisos.dudas === 1 ? 'Un ejercicio lleva' : `${f.avisos.dudas} ejercicios llevan`} una pauta que se ha interpretado: abajo está como venía escrita.`)
  if (f.estado === 'revisar') revisar.unshift('Este bloque está incompleto en la hoja original: repásalo entero.')
  if (f.nivel > nivelDe(x)) revisar.push(`Es de nivel ${NIVELES[f.nivel].toLowerCase()} y en su ficha pone ${x.ficha.nivel}.`)
  const w = r.bloque!.semanas.length; return { rutina: r, hasta: sumar(o.inicio, w * 7 - 1), cambios: a.cambios, avisos, revisar: [...new Set(revisar)], minutos: min, vol: volumenDe(r, ej), semanas: w, sesiones: base.sesiones.length }
}
/** Repetir o descargar, con las mismas cuentas de siempre */
export const repetida = (x: Expediente, ej: Ejercicios, ref: string): { rutina: Rutina; semanas: number; cambia: string[]; mira: string[] } | null => { const r = x.rutina; if (!r) return null; const p = porRenovar([{ ...x, planes: x.planes.filter((q) => q.estado !== 'borrador') } as Expediente], ref, 400).find((q) => q.tipo === 'rutina'); if (!p) return null; const b = balanceBloque(x, r, ej); return { rutina: siguienteBloque(p, ej), semanas: Math.max(1, Math.ceil((diasEntre(p.desde, p.hasta) + 1) / 7)), cambia: b.xs.flatMap((q) => q.cambia ? [`${q.nombre}. ${q.cambia}`] : []), mira: b.mira } }
/** Quién necesita que se le prepare algo ya */
export const pideBloque = (x: Expediente, ref: string): boolean => x.ficha.activo && x.ficha.servicio !== 'dieta' && !x.planes.some((p) => p.tipo === 'rutina' && p.estado === 'borrador') && !x.siguiente && (x.rutina ? porRenovar([x], ref, 14).some((p) => p.tipo === 'rutina') : !!x.inicial?.enviada)
