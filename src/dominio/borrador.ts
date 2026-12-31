import type { Alimentos, Ejercicios, Expediente } from './analisis.ts'
import { macrosDia } from './analisis.ts'
import { BUSCA, buscaDe, GRUPOS_M, type Busca } from './busca.ts'
import { conBloque, conSemanas, finBloque, pautaDescarga } from './bloque.ts'
import { llano } from './buscar.ts'
import { vetos } from './completar.ts'
import { equivalente } from './compra.ts'
import { DIAS, lunes, num, sumar } from './fechas.ts'
import { serio } from './preguntas.ts'
import type { PautaSesion, SesionDeporte } from './deporte/tipos.ts'
import type { Alimento, Atleta, Comida, Dieta, Ejercicio, Fase, Grupo, Inicial, ItemDieta, ItemRutina, PautaSemana, Regla, Rutina, TipoDia } from './tipos.ts'

/* Del cuestionario al primer plan. Son plantillas y cuentas de siempre, elegidas con lo que ha respondido: no hay nada adivinado.
   Lo que falta se dice y no se rellena; lo delicado se aparta y lo decide el preparador. El resultado es un borrador: el atleta no ve nada. */

export interface Hecho<C> { contenido: C; /** último día, si caduca */ hasta?: string; /** de qué respuesta sale cada decisión */ porque: string[]; /** lo que hay que mirar antes de aprobar */ ojo: string[] }
export interface NoHay { falta: string[] }
export const hecho = <C,>(q: Hecho<C> | NoHay): q is Hecho<C> => 'contenido' in q
// ——— La ficha ———
const FASE: Record<Busca, Fase> = { perder: 'definición', ganar: 'volumen', mantener: 'mantenimiento', fuerza: 'volumen', oposicion: 'preparación' }, RITMO: Record<Busca, [number, number]> = { perder: [-0.8, -0.4], ganar: [0.1, 0.3], mantener: [-0.2, 0.2], fuerza: [0, 0.25], oposicion: [-0.2, 0.2] }
/** Fase, ritmo y pasos de partida, para que el seguimiento compare con algo. Solo toca lo que estaba sin personalizar. */
export function fichaDe(f: Atleta, i: Inicial): Partial<Atleta> {
  const b = buscaDe(i); if (!b) return {}
  return { fase: FASE[b], ritmo: RITMO[b], ...(!f.pasos && i.trabajo && { pasos: i.trabajo === 'sentado' ? 8000 : 10000 }) }
}

