import { adherenciaDieta, comido, dietaDe, evolucion, macrosDia, pesos, previsto, series, signo, type Alimentos, type Ejercicios, type Expediente } from './analisis.ts'
import { diasEntre, num, sumar } from './fechas.ts'
import { semana } from './seguimiento.ts'
import type { Dieta, ItemDieta, Revision } from './tipos.ts'

/* Lo que un preparador hace a mano cada semana con la calculadora y la hoja: aquí sale hecho, con sus cuentas a la vista, y siempre como borrador.
   Son estimaciones con lo que la persona apunta. Nada se aplica sin que él lo apruebe. */

/** kcal que hay, de media, en un kilo de peso ganado o perdido */
const KG = 7700
/** Por debajo de esto por kilo de peso no se propone bajar más: que lo decida el preparador */
const SUELO = 24
export interface Ajuste {
  estado: 'faltan-datos' | 'sin-cumplir' | 'en-ritmo' | 'ajustar' | 'limite'
  texto: string
  /** lo que ha comido de media, según lo apuntado */ come?: number
  /** cambio de peso por semana, en kg y en % */ ritmo?: { kg: number; pct: number }
  /** energía con la que su peso no se movería, y cuánto puede bailar */ mantiene?: { kcal: number; mas: number }
  plan?: number
  /** kcal al día que se suman o se quitan */ delta?: number
}
/** Recta que mejor sigue los pesos: pendiente por día y su error */
export function recta(ps: { fecha: string; v: number }[]) {
  const n = ps.length, x = ps.map((p) => diasEntre(ps[0]!.fecha, p.fecha)), mx = x.reduce((a, b) => a + b, 0) / n, my = ps.reduce((a, p) => a + p.v, 0) / n, sx = x.reduce((a, q) => a + (q - mx) ** 2, 0), b = x.reduce((a, q, i) => a + (q - mx) * (ps[i]!.v - my), 0) / sx
  return { b, media: my, error: Math.sqrt(ps.reduce((a, p, i) => a + (p.v - my - b * (x[i]! - mx)) ** 2, 0) / Math.max(1, n - 2) / sx) }
}
export function ajusteDieta(x: Expediente, al: Alimentos, ref: string): Ajuste | null {
  if (!x.dieta) return null
  const VEN = 21, ini = sumar(ref, -VEN), ps = pesos(x.dias).filter((p) => p.fecha >= ini && p.fecha <= ref), n1 = x.ficha.nombre.split(' ')[0]
  const plan = Array.from({ length: 7 }, (_, i) => dietaDe(x.dieta!.contenido, x.rutina?.contenido ?? null, sumar(ref, i))).reduce((a, d) => a + (d ? previsto(x.dieta!.contenido, d, al).kcal : 0), 0) / 7
  const dias = Array.from({ length: VEN }, (_, i) => comido(x, sumar(ref, -1 - i), al)).filter((c) => c.hay && c.plan && ((x.dieta!.contenido.modo ?? 'cerrada') !== 'cerrada' ? c.total.kcal >= plan * 0.6 : (c.hechas.length + c.extras.length) >= Math.max(2, c.plan.comidas.length * 0.6)))
  if (ps.length < 8 || diasEntre(ps[0]!.fecha, ps.at(-1)!.fecha) < 13 || dias.length < 10) { const f = [ps.length < 8 || diasEntre(ps[0]!.fecha, ps.at(-1)!.fecha) < 13 ? `que se pese 8 días repartidos en dos semanas (lleva ${ps.length})` : '', dias.length < 10 ? `10 días con las comidas apuntadas (lleva ${dias.length})` : ''].filter(Boolean); return { estado: 'faltan-datos', texto: `Para calcular su gasto real hace falta ${f.join(' y ')} en las tres últimas semanas.`, plan } }
  const r = recta(ps), kg = r.b * 7, pct = (kg / r.media) * 100, come = dias.reduce((a, c) => a + c.total.kcal, 0) / dias.length, mant = come - r.b * KG, mas = Math.max(80, Math.min(400, r.error * KG * 1.6)), [lo, hi] = x.ficha.ritmo, base = { come, ritmo: { kg, pct }, mantiene: { kcal: mant, mas }, plan }
  const cumple = adherenciaDieta(x, ref)
  if (cumple && cumple.pct < 70) return { ...base, estado: 'sin-cumplir', texto: `${(x.dieta.contenido.modo ?? 'cerrada') === 'cerrada' ? `Marca el ${cumple.pct} % de las comidas.` : 'Muchos días queda lejos de sus calorías.'} Antes de cambiar números conviene que pueda cumplir los que tiene.` }
  if (pct >= lo - 0.1 && pct <= hi + 0.1) return { ...base, estado: 'en-ritmo', texto: `${signo(pct, 2)} % por semana, ${pct >= lo - 0.005 && pct <= hi + 0.005 ? 'dentro' : 'muy cerca'} de lo que buscas (${signo(lo)} a ${signo(hi)} %). No hay que tocar nada.` }
  const meta = mant + (((lo + hi) / 2 / 100) * r.media * KG) / 7, bruto = Math.max(-250, Math.min(250, meta - plan)), delta = Math.round(bruto / 25) * 25
  // Si el plan ya daba para el ritmo buscado, el problema no está en el plan
  if (Math.abs(delta) < 75 || Math.sign(delta) !== Math.sign((lo + hi) / 2 - pct)) return { ...base, estado: 'en-ritmo', texto: `El plan, tal como está escrito, ya da para el ritmo que buscas. La diferencia está en lo que se sale de él: ${num(come, 0)} kcal comidas de media frente a ${num(plan, 0)} previstas.` }
  if (delta < 0 && plan + delta < SUELO * r.media) return { ...base, estado: 'limite', texto: `Haría falta bajar más, pero quedaría por debajo de ${SUELO} kcal por kilo. Mejor más pasos o unas semanas a mantenimiento: lo decides tú.` }
  return { ...base, delta, estado: 'ajustar', texto: `${n1} va a ${signo(pct, 2)} % por semana y buscas de ${signo(lo)} a ${signo(hi)} %. Con ${signo(delta, 0)} kcal al día debería entrar en el margen.` }
}
/** Suma o quita energía solo con los hidratos, repartida entre las comidas que los llevan. Proteína, grasa y verdura no se tocan. */
export function aplicaAjuste(dieta: Dieta, delta: number, al: Alimentos): { dieta: Dieta; delta: number } {
  let hecho = 0
  if ((dieta.modo ?? 'cerrada') !== 'cerrada') { const g = Math.round(delta / 4 / 5) * 5, dias = dieta.dias.map((d) => { if (!d.meta) return d; const h = Math.max(0, d.meta.h + g); hecho += ((h - d.meta.h) * 4) / dieta.dias.length; return { ...d, meta: { ...d.meta, h, kcal: d.meta.kcal + (h - d.meta.h) * 4 } } }); return { dieta: { ...dieta, dias }, delta: Math.round(hecho) } }
  const dias = dieta.dias.map((d) => {
    const es = (i: ItemDieta) => al.get(i.alimentoId)?.grupo === 'hidratos', kcal = (i: ItemDieta) => (al.get(i.alimentoId)!.kcal * i.gramos) / 100, tot = d.comidas.flatMap((c) => c.items).filter(es).reduce((a, i) => a + kcal(i), 0); if (!tot) return d
    const f = Math.max(-0.5, Math.min(1, delta / tot)); let debe = 0
    const comidas = d.comidas.map((c) => ({ ...c, items: c.items.map((i) => { if (!es(i)) return i; const a = al.get(i.alimentoId)!, paso = a.unidad ? a.unidad.gramos / 2 : 5, quiere = i.gramos * f + debe / (a.kcal / 100), g = Math.max(paso, Math.round((i.gramos + quiere) / paso) * paso); debe += ((i.gramos * f - (g - i.gramos)) * a.kcal) / 100; return { ...i, gramos: Math.round(g * 10) / 10 } }) }))
    hecho += (macrosDia({ ...d, comidas }, al).kcal - macrosDia(d, al).kcal) / dieta.dias.length; return { ...d, comidas }
  })
  return { dieta: { ...dieta, dias }, delta: Math.round(hecho) }
}

