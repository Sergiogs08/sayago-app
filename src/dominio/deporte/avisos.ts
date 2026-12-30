import type { Expediente } from '../analisis.ts'
import { corta, diasEntre, diaSemana, lunes, num, sumar } from '../fechas.ts'
import { choques, cumple, semanaPlan } from './agenda.ts'
import { partes, salto, semanasCarga } from './carga.ts'
import { mod } from './modalidades.ts'
import { diceMargen, fechaDe, mejorQue, resumen } from './pruebas.ts'
import { buenos } from './referencias.ts'
import { escribeTiempo, mediana } from './tiempo.ts'

/** Algo que conviene mirar, con los registros de los que sale. Describe lo apuntado: ni diagnostica ni habla de probabilidades de lesión. */
export interface AvisoCarga { id: string; tipo: 'subida' | 'fatiga' | 'baja' | 'molestias' | 'faltan' | 'prueba' | 'choque' | 'sin-datos' | 'referencia' | 'revisar'; t: string; q: string; /** «mar, 5 ene: Rodaje, fatiga 9» */ de: string[]; /** dónde se resuelve, dentro de la ficha */ ir: string; peso: number }
export function avisosCarga(x: Expediente, ref: string): AvisoCarga[] {
  const out: AvisoCarga[] = [], desde = (n: number) => sumar(ref, -n), pon = (a: AvisoCarga) => out.push(a)
  const s = salto(semanasCarga(x.sesiones, x.actividades, ref, 6)), u = lunes(sumar(ref, -7))
  if (s && s.pct >= 30) pon({ id: 'subida:' + u, tipo: 'subida', t: `Carga ${s.pct} % por encima de lo habitual`, q: `Semana del ${corta(u)}: ${num(s.a, 0)} unidades; la media de las cuatro anteriores es ${num(s.de, 0)}.`, de: partes(x.sesiones, x.actividades, u, sumar(u, 6)).map((p) => `${corta(p.fecha)}: ${p.nombre}, ${p.minutos} min a ${num(p.rpe ?? 0)}`), ir: 'carga', peso: 60 })
  const can = x.actividades.filter((a) => a.fecha > desde(10) && a.fecha <= ref && typeof a.v.fatiga === 'number' && a.v.fatiga >= 8), baj = x.dias.filter((d) => d.fecha > desde(7) && d.fecha <= ref && d.energia !== undefined && d.energia <= 3)
  if (can.length >= 3 || baj.length >= 3) pon({ id: `fatiga:${ref}`, tipo: 'fatiga', t: 'Fatiga alta varios días', q: [can.length >= 3 && `${can.length} sesiones acabadas con fatiga de 8 o más en diez días`, baj.length >= 3 && `${baj.length} días con energía de 3 o menos esta semana`].filter(Boolean).join('. ') + '.', de: [...can.map((a) => `${corta(a.fecha)}: ${a.nombre}, fatiga ${a.v.fatiga}`), ...baj.map((d) => `${corta(d.fecha)}: energía ${d.energia}`)], ir: 'carga', peso: 70 })
  // la misma sesión y la misma distancia, dos veces seguidas más lenta
  const ses = new Map<string, typeof x.actividades>(); for (const a of x.actividades) if (a.sesionId && a.fin !== null && !a.no && a.fecha > desde(70)) ses.set(a.sesionId, [...(ses.get(a.sesionId) ?? []), a])
  for (const [id, as] of ses) for (const m of new Set(as.flatMap((a) => buenos(a).map((p) => p.metros)).filter((q): q is number => !!q))) {
    const xs = as.map((a) => ({ a, v: mediana(buenos(a).filter((p) => p.metros === m).map((p) => p.segundos!)) })).filter((q): q is { a: (typeof as)[number]; v: number } => q.v !== null).slice(-3); if (xs.length === 3 && xs[1]!.v > xs[0]!.v * 1.015 && xs[2]!.v > xs[1]!.v * 1.015) pon({ id: `baja:${id}:${m}:${xs[2]!.a.fecha}`, tipo: 'baja', t: `${m} m más lentos tres veces seguidas`, q: `En ${xs[0]!.a.nombre.toLowerCase()}, la mediana pasa de ${escribeTiempo(xs[0]!.v)} a ${escribeTiempo(xs[2]!.v)}. Mira si pedían el mismo esfuerzo antes de sacar conclusiones.`, de: xs.map((q) => `${corta(q.a.fecha)}: ${escribeTiempo(q.v)}${typeof q.a.v.rpe === 'number' ? `, RPE ${num(q.a.v.rpe)}` : ''}`), ir: 'carga', peso: 65 })
  }
  for (const c of x.convocatorias) if (!c.archivada) {
    const f = fechaDe(c), n = f ? diasEntre(ref, f.fecha) : null
    for (const p of c.pruebas) {
      const r = resumen(p, c.id, x.marcas), v = r.validas.filter((m) => m.valor !== null).slice(-3)
      if (v.length === 3 && mejorQue(p, v[0]!.valor!, v[1]!.valor!) && mejorQue(p, v[1]!.valor!, v[2]!.valor!)) pon({ id: `baja:${c.id}:${p.id}:${v[2]!.id}`, tipo: 'baja', t: `${p.nombre}: tres marcas seguidas a peor`, q: `En ${c.nombre}. La última, del ${corta(v[2]!.fecha)}.`, de: v.map((m) => corta(m.fecha)), ir: `pruebas/${encodeURIComponent(c.id)}/${encodeURIComponent(p.id)}`, peso: 62 })
      if (r.sinRevisar) pon({ id: `revisar:${c.id}:${p.id}:${r.todas.filter((m) => !m.visto).at(-1)?.id}`, tipo: 'revisar', t: `${p.nombre}: ${r.sinRevisar === 1 ? 'un ensayo' : `${r.sinRevisar} ensayos`} por revisar`, q: 'Di si vale como marca de examen.', de: r.todas.filter((m) => m.clase === 'ensayo' && !m.visto).map((m) => corta(m.fecha)), ir: `pruebas/${encodeURIComponent(c.id)}/${encodeURIComponent(p.id)}`, peso: 40 })
    }
    if (n !== null && n >= 0 && n <= 28) { const rs = c.pruebas.map((p) => resumen(p, c.id, x.marcas)), mal = rs.filter((r) => r.estado === 'no-llega' || r.estado === 'no-apto' || r.estado === 'sin-marca'); if (mal.length) pon({ id: `prueba:${c.id}:${f!.fecha}:${mal.length}`, tipo: 'prueba', t: `${c.nombre} en ${n} ${n === 1 ? 'día' : 'días'}`, q: `${mal.length} de ${rs.length} pruebas sin marca válida o por debajo del mínimo.`, de: mal.map((r) => `${r.prueba.nombre}: ${r.margen === null ? 'sin marca' : diceMargen(r.prueba, r.margen).toLowerCase()}`), ir: `pruebas/${encodeURIComponent(c.id)}`, peso: 90 - n }) }
  }
  const mol = x.dias.filter((d) => d.molestia && d.fecha > desde(14) && d.fecha <= ref); if (mol.length >= 2) pon({ id: `molestias:${mol.at(-1)!.fecha}`, tipo: 'molestias', t: 'Molestias repetidas', q: `${mol.length} días con molestias en dos semanas. Pregúntale antes de mantener lo exigente.`, de: mol.map((d) => corta(d.fecha)), ir: 'seguimiento', peso: 80 })
  const c = cumple(x, desde(14), desde(1)), imp = c.faltan.filter((q) => q.toca.importante && q.toca.tipo === 'deporte'); if (imp.length >= 2) pon({ id: `faltan:${imp.at(-1)!.fecha}`, tipo: 'faltan', t: `${imp.length} sesiones sin hacer en dos semanas`, q: 'Solo cuenta lo previsto, sin lo que sustituye una variante ni las complementarias.', de: imp.map((q) => `${corta(q.fecha)}: ${q.toca.nombre}`), ir: 'calendario', peso: 55 })
  for (const q of choques(x, ref, sumar(ref, 21))) pon({ id: `choque:${q.tipo}:${q.de.map((e) => e.id).join('+')}`.slice(0, 150), tipo: 'choque', t: q.tipo === 'muchos' ? 'Demasiados ensayos en una semana' : 'Ensayos muy juntos', q: q.texto, de: q.de.map((e) => `${corta(e.fecha)}${e.hora ? `, ${e.hora}` : ''}: ${e.nombre}`), ir: 'calendario', peso: 75 })
  const sem = x.rutina ? semanaPlan(x.rutina.contenido, sumar(ref, -1)) : null, toca = x.ficha.deporte?.revisiones?.find((k) => sem !== null && (k === sem ? diaSemana(ref) >= 6 : k === sem - 1)); if (toca) pon({ id: `bloque:${x.rutina!.id}:${toca}`, tipo: 'revisar', t: `Toca revisar el bloque: semana ${toca}`, q: 'Es una de las semanas que marcaste para revisarlo a fondo: referencias, marcas y carga.', de: [`Semana ${toca} del bloque`], ir: 'calendario', peso: 58 })
  const sin = partes(x.sesiones, x.actividades, desde(13), ref).filter((p) => p.falta.length); if (sin.length >= 3) pon({ id: `sin-datos:${lunes(ref)}`, tipo: 'sin-datos', t: `${sin.length} sesiones sin duración o esfuerzo`, q: 'La carga de esos días se queda corta. No se rellena con estimaciones.', de: sin.map((p) => `${corta(p.fecha)}: ${p.nombre}, falta ${p.falta.join(' y ')}`), ir: 'carga', peso: 30 })
  return out.sort((a, b) => b.peso - a.peso)
}
export const familiaDe = (m: Parameters<typeof mod>[0]) => mod(m).familia
