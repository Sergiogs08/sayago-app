import type { Celda, Pagina } from '../datos/hoja.ts'
import { conSemanas, MAX_SEMANAS, rutinaSemana } from './bloque.ts'
import { hoy, lunes, sumar } from './fechas.ts'
import type { DiaRutina, Ejercicio, ItemRutina, PautaSemana, Rutina, SemanaBloque, SeriePauta, Sesion, Tecnica } from './tipos.ts'

/** Lee los bloques de entrenamiento que el preparador lleva en Google Sheets: una pestaña por día y una columna por semana. Busca los rótulos, no las celdas. */
export interface Apunte { itemId: string; semana: number; /** la que apuntó en la hoja, si la puso */ fecha?: string; series: { kg: number; reps: number }[] }
export interface RutinaTraida { cliente: string; rutina: Rutina; /** cada nombre de la hoja y el ejercicio que se le ha dado. Sin `seguro`, hay que elegirlo a mano. */ casa: { nombre: string; items: string[]; id: string; seguro: boolean; parecidos: string[] }[]; /** series que ya estaban apuntadas */ hechas: Apunte[]; dudas: string[] }

const llano = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, ' ').trim()
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
const NUM = (c: Celda | undefined) => { if (typeof c === 'number') return c; const m = String(c ?? '').trim().match(/^\d+(?:[.,]\d+)?$/); return m ? parseFloat(m[0].replace(',', '.')) : undefined }

