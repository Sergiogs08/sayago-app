import type { PautaSemana, SeriePauta } from '../tipos.ts'
import { FormulaMala, usa } from './referencias.ts'
import { leeTiempo } from './tiempo.ts'
import type { FaseTramo, MetaPaso, Paso, PausaPaso, Tramo } from './tipos.ts'

/** De la frase de un documento a algo que se puede editar, contar y cronometrar. Lo que no se entiende no se adivina: se devuelve como duda. */
export const llano = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‐-―−]/g, '-').replace(/[×✕]/g, 'x').replace(/\s+/g, ' ').trim()
const N = (t: string) => Number(t.replace(',', '.')), MILES = (t: string) => /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, '')) : N(t)

/** «RPE 5–6», «RPE ≤5», «esfuerzo 7» */
export function leeRpe(t: string): [number, number] | null {
  const m = /(?:rpe|esfuerzo)\s*(?:de\s*)?(<=|≤|<|max(?:imo)?\.?)?\s*(\d+(?:[.,]\d)?)(?:\s*(?:-|a|o)\s*(\d+(?:[.,]\d)?))?/.exec(llano(t)); if (!m) return null
  const a = N(m[2]!), b = m[3] ? N(m[3]) : a; return a > 10 || b > 10 || b < a ? null : m[1] ? [0, b] : [a, b]
}
export function leeRir(t: string): { rir: number; rirMax?: number } | null { const m = /rir\s*(>=|≥)?\s*(\d+)(?:\s*(?:-|a|o)\s*(\d+))?/.exec(llano(t)); if (!m) return null; const a = +m[2]!, b = m[3] ? +m[3] : a; return a > 6 || b > 6 || b < a ? null : { rir: a, ...(b > a && { rirMax: b }) } }
const DUR = String.raw`(\d+(?:[.,]\d+)?\s*(?:h|horas?|min(?:utos?)?|'|s(?:eg(?:undos?)?)?|")(?:\s*\d+\s*(?:s(?:eg(?:undos?)?)?|"))?|\d{1,2}:\d{2}(?:[.,]\d+)?)`
/** Un número suelto no vale: 60 podrían ser segundos o minutos */
export const leeDuracion = (t: string): number | null => leeTiempo(llano(t).replace(/(\d)\s*minutos?\b/, '$1 min').replace(/(\d)\s*(?:segundos?|segs?)\b/, '$1 s'))
/** «con 60 s de recuperación andando», «pausa de 2 min», «200 m trotando» */
export function leePausa(t: string): PausaPaso | null {
  const s = llano(t), activa = /trot|andando|caminando|activa|movimiento|suave/.test(s), d = new RegExp(DUR).exec(s), m = /(\d{2,4})\s*(?:m|metros)\b/.exec(s), v = d ? leeDuracion(d[1]!) : null
  return v || m ? { ...(v && { segundos: v }), ...(!v && m && { metros: +m[1]! }), ...(activa && { activa: true }) } : null
}
/** «P + 3 s», «1,5 × P», «T100 / 2 + 6»: la expresión más larga que se entiende */
export function leeFormula(t: string): string | null {
  const s = t.replace(/[‐-―−]/g, '-'), m = /(?:(?:\d+(?:[.,]\d+)?\s*[×x*]\s*)?\(?\b(?:P0|P|R|T\d{2,4})\b)/.exec(s); if (!m) return null
  const resto = s.slice(m.index); for (let k = Math.min(resto.length, 60); k > 0; k--) { const q = resto.slice(0, k).trim(); if (/[-+*/×x(]$/i.test(q) || /[,;.]$/.test(q)) continue; try { usa(q); if (resto[k] === undefined || /[\s,;.)]/.test(resto[k]!)) return q.replace(/\s*(segundos?|segs?|s)$/i, '').trim() } catch (e) { if (!(e instanceof FormulaMala)) throw e } } return null
}
const ESTILOS: [RegExp, string][] = [[/\bcrol\b/, 'Crol'], [/\bbraza\b/, 'Braza'], [/\bespalda\b/, 'Espalda'], [/\bmariposa\b/, 'Mariposa']]
const meta = (t: string): MetaPaso | undefined => { const rpe = leeRpe(t), formula = leeFormula(t), r = /(?:a|ritmo(?: de)?)\s*(\d{1,2}:\d{2})(?:\s*-\s*(\d{1,2}:\d{2}))?\s*(?:\/|por )\s*km/.exec(llano(t)), m: MetaPaso = { ...(rpe && { rpe }), ...(formula && { formula }), ...(r && { ritmo: [leeTiempo(r[1]!)!, leeTiempo(r[2] ?? r[1]!)!] as [number, number] }) }; return Object.keys(m).length ? m : undefined }

export interface Leido { tramos: Tramo[]; /** trozos que no se han entendido */ dudas: string[] }
/** Quita lo ya leído para que lo que quede sea el nombre de lo que se hace */
const resto = (t: string) => t.replace(/\((?:[^()]*(?:rpe|rec|desc|pausa)[^()]*)\)/gi, ' ').replace(/(?:a |objetivo:? ?|en )?\bRPE\s*[≤<=]*\s*\d+(?:[.,]\d)?(?:\s*[-–a]\s*\d+(?:[.,]\d)?)?/gi, ' ').replace(/con\s+[^,;]*?\s+de\s+(?:recuperaci[oó]n|descanso|pausa)[^,;]*/gi, ' ').replace(/\bcon\s+\d[^,;]*?\s(?:andando|caminando|trotando|trote|suaves?)(?=\s|$)/gi, ' ').replace(/(?:con |y )?(?:recuperaci[oó]n|recuperando|rec\.?|descanso|descansando|pausas?)\b[^,;.]*/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s,:;.+-]+|[\s,:;.+-]+$/g, '')
function unPaso(t: string, id: string): Paso | null {
  const s = llano(t), k = /^(\d{1,2})\s*x\s*/.exec(s), cuerpo = k ? s.slice(k[0].length) : s, veces = k ? +k[1]! : 1
  const m = /^(?:de\s+)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(km|kilometros?|m|mts?|metros?)\b/.exec(cuerpo) ?? (k ? null : /(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(km|kilometros?|m|metros?)\b/.exec(cuerpo)), d = m ? null : new RegExp('^(?:de\\s+)?' + DUR).exec(cuerpo) ?? (k ? null : new RegExp(DUR).exec(cuerpo.replace(/(?:recuperacion|descanso|pausa).*$/, '')))
  // «3 × 600» sin unidad, en una sesión de distancias, son metros: se dice en la nota del paso
  const seco = !m && !d && k ? /^(\d{2,4})\b(?!\s*(?:s|seg|min|'|"|:|kg|rep))/.exec(cuerpo) : null, metros = m ? Math.round(MILES(m[1]!) * (/^k/.test(m[2]!) ? 1000 : 1)) : seco && +seco[1]! >= 25 ? +seco[1]! : undefined, segundos = d ? leeDuracion(d[1]!) ?? undefined : undefined; if (!metros && !segundos) return null
  // la pausa va dicha detrás de su palabra: lo de delante es el trabajo
  const pz = /(?:recuperacion|recuperando|rec\.?|descanso|descansando|pausas?)\b(.*)$/.exec(s), antes = /con\s+([^,;]*?)\s+de\s+(?:recuperacion|descanso|pausa)/.exec(s) ?? /\bcon\s+(\d[^,;]*?\s(?:andando|caminando|trotando|trote|suaves?))(?=\s|$)/.exec(s), p0 = (antes && leePausa(antes[1]!)) || (pz && leePausa(pz[1]!)) || undefined, pausa = p0 && !p0.activa && pz && /trot|andando|caminando|activa/.test(pz[0]!) ? { ...p0, activa: true } : p0, mt = meta(t), estilo = ESTILOS.find(([re]) => re.test(s))?.[1]
  const que = resto(t).replace(/^\d{1,2}\s*[×xX]\s*/, '').replace(new RegExp(seco ? String.raw`^\s*\d+` : m ? String.raw`(?:de\s+)?\d[\d.,]*\s*(?:km|kil[oó]metros?|m|mts?|metros?)\b` : String.raw`\d[\d.,:]*\s*(?:horas?|h|min(?:utos?)?|'|s(?:eg(?:undos?)?)?|")?`, 'i'), ' ').replace(/(?:\ba\s+)?(?:\d+(?:[.,]\d+)?\s*[×x]\s*)?\b(?:P0|P|R|T\d{2,4})\b(?:\s*[-+/×–]\s*\d+(?:[.,]\d+)?\s*s?)*/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,:;.()+-]*(?:de|a|en|y|con)?\b\s*/i, (q) => /^\s*(de|a|en|y|con)\s*$/i.test(q) || !/[a-z]/i.test(q) || /^[\s,:;.()+-]*(de|a|en|y|con)\s+$/i.test(q) ? '' : q).replace(/[\s,:;.(+-]+$|\s+(?:de|a|en|y|con)$/gi, '').slice(0, 120)
  return { id, tipo: /^(?:andando|caminando|caminar|trote de recuperacion)/.test(llano(que)) && !k ? 'pausa' : 'trabajo', veces, ...(que.length > 1 && llano(que) !== llano(estilo) && { que: que[0]!.toUpperCase() + que.slice(1) }), ...(metros && { metros }), ...(segundos && { segundos }), ...(mt && { meta: mt }), ...(pausa && { pausa }), ...(estilo && { estilo }), ...(seco && { nota: 'El documento no pone la unidad: se ha leído en metros.' }) }
}
/** Parte por « + », «;», saltos de línea y puntos, pero nunca dentro de un paréntesis ni de una fórmula («P + 3») */
function trozos(t: string): string[] {
  const out: string[] = []; let a = '', n = 0
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!; if (c === '(') n++; if (c === ')') n--
    const suma = c === '+' && /\s$/.test(a) && (/^\s*\d{1,2}\s*[×xX]\s*\d/.test(t.slice(i + 1)) || !/(?:\b(?:P0|P|R|T\d{2,4})|\/\s*\d+)\s*$/.test(a)), punto = c === '.' && (t[i + 1] === undefined || /\s/.test(t[i + 1]!)) && !/\b(?:rec|min|seg|aprox|max|m)$/i.test(a)
    if (n === 0 && (c === ';' || c === '\n' || suma || punto)) { out.push(a); a = '' } else a += c
  }
  return [...out, a].flatMap((q) => q.split(/,?\s+(?:y (?:después|luego)|después|luego|seguido de)\s+/i)).map((q) => q.trim()).filter(Boolean)
}
export function leeTramos(texto: string, fase: FaseTramo, pre = fase.slice(0, 3)): Leido {
  const tramos: Tramo[] = [], dudas: string[] = []; let n = 0
  for (const t of trozos(texto)) {
    const id = `${pre}${++n}`, v = /^(?:hacer\s+)?(\d{1,2})\s*(?:[×xX]|vueltas de|rondas de|bloques de|veces)\s*\((.+)\)(.*)$/i.exec(t.trim())
    if (v) {
      const dentro = trozos(v[2]!).map((q, i) => ({ q, p: unPaso(q, `${id}p${i + 1}`) })), malos = dentro.filter((q) => !q.p), pausa = leePausa(v[3]!)
      if (!malos.length && dentro.length) { const mt = meta(v[3]!); tramos.push({ id, fase, veces: +v[1]!, pasos: dentro.map((q) => ({ ...q.p!, ...(mt && !q.p!.meta && { meta: mt }) })), ...(pausa && { pausa }) }); continue }
    }
    const p = unPaso(t, `${id}p1`); if (p) { tramos.push({ id, fase, veces: 1, pasos: [fase === 'principal' ? p : { ...p, tipo: 'trabajo' }] }); continue } // andar es descansar entre series; en el calentamiento, es el calentamiento
    // un trozo sin distancia ni tiempo se conserva como paso para leerlo, y se avisa
    tramos.push({ id, fase, veces: 1, pasos: [{ id: `${id}p1`, tipo: 'trabajo', veces: 1, que: t.slice(0, 120) }], ...(t.length > 120 && { nota: t.slice(0, 300) }) }); if (fase === 'principal') dudas.push(t)
  }
  return { tramos, dudas }
}
/** «60 s entre repeticiones; 3 min entre bloques» se reparte donde falte pausa */
export function ponPausas(tramos: Tramo[], texto: string): { tramos: Tramo[]; entendido: boolean } {
  const xs = texto.split(/[;.\n]| y (?=\d)/).map((q) => ({ q: llano(q), p: leePausa(q) })).filter((q) => q.p), bloque = xs.find((q) => /bloque|vuelta|ronda|serie completa/.test(q.q))?.p, rep = (xs.find((q) => !/bloque|vuelta|ronda/.test(q.q)) ?? xs[0])?.p; if (!rep && !bloque) return { tramos, entendido: false }
  return { entendido: true, tramos: tramos.map((t) => t.fase !== 'principal' ? t : { ...t, ...(t.veces > 1 && !t.pausa && bloque && { pausa: bloque }), pasos: t.pasos.map((s) => s.pausa || s.tipo === 'pausa' || !rep || (s.veces === 1 && t.veces === 1 && t.pasos.length === 1 && tramos.filter((q) => q.fase === 'principal').length === 1) ? s : { ...s, pausa: rep }) }) }
}

/** La pauta de un ejercicio: «6–8 · RIR 2», «8 por lado, RIR 3», «30 s, RPE 6», «1 a RPE ≤5», «AMRAP». */
export function leeSeries(series: number, pauta: string, detalle = ''): { pauta: PautaSemana; dudas: string[] } {
  const dudas: string[] = [], n = Math.max(0, Math.min(12, Math.round(series))), t = llano(pauta), todo = `${t} ${llano(detalle)}`, sinSeries = t.replace(/^\d{1,2}\s*x\s*/, '').replace(/r(?:ir|pe)\s*(?:<=|≤|<|>=|≥)?\s*\d+(?:[.,]\d)?(?:\s*(?:-|a|o)\s*\d+(?:[.,]\d)?)?/g, ' ').replace(/descanso.*$/, '')
  if (!n) return { pauta: { series: [] }, dudas }
  const rir = leeRir(pauta) ?? leeRir(detalle), rpe = leeRpe(pauta) ?? leeRpe(detalle), seg = /(\d+)(?:\s*(?:-|a)\s*(\d+))?\s*(?:s|seg|segundos)\b/.exec(sinSeries), am = /amrap|al fallo|maximas? rep|todas las/.test(t), rs = /(\d+)(?:\s*(?:-|a|\/)\s*(\d+))?/.exec(sinSeries), lado = /por (?:lado|pierna|brazo|mano)|cada (?:lado|pierna|brazo)|\/lado/.test(todo), tempo = /tempo\s*([0-9x]+(?:[-/][0-9x]+){2,3})/.exec(todo)?.[1]
  const a = rs ? Math.min(+rs[1]!, +(rs[2] ?? rs[1]!)) : 0, b = rs ? Math.max(+rs[1]!, +(rs[2] ?? rs[1]!)) : 0, vale = a >= 1 && b <= 60
  if (!seg && !am && !vale) dudas.push(`No entiendo las repeticiones de «${pauta}»`); if (!rir && !rpe && !am && !/tecnic|suave|control/.test(todo)) dudas.push(`«${pauta}» no dice el esfuerzo`)
  const s: SeriePauta = { repMin: seg || am ? 1 : vale ? a : 1, repMax: am ? 60 : seg ? 1 : vale ? b : 1, rir: rir?.rir ?? (rpe ? Math.max(0, Math.min(6, Math.round(10 - rpe[1]))) : 3), ...(rir?.rirMax && { rirMax: rir.rirMax }), ...(!rir && rpe && { rpe }), ...(am && { amrap: true }), ...(seg && { seg: [+seg[1]!, +(seg[2] ?? seg[1]!)] as [number, number] }), ...(lado && { lado: true }), ...(tempo && { tempo }) }
  return { pauta: { series: Array.from({ length: n }, () => ({ ...s })) }, dudas }
}