// ——— La rutina ———
type Hueco = { /** por orden: el primero que pueda hacer */ c: string[]; /** 1 básico, 2 segundo, 3 aislado */ k: 1 | 2 | 3; g: Grupo | 'abdomen' }
const h = (g: Hueco['g'], k: Hueco['k'], ...c: string[]): Hueco => ({ g, k, c })
const H = {
  empujeH: h('pecho', 1, 'press-banca', 'press-plano-manc', 'press-maquina', 'press-suelo', 'flexiones', 'flexiones-inclinadas'), empujeI: h('pecho', 1, 'press-inclinado-manc', 'press-inclinado-maquina', 'press-inclinado-multipower', 'flexiones-declinadas', 'flexiones'),
  apertura: h('pecho', 3, 'cruce-polea', 'contractora', 'aperturas-manc', 'flexiones-inclinadas'), hombro: h('hombro', 2, 'press-hombro-manc', 'press-hombro-maquina', 'press-militar', 'press-landmine', 'flexiones-pica'),
  lateral: h('hombro', 3, 'elevacion-lateral', 'lateral-polea', 'elevacion-lateral-maquina'), posterior: h('hombro', 3, 'face-pull', 'pajaros', 'pajaros-manc', 'elevacion-y'),
  tiron: h('espalda', 1, 'jalon', 'dominadas', 'dominadas-asistidas', 'jalon-neutro', 'remo-manc', 'pullover-manc'), tiron2: h('espalda', 2, 'jalon-neutro', 'jalon-supino', 'dominadas-neutras', 'pullover-polea', 'pullover-manc', 'remo-gorila'),
  remo: h('espalda', 1, 'remo-polea', 'remo-t-apoyado', 'remo-apoyado-manc', 'remo-manc', 'trx-remo', 'remo-invertido'), remo2: h('espalda', 2, 'remo-manc', 'remo-maquina', 'remo-barra', 'remo-mancuernas', 'trx-remo'),
  rodilla: h('pierna', 1, 'sentadilla', 'hack', 'prensa', 'sentadilla-multipower', 'sentadilla-goblet', 'sentadilla-libre'), rodilla2: h('pierna', 2, 'prensa', 'bulgara', 'zancadas', 'subida-cajon', 'sentadilla-goblet', 'sentadilla-libre'),
  cuad: h('pierna', 3, 'extension-cuad', 'extension-cuad-una', 'zancada-inversa', 'sissy-banco', 'sentadilla-pared'), cadera: h('pierna', 1, 'rumano', 'rumano-mancuernas', 'rumano-multipower', 'peso-muerto-mancuernas', 'puente-una'), femoral: h('pierna', 3, 'curl-femoral-sentado', 'curl-femoral-tumbado', 'trx-femoral', 'rumano-una', 'puente-una'),
  gluteo: h('gluteo', 2, 'hip-thrust', 'hip-thrust-maquina', 'hip-thrust-multipower', 'puente-una', 'puente-gluteo'), gemelo: h('pierna', 3, 'gemelo-pie', 'gemelo-prensa', 'gemelo-multipower', 'gemelo-una'),
  biceps: h('brazo', 3, 'curl-inclinado', 'curl-barra', 'curl-mancuernas', 'curl-polea', 'trx-curl'), biceps2: h('brazo', 3, 'curl-martillo', 'curl-cuerda', 'curl-concentrado', 'trx-curl'), triceps: h('brazo', 3, 'triceps-cuerda', 'extension-polea', 'extension-manc-cabeza', 'trx-triceps', 'flexiones-diamante'), triceps2: h('brazo', 3, 'extension-cabeza', 'press-frances', 'extension-tumbado-manc', 'patada-triceps', 'fondos-banco'),
  abdomen: h('abdomen', 3, 'crunch-polea', 'plancha', 'bicho-muerto', 'crunch-suelo'),
} satisfies Record<string, Hueco>
type Q = keyof typeof H
const D: Record<string, Q[]> = {
  'Cuerpo entero A': ['rodilla', 'empujeH', 'remo', 'cadera', 'lateral', 'abdomen', 'biceps', 'triceps'], 'Cuerpo entero B': ['cadera', 'tiron', 'empujeI', 'rodilla2', 'posterior', 'gemelo', 'triceps', 'biceps2'], 'Cuerpo entero C': ['rodilla2', 'hombro', 'remo2', 'gluteo', 'empujeH', 'lateral', 'biceps', 'abdomen'],
  'Torso A': ['empujeH', 'remo', 'empujeI', 'tiron', 'lateral', 'triceps', 'biceps', 'posterior'], 'Torso B': ['tiron', 'empujeI', 'remo2', 'posterior', 'lateral', 'biceps2', 'hombro', 'triceps2', 'apertura'],
  'Pierna A': ['rodilla', 'cadera', 'cuad', 'femoral', 'gemelo', 'abdomen', 'gluteo'], 'Pierna B': ['cadera', 'rodilla2', 'gluteo', 'femoral', 'cuad', 'gemelo', 'abdomen'],
  Empuje: ['empujeH', 'hombro', 'empujeI', 'lateral', 'triceps', 'apertura'], Tirón: ['tiron', 'remo', 'tiron2', 'posterior', 'biceps', 'abdomen'], 'Empuje B': ['empujeI', 'hombro', 'empujeH', 'lateral', 'triceps2', 'apertura'], 'Tirón B': ['remo', 'tiron', 'remo2', 'posterior', 'biceps2', 'abdomen'],
}
const REPARTO = (n: number, nuevo: boolean): string[] => n <= 1 ? ['Cuerpo entero A'] : n === 2 ? ['Cuerpo entero A', 'Cuerpo entero B'] : n === 3 ? nuevo ? ['Cuerpo entero A', 'Cuerpo entero B', 'Cuerpo entero C'] : ['Torso A', 'Pierna A', 'Cuerpo entero C'] : n === 4 || nuevo ? ['Torso A', 'Pierna A', 'Torso B', 'Pierna B'] : n === 5 ? ['Torso A', 'Pierna A', 'Empuje', 'Tirón', 'Pierna B'] : ['Empuje', 'Tirón', 'Pierna A', 'Empuje B', 'Tirón B', 'Pierna B']
/** Lo que carga de más una zona que ha nombrado. Se aparta por prudencia: ni cura ni diagnostica. */
const ZONAS: [RegExp, string, RegExp][] = [
  [/hombro|manguito|clavicul/, 'el hombro', /^(press-militar|press-hombro-manc|fondos|remo-menton|press-banca|flexiones-pica|dominadas|press-frances|extension-cabeza)/], [/lumbar|espalda baja|hernia|ciatica|lumbalgia|disco/, 'la zona lumbar', /^(sentadilla$|rumano$|peso-muerto|remo-barra|buenos-dias|remo-pendlay|rumano-multipower|rumano-una)/],
  [/rodilla|menisco|rotulian|ligamento cruzado/, 'la rodilla', /^(extension-cuad|sissy|zancadas|hack|bulgara|sentadilla$|subida-cajon)/], [/codo|epicondil/, 'el codo', /^(press-frances|curl-barra|extension-tumbado|fondos)/], [/muneca|carpiano/, 'la muñeca', /^(curl-barra|press-banca$|flexiones|sentadilla-frontal)/], [/cadera|ingle|pubalgia|aductor/, 'la cadera', /^(sentadilla$|bulgara|zancada|peso-muerto-sumo|aduccion)/], [/tobillo|aquiles|plantar|\bpie\b/, 'el tobillo', /^(gemelo|zancadas|bulgara|subida-cajon)/], [/cervical|cuello/, 'el cuello', /^(encogimientos|press-militar|sentadilla$|crunch-suelo)/],
]
const NINGUNA = /^\W*(no|nada|ningun[oa]?|ninguna lesion|sin lesiones|no tengo.*|no,? ningun.*)\W*$/i
/** Qué puede usar: en un gimnasio, todo salvo lo que diga que falta; en casa, solo lo que diga que tiene */
function puede(i: Inicial): (e: Ejercicio) => boolean {
  const t = llano(i.material ?? ''), tiene = (r: RegExp) => r.test(t)
  if (i.lugar !== 'casa') { const no = (r: RegExp) => new RegExp(`(no (tiene|hay|tenemos|tengo)|sin|falta)[^.]*(${r.source})`).test(t); const sin: [RegExp, (e: Ejercicio) => boolean][] = [[/jaula|rack/, (e) => e.equipo === 'barra' && /sentadilla|militar$|press-banca/.test(e.id)], [/barra/, (e) => e.equipo === 'barra'], [/polea/, (e) => e.equipo === 'polea'], [/maquina/, (e) => e.equipo === 'máquina'], [/multipower|smith/, (e) => e.equipo === 'multipower'], [/mancuerna/, (e) => e.equipo === 'mancuernas'], [/prensa/, (e) => /prensa/.test(e.id)], [/hack/, (e) => /hack/.test(e.id)]]; const van = sin.filter(([r]) => no(r)).map(([, f]) => f); return (e) => e.equipo !== 'suspensión' && !van.some((f) => f(e)) }
  const banco = tiene(/banco/), hay: Partial<Record<Ejercicio['equipo'], boolean>> = { mancuernas: tiene(/mancuerna|pesas/), barra: tiene(/\bbarra(?! de dominad)/), suspensión: tiene(/trx|suspension|anillas/), polea: tiene(/polea/), 'pesa rusa': tiene(/pesa rusa|kettlebell/) }
  return (e) => e.equipo === 'peso corporal' ? !/dominadas|remo-invertido|sissy-banco|nordico|ghr|elevacion-piernas$|elevacion-rodillas|colgado|trepa/.test(e.id) || tiene(/barra de dominad|dominadas/) && /dominadas/.test(e.id) : !!hay[e.equipo] && (banco || !/inclinado|apoyado|press-plano|aperturas|bulgara|press-hombro|remo-manc$|tumbado|pullover|press-banca|hip-thrust/.test(e.id)) && (e.equipo !== 'barra' || tiene(/jaula|rack|soporte/) || !/sentadilla$|press-banca|militar/.test(e.id))
}
const POR_SERIE = { 1: 3.6, 2: 3.1, 3: 2.3 } as const
export function borradorRutina(x: Pick<Expediente, 'ficha' | 'inicial' | 'rutina'>, ej: Ejercicios, ref: string, nuevo: () => string, reglas: Regla[] = []): Hecho<Rutina> | NoHay {
  const i = x.inicial, falta: string[] = []; if (!i?.enviada) return { falta: ['que responda el cuestionario'] }
  const b = buscaDe(i); if (!b) falta.push('saber qué busca: su respuesta no lo deja claro'); if (!i.dias?.length) falta.push('qué días puede entrenar'); if (!i.minutos) falta.push('cuánto tiempo tiene cada día'); if (!i.experiencia) falta.push('cuánto lleva entrenando'); if (!i.lugar) falta.push('dónde entrena')
  const grave = [i.lesiones, i.salud, i.mas].flatMap((t) => serio(t)).filter((q) => /mareos|corazón|síntoma|embarazo/.test(q.que)); if (grave.length) return { falta: [...falta, `que lo valores tú: cuenta «${grave[0]!.frase.slice(0, 120)}»`] }
  if (falta.length || !b) return { falta }
  const nivel = i.experiencia!, novel = nivel === 'nada' || nivel === 'menos1', opo = b === 'oposicion', dias = [...i.dias!].sort((a, c) => a - c), porque: string[] = [], ojo: string[] = []
  const nGim = opo ? Math.min(dias.length, dias.length >= 5 ? 3 : 2) : Math.min(6, dias.length), reparto = REPARTO(nGim, novel), donde = opo ? reparte(dias, nGim) : dias.slice(0, nGim), pr = new Set(i.prioridades ?? []), sirve = puede(i), lesion = i.lesiones && !NINGUNA.test(i.lesiones) ? llano(i.lesiones) : '', zonas = ZONAS.filter(([r]) => r.test(lesion)), noQuiere = llano(i.evita ?? '').split(/[,;.\n]| y | ni /).map((q) => q.replace(/\b(con|el|la|los|las|no|quiero|me gusta[n]?)\b/g, ' ').trim()).filter((q) => q.length > 3), gusta = llano(i.gusta ?? '').split(/[,;.\n]| y /).map((q) => q.trim()).filter((q) => q.length > 3)
  const casa = (e: Ejercicio, ps: string[]) => { const n = llano(`${e.nombre} ${e.equipo}`); return ps.some((p) => p.split(/\s+/).filter((w) => w.length > 3).every((w) => n.includes(w.replace(/s$/, '')))) }
  const vale = (id: string) => { const e = ej.get(id); return !!e && sirve(e) && !casa(e, noQuiere) && !zonas.some(([, , r]) => r.test(id)) }, semanas = reglas.find((r) => r.activa && r.que === 'bloque')?.n ?? 6, descarga = !novel && semanas >= 4
  const usados = new Map<string, number>(), sinSitio = new Set<string>()
  // series que caben en la sesión y series que le convienen a quien empieza
  const cabe = i.minutos! - 8, tope = nivel === 'nada' ? 12 : nivel === 'menos1' ? 15 : nivel === 'de1a3' ? 20 : 24
  const dia = (nombre: string, k: number) => {
    const qs = [...D[nombre]!].map((q) => H[q]).sort((a, c) => Number(c.k === 1) - Number(a.k === 1) || Number(pr.has(c.g as Grupo)) - Number(pr.has(a.g as Grupo))), items: ItemRutina[] = [], hoy = new Set<string>(); let min = 0, tot = 0
    for (const q of qs) {
      const libres = q.c.filter((id) => vale(id) && !hoy.has(id)); if (!libres.length) { sinSitio.add(GRUPOS_M[q.g as Grupo]?.t.toLowerCase() ?? 'abdomen'); continue }
      const sencillo = (id: string) => (nivel === 'nada' && (ej.get(id)!.equipo === 'barra' || /^(bulgara|zancada|hack|sissy)/.test(id))) || (nivel !== 'mas3' && /^dominadas/.test(id)) /* nadie ha dicho que haga dominadas: quien puede, las pide o lleva años */ ? 1 : 0, id = [...libres].sort((a, c) => Number(casa(ej.get(c)!, gusta)) - Number(casa(ej.get(a)!, gusta)) || sencillo(a) - sencillo(c) || (usados.get(a) ?? 0) - (usados.get(c) ?? 0) || q.c.indexOf(a) - q.c.indexOf(c))[0]!
      const s = Math.min(4, (q.k === 1 ? 3 : novel ? 2 : 3) + (pr.has(q.g as Grupo) && !novel ? 1 : 0)), t = s * POR_SERIE[q.k]; if ((min + t > cabe || tot + s > tope) && items.length >= 3) continue
      min += t; tot += s; hoy.add(id); usados.set(id, (usados.get(id) ?? 0) + 1)
      const isom = /plancha|sentadilla-pared|hueco/.test(id), [a, c] = isom ? [1, 1] : b === 'fuerza' && q.k === 1 && !novel ? [4, 6] : novel ? q.k === 3 ? [10, 15] : [8, 12] : q.k === 1 ? [6, 10] : q.k === 2 ? [8, 12] : [10, 15]
      const pauta = (w: number): PautaSemana => { const f = semanas - (descarga ? 1 : 0), rir = novel ? w < Math.ceil(f / 2) ? 3 : 2 : Math.max(q.k === 1 ? 1 : 0, 3 - Math.floor((w * 3) / f)), mas = !novel && pr.has(q.g as Grupo) && q.k !== 3 && w >= 2 && s < 4 ? 1 : 0, fuerte = nivel === 'mas3' && b === 'ganar' && q.k === 3 && w === f - 1 && ['máquina', 'polea'].includes(ej.get(id)!.equipo); return { series: Array.from({ length: s + mas }, () => ({ repMin: a!, repMax: c!, rir, ...(isom && { seg: [20 + w * 3, 35 + w * 3] as [number, number] }) })), ...(fuerte && items.filter((z) => z.semanas?.some((y) => y?.tecnica)).length < 2 && { tecnica: { tipo: 'rp' as const } }) } }
      const item: ItemRutina = { id: nuevo(), ejercicioId: id, series: s, repMin: a!, repMax: c!, rir: 3, descanso: q.k === 1 ? b === 'fuerza' ? 180 : 150 : q.k === 2 ? 120 : 75 }
      const f = semanas - (descarga ? 1 : 0), ps = Array.from({ length: f }, (_, w) => pauta(w)); items.push(conSemanas(item, descarga ? [...ps, pautaDescarga(ps.at(-1)!)] : ps))
    }
    return { id: nuevo(), nombre, dia: donde[k]!, items, series: tot }
  }
  const hechos = reparto.map(dia), vacio = hechos.find((q) => q.items.length < 3); if (vacio) return { falta: [`más material: con lo que dice que tiene solo salen ${vacio.items.length} ejercicios en ${vacio.nombre}`] }
  const inicio = lunes(sumar(ref, 6)), base: Rutina = { nombre: `${BUSCA[b]}, ${nGim} ${nGim === 1 ? 'día' : 'días'}`.slice(0, 80), dias: hechos.map(({ series: _s, ...q }) => q) }
  let r: Rutina = { ...base, bloque: { inicio, semanas: Array.from({ length: semanas }, (_, w) => descarga && w === semanas - 1 ? { nombre: 'Descarga', descarga: true } : w === 0 ? { nombre: 'Adaptación' } : {}) } }
  if (r.bloque!.semanas.length !== semanas) r = conBloque(r, semanas, inicio, descarga)
  if (opo) { const otras = fisicas(i, dias, donde, nivel, semanas, descarga, nuevo); r.otras = otras; porque.push(`${otras.length} sesiones de carrera${otras.some((s) => s.modalidad === 'natacion') ? ', agua' : ''}${otras.some((s) => s.modalidad === 'cuerda') ? ' y cuerda' : ''}, medidas por esfuerzo: todavía no hay marcas suyas.`); ojo.push('Faltan sus marcas y las bases de la convocatoria. Añádelas en Preparación y los ritmos dejarán de ir por sensaciones.') }
  porque.unshift(`${nGim === dias.length ? `Los ${nGim} días que puede` : `${nGim} días de fuerza de los ${dias.length} que puede`} (${donde.map((k) => DIAS[k - 1]!.toLowerCase()).join(', ')}), en ${i.minutos} minutos: de ${Math.min(...hechos.map((q) => q.series))} a ${Math.max(...hechos.map((q) => q.series))} series por sesión.`, novel ? 'Lleva poco tiempo: menos ejercicios, de 8 a 15 repeticiones y sin llegar cerca del fallo.' : `Empieza dejando tres repeticiones en reserva y aprieta cada semana${descarga ? `; la ${semanas}, descarga` : ''}.`)
  if (pr.size) porque.push(`Va antes y con más series lo que quiere mejorar: ${[...pr].map((g) => GRUPOS_M[g].t.toLowerCase()).join(', ')}.`); if (i.lugar === 'casa') porque.push(`Solo con lo que dice que tiene: ${i.material || 'su peso'}.`)
  if (lesion) ojo.push(`Cuenta «${i.lesiones!.slice(0, 160)}». ${zonas.length ? `He dejado fuera lo que más carga ${zonas.map(([, t]) => t).join(' y ')}, por prudencia. ` : ''}Decide tú qué puede hacer.`); if (i.salud && !NINGUNA.test(i.salud)) ojo.push(`Sobre su salud: «${i.salud.slice(0, 160)}».`)
  if (noQuiere.length) porque.push(`No lleva lo que no quiere hacer: ${i.evita!.slice(0, 120)}.`); if (sinSitio.size) ojo.push(`Con su material y lo que evita, no ha salido nada para algún hueco de ${[...sinSitio].join(', ')}.`); if (i.lugar === 'ambos') ojo.push('Entrena en dos sitios y no dice qué día en cuál: está hecha para el gimnasio.')
  return { contenido: r, hasta: finBloque(r)!, porque, ojo }
}
/** Días de fuerza lo más separados posible */
const reparte = (ds: number[], n: number) => Array.from({ length: n }, (_, k) => ds[Math.round((k * (ds.length - 1)) / Math.max(1, n - 1))]!).filter((q, k, t) => t.indexOf(q) === k)
function fisicas(i: Inicial, dias: number[], gim: number[], nivel: NonNullable<Inicial['experiencia']>, n: number, descarga: boolean, nuevo: () => string): SesionDeporte[] {
  const t = llano(`${i.meta ?? ''} ${i.mas ?? ''}`), bombero = /bomber/.test(t), libres = dias.filter((q) => !gim.includes(q)), ds = [...libres, ...gim], novel = nivel === 'nada' || nivel === 'menos1', toca: ('suave' | 'series' | 'agua' | 'cuerda')[] = ['suave', 'series', ...(bombero || /natacion|nadar|piscina/.test(t) ? ['agua' as const] : []), ...(bombero || /cuerda/.test(t) ? ['cuerda' as const] : [])]
  const sem = (w: number) => descarga && w === n - 1 ? 0 : w, paso = (veces: number, c: { metros?: number; segundos?: number }, rpe: [number, number], pausa?: number, que?: string) => ({ id: nuevo(), tipo: 'trabajo' as const, veces, ...c, meta: { rpe }, ...(pausa && { pausa: { segundos: pausa } }), ...(que && { que }) }), tramo = (fase: 'calentamiento' | 'tecnica' | 'principal' | 'vuelta', ...pasos: ReturnType<typeof paso>[]) => ({ id: nuevo(), fase, veces: 1, pasos })
  const P: Record<(typeof toca)[number], [string, SesionDeporte['modalidad'], (w: number) => PautaSesion]> = {
    suave: ['Carrera suave', 'carrera', (w) => { const m = (novel ? 20 : 30) + w * 3; return { tramos: [tramo('principal', paso(1, { segundos: m * 60 }, [3, 4], undefined, 'A un ritmo en el que puedas hablar'))], minutos: m, rpe: [3, 4], objetivo: 'Base aeróbica' } }],
    series: ['Series de 400 metros', 'pista', (w) => { const v = (novel ? 4 : 6) + Math.floor(w / 2); return { tramos: [tramo('calentamiento', paso(1, { segundos: 600 }, [2, 3])), tramo('principal', paso(v, { metros: 400 }, [7, 8], 120)), tramo('vuelta', paso(1, { segundos: 300 }, [2, 2]))], minutos: 20 + v * 4, rpe: [7, 8], objetivo: 'Ritmo de las pruebas de carrera' } }],
    agua: ['Natación, técnica y ritmo', 'natacion', (w) => { const v = (novel ? 4 : 6) + Math.floor(w / 2); return { tramos: [tramo('calentamiento', paso(4, { metros: 50 }, [3, 4], 20)), tramo('principal', paso(v, { metros: 50 }, [6, 7], 40)), tramo('vuelta', paso(2, { metros: 50 }, [2, 3], 20))], minutos: 35 + v, rpe: [6, 7], objetivo: 'Soltura y ritmo en el agua' } }],
    cuerda: ['Cuerda, técnica de trepa', 'cuerda', () => ({ tramos: [tramo('tecnica', paso(4, { segundos: 20 }, [5, 6], 120, 'Agarre y bloqueo de pies, a poca altura')), tramo('principal', paso(3, { segundos: 15 }, [7, 8], 180, 'Subida parcial, sin fallo'))], minutos: 25, rpe: [6, 8], objetivo: 'Técnica antes que velocidad' })],
  }
  return toca.slice(0, Math.max(2, dias.length)).map((q, k) => { const [nombre, modalidad, f] = P[q], dia = ds[k % ds.length]!, ps = Array.from({ length: n }, (_, w) => f(sem(w))); return { id: nuevo(), nombre, modalidad, dia, ...(gim.includes(dia) && { complementaria: true }), ...(q === 'cuerda' && { nota: 'Con colchoneta y alguien delante.' }), pauta: ps[0]!, semanas: ps.map((p, w) => w && w !== n - 1 && JSON.stringify({ ...p, tramos: p.tramos.map((z) => z.pasos.map((y) => [y.veces, y.segundos])) }) === JSON.stringify({ ...ps[w - 1]!, tramos: ps[w - 1]!.tramos.map((z) => z.pasos.map((y) => [y.veces, y.segundos])) }) ? null : p) } })
}