// ——— Ejercicios: el mismo movimiento se llama de varias formas ———
const VACIAS = new Set(['con', 'de', 'en', 'la', 'el', 'del', 'por', 'a', 'al', 'y', 'o', 'una', 'un', 'encima'])
const IGUALES: [RegExp, string][] = [[/pec[- ]?deck reverse|reverse pec[- ]?deck|pajaros? (en )?maquina/g, 'pajaros maquina'], [/\bmultipower\b|\bsmith\b|\bmp\b/g, 'multipower'], [/hip thrust|empuje de cadera/g, 'hipthrust'], [/aductor(es)?|aduccion/g, 'aduccion'], [/abductor(es)?|abduccion/g, 'abduccion'], [/pec[- ]?deck|contractora( de pecho)?/g, 'contractora'], [/\boverhead\b|por encima de la cabeza/g, 'overhead'], [/gemelos?|elevacion(es)? de talones/g, 'gemelo'], [/elevacion(es)? lateral(es)?|laterales?/g, 'lateral'], [/\bcrunch\b|encogimiento abdominal/g, 'crunch'], [/hiperextension(es)?|extension de espalda/g, 'lumbar'], [/bayesiano|polea detras/g, 'bayesiano'], [/pecho apoyado|\bapoyado\b/g, 'apoyado'], [/mancuernas?/g, 'manc'], [/unilateral|a una mano|a una pierna/g, 'unilat'], [/bilateral|\bbarra\b|\btrasera\b|lastrad[ao]|agarre|\bbanco\b|\b45\b|°|activa/g, ' '], [/bajo a alto|desde abajo/g, 'bajo'], [/peso muerto rumano|\brdl\b/g, 'rumano'], [/\bpull-?around\b/g, 'jalon'], [/push-?down/g, 'extension triceps polea'], [/poleas/g, 'polea']]
const fichas = (s: string) => { let t = llano(s).replace(/[()/·,]/g, ' '); for (const [re, q] of IGUALES) t = t.replace(re, ` ${q} `); return new Set(t.split(/[^a-z0-9]+/).filter((q) => q && !VACIAS.has(q)).map((q) => q.replace(/iones$/, 'ion').replace(/(?<=[a-z]{4})s$/, ''))) }
/** Nombres que usa el preparador y que por palabras no se dejan adivinar */
const DIRECTOS: [RegExp, string][] = [[/^press banca( con barra)?$/, 'press-banca'],
  // primero lo concreto: la primera que casa manda
  [/^fondos( en paralelas?)?( lastrados)?$/, 'fondos'], [/^rumano.*(multipower|smith)/, 'rumano-multipower'], [/convergente.*(una mano|unilateral)|unilateral.*convergente/, 'press-convergente-una'], [/hombros?.*convergente|convergente.*hombro/, 'press-hombro-discos'], [/^hack.*invers|hack squat invers/, 'hack-inversa'], [/^hiperextension.*invers/, 'extension-inversa'], [/^hiperextension.*maquina/, 'lumbar-maquina'],
  [/overhead.*mancuerna/, 'extension-manc-cabeza'], [/^curl (predicador|scott).*(barra|z\b)|^curl scott$/, 'curl-scott-ez'], [/^curl (predicador|scott).*mancuerna/, 'curl-scott-manc'], [/^gemelos?.*(multipower|smith)/, 'gemelo-multipower'], [/^bulgaras?( con mancuernas?)?$/, 'bulgara'], [/^zancadas?( con mancuernas?| caminando)?$/, 'zancadas'], [/^prensa (inclinada|45)/, 'prensa'], [/gironda/, 'remo-polea'], [/^remo.*landmine/, 'remo-landmine'], [/landmine.*(press|hombro)|^press.*landmine/, 'press-landmine'],
  [/^(kettlebell )?swing/, 'swing'], [/belt squat/, 'sentadilla-cinturon'], [/^step[- ]?up/, 'subida-cajon'], [/^abductor(es)?$/, 'abduccion'], [/^aductor(es)?$/, 'aduccion'], [/^remo (con|a una mano con) mancuerna$|^remo mancuerna$/, 'remo-manc'], [/^elevacion(es)? de piernas$/, 'elevacion-piernas'], [/goblet/, 'sentadilla-goblet'], [/^encogimientos?( de hombros)?$/, 'encogimientos'], [/^sentadilla( con barra| libre)?$/, 'sentadilla'], [/^prensa( bilateral| de piernas)?$/, 'prensa'], [/^hack( squat)?|^sentadilla hack/, 'hack'], [/^dominadas$/, 'dominadas'], [/^remo (en maquina|apoyado|con pecho apoyado)/, 'remo-maquina'], [/^jalon neutro/, 'jalon-neutro'], [/^jalon unilateral/, 'jalon-una'], [/convergente/, 'press-convergente'], [/^cruce.*bajo a alto/, 'cruce-polea-baja'], [/overhead/, 'extension-cabeza'], [/^extension (de )?(triceps )?unilateral|^triceps unilateral|^triceps.*(una mano|un brazo)/, 'triceps-una'], [/^triceps.*(sobre (la )?cabeza|overhead|tras nuca)/, 'extension-cabeza'], [/^triceps.*cuerda/, 'triceps-cuerda'], [/^triceps.*polea/, 'extension-polea'], [/^curl (en |de biceps en )?polea( baja)?( con barra)?$/, 'curl-polea'], [/^curl (alterno|supinado|de pie|con mancuernas)/, 'curl-mancuernas'], [/^(press )?inclinado( con| de)? mancuernas?$/, 'press-inclinado-manc'], [/^aperturas? (en )?maquina$/, 'contractora'], [/^remo (con|en) (apoyo|soporte)/, 'remo-maquina'], [/^curl inclinado/, 'curl-inclinado'], [/^curl martillo( mancuernas)?$/, 'curl-martillo'], [/bayesian/, 'curl-bayesiano'], [/^curl predicador/, 'curl-predicador'], [/^hiperextension/, 'extension-lumbar'], [/^gemelo.*(sentado)/, 'gemelo-sentado'], [/^gemelo.*pie/, 'gemelo-pie'], [/pendulo/, 'pendulo'], [/^rumano( con barra)?$/, 'rumano']]
export function parecidos(nombre: string, ejs: Iterable<Ejercicio>): { id: string; nota: number }[] {
  const n = llano(nombre), d = DIRECTOS.find(([re]) => re.test(n))?.[1], a = fichas(nombre)
  return [...ejs].map((e) => { if (e.id === d || llano(e.nombre) === n) return { id: e.id, nota: 1 }; const b = fichas(e.nombre); let c = 0; for (const q of a) if (b.has(q)) c++; return { id: e.id, nota: (2 * c) / (a.size + b.size || 1) * 0.99 } }).filter((q) => q.nota > 0.3).sort((x, y) => y.nota - x.nota)
}

