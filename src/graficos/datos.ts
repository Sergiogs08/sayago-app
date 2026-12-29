import { adherencia, cargaDe, comido, diasFijos, evolucion, kilosDe, mediaMovil, pesos, series, textoSerie, type Alimentos, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import { modoDia, objetivo } from '../dominio/nutricion.ts'
import { corta, DIAS, diaSemana, lunes, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS } from '../dominio/tipos.ts'
import type { Celda, Datos } from './Relieve.tsx'

const semanas = (hoy: string, n: number, alta?: string) => { const l = lunes(hoy); return Array.from({ length: n }, (_, i) => sumar(l, -7 * (n - 1 - i))).filter((q) => !alta || sumar(q, 7) > alta) }
/** Un rótulo de cada `k`, contando desde el final */
const claros = (xs: string[], k: number) => xs.map((x, i) => ((xs.length - 1 - i) % k ? '' : x))
const vacio: Celda = { trozos: [], texto: 'Nada registrado' }

/** Kilos movidos cada día de las últimas semanas: se ve la constancia de un vistazo */
export function constancia(x: Expediente, ej: Ejercicios, hoy: string, n = 12): Datos | null {
  const ss = semanas(hoy, n, x.ficha.alta), por = new Map<string, { kg: number; series: number; nombre: string }>()
  for (const s of x.sesiones) { const q = series(s), a = por.get(s.fecha); if (q.length) por.set(s.fecha, { kg: (a?.kg ?? 0) + kilosDe(q, ej), series: (a?.series ?? 0) + q.length, nombre: s.nombre }) }
  const vs = ss.flatMap((l) => DIAS.map((_, d) => por.get(sumar(l, d)))).filter((q) => !!q)
  if (vs.length < 2) return null
  // Con peso corporal no hay kilos que sumar: cuentan las series
  const conKg = vs.filter((q) => q.kg > 0).length > vs.length / 2, m = (q: { kg: number; series: number }) => conKg ? q.kg : q.series, max = Math.max(...vs.map(m)), orden = vs.map(m).sort((a, b) => b - a), corte = orden[Math.max(0, Math.ceil(orden.length * 0.25) - 1)]!
  return { titulo: 'Tu constancia', que: conKg ? 'Kilos movidos cada día' : 'Series de cada día', filas: DIAS.map((q) => q[0] === 'M' && q !== 'Martes' ? 'X' : q[0]!), cols: ss.map((l) => `semana del ${corta(l)}`), bajo: claros(ss.map((l) => corta(l)), Math.ceil(ss.length / 4)), max, grosor: 0.74, leyenda: [[0, 'Entreno'], [1, 'Tus días más duros']],
    celdas: DIAS.map((_, d) => ss.map((l): Celda => { const q = por.get(sumar(l, d)); return q ? { trozos: [{ v: Math.max(m(q), max * 0.05), mat: m(q) >= corte ? 1 : 0 }], texto: `${q.nombre}: ${conKg ? `${num(q.kg, 0)} kg en ` : ''}${q.series} series` } : { ...vacio, texto: 'Sin entreno' } })) }
}

/** Cómo ha crecido cada ejercicio principal desde que empezó, semana a semana */
export function fuerza(x: Expediente, ej: Ejercicios, hoy: string, n = 12): Datos | null {
  const ss = semanas(hoy, n, x.ficha.alta), veces = new Map<string, number>()
  for (const s of x.sesiones) for (const id of new Set(series(s).map((q) => q.ejercicioId))) veces.set(id, (veces.get(id) ?? 0) + 1)
  const filas = [...veces].filter(([, k]) => k >= 3).sort((a, b) => b[1] - a[1]).map(([id]) => ({ id, ev: evolucion(x.sesiones, id, cargaDe(x, ej.get(id))).filter((e) => e.rm > 0 && e.fecha >= ss[0]!) })).filter((q) => q.ev.length >= 3).slice(0, 6)
  if (!filas.length || ss.length < 3) return null
  const datos = filas.map(({ id, ev }) => { const base = ev[0]!.rm; let ult: number | null = null; return { id, xs: ss.map((l) => { const w = ev.filter((e) => e.fecha >= l && e.fecha < sumar(l, 7)), b = w.length ? w.reduce((a, e) => e.rm > a.rm ? e : a) : null; if (b) ult = b.rm; return ult === null ? null : { pct: (ult / base - 1) * 100, b } }) } })
  datos.sort((a, b) => (b.xs.at(-1)?.pct ?? 0) - (a.xs.at(-1)?.pct ?? 0))
  // La altura es la fuerza respecto a la primera semana; se recorta la base para que el cambio se vea
  const ps = datos.flatMap((q) => q.xs).flatMap((q) => q ? [q.pct] : []), min = Math.min(0, ...ps), top = Math.max(4, ...ps), suelo = min - (top - min) * 0.18
  return { titulo: 'Tu fuerza crece', que: 'Cambio de tu máximo estimado desde la primera semana', filas: datos.map((q) => ej.get(q.id)?.nombre ?? q.id), cols: ss.map((l) => `semana del ${corta(l)}`), bajo: claros(ss.map((l) => corta(l)), Math.ceil(ss.length / 4)), max: top - suelo, grosor: 0.8, leyenda: [[0, 'Hasta ahora'], [1, 'Tu punto más alto']],
    celdas: datos.map((q) => { const alto = Math.max(...q.xs.map((z) => z?.pct ?? -1e9)); return q.xs.map((z): Celda => z ? { trozos: [{ v: z.pct - suelo, mat: z.pct === alto && alto > 0.5 ? 1 : 0 }], texto: `${z.pct >= 0 ? '+' : '−'}${num(Math.abs(z.pct), 1)} %${z.b ? `, con ${textoSerie(z.b.mejor, ej.get(q.id))}` : ', sin entrenarlo esa semana'}` } : vacio) }) }
}

/** Calorías de cada día: lo del plan, lo de fuera y la media prevista */
export function calorias(x: Expediente, al: Alimentos, hoy: string, n = 14): Datos | null {
  const fs = Array.from({ length: n }, (_, i) => sumar(hoy, i + 1 - n)), ds = fs.map((f) => comido(x, f, al)); if (ds.filter((q) => q.hay).length < 2) return null
  const libre = !x.dieta || ds.every((q) => !q.hay || modoDia(x.dieta!.contenido, q.plan) !== 'cerrada'), prev = ds.map((_, i) => objetivo(x, fs[i]!, al)?.meta.kcal ?? 0).filter(Boolean), meta = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0
  return { titulo: 'Lo que has comido', que: 'Cada columna es un día', filas: [''], cols: fs.map((f) => `${DIAS[diaSemana(f) - 1]} ${corta(f)}`), bajo: claros(fs.map((f) => corta(f)), 4), max: Math.max(meta * 1.15, ...ds.map((q) => q.total.kcal)), grosor: 0.7, ...(meta && { meta, rotuloMeta: `${libre ? 'Objetivo' : 'Plan'}, ${num(meta, 0)}` }), leyenda: libre ? [[1, 'Del plan'], [2, 'Apuntado']] : [[1, 'Del plan'], [2, 'Fuera del plan']],
    celdas: [ds.map((q): Celda => { const e = q.extras.reduce((a, z) => a + z.kcal, 0); return q.hay ? { trozos: [{ v: q.total.kcal - e, mat: 1 }, { v: e, mat: 2 }], texto: `${num(q.total.kcal, 0)} kcal${e ? `, ${num(e, 0)} ${libre ? 'apuntadas' : 'fuera del plan'}` : ''}` } : vacio })] }
}

/** Media de peso de cada semana. La base se recorta: lo que importa es el cambio. */
export function pesoSemanal(x: Expediente, hoy: string, n = 12): Datos | null {
  const ss = semanas(hoy, n), md = mediaMovil(pesos(x.dias)), vs = ss.map((l) => md.filter((q) => q.fecha >= l && q.fecha < sumar(l, 7)).at(-1)?.v ?? null), hay = vs.filter((v): v is number => v !== null); if (hay.length < 3) return null
  const min = Math.min(...hay), max = Math.max(...hay), r = Math.max(max - min, 0.8), suelo = min - r * 0.35, ini = vs.findIndex((v) => v !== null), cols = ss.slice(ini)
  return { titulo: 'Tu peso, semana a semana', que: 'Media de siete días', filas: [''], cols: cols.map((l) => `semana del ${corta(l)}`), bajo: claros(cols.map((l) => corta(l)), Math.ceil(cols.length / 4)), max: max - suelo, grosor: 0.78, leyenda: [[0, 'Semanas'], [1, 'Ahora']],
    celdas: [vs.slice(ini).map((v, i, xs): Celda => { const a = xs.slice(0, i).findLast((q) => q !== null); return v === null ? vacio : { trozos: [{ v: v - suelo, mat: i === xs.findLastIndex((q) => q !== null) ? 1 : 0 }], texto: `${num(v, 1)} kg${a ? `, ${v - a >= 0 ? '+' : '−'}${num(Math.abs(v - a), 1)} frente a la anterior` : ''}` } })] }
}

/** Series por grupo muscular y semana */
export function volumen(x: Expediente, ej: Ejercicios, hoy: string, n = 8): Datos | null {
  const ss = semanas(hoy, n, x.ficha.alta), gs = [...new Set<string>(IDS_MUSCULO.map((m) => MUSCULOS[m].region))], cuenta = gs.map(() => ss.map(() => 0))
  for (const s of x.sesiones) { const c = ss.indexOf(lunes(s.fecha)); if (c < 0) continue; for (const q of series(s)) { const e = ej.get(q.ejercicioId); if (!e) continue; for (const g of new Set(e.primarios.map((m) => MUSCULOS[m].region))) { const f = gs.indexOf(g); if (f >= 0) cuenta[f]![c]!++ } } }
  const max = Math.max(...cuenta.flat()); if (max < 3 || ss.length < 2) return null
  return { titulo: 'Volumen por grupo', que: 'Series de cada semana', filas: gs, cols: ss.map((l) => `semana del ${corta(l)}`), bajo: claros(ss.map((l) => corta(l)), Math.ceil(ss.length / 4)), max, grosor: 0.78, leyenda: [[0, 'Semanas anteriores'], [1, 'Esta semana']],
    celdas: cuenta.map((f) => f.map((v, c): Celda => v ? { trozos: [{ v, mat: c === f.length - 1 ? 1 : 0 }], texto: `${v} series` } : { ...vacio, texto: 'Sin series' })) }
}

/** Todo el equipo: entrenos hechos de los previstos, por semana */
export function equipo(xs: Expediente[], hoy: string, n = 6): Datos | null {
  const ss = semanas(hoy, n), de = xs.filter((x) => x.rutina).map((x) => ({ x, a: adherencia(x, hoy)?.pct ?? -1 })).sort((a, b) => a.a - b.a).slice(0, 12).reverse(); if (de.length < 2) return null
  return { titulo: 'Cómo va tu equipo', que: 'Entrenos hechos de los previstos', filas: de.map(({ x }) => x.ficha.nombre.split(' ')[0]!), cols: ss.map((l) => `semana del ${corta(l)}`), bajo: claros(ss.map((l) => corta(l)), 2), max: 100, grosor: 0.74, leyenda: [[0, 'A medias'], [1, 'Todo hecho']],
    celdas: de.map(({ x }) => { const prev = diasFijos(x.rutina!.contenido); return ss.map((l): Celda => { if (sumar(l, 7) <= x.ficha.alta) return { trozos: [], texto: 'Aún no era cliente' }; const h = x.sesiones.filter((s) => s.fin && s.fecha >= l && s.fecha < sumar(l, 7)).length, p = Math.min(100, (h / Math.max(1, prev)) * 100); return { trozos: [{ v: p, mat: p >= 99 ? 1 : 0 }], texto: `${h} de ${prev} entrenos` } }) }) }
}

/** Agua de cada día frente al objetivo */
export function agua(x: Expediente, hoy: string, n = 14): Datos | null {
  const fs = Array.from({ length: n }, (_, i) => sumar(hoy, i + 1 - n)), por = new Map(x.dias.map((q) => [q.fecha, q.agua])), vs = fs.map((f) => por.get(f)), hay = vs.filter((v) => v !== undefined); if (hay.length < 2) return null
  const meta = x.ficha.metas?.agua ?? 0, max = Math.max(meta * 1.15, ...hay, 1)
  return { titulo: 'Tu agua', que: 'Litros de cada día', filas: [''], cols: fs.map((f) => `${DIAS[diaSemana(f) - 1]} ${corta(f)}`), bajo: claros(fs.map((f) => corta(f)), 4), max, grosor: 0.7, ...(meta && { meta, rotuloMeta: `Objetivo, ${num(meta, 1)} l` }), leyenda: meta ? [[0, 'Por debajo'], [1, 'Objetivo cumplido']] : [[0, 'Litros']],
    celdas: [vs.map((v): Celda => v ? { trozos: [{ v, mat: meta && v >= meta ? 1 : 0 }], texto: `${num(v, 2)} litros` } : { ...vacio, texto: v === 0 ? '0 litros' : vacio.texto })] }
}

/** Cuánto ha cambiado cada perímetro desde el primer control. Los dos lados se promedian y la base se recorta. */
export function medidas(x: Expediente): Datos | null {
  const ms = x.medidas.slice(-8); if (ms.length < 2) return null
  const zonas: [string, string[]][] = [['Hombros', ['hombros']], ['Pecho', ['pecho']], ['Brazo', ['brazo-d', 'brazo-i']], ['Cintura', ['cintura']], ['Cadera', ['cadera']], ['Muslo', ['muslo-d', 'muslo-i']], ['Gemelo', ['gemelo-d', 'gemelo-i']]]
  const filas = zonas.map(([t, ids]) => { const de = (m: (typeof ms)[number]) => { const v = ids.map((i) => m.v[i]).filter((q) => q !== undefined); return v.length === ids.length ? v.reduce((a, b) => a + b, 0) / v.length : null }, vs = ms.map(de), base = vs.find((v) => v !== null); return { t, vs, pct: vs.map((v) => v === null || !base ? null : (v / base - 1) * 100), base } }).filter((f) => f.vs.filter((v) => v !== null).length >= 2)
  if (!filas.length) return null
  const ps = filas.flatMap((f) => f.pct).filter((p) => p !== null), min = Math.min(0, ...ps), top = Math.max(1, ...ps), suelo = min - (top - min) * 0.25
  return { titulo: 'Cómo cambia tu cuerpo', que: 'Cambio de cada medida desde el primer control', filas: filas.map((f) => f.t), cols: ms.map((m) => `control del ${corta(m.fecha)}`), bajo: ms.map((m) => corta(m.fecha)), max: top - suelo, grosor: 0.72, leyenda: [[0, 'Controles anteriores'], [1, 'El último']],
    celdas: filas.map((f) => f.pct.map((p, i): Celda => p === null ? vacio : { trozos: [{ v: p - suelo, mat: i === ms.length - 1 ? 1 : 0 }], texto: `${num(f.vs[i]!, 1)} cm${i && f.vs[i] !== f.base ? `, ${p >= 0 ? '+' : '−'}${num(Math.abs(f.vs[i]! - f.base!), 1)} desde el inicio` : ''}` })) }
}
