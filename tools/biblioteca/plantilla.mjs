/* De las sesiones leídas a una plantilla de SAYAGO: sesiones con su pauta por aparición, sin fechas, sin personas y sin marcas. */
import { createHash } from 'node:crypto'
const DIAS = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }
/** «TRES (o CUATRO) ENTRENAMIENTOS SEMANALES» → [3, 4]. Sin decirlo, tantas como sesiones. */
export function frecuencias(textos, n) { const t = textos.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), l = t.match(/((?:dos|tres|cuatro|cinco|seis|\d)[^a-z\d]*(?:\(?\s*[oó]\s*(?:dos|tres|cuatro|cinco|seis|\d)[^a-z\d]*)*)entrenamientos/)?.[1] ?? t.match(/(\d) ?veces/)?.[1] ?? ''; const xs = [...l.matchAll(/dos|tres|cuatro|cinco|seis|\d/g)].map((m) => DIAS[m[0]] ?? +m[0]).filter((q) => q >= 2 && q <= 7); return xs.length ? [...new Set(xs)] : [Math.min(6, Math.max(2, n))] }
let MARCAS = /(?!)/g; const GRITO = (t) => t.replace(MARCAS, '').replace(/[«»"“”]/g, '').replace(/\s*[…._]{2,}\s*/g, ' ').replace(/\s+/g, ' ').trim()
const frase = (t) => { const s = GRITO(t).toLowerCase(); return s ? s[0].toUpperCase() + s.slice(1) : '' }
const TEC = { rp: 'Descansos cortos dentro de la serie', drop: 'Baja el peso y sigue', parciales: 'Parciales al final', myo: 'Tandas cortas' }
export function plantillaDe(ref, ss, textosDiario, marcas) {
  if (marcas) MARCAS = marcas
  const n = Math.min(16, Math.max(...ss.map((s) => s.semanas.length))), huecos = [], inciertos = [], sinEsfuerzo = [], alternativas = {}, traza = {}, faltan = []; let k = 0
  const letra = (i) => String.fromCharCode(65 + i), sesiones = ss.map((s, si) => { const m = GRITO(s.titulo).match(/(?:ENTRENAMIENTO|ENTRENO|SESI[ÓO]N)\s*([A-Z]\d?)\b\s*[:\-(]*\s*(.*)$/i), nombre = /^\s*(push|pull|leg|arms|upper|power|volume|extra)/i.test(s.hoja) ? frase(s.hoja) : `Entreno ${m?.[1] ?? letra(si)}`, foco = m?.[2] && !/recomend|fuerza fisica/i.test(m[2]) ? frase(m[2]).replace(/^[\s:–-]+/, '').slice(0, 80) : ''
    const items = s.items.map((i) => { const id = `i${++k}`, ap = Array.from({ length: n }, (_, w) => i.ap[w] ?? []), crudo = Array.from({ length: n }, (_, w) => GRITO(i.crudo[w] ?? '')), llenas = ap.filter((a) => a.length)
      traza[id] = `${s.hoja.trim()}!${i.a1 ?? ''}`; if (!i.id) huecos.push(id); if (i.sinEsfuerzo) sinEsfuerzo.push(id); if (i.alt.length) alternativas[id] = i.alt
      if (!llenas.length) { faltan.push(id); }
      // una semana que la hoja escribe de una forma que no se entiende sigue la anterior, y se avisa
      let ult = llenas[0] ?? []; const semanas = ap.map((a, w) => { const raro = !a.length && !!crudo[w]; if (raro) inciertos.includes(id) || inciertos.push(id); if (a.length) ult = a; const series = a.length ? a : raro ? ult : []; const tec = a.tec; return { series: series.map((z) => ({ ...z })), ...(tec && series.length && { tecnica: { tipo: tec, detalle: TEC[tec] } }) } })
      if (i.dudas && !inciertos.includes(id)) inciertos.push(id)
      const especial = crudo.some((c) => /%|@|rest|drop|r\.?p|tut|ladder|edt|\?|strip|burn|pausa|"|peak|exc|neg|rm\b|amrap/i.test(c)), cue = [i.cue, /dead ?stop|dead |box|tut|isom|1 ?y ?[½m]|unilat|board|cadenas|pausa|banded|elast|bfr|peak|70º|60º|80º/i.test(i.txt) ? i.txt : '', i.generico ? `La hoja solo dice «${i.generico}»: elige el ejercicio.` : ''].map((t) => t && !/elige/.test(t) ? frase(t) : t).filter(Boolean).join('. ')
      return { id, ejercicioId: i.id ?? '', descanso: Math.min(600, i.descanso ?? 90), ap: semanas, ...(especial && { textos: crudo.map((c) => c.slice(0, 200)) }), ...(cue && { nota: cue.slice(0, 300) }), ...(i.grupo && { grupo: i.grupo }), ...(i.debil && i.id && { debil: true }) } })
    return { id: `s${si + 1}`, nombre, foco, items } })
  const semanas = Array.from({ length: n }, (_, w) => ({ ...(ss.some((s) => s.semanas[w]?.descarga) && { descarga: true }), ...(ss.some((s) => s.semanas[w]?.nombre) && { nombre: 'Test' }) }))
  const cuerpo = { sesiones, apariciones: n, semanas, frecuencias: frecuencias(textosDiario, ss.length), huecos, alternativas }
  const firma = createHash('sha256').update(JSON.stringify(sesiones.map((s) => s.items.map((i) => [i.ejercicioId, i.ap.map((a) => a.series.map((z) => [z.repMin, z.repMax, z.rir, z.amrap, z.seg]))])))).digest('hex')
  return { ref, cuerpo, firma, traza, inciertos, sinEsfuerzo, faltan, dudas: ss.flatMap((s) => s.dudas.map((d) => `${s.hoja.trim()}, fila ${d.fila}`)) }
}