// ——— Lo que pone en cada semana ———
/** «5–7 / 7–9» → un rango por grupo; «AMRAP» → todas las posibles */
function rangos(c: Celda | undefined): SeriePauta[] | null {
  const t = llano(c).split(/ ?[·(]| rir/)[0]!; if (/amrap/.test(t)) return [{ repMin: 1, repMax: 60, rir: 0, amrap: true }]
  const xs = [...t.matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)].map((m) => ({ repMin: +m[1]!, repMax: +(m[2] ?? m[1]!), rir: 0 })).filter((q) => q.repMin >= 1 && q.repMax <= 60 && q.repMin <= q.repMax)
  return xs.length ? xs : null
}
/** «RIR 1–2 / 0» → uno por serie; «RIR 0–1 / últ. 0» → la última aparte */
function rires(c: Celda | undefined, n: number): { rir: number; rirMax?: number }[] | null {
  const s = llano(c), t = (/·.*resto/.test(s) ? s.replace(/^.*?rir/, 'rir').replace(/ ?·[^·]*resto\s*(rir)?\s*/, ' / ') : s).match(/rir\s*([^·]*)/)?.[1]; if (!t) return null
  const uno = (q: string) => { const m = q.match(/(\d+)(?:\s*-\s*(\d+))?/); return m && +m[1]! <= 6 ? { rir: +m[1]!, ...(m[2] && +m[2] > +m[1]! && +m[2] <= 6 && { rirMax: +m[2] }) } : null }
  const partes = t.split('/').map((q) => ({ v: uno(q), ult: /ult/.test(q) })).filter((q) => q.v), xs = partes.filter((q) => !q.ult), ult = partes.find((q) => q.ult)?.v; if (!xs.length) return null
  return Array.from({ length: n }, (_, i) => ult && i === n - 1 ? ult : xs[Math.min(i, xs.length - 1)]!.v!)
}
function tecnicaDe(t: string): PautaSemana['tecnica'] {
  const l = llano(t); if (/no fallo|sin rp|no rest|sin tecnica/.test(l)) return undefined
  const tipo: Tecnica | null = /\bmyo/.test(l) ? 'myo' : /\brp\b|rest-?pause/.test(l) ? 'rp' : /\bds\b|\bdrop/.test(l) ? 'drop' : /parcial/.test(l) ? 'parciales' : null; if (!tipo) return undefined
  const d = t.split(/\+\s*V[ÍI]DEO/i)[0]!.replace(/\s+/g, ' ').replace(/^(rp|ds|myo(-reps)?|drop( set)?|rest-?pause|parciales)\s*[·:]?\s*/i, '').replace(/1\s*[×x]\s*·?\s*(últ(ima|\.)?)?/i, '').replace(/^[·\s]+|[·\s]+$/g, '')
  return { tipo, ...(d.length > 1 && { detalle: d.slice(0, 80) }) }
}
/** «3», «1 · AMRAP», «2 · 1ª referencia» */
const cuantas = (c: Celda | undefined) => NUM(c) ?? NUM(llano(c).match(/^(\d+) ?·/)?.[1]) ?? (/^amrap/.test(llano(c)) ? 1 : 0)
function segundos(c: Celda | undefined): number | undefined {
  const t = llano(c).replace(/½/g, '.5').replace(/¼/g, '.25').replace(/,/g, '.'), xs = [...t.matchAll(/\d*\.?\d+/g)].map((m) => +m[0]); if (!xs.length) return undefined
  const v = xs.reduce((a, b) => a + b, 0) / xs.length * (/min/.test(t) ? 60 : 1); return Math.min(600, Math.round(v / 15) * 15)
}
/** «23–29 NOV», «30 NOV–06 DIC», «23 NOV 2026 — 03 ENE 2027» → primer día */
function primerDia(s: string, ref: string): string | undefined {
  const t = llano(s), m = t.match(/(\d{1,2})\s*(?:de )?([a-z]{3})?[a-z]*\.?\s*(\d{4})?\s*-+\s*(\d{1,2})\s*(?:de )?([a-z]{3})[a-z]*\.?\s*(\d{4})?/); if (!m) return undefined
  const mes = MESES.indexOf(m[2] && MESES.includes(m[2]) ? m[2] : m[5]!); if (mes < 0) return undefined
  const de = (a: number) => `${a}-${String(mes + 1).padStart(2, '0')}-${m[1]!.padStart(2, '0')}`; if (m[3]) return de(+m[3])
  const a = +ref.slice(0, 4), lejos = (q: string) => Math.abs(Date.parse(q) - Date.parse(ref)); return [de(a - 1), de(a), de(a + 1)].sort((x, y) => lejos(x) - lejos(y))[0]
}