// ——— La dieta ———
export interface Cuentas { kg: number; mantiene: number; kcal: number; p: number; h: number; g: number }
const FACTOR = { sentado: 1.35, 'de pie': 1.5, físico: 1.65 } as const, CAMBIO: Record<Busca, number> = { perder: -0.18, ganar: 0.07, mantener: 0, fuerza: 0.05, oposicion: 0 }
const DELICADO = /embaraz|lactancia|diabet|renal|rinon|insulina|anorexi|bulimi|trastorno|atracon|bariatric|hepat|crohn|colitis|cancer|quimio/
/** De partida, con fórmula. En dos o tres semanas manda lo que haga su peso de verdad. */
export function cuentasDe(i: Inicial, b: Busca, kg: number, anyo: number, reglas: Regla[] = []): Cuentas {
  const basal = 10 * kg + 6.25 * i.alturaCm! - 5 * (anyo - i.nacimiento!) + (i.sexo === 'hombre' ? 5 : i.sexo === 'mujer' ? -161 : -78), mantiene = basal * FACTOR[i.trabajo!] + ((i.dias?.length ?? 0) * (i.minutos ?? 60) * 0.07 * kg) / 7, suelo = Math.max(basal, 24 * kg, reglas.find((r) => r.activa && r.que === 'suelo')?.n ?? 0), kcal = Math.max(suelo, mantiene * (1 + CAMBIO[b]))
  const alto = kg / (i.alturaCm! / 100) ** 2 > 30 ? (25 * (i.alturaCm! / 100) ** 2 + kg) / 2 : kg, p = alto * (reglas.find((r) => r.activa && r.que === 'proteina')?.n ?? (b === 'perder' ? 2 : 1.8)), g = Math.max(alto * 0.8, (kcal * 0.25) / 9)
  return { kg, mantiene: Math.round(mantiene), kcal: Math.round(kcal), p: Math.round(p), g: Math.round(g), h: Math.max(60, Math.round((kcal - p * 4 - g * 9) / 4)) }
}
type Plato = { n: string; hora: string; /** parte de la proteína y del hidrato del día */ p: number; h: number; pr: string[]; hi: string[]; gr: string[]; ve?: string[]; fr?: string[] }
const DES: Plato = { n: 'Desayuno', hora: '08:00', p: 0.9, h: 1.1, pr: ['yogur-griego', 'queso-batido', 'huevo', 'claras', 'pavo-loncheado', 'tofu'], hi: ['avena', 'pan', 'crema-arroz', 'tortitas'], gr: ['nueces', 'almendras', 'aguacate', 'chia'], fr: ['frutos-rojos', 'platano', 'manzana', 'kiwi'] }
const COM: Plato = { n: 'Comida', hora: '14:00', p: 1.6, h: 1.3, pr: ['pollo', 'ternera', 'pavo', 'merluza', 'tofu', 'tempeh', 'soja-texturizada'], hi: ['arroz', 'pasta', 'pasta-lentejas', 'patata', 'quinoa'], gr: ['aceite'], ve: ['brocoli', 'verdura', 'calabacin', 'zanahoria'], fr: ['manzana', 'pera', 'kiwi'] }
const MER: Plato = { n: 'Merienda', hora: '18:00', p: 0.8, h: 0.9, pr: ['whey', 'queso-batido', 'pavo-loncheado', 'atun', 'heura', 'yogur-soja', 'tofu'], hi: ['pan', 'crema-arroz', 'tortitas', 'platano'], gr: ['almendras', 'nueces', 'aguacate'], fr: ['platano', 'mandarina', 'manzana'] }
const CEN: Plato = { n: 'Cena', hora: '21:30', p: 1.5, h: 0.8, pr: ['salmon', 'merluza', 'huevo', 'pavo', 'gambas', 'tofu', 'tempeh', 'heura'], hi: ['patata', 'boniato', 'arroz', 'quinoa'], gr: ['aceite', 'aguacate'], ve: ['calabacin', 'espinacas', 'judias', 'verdura', 'zanahoria'] }
const MED: Plato = { ...MER, n: 'Media mañana', hora: '11:00', pr: ['pavo-loncheado', 'yogur-griego', 'atun', 'queso-batido', 'heura', 'tofu'], hi: ['pan', 'tortitas', 'platano'] }, REC: Plato = { ...DES, n: 'Antes de dormir', hora: '23:00', p: 0.6, h: 0.3, pr: ['queso-batido', 'yogur-griego', 'claras', 'tofu'], hi: ['avena', 'tortitas'] }
/** Lo más que alguien se sirve de una vez: catorce tortitas de arroz cuadran las cuentas y no se las come nadie */
const TOPE: Record<string, number> = { tortitas: 40, 'crema-arroz': 80, avena: 100, pan: 120, platano: 120 }, SUELO: Record<string, number> = { whey: 30, pollo: 110, pavo: 110, ternera: 110, merluza: 130, salmon: 110, gambas: 120, tofu: 100, tempeh: 80, 'yogur-griego': 125, 'queso-batido': 100, 'pavo-loncheado': 50, aguacate: 30, nueces: 10, almendras: 10 }
const PLATOS = (n: number): Plato[] => n <= 2 ? [COM, CEN] : n === 3 ? [DES, COM, CEN] : n === 4 ? [DES, COM, MER, CEN] : n === 5 ? [DES, MED, COM, MER, CEN] : [DES, MED, COM, MER, CEN, REC]
const paso = (a: Alimento) => a.unidad && !/loncha/.test(a.unidad.nombre) && a.grupo !== 'grasa' ? a.unidad.gramos / (a.unidad.gramos > 40 && a.grupo !== 'fruta' ? 1 : 2) : a.unidad ? a.unidad.gramos / 2 : a.kcal > 500 ? 5 : a.kcal > 200 ? 5 : 10, cuadra = (a: Alimento, g: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(g / paso(a)) * paso(a)))
export function borradorDieta(x: Pick<Expediente, 'ficha' | 'inicial' | 'dias'>, al: Alimentos, ref: string, nuevo: () => string, reglas: Regla[] = []): Hecho<Dieta> & { cuentas: Cuentas } | NoHay {
  const i = x.inicial, falta: string[] = []; if (!i?.enviada) return { falta: ['que responda el cuestionario'] }
  const b = buscaDe(i), kg = x.dias.findLast((q) => q.peso)?.peso ?? i.peso; if (!b) falta.push('saber qué busca: su respuesta no lo deja claro'); if (!kg) falta.push('su peso de hoy'); if (!i.alturaCm) falta.push('su altura'); if (!i.nacimiento) falta.push('su año de nacimiento'); if (!i.trabajo) falta.push('cómo es su trabajo'); if (!i.comidas) falta.push('cuántas comidas hace')
  const salud = llano([i.salud, i.mas, i.alergias].filter(Boolean).join('. ')), grave = [i.salud, i.mas].flatMap((t) => serio(t)).filter((q) => !/lesión/.test(q.que)); if (DELICADO.test(salud) || grave.length) return { falta: [...falta, `que la hagas tú: cuenta «${(grave[0]?.frase ?? i.salud ?? i.mas ?? '').slice(0, 120)}», y eso no lo decide una fórmula`] }
  if (falta.length) return { falta }
  const c = cuentasDe(i, b!, kg!, +ref.slice(0, 4), reglas), imc = kg! / (i.alturaCm! / 100) ** 2; if (b === 'perder' && imc < 18.5 || c.p * 4 + c.g * 9 > c.kcal * 0.85) return { falta: ['que la hagas tú: con su peso y su altura no conviene un déficit de fórmula'] }
  const v = vetos(i.alergias && !NINGUNA.test(i.alergias) ? i.alergias : '', i.noCome && !NINGUNA.test(i.noCome) ? i.noCome : ''), puede = (id: string) => { const a = al.get(id); return a && !v.no(a.nombre) ? a : null }, ps = PLATOS(i.comidas!), huecos: string[] = []
  const elige = (ids: string[], ya: Set<string>) => ids.map(puede).filter((a): a is Alimento => !!a).sort((a, d) => Number(ya.has(a.id)) - Number(ya.has(d.id)))
  const ya = new Set<string>(), base = ps.map((q) => { const el = (ids?: string[]) => { if (!ids) return []; const xs = elige(ids, ya); if (xs[0]) ya.add(xs[0].id); return xs }; const r = { q, pr: el(c.p / ps.length < 30 && q.pr.includes('whey') ? [...q.pr.filter((z) => z !== 'whey'), 'whey'] /* un cazo entero ya se pasa de lo que le toca */ : q.pr), hi: el(q.hi), gr: el(q.gr), ve: el(q.ve), fr: el(q.fr) }; if (!r.pr.length) huecos.push(`proteína en ${q.n.toLowerCase()}`); if (!r.hi.length) huecos.push(`hidratos en ${q.n.toLowerCase()}`); return r }); if (huecos.length) return { falta: [`alimentos: con lo que no puede comer me quedo sin ${huecos.join(' ni ')}`] }
  const monta = (meta: { p: number; h: number; g: number }): Comida[] => {
    const sp = ps.reduce((a, q) => a + q.p, 0), sh = ps.reduce((a, q) => a + q.h, 0); /* pocas comidas y muchas calorías piden platos grandes; quien necesita poca proteína, raciones más pequeñas */ const holgura = Math.max(1, Math.min(1.6, (meta.h * 4 + meta.p * 4 + meta.g * 9) / ps.length / 850)), menudo = Math.min(1, meta.p / ps.length / 32); let fp = 1, fh = 1, fg = 1, com: Comida[] = []
    const arma = () => base.map(({ q, pr, hi, gr, ve, fr }) => {
      const P = pr[0]!, HI = hi[0]!, its: [Alimento, number, Alimento[]][] = [], V = ve[0], F = meta.h * q.h / sh > 28 ? fr[0] : undefined, gv = kg! < 60 ? 150 : 200; const fijo = (V ? V.p * 2 : 0) + (F ? F.p * 1.2 : 0)
      // lo que no cabe en un plato normal va aparte: más pan o un lácteo de postre, no medio kilo de lo mismo
      const mete = (a: Alimento, quiere: number, min: number, max0: number, cs: Alimento[], mas: string[], por: 'p' | 'h') => { const max = por === 'h' ? Math.round(max0 * holgura / 10) * 10 : max0; its.push([a, cuadra(a, quiere, min, max), cs]); const e = quiere > max * 1.12 && mas.map(puede).find((z) => z && z.id !== a.id && !its.some(([y]) => y.id === z.id)); if (e) its.push([e, cuadra(e, ((quiere - max) * a[por]) / e[por], paso(e), por === 'p' ? 400 : TOPE[e.id] ?? 160), []]) }
      mete(P, (Math.max(4, (meta.p * fp * q.p) / sp - fijo) / P.p) * 100, P.id === 'whey' ? 30 : (SUELO[P.id] ?? (P.unidad ? paso(P) : 30)) * menudo, P.kcal > 300 ? 45 : 250, pr.slice(1, 3), ['queso-batido', 'yogur-griego', 'claras', 'heura'], 'p')
      mete(HI, (Math.max(3, (meta.h * fh * q.h) / sh - (F ? F.h * 1.2 : 0) - (V ? V.h * 2 : 0)) / HI.h) * 100, HI.kcal < 100 ? 60 : HI.unidad ? 15 : 30, TOPE[HI.id] ?? (HI.kcal < 100 ? 400 : 120), hi.slice(1, 3), ['pan', 'tortitas', 'platano'], 'h')
      if (gr[0]) { const G = gr[0], gg = cuadra(G, ((meta.g * fg) / ps.length / G.g) * 100, SUELO[G.id] ?? 5, G.kcal > 800 ? 35 : 80); its.push([G, gg, gr.slice(1, 2)]) } if (V) its.push([V, gv, ve.slice(1, 3)]); if (F) its.push([F, F.unidad?.gramos ?? 120, fr.slice(1, 3)])
      return { id: '', nombre: q.n, hora: q.hora, items: its.map(([a, g, cs]): ItemDieta => ({ id: '', alimentoId: a.id, gramos: Math.round(g), ...(cs.length && { cambios: cs.map((z) => ({ alimentoId: z.id, gramos: Math.round(cuadra(z, equivalente(a, g, z), z.id === 'whey' ? 30 : 5, 600)) })) }) })) }
    })
    for (let k = 0; k < 14; k++) { com = arma(); const m = macrosDia({ comidas: com } as TipoDia, al); fp = Math.max(0.3, fp * (1 + (meta.p / m.p - 1) * 0.7)); /* el hidrato cierra las calorías de verdad: las de la etiqueta, con su fibra, no 4 por gramo */ fh = Math.max(0.2, fh * (1 + Math.max(-0.5, Math.min(0.5, (meta.p * 4 + meta.h * 4 + meta.g * 9 - m.kcal) / (4 * meta.h))) * 0.7)); fg = Math.max(0, fg * (1 + (meta.g / Math.max(1, m.g) - 1) * 0.7)) }
    // las mismas comidas con otra cantidad guardan su número en cada día
    return com.map((q) => ({ ...q, id: nuevo(), items: q.items.map((z) => ({ ...z, id: nuevo() })) }))
  }
  const n = i.dias?.length ?? 0, dos = n > 0 && n < 7 && b !== 'mantener', baja = Math.round(c.h * 0.15), dias: TipoDia[] = dos ? [{ id: nuevo(), nombre: 'Día de entreno', cuando: 'entreno', comidas: monta({ ...c, h: c.h + (baja * (7 - n)) / 7 }) }, { id: nuevo(), nombre: 'Día de descanso', cuando: 'descanso', comidas: monta({ ...c, h: c.h - (baja * n) / 7 }) }] : [{ id: nuevo(), nombre: 'Todos los días', cuando: 'siempre', comidas: monta(c) }]
  const sale = dias.map((q) => macrosDia(q, al)), media = dos ? (sale[0]!.kcal * n + sale[1]!.kcal * (7 - n)) / 7 : sale[0]!.kcal, porque = [`Con ${num(kg!, 1)} kg, ${i.alturaCm} cm, ${+ref.slice(0, 4) - i.nacimiento!} años, trabajo ${i.trabajo === 'sentado' ? 'sentado' : i.trabajo} y ${n} entrenos, se mantendría con unas ${num(Math.round(c.mantiene / 10) * 10, 0)} kcal. Es una fórmula: puede fallar un 15 %.`, `${b === 'perder' ? 'Para perder grasa' : b === 'ganar' ? 'Para ganar músculo' : b === 'fuerza' ? 'Para ganar fuerza' : 'Para mantenerse'}, ${num(media, 0)} kcal de media y ${num(c.p, 0)} g de proteína (${num(c.p / kg!, 1)} por kilo).`, `${ps.length} comidas, como hace ahora${dos ? '; más hidratos los días que entrena' : ''}. Cada alimento lleva cambios equivalentes.`], ojo: string[] = []
  if (Math.abs(media - c.kcal) / c.kcal > 0.06) ojo.push(`Las cantidades redondeadas dan ${num(media, 0)} kcal y la cuenta pedía ${num(c.kcal, 0)}.`); if (!i.sexo) ojo.push('No ha dicho con qué baremo medirse: la cuenta usa un valor intermedio y puede bailar unas 80 kcal.'); if (v.alergia) ojo.push(`Alergias o intolerancias: «${i.alergias!.slice(0, 160)}». Están fuera los alimentos que lo llevan de forma habitual; las trazas míralas en las etiquetas.`); if (v.dudas.length) ojo.push(`No sé qué alimentos llevan «${v.dudas.join('», «')}». Compruébalo tú.`); if (i.noCome && !NINGUNA.test(i.noCome)) porque.push(`Sin lo que no come: ${i.noCome.slice(0, 120)}.`); if (i.salud && !NINGUNA.test(i.salud)) ojo.push(`Sobre su salud: «${i.salud.slice(0, 160)}».`)
  if (i.horario) porque.push(`Entrena por la ${i.horario}`.replace('por la mediodía', 'a mediodía') + ': ajusta la hora de las comidas si hace falta.')
  return { contenido: { nombre: `${BUSCA[b!]}, ${num(Math.round(media / 10) * 10, 0)} kcal`.slice(0, 80), modo: 'cerrada', dias }, porque, ojo, cuentas: c }
}
