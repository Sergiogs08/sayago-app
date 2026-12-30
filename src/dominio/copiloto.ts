import { delDia } from './deporte/agenda.ts'
import { adherenciaDieta, cargaDe, comido, dietaDe, evolucion, macrosDia, modoDia, pesos, previsto, recta, series, signo, textoSerie, type Alimentos, type Ejercicios, type Expediente } from './analisis.ts'
import { efecto } from './efecto.ts'
import { diasEntre, iso, num, sumar } from './fechas.ts'
import { molestia } from './molestia.ts'
import { semana } from './seguimiento.ts'
import type { Alimento, Dieta, ItemDieta, Revision } from './tipos.ts'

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
export function ajusteDieta(x: Expediente, al: Alimentos, ref: string): Ajuste | null {
  if (!x.dieta) return null
  const VEN = 21, ini = sumar(ref, -VEN), ps = pesos(x.dias).filter((p) => p.fecha >= ini && p.fecha <= ref), n1 = x.ficha.nombre.split(' ')[0]
  const plan = Array.from({ length: 7 }, (_, i) => dietaDe(x.dieta!.contenido, x.rutina?.contenido ?? null, sumar(ref, i), delDia(x, sumar(ref, i)))).map((d) => d ? previsto(x.dieta!.contenido, d, al).kcal : 0).filter(Boolean).reduce((a, k, _, t) => a + k / t.length, 0) // los días libres sin objetivo no bajan la media
  const dias = Array.from({ length: VEN }, (_, i) => comido(x, sumar(ref, -1 - i), al)).filter((c) => c.hay && c.plan && (modoDia(x.dieta!.contenido, c.plan) !== 'cerrada' ? c.total.kcal >= plan * 0.6 : (c.hechas.length + c.extras.length) >= Math.max(2, c.plan.comidas.length * 0.6)))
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
/** De cuánto en cuánto se mueve: media pieza en lo que va por piezas, 5 g en lo demás */
const paso_ = (a: Alimento | undefined) => a?.unidad ? a.unidad.gramos / 2 : 5
/** Suma o quita energía solo con los hidratos, repartida entre las comidas que los llevan. Proteína, grasa y verdura no se tocan.
    Las alternativas de cada alimento van en la misma proporción: si no, quien elige pan en vez de avena se queda sin el ajuste. */
export function aplicaAjuste(dieta: Dieta, delta: number, al: Alimentos): { dieta: Dieta; delta: number } {
  let hecho = 0
  if ((dieta.modo ?? 'cerrada') !== 'cerrada') { const g = Math.round(delta / 4 / 5) * 5, dias = dieta.dias.map((d) => { if (!d.meta) return d; const h = Math.max(0, d.meta.h + g); hecho += ((h - d.meta.h) * 4) / dieta.dias.length; return { ...d, meta: { ...d.meta, h, kcal: d.meta.kcal + (h - d.meta.h) * 4 } } }); return { dieta: { ...dieta, dias }, delta: Math.round(hecho) } }
  const dias = dieta.dias.map((d) => {
    if (d.libre) { if (!d.meta) return d; const h = Math.max(0, d.meta.h + Math.round(delta / 20) * 5), k = (h - d.meta.h) * 4; hecho += k / dieta.dias.length; return { ...d, meta: { ...d.meta, h, kcal: d.meta.kcal + k } } }
    const es = (i: ItemDieta) => al.get(i.alimentoId)?.grupo === 'hidratos', kcal = (i: ItemDieta) => (al.get(i.alimentoId)!.kcal * i.gramos) / 100, tot = d.comidas.flatMap((c) => c.items).filter(es).reduce((a, i) => a + kcal(i), 0); if (!tot) return d
    const f = Math.max(-0.5, Math.min(1, delta / tot)); let debe = 0
    const comidas = d.comidas.map((c) => ({ ...c, items: c.items.map((i) => { if (!es(i)) return i; const a = al.get(i.alimentoId)!, paso = paso_(a), quiere = i.gramos * f + debe / (a.kcal / 100), g = Math.max(paso, Math.round((i.gramos + quiere) / paso) * paso); debe += ((i.gramos * f - (g - i.gramos)) * a.kcal) / 100; const n = Math.round(g * 10) / 10; return { ...i, gramos: n, ...(i.cambios && n !== i.gramos && { cambios: i.cambios.map((q) => { const p = paso_(al.get(q.alimentoId)); return { ...q, gramos: Math.round(Math.max(p, Math.round((q.gramos * n) / i.gramos / p) * p) * 10) / 10 } }) }) } }) }))
    hecho += (macrosDia({ ...d, comidas }, al).kcal - macrosDia(d, al).kcal) / dieta.dias.length; return { ...d, comidas }
  })
  return { dieta: { ...dieta, dias }, delta: Math.round(hecho) }
}

const lista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`
/** Ejercicios que esta semana han superado todo lo anterior */
export function mejoras(x: Expediente, lunes: string, ej: Ejercicios) {
  const fin = sumar(lunes, 6), ids = new Set(x.sesiones.filter((s) => s.fecha >= lunes && s.fecha <= fin).flatMap((s) => series(s).map((q) => q.ejercicioId)))
  return [...ids].flatMap((id) => { const ev = evolucion(x.sesiones, id, cargaDe(x, ej.get(id))), ahora = ev.filter((e) => e.fecha >= lunes && e.fecha <= fin && e.rm > 0), antes = ev.filter((e) => e.fecha < lunes && e.rm > 0); if (!ahora.length || !antes.length) return []; const m = ahora.reduce((a, e) => e.rm > a.rm ? e : a), p = Math.max(...antes.map((e) => e.rm)); return m.rm > p * 1.004 ? [{ id, nombre: ej.get(id)?.nombre ?? id, serie: textoSerie(m.mejor, ej.get(id)), pct: (m.rm / p - 1) * 100 }] : [] }).sort((a, b) => b.pct - a.pct)
}
/** Lo que no son cifras ni nombres propios de la semana, para ver si una frase ya se dijo */
const molde = (t: string) => t.replace(/[\d.,:]+/g, '#').toLowerCase()
/** Primera versión de la respuesta a una revisión. Solo dice lo que está en los datos, pregunta donde no los hay y no cambia nada del plan: eso lo decide quien firma. No repite las frases de las tres últimas. */
export function respuestaPropuesta(x: Expediente, rev: Revision, ej: Ejercicios): string {
  const s = semana(x, rev.semana), n1 = x.ficha.nombre.split(' ')[0], p: string[] = [], me = mejoras(x, rev.semana, ej).slice(0, 3), fin = sumar(rev.semana, 7)
  const dicho = molde(x.revisiones.filter((r) => r.semana < rev.semana).slice(-3).map((r) => x.respuestas.get(r.id)?.texto ?? '').join(' ')), k = Math.round(Date.parse(rev.semana) / 6048e5)
  // la que toque esta semana, saltando las que ya ha leído hace poco
  const una = (...ops: string[]) => { const o = ops.map((_, i) => ops[(i + k) % ops.length]!); return o.find((t) => !dicho.includes(molde(t))) ?? o[0]! }
  const pon = (...ops: string[]) => p.push(una(...ops)), nota = x.ficha.servicio !== 'dieta'
  if (s.previstos && nota) {
    const sr = s.ejecutadas
    if (s.entrenos >= s.previstos && sr && sr.hechas < sr.previstas * 0.8) pon(`${n1}, has venido los ${s.previstos} días y han salido ${sr.hechas} de ${sr.previstas} series. ¿Qué te ha frenado?`, `${n1}, ${s.entrenos} entrenos y ${sr.hechas} de ${sr.previstas} series. ¿Fue por tiempo o por cómo estabas?`, `${n1}, has ido a todos los entrenos, pero con ${sr.hechas} de ${sr.previstas} series. Cuéntame qué pasó.`)
    else if (s.entrenos >= s.previstos) pon(`${n1}, semana completa: ${s.entrenos} de ${s.previstos} entrenos.`, `${n1}, has hecho los ${s.previstos} entrenos.`, `${n1}, los ${s.previstos} entrenos de la semana, hechos.`)
    else if (s.entrenos) pon(`${n1}, esta semana han salido ${s.entrenos} de ${s.previstos} entrenos. Dime qué te lo ha complicado y lo encajamos.`, `${n1}, has hecho ${s.entrenos} de ${s.previstos} entrenos. ¿Fue por tiempo o por ganas?`, `${n1}, te ha faltado entrenar ${s.previstos - s.entrenos === 1 ? 'un día' : `${s.previstos - s.entrenos} días`}. ¿Qué pasó?`)
    else pon(`${n1}, esta semana no hay ningún entreno registrado. Cuéntame qué ha pasado.`, `${n1}, no veo entrenos esta semana. ¿No pudiste o no los apuntaste?`)
  } else p.push(`${n1}, gracias por la revisión.`)
  if (me.length) { const l = lista(me.map((m) => `${m.nombre.toLowerCase()} (${m.serie})`)); const v = me.length > 1; pon(`${v ? 'Marcas nuevas' : 'Marca nueva'} en ${l}.`, `Has subido en ${l}.`, `${v ? 'Tus mejores series' : 'Tu mejor serie'} hasta ahora en ${l}.`) }
  // si se cambió la dieta hace poco, lo que importa es qué ha hecho el peso desde entonces, no la semana suelta
  const c = x.planes.filter((q) => q.tipo === 'dieta' && q.aprobado && q.estado !== 'borrador').slice(1).map((q) => iso(new Date(q.aprobado!))).findLast((f) => f <= sumar(fin, -7) && f >= sumar(fin, -28)), e = c ? efecto(x, c, fin, ej) : null
  const cambio = e && e.antes.ritmo !== null && e.despues.ritmo !== null && e.antes.pesajes >= 5 && e.despues.pesajes >= 5 && !e.antes.pausa && !e.despues.pausa ? `Desde que cambiamos la dieta, el ${new Date(c + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, el peso va a ${signo(e.despues.ritmo, 2)} % por semana; antes iba a ${signo(e.antes.ritmo, 2)} %.` : ''
  if (s.peso !== null) {
    const pct = s.variacion !== null ? (s.variacion / s.peso) * 100 : null, [lo, hi] = x.ficha.ritmo, dif = s.variacion === null ? '' : Math.abs(s.variacion) < 0.05 ? ', igual que la semana anterior' : `, ${num(Math.abs(s.variacion))} kg ${s.variacion > 0 ? 'más' : 'menos'} que la semana anterior`, va = pct !== null && pct >= lo - 0.15 && pct <= hi + 0.15
    if (cambio) p.push(`Peso medio de ${num(s.peso)} kg${dif}. ${cambio}`)
    else if (pct === null) p.push(`Peso medio de ${num(s.peso)} kg.`)
    else if (va) pon(`Peso medio de ${num(s.peso)} kg${dif}: vamos al ritmo que buscamos.`, `El peso, en ${num(s.peso)} kg de media${dif}. Es lo que queremos.`, `${num(s.peso)} kg de media${dif}. Buen ritmo.`)
    else pon(`Peso medio de ${num(s.peso)} kg${dif}. Una semana suelta no dice mucho; miro la tendencia antes de tocar nada.`, `${num(s.peso)} kg de media${dif}. Se sale un poco de lo previsto, pero con una semana no saco conclusiones.`, `El peso está en ${num(s.peso)} kg de media${dif}. Con dos semanas lo veré más claro.`)
  }
  if (s.dieta && s.dieta.total >= 4) { const { bien, total } = s.dieta; if (bien >= total - 1) pon('La dieta, muy bien cumplida.', `Dieta completa ${bien} de ${total} días.`, 'Con la comida has cumplido casi todo.'); else pon(`Dieta completa ${bien} de ${total} días. Dime en qué comida se te escapa y la cambiamos por algo más fácil.`, `La dieta ha salido entera ${bien} de ${total} días. ¿Qué comida te cuesta más?`, `${bien} de ${total} días con la dieta completa. ¿Es siempre a la misma hora o va cambiando?`) }
  if (rev.sueno <= 2 || (s.sueno !== null && s.sueno < 6.5)) { const h = s.sueno !== null ? `${num(s.sueno)} h de media` : ''; pon(`Has dormido poco${h ? `: ${h}` : ''}. ¿Qué te está quitando horas?`, `El sueño flojea${h ? `, ${h}` : ''}. ¿Ha sido una semana rara o vienes así?`, `Me fijo en el sueño${h ? `, ${h}` : ''}. ¿Puedes sacar media hora más?`) }
  if (rev.hambre >= 4) pon('Dices que has pasado hambre. ¿A qué horas aprieta?', '¿El hambre te llega a alguna hora concreta o es todo el día?', 'Apúntame cuándo tienes más hambre y lo miramos con la dieta delante.')
  if (nota && (rev.agujetas >= 4 || rev.energia <= 2)) pon('Vienes con cansancio. ¿Lo notas en algún entreno en concreto?', 'Me dices que llegas sin fuerzas. ¿Desde el primer ejercicio o según avanza la sesión?', 'Andas justo de energía. Si en la próxima sesión sigue igual, dímelo ese mismo día.')
  if (molestia(rev.molestias)) p.push('Sobre la molestia que cuentas: no subas peso en lo que la provoque y mándame un vídeo de esa serie. Si es fuerte o no se va, que la vea un profesional sanitario.')
  return p.join(' ')
}