export function interpretarRutina({ paginas }: { paginas: Pagina[] }, ejs: Iterable<Ejercicio>, nuevoId: () => string, ref = hoy()): RutinaTraida {
  const dudas: string[] = [], hechas: Apunte[] = [], dias: DiaRutina[] = [], lista = [...ejs], casa = new Map<string, RutinaTraida['casa'][number]>()
  let cliente = '', titulo = '', inicio: string | undefined; const nombres: SemanaBloque[] = [], cuando = new Map<string, number>()
  // La guía: título, fechas, qué día va cada sesión y objetivo de cada semana
  const guia = paginas.find((p) => /bloque|guia/.test(llano(p.nombre)) && p.filas.some((f) => /^semana$/.test(llano(f[0]))))
  if (guia) {
    const t = String(guia.filas[0]?.[0] ?? ''), m = t.match(/^\s*SAYAGO\s*\/\s*(.+?)\s*·\s*(.+)$/i); if (m) { cliente = m[1]!; titulo = m[2]! }
    for (const f of guia.filas.slice(0, 4)) { const q = /\d{4}/.test(String(f[0])) ? primerDia(String(f[0]), ref) : undefined; if (q && !inicio) inicio = lunes(q) }
    let que = '', cab: string[] = []
    for (const f of guia.filas) {
      const a = llano(f[0]); if (a === 'sesion' || a === 'semana') { que = a; cab = f.map(llano); continue } if (/^\d\d\s/.test(a)) { que = ''; continue }
      if (que === 'sesion' && /^[a-g]$/.test(a)) { const d = SEMANA.indexOf(llano(f[cab.findIndex((q) => /^dia/.test(q))]).split(/[ /]/)[0]!); if (d >= 0) cuando.set(a, d + 1) }
      const s = que === 'semana' ? a.match(/^[sw](\d+)\b/) : null, k = s ? +s[1]! - 1 : -1; if (k < 0 || k >= MAX_SEMANAS || nombres[k] || !cab.some((q) => /^objetivo/.test(q))) continue
      const o = String(f[cab.findIndex((q) => /^objetivo/.test(q))] ?? '').replace(/\s*[-−–]?\s*\d+\s*%\s*$/, '').trim(), n = String(f[cab.findIndex((q) => /^pauta/.test(q))] ?? '').trim(), limpio = o.toLowerCase().replace(/^./, (q) => q.toUpperCase()).replace(/\b(rp|ds|amrap)\b/gi, (q) => q.toUpperCase()).slice(0, 60)
      nombres[k] = { ...(limpio && { nombre: limpio }), ...(n && { nota: n.slice(0, 300) }), ...(/descarga|deload/.test(llano(o)) && { descarga: true }) }
      if (!k && !inicio) { const q = primerDia(String(f[0]).replace(/^[^·]*·/, ''), ref); if (q) inicio = lunes(q) }
    }
  }
  let semanas = 0
  for (const { nombre, filas } of paginas) {
    const cab = filas.findIndex((f) => f.filter((c) => /^series$/.test(llano(c))).length >= 1 && f.filter((c) => /^rep/.test(llano(c))).length >= 1 && /series|objetivo/.test(llano(f[1] ?? f[0]))); if (cab < 0) continue
    const cols = filas[cab]!.flatMap((c, i) => llano(c) === 'series' ? [i] : []).slice(0, MAX_SEMANAS); if (!cols.length) continue
    semanas = Math.max(semanas, cols.length)
    const letra = llano(nombre).match(/(?:entreno|entrenamiento|sesion|dia) ([a-g])\b/)?.[1] ?? 'abcdefg'[dias.length]!, tit = String(filas.slice(0, cab).flat().find((c) => /^entren/.test(llano(c))) ?? filas.slice(0, cab).flat().find((c) => /^[a-g] ?· ?\S/.test(llano(c))) ?? ''), suelto = SEMANA.findIndex((q) => llano(tit).includes(q))
    const corto = nombre.replace(/^D\d+\s*·\s*/i, '').replace(/^(Entreno|Entrenamiento)\s+/i, 'Entreno ').trim(), foco = tit.split(/[/·]/).slice(1).map((q) => q.trim()).filter((q) => q && !SEMANA.includes(llano(q))).at(0) ?? '', apodo = foco.includes('·') ? foco.split('·')[1]!.trim() : foco
    const dia: DiaRutina = { id: nuevoId(), nombre: (/^Entreno [A-G]$/i.test(corto) && apodo ? `${corto.slice(-1).toUpperCase()}. ${apodo.toLowerCase().replace(/^./, (q) => q.toUpperCase()).replace(/ [a-g]$/, (q) => q.toUpperCase())}` : corto).slice(0, 60), dia: cuando.get(letra) ?? (suelto >= 0 ? suelto + 1 : null), items: [] }
    const deFecha = filas.slice(0, cab).find((f) => /^fecha/.test(llano(f[1]))), fechas = cols.map((c) => { const v = NUM(deFecha?.[c]); return v && v > 40000 && v < 70000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5).toISOString().slice(0, 10) : undefined })
    // Cada ejercicio empieza en la fila que tiene nombre y series, y acaba donde empieza el siguiente
    const inis = filas.flatMap((f, i) => i > cab && String(f[1] ?? '').trim() && cols.some((c) => cuantas(f[c]) > 0) && cols.some((c) => rangos(f[c + 1])) && !/serie|registro|descanso|pausa|rir|tip|consejo/.test(llano(f[1]).slice(0, 12)) && filas.slice(i + 1, i + 3).some((g) => cols.some((c) => /rir|amrap/.test(llano(g[c + 1])))) ? [i] : [])
    inis.forEach((ini, n) => {
      if (dia.items.length >= 20) return void dudas.push(`${dia.nombre}: solo caben 20 ejercicios; el resto no se trae.`)
      const nom = String(filas[ini]![1]).replace(/^\d+\s*[.)]\s*/, '').trim(), trozo = filas.slice(ini, inis[n + 1] ?? ini + 14), busca = (re: RegExp) => trozo.find((f) => re.test(llano(f[1]))), rir = trozo.slice(1, 3).find((f) => cols.some((c) => /rir|amrap/.test(llano(f[c + 1])))), antes = filas[ini - 1] ?? []
      const cab2 = trozo.findIndex((f) => cols.some((c) => llano(f[c]) === 'kg')), extra = trozo.slice(1, cab2 < 0 ? 4 : cab2), id = nuevoId()
      // «Clave» lleva la indicación y, al final, qué hacer en las semanas con técnica: «S4 y S5 · Última serie. 20 s y 3–5 más»
      const clave = String(busca(/^clave$/)?.[2] ?? '').trim(), corte = clave.match(/\s*\b(S\d(?:\s*(?:,|y|-|–)\s*S?\d)*)\s*·\s*(?:última serie\.?\s*)?(.+)$/i), extras: Record<number, string> = {}
      if (corte) for (const q of corte[1]!.matchAll(/\d/g)) extras[+q[0] - 1] = corte[2]!.trim().replace(/\.$/, '')
      const ps: PautaSemana[] = cols.map((c, k) => {
        const f = filas[ini]!, ns = Math.min(12, Math.round(cuantas(f[c]))), rs = rangos(f[c + 1]); if (!ns || !rs) return { series: [] }
        const ri = rires(rir?.[c + 1], ns) ?? (rs[0]!.amrap ? null : (dudas.push(`${dia.nombre}, ${nom}, semana ${k + 1}: no encuentro el RIR y pongo 2.`), null))
        const textos = extra.flatMap((g) => [g[c], g[c + 1]]).filter((q) => q !== undefined).map((q) => String(q).replace(/\\n/g, '\n').replace(/^\s*rir[^\n]*\n?/i, '')).filter(Boolean), leida = textos.map(tecnicaDe).find(Boolean), tecnica = leida && extras[k] && !leida.detalle ? { ...leida, detalle: extras[k]!.slice(0, 80) } : leida
        const video = [...textos, String(antes[c] ?? ''), String(antes[c + 1] ?? '')].some((q) => /v[ií]deo/i.test(q))
        return { series: Array.from({ length: ns }, (_, i) => { const r = rs[Math.min(i, rs.length - 1)]!; return r.amrap ? r : { ...r, ...(ri?.[i] ?? { rir: 2 }) } }), ...(tecnica && { tecnica }), ...(video && { video: true }) }
      })
      if (!ps.some((p) => p.series.length)) return
      const enClave = corte && ps.some((p) => p.tecnica?.detalle) ? clave.slice(0, corte.index).trim() : clave, tip = String(busca(/^(tip|consejo)/)?.[1] ?? '').replace(/^\s*(TIP|CONSEJO)\s*·?\s*/i, '').trim() || enClave, des = segundos(busca(/^(tiempo de pausa|descanso)/)?.[cols[0]!]), ej = parecidos(nom, lista), claro = ej[0] && (ej[0].nota >= 0.99 || (ej[0].nota >= 0.79 && ej[0].nota - (ej[1]?.nota ?? 0) >= 0.12)) ? ej[0].id : ''
      const vids = ps.some((p) => p.video), item: ItemRutina = conSemanas({ id, ejercicioId: claro || ej[0]?.id || lista[0]!.id, series: 1, repMin: 8, repMax: 12, rir: 2, descanso: des ?? 120, ...(tip && { nota: tip.slice(0, 400) }) }, vids ? ps.map((p) => ({ ...p, video: !!p.video })) : ps)
      dia.items.push(item); const cs = casa.get(nom) ?? { nombre: nom, items: [], id: item.ejercicioId, seguro: !!claro, parecidos: ej.slice(0, 5).map((z) => z.id) }; cs.items.push(id); casa.set(nom, cs)
      const filasSerie = trozo.filter((f) => /^\d+ ?(ª|a|º|\.)? ?serie/.test(llano(f[1]))); cols.forEach((c, k) => { const ss = filasSerie.flatMap((f) => { const kg = NUM(f[c]), reps = NUM(f[c + 1]); return reps && reps <= 100 && (kg ?? 0) <= 1000 ? [{ kg: kg ?? 0, reps: Math.round(reps) }] : [] }); if (ss.length) hechas.push({ itemId: id, semana: k, ...(fechas[k] && { fecha: fechas[k] }), series: ss }) })
    })
    if (dia.items.length && dias.length < 7) dias.push(dia); else if (dia.items.length) dudas.push(`${nombre}: solo caben siete días y este no se trae.`)
  }
  if (cuando.size === 0 && dias.length) dudas.push('No encuentro qué día va cada entreno. Ponlo tú en el borrador.')
  const bien = titulo.toLowerCase().replace(/^./, (q) => q.toUpperCase()).slice(0, 80)
  return { cliente: cliente.toLowerCase().replace(/(^|\s)\S/g, (q) => q.toUpperCase()).slice(0, 80), rutina: { nombre: bien || 'Bloque nuevo', dias, ...(semanas > 1 && { bloque: { inicio: inicio ?? lunes(ref), semanas: Array.from({ length: semanas }, (_, k) => nombres[k] ?? {}) } }) }, casa: [...casa.values()].sort((a, b) => +a.seguro - +b.seguro), hechas, dudas: [...(semanas > 1 && !inicio ? ['No encuentro cuándo empieza el bloque. He puesto este lunes.'] : []), ...dudas] }
}