const lista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`
/** Ejercicios que esta semana han superado todo lo anterior */
export function mejoras(x: Expediente, lunes: string, ej: Ejercicios) {
  const fin = sumar(lunes, 6), ids = new Set(x.sesiones.filter((s) => s.fecha >= lunes && s.fecha <= fin).flatMap((s) => series(s).map((q) => q.ejercicioId)))
  return [...ids].flatMap((id) => { const ev = evolucion(x.sesiones, id), ahora = ev.filter((e) => e.fecha >= lunes && e.fecha <= fin && e.rm > 0), antes = ev.filter((e) => e.fecha < lunes && e.rm > 0); if (!ahora.length || !antes.length) return []; const m = ahora.reduce((a, e) => e.rm > a.rm ? e : a), p = Math.max(...antes.map((e) => e.rm)); return m.rm > p * 1.004 ? [{ id, nombre: ej.get(id)?.nombre ?? id, kg: m.mejor.kg, reps: m.mejor.reps, pct: (m.rm / p - 1) * 100 }] : [] }).sort((a, b) => b.pct - a.pct)
}
/** Primera versión de la respuesta a una revisión. Solo dice lo que está en los datos; el preparador la corrige y la firma. */
export function respuestaPropuesta(x: Expediente, rev: Revision, ej: Ejercicios): string {
  const s = semana(x, rev.semana), n1 = x.ficha.nombre.split(' ')[0], p: string[] = [], me = mejoras(x, rev.semana, ej).slice(0, 3)
  if (s.previstos) p.push(s.entrenos >= s.previstos ? `${n1}, semana completa: ${s.entrenos} de ${s.previstos} entrenos.` : s.entrenos ? `${n1}, esta semana han salido ${s.entrenos} de ${s.previstos} entrenos. Dime qué te lo ha complicado y lo encajamos.` : `${n1}, esta semana no hay ningún entreno registrado. Cuéntame qué ha pasado.`)
  else p.push(`${n1}, gracias por la revisión.`)
  if (me.length) p.push(`Marca nueva en ${lista(me.map((m) => `${m.nombre.toLowerCase()} (${num(m.kg, 2)} × ${m.reps})`))}.`)
  if (s.peso !== null) { const pct = s.variacion !== null ? (s.variacion / s.peso) * 100 : null, [lo, hi] = x.ficha.ritmo; p.push(`Peso medio de ${num(s.peso)} kg${s.variacion !== null ? `, ${Math.abs(s.variacion) < 0.05 ? 'igual que' : `${num(Math.abs(s.variacion))} kg ${s.variacion > 0 ? 'más' : 'menos'} que`} la semana anterior` : ''}${pct === null ? '.' : pct >= lo - 0.15 && pct <= hi + 0.15 ? ': vamos al ritmo que buscamos.' : '. Una semana suelta no dice mucho; miro la tendencia antes de tocar nada.'}`) }
  if (s.dieta && s.dieta.total >= 4) p.push(s.dieta.bien >= s.dieta.total - 1 ? 'La dieta, muy bien cumplida.' : `Dieta completa ${s.dieta.bien} de ${s.dieta.total} días. Dime en qué comida se te escapa y la cambiamos por algo más fácil.`)
  if (rev.sueno <= 2 || (s.sueno !== null && s.sueno < 6.5)) p.push(`El sueño es lo que más te puede dar ahora${s.sueno !== null ? `: ${num(s.sueno)} h de media` : ''}. Prueba a acostarte media hora antes.`)
  if (rev.hambre >= 4) p.push('Con tanta hambre, dime a qué horas aprieta y muevo comida hacia ahí.')
  if (rev.agujetas >= 4 || rev.energia <= 2) p.push('Llegas con cansancio a los entrenos: esta semana deja una repetición más en reserva en los básicos.')
  if (rev.molestias.trim()) p.push('Sobre la molestia que cuentas: no subas peso en lo que la provoque y mándame un vídeo de esa serie. Si es fuerte o no se va, que la vea un profesional sanitario.')
  return p.join(' ')
}
