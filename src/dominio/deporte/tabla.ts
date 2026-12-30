import { llano } from './lee.ts'

type Celda = string | number | undefined
export interface Pagina { nombre: string; filas: Celda[][] }
/** CSV con coma, punto y coma o tabulador; comillas con saltos de línea dentro. Se decide mirando la primera línea. */
export function leeCsv(t: string, nombre = 'CSV'): Pagina {
  const s = t.replace(/^\uFEFF/, ''), l1 = s.split(/\r?\n/)[0] ?? '', sep = [';', '\t', ','].map((c) => [c, l1.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0], filas: Celda[][] = [[]]; let q = '', en = false
  const cierra = () => { filas.at(-1)!.push(q.trim() === '' ? undefined : q.trim()); q = '' }
  for (let i = 0; i < s.length; i++) { const c = s[i]!; if (en) { if (c === '"') { if (s[i + 1] === '"') { q += '"'; i++ } else en = false } else q += c } else if (c === '"') en = true; else if (c === sep) cierra(); else if (c === '\n') { cierra(); filas.push([]) } else if (c !== '\r') q += c }
  cierra(); return { nombre, filas: filas.filter((f) => f.some((c) => c !== undefined)) }
}
/** Columnas que se entienden, con las formas de llamarlas */
const COL: Record<string, RegExp> = { dia: /^dia$/, tipo: /^(tipo|modalidad)$/, sesion: /^(sesion|entreno)$/, nombre: /^(ejercicio|nombre|prueba)$/, descanso: /^(descanso|pausa)s?$/, nota: /^(notas?|indicaciones|pista)$/, semana: /^semana$/, series: /^series$/, pauta: /^(pauta|repeticiones|reps|principal|bloque principal)$/, hora: /^hora$/, calentamiento: /^calentamiento$/, vuelta: /^vuelta a la calma$/, objetivo: /^objetivo$/, convocatoria: /^convocatoria$/, unidad: /^unidad$/, corte: /^(corte|minimo|marca minima)$/, maxima: /^(maxima|marca maxima)$/, sentido: /^sentido$/, protocolo: /^protocolo$/ }
/** Una tabla sencilla, convertida al contrato de siempre: así pasa por la misma revisión. Dos formas valen: una columna por semana («Semana 1», «Semana 2»…) o una fila por semana. */
export function desdeTabla(ps: Pagina[], titulo: string): Record<string, unknown> | null {
  const gym = new Map<string, Record<string, unknown>>(), cardio = new Map<string, Record<string, unknown>>(), pruebas: Record<string, unknown>[] = [], raras = new Set<string>(); let n = 1, vio = false
  for (const p of ps) {
    const h = p.filas.findIndex((f) => { const t = f.map((c) => llano(c)); return t.some((c) => COL.nombre!.test(c) || COL.sesion!.test(c)) && t.some((c) => COL.dia!.test(c) || COL.convocatoria!.test(c)) }); if (h < 0) continue; vio = true
    const cab = p.filas[h]!.map((c) => llano(c)), de: Record<string, number> = {}, sem: [number, number][] = []; cab.forEach((c, i) => { const s = /^(?:semana|sem\.?|s)\s*(\d{1,2})$/.exec(c); if (s) return void sem.push([i, +s[1]!]); const k = Object.keys(COL).find((q) => COL[q]!.test(c)); if (k && de[k] === undefined) de[k] = i; else if (c) raras.add(String(p.filas[h]![i])) })
    for (const f of p.filas.slice(h + 1)) {
      const v = (k: string) => de[k] === undefined ? undefined : f[de[k]!], t = (k: string) => String(v(k) ?? '').trim(); if (!t('nombre') && !t('sesion')) continue
      if (t('convocatoria')) { pruebas.push({ convocatoria: t('convocatoria'), nombre: t('nombre'), unidad: t('unidad'), protocolo: t('protocolo'), sentido: t('sentido'), ...(v('corte') !== undefined && { corte: v('corte') }), ...(v('maxima') !== undefined && { referenciaMaxima: v('maxima') }) }); continue }
      const fuerza = !t('tipo') || /fuerza|gim|gym|muscul|pesas/.test(llano(t('tipo'))), semanas = sem.length ? sem.map(([i, k]) => [k, String(f[i] ?? '').trim()] as const) : [[Number(v('semana')) || 1, t('pauta')] as const]; n = Math.max(n, ...semanas.map(([k]) => k))
      if (fuerza) { const dk = `${t('dia')}|${t('sesion')}`, d = gym.get(dk) ?? { dia: v('dia'), nombre: t('sesion'), ejercicios: [] as Record<string, unknown>[] }; gym.set(dk, d); const es = d.ejercicios as Record<string, unknown>[]; let e = es.find((q) => q.nombre === t('nombre')); if (!e) es.push(e = { nombre: t('nombre'), descanso: v('descanso'), pista: t('nota'), pautas: {} as Record<string, unknown> })
        for (const [k, x] of semanas) { const m = /^(\d{1,2})\s*(?:series?\s*(?:de)?|[×xX])\s*(.*)$/.exec(x); (e.pautas as Record<string, unknown>)[k] = { series: Number(v('series')) || (m ? +m[1]! : 0), pauta: m ? m[2] : x } } }
      else { const dk = `${t('dia')}|${t('sesion') || t('nombre')}`, c = cardio.get(dk) ?? { dia: v('dia'), nombre: t('sesion') || t('nombre'), modalidad: t('tipo'), ...(t('hora') && { hora: t('hora') }), ...(t('nota') && { intro: t('nota') }), semanas: {} as Record<string, unknown> }; cardio.set(dk, c); for (const [k, x] of semanas) (c.semanas as Record<string, unknown>)[k] = { ...(t('objetivo') && { objetivo: t('objetivo') }), ...(t('calentamiento') && { Calentamiento: t('calentamiento') }), 'Bloque principal': x, ...(t('descanso') && { Pausas: t('descanso') }), ...(t('vuelta') && { 'Vuelta a la calma': t('vuelta') }) } }
    }
  }
  if (!vio || (!gym.size && !cardio.size && !pruebas.length)) return null
  return { version: 1, titulo, semanas: Array.from({ length: n }, (_, k) => `Semana ${k + 1}`), ...(gym.size && { gym: [...gym.values()] }), ...(cardio.size && { cardio: [...cardio.values()] }), ...(pruebas.length && { pruebas }), ...(raras.size && { 'Columnas sin reconocer': [...raras] }) }
}
/** Ejemplo para rellenar, con las dos clases de fila */
export const EJEMPLO_CSV = 'Día;Tipo;Sesión;Ejercicio;Descanso;Semana 1;Semana 2\nLunes;Gimnasio;Fuerza A;Press banca;2 min;3 × 8 RIR 3;3 × 8 RIR 2\nLunes;Gimnasio;Fuerza A;Plancha;60 s;2 × 30–40 s RPE 6;3 × 40 s RPE 6\nSábado;Pista;Pista;;90 s;6 × 200 m a RPE 6;5 × 400 m a RPE 6\n'