/** Las series ya apuntadas en la hoja, como entrenos: una por día y semana, en la fecha que puso o, si no la puso, en la prevista. No se sabe la hora. */
export function sesionesTraidas(hechas: Apunte[], r: Rutina, planId: string, ref = hoy()): Sesion[] {
  if (!r.bloque) return []
  return r.bloque.semanas.flatMap((_, k) => rutinaSemana(r, k).dias.flatMap((dia, n): Sesion[] => {
    const de = hechas.filter((h) => h.semana === k && dia.items.some((i) => i.id === h.itemId)), fecha = de.find((h) => h.fecha)?.fecha ?? sumar(r.bloque!.inicio, k * 7 + (dia.dia ?? Math.min(7, n + 1)) - 1), t = Date.parse(fecha + 'T12:00:00'); if (!de.length || fecha > ref) return []
    let q = 0; const series: Sesion['series'] = {}
    for (const i of dia.items) de.find((h) => h.itemId === i.id)?.series.forEach((s, orden) => { const id = `${i.id}:${orden}`; series[id] = { id, ejercicioId: i.ejercicioId, itemId: i.id, orden, kg: s.kg, reps: s.reps, rir: null, at: t + ++q * 180000 } })
    return [{ planId, diaId: dia.id, nombre: dia.nombre, fecha, inicio: t, fin: t + (q + 1) * 180000, previstas: dia.items.reduce((a, i) => a + i.series, 0), series, m: { fin: t }, traida: true }]
  }))
}
