import { cumple } from '../dominio/deporte/agenda.ts'
import { series, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import { rutinaEn, semanaBloque, seriesDe } from '../dominio/bloque.ts'
import { diasEntre, iso, lunes, sumar } from '../dominio/fechas.ts'
import { diasPausa, enPausa } from '../dominio/pausas.ts'
import type { Plan, Rutina } from '../dominio/tipos.ts'
import { cerradas, historia, puntosDias, PUNTOS, type Cerrada } from '../progreso/calculo.ts'

/* SAYAGO Arena es de una sola persona. Todo lo que hay aquí sale de sus propios registros y de los reconocimientos de su preparador:
   ninguna función recibe datos de otro atleta, y no se guarda nada de lo ganado. Por eso no se puede perder: se vuelve a calcular igual en cualquier móvil.

   Reglas que no se negocian:
   · Cumplir el plan vale lo mismo con dos días que con cinco. Entrenar de más no suma nada.
   · Los días de pausa no se piden. Una semana entera de pausa es neutra: ni suma ni resta ni rompe nada.
   · Ningún objetivo de peso corporal da experiencia ni desbloquea nada. */

/** Algo que pasó un día concreto. `t` lo cuenta y `ir` lleva al registro del que sale */
export interface Hito { f: string; t?: string; ir?: string }
/** Por cada cosa que se cuenta, sus fechas en orden: la undécima revisión es la posición 10 */
export type Hitos = Record<string, Hito[]>
/** Lo que hace falta para conseguir algo: llegar a `n` en la cuenta `k` */
export interface Req { k: string; n: number }
export const van = (h: Hitos, q: Req) => Math.min(q.n, h[q.k]?.length ?? 0)
/** Cuándo se cumplió; null si todavía no */
export const cuando = (h: Hitos, q: Req): Hito | null => q.n <= 0 ? { f: '' } : h[q.k]?.[q.n - 1] ?? null

/** Dos de cada tres días previstos ya es una buena semana: la vida existe */
export const CUMPLE = 0.66
/** Desde este lunes, cumplir una semana vale lo mismo para cualquier plan. En las anteriores se conserva lo que ya se había ganado. */
export const DESDE = '2027-01-04'
export const XP = { semana: 600, revision: 100, leccion: 100, tecnica: 300, objetivo: 300, medalla: 500, jefe: 500, nivel: PUNTOS.nivel } as const

export interface Semana { l: string; /** días que pedía el plan, sin contar los de pausa */ pedidos: number; hechos: number; tasa: number; cumple: boolean; /** sin nada que pedir: pausa entera o sin plan y sin entrenos */ neutra: boolean; descarga: boolean; enCurso: boolean; /** cuándo llegó a cumplirse */ f: string | null; /** bloque al que pertenece */ bloque: string | null; k: number; n: number; plan: boolean }

const inicioDe = (p: Plan) => { const a = iso(new Date(p.aprobado!)), b = p.tipo === 'rutina' ? (p.contenido as Rutina).bloque?.inicio : undefined; return b && b > a ? b : a }
const rutinas = (x: Expediente) => x.planes.filter((p) => p.tipo === 'rutina' && (p.estado === 'activo' || p.estado === 'anterior') && p.aprobado)
/** Días en los que apuntó algo de lo que comió. Se premia registrar, nunca comer menos. */
export const comio = (d: Expediente['dias'][number]) => Object.values(d.comidas ?? {}).some(Boolean) || Object.values(d.extras ?? {}).some((e) => !e.borrada && !e.previsto) || d.dieta !== undefined

export function semanas(x: Expediente, ss: Cerrada[], ref: string): Semana[] {
  const ps = rutinas(x), dietas = x.planes.filter((p) => p.tipo === 'dieta' && (p.estado === 'activo' || p.estado === 'anterior') && p.aprobado), soloDieta = !ps.length && dietas.length > 0
  const plan0 = [...ps, ...(soloDieta ? dietas : [])].map(inicioDe).sort()[0], ini = [plan0, ss[0]?.fecha].filter((q): q is string => !!q).sort()[0]; if (!ini) return []
  const out: Semana[] = [], actual = lunes(ref)
  for (let l = lunes(ini); l <= actual; l = sumar(l, 7)) {
    const fin = sumar(l, 6), dias = Array.from({ length: 7 }, (_, i) => sumar(l, i)), libre = (f: string) => !enPausa(x, f), hay = (f: string) => libre(f) && (!plan0 || f >= plan0)
    const pl = ps.findLast((p) => inicioDe(p) <= l) ?? null, pd = ps.findLast((p) => inicioDe(p) <= fin) ?? null
    const pide = (p: Plan | null) => { if (!p) return null; const ds = rutinaEn(p.contenido as Rutina, inicioDe(p) > l ? fin : l).dias.filter((d) => d.items.length), fijos = ds.filter((d) => d.dia).filter((d) => hay(dias[d.dia! - 1]!)).length, sueltos = ds.filter((d) => !d.dia).length; return fijos + Math.round((sueltos * dias.filter(hay).length) / 7) }
    // si el plan cambia a mitad de semana, se pide lo menos exigente de los dos
    const a = pide(pl), b = pide(pd), blo = pd ? semanaBloque(pd.contenido as Rutina, l) : null, r = pd?.contenido as Rutina | undefined
    const suyas = ss.filter((s) => s.fecha >= l && s.fecha <= fin), vistos = new Set<string>()
    let pedidos: number, hechos = 0, f: string | null = null
    if (soloDieta) {
      const n = dias.filter(hay).length; pedidos = Math.min(5, Math.round((5 * n) / 7))
      for (const d of x.dias) if (d.fecha >= l && d.fecha <= fin && comio(d) && hechos < pedidos) { hechos++; if (!f && hechos >= pedidos * CUMPLE) f = d.fecha }
    } else if (r?.otras?.length) {
      // más de un deporte: cuenta cada sesión prevista, sea de lo que sea. Las complementarias y lo que sustituye una variante no restan
      const c = Array.from({ length: 7 }, (_, i) => cumple(x, dias[i]!, dias[i]!)); pedidos = c.reduce((t, q) => t + q.previstas, 0); c.forEach((q, i) => { hechos += q.hechas; if (!f && q.hechas && hechos >= pedidos * CUMPLE) f = dias[i]! })
      if (((!!pd!.hasta && pd!.hasta < l) || !!blo?.despues || !!blo?.antes) && !hechos) pedidos = 0
    } else {
      pedidos = a === null && b === null ? (suyas.length ? 1 : 0) : Math.min(a ?? 9, b ?? 9)
      // un día de rutina cuenta una vez, y con la mitad de sus series ya cuenta: cortar por una molestia no es fallar
      const vale = (s: Cerrada) => { const q = x.sesiones.find((z) => z.id === s.id); return !q?.previstas || s.filas.length * 2 >= q.previstas }
      for (const s of suyas) if (hechos < pedidos && vale(s)) { const c = s.dia || s.fecha; if (vistos.has(c)) continue; vistos.add(c); hechos++; if (!f && hechos >= pedidos * CUMPLE) f = s.fecha }
      const vencido = !!pd && ((!!pd.hasta && pd.hasta < l) || !!blo?.despues || !!blo?.antes) // sin plan al día no se le puede pedir nada
      if (vencido && !hechos) pedidos = 0
    }
    const enCurso = l === actual
    out.push({ l, pedidos, hechos, tasa: pedidos ? hechos / pedidos : 0, cumple: pedidos > 0 && hechos >= pedidos * CUMPLE, neutra: pedidos === 0, descarga: !!blo?.descarga && !blo.antes && !blo.despues, enCurso, f, bloque: blo && !blo.antes && !blo.despues ? r!.bloque!.inicio : null, k: blo?.k ?? 0, n: blo?.n ?? 0, plan: !!pd || soloDieta })
  }
  return out
}

/** Experiencia de los entrenos de una semana, repartida por los días en que se ganó */
export function xpSemana(q: Semana, ss: Cerrada[]): { f: string; xp: number }[] {
  const suyas = ss.filter((s) => s.fecha >= q.l && s.fecha < sumar(q.l, 7)), nuevo = Math.round(XP.semana * q.tasa), viejo = q.l < DESDE && suyas.length ? puntosDias(suyas) + PUNTOS.semana : 0
  const total = Math.max(nuevo, viejo); if (!total) return []
  const dias = [...new Set(suyas.map((s) => s.fecha))]; if (!dias.length) return [{ f: q.f ?? q.l, xp: total }]
  if (viejo >= nuevo && viejo) return dias.map((f, i) => ({ f, xp: i ? (viejo - PUNTOS.semana - PUNTOS.dia) / (dias.length - 1) : PUNTOS.dia + PUNTOS.semana })).filter((e) => e.xp > 0)
  const n = Math.min(q.hechos, dias.length); let van_ = 0
  return dias.slice(0, n).map((f, i) => { const hasta = Math.round((total * (i + 1)) / n), xp = hasta - van_; van_ = hasta; return { f, xp } })
}

const ESTACION = ['invierno', 'invierno', 'primavera', 'primavera', 'primavera', 'verano', 'verano', 'verano', 'otono', 'otono', 'otono', 'invierno']
const UMBRAL = [5, 10, 20, 35, 50]
/** Todo lo que se puede contar de una persona, con la fecha en que ocurrió cada vez */
export function hitosDe(x: Expediente, ej: Ejercicios, ref: string, ss: Cerrada[], sem: Semana[]): Hitos {
  const h: Hitos = {}, mete = (k: string, f: string, t?: string, ir?: string) => { (h[k] ??= []).push({ f, ...(t && { t }), ...(ir && { ir }) }) }, una = (k: string, f: string, t?: string, ir?: string) => { if (!h[k]) mete(k, f, t, ir) }
  const de = (id: string) => '/progreso/historial?sesion=' + encodeURIComponent(id), porId = new Map(x.sesiones.map((s) => [s.id, s])), plan = new Map(x.planes.map((p) => [p.id, p]))
  const fechas = new Set<string>(), equipos = new Set<string>(), ultima = new Map<string, string>(); let banca = 0, n = 0, previa = ''
  for (const s of ss) {
    const q = porId.get(s.id)!, nom = q.nombre
    if (!fechas.has(s.fecha)) { fechas.add(s.fecha); mete('dias', s.fecha, nom, de(s.id)) }
    n++; for (const k of [33, 77, 111, 222, 333]) if (n === k) una('num-' + k, s.fecha, `Tu sesión número ${k}`, de(s.id))
    if (s.completa) mete('completas', s.fecha, nom, de(s.id))
    if (!s.traida) {
      if (s.filas.every((z) => z.rir !== null)) mete('rir', s.fecha, nom, de(s.id))
      const p = plan.get(s.plan), items = p?.tipo === 'rutina' ? new Map(rutinaEn(p.contenido as Rutina, s.fecha).dias.flatMap((d) => d.items).map((i) => [i.id, i])) : null, cuenta = new Map<string, number>(); let bien = 0, mira = 0
      if (items) for (const z of s.filas) { const i = items.get(z.itemId), c = cuenta.get(z.itemId) ?? 0; cuenta.set(z.itemId, c + 1); if (!i || z.rir === null) continue; const ps = seriesDe(i), pa = ps[Math.min(c, ps.length - 1)]; if (!pa || pa.amrap) continue; mira++; if (z.rir >= pa.rir - 1 && z.rir <= (pa.rirMax ?? pa.rir) + 1) bien++ }
      if (mira >= 4 && bien / mira >= 0.8) mete('fino', s.fecha, nom, de(s.id))
      const hora = new Date(q.inicio).getHours(); una(hora < 8 ? 'hora-alba' : hora < 13 ? 'hora-manana' : hora < 18 ? 'hora-tarde' : 'hora-noche', s.fecha, nom, de(s.id))
    }
    una('est-' + ESTACION[+s.fecha.slice(5, 7) - 1], s.fecha, nom, de(s.id))
    for (const z of s.filas) {
      const e = ej.get(z.ejercicioId); if (!e) continue
      if (!equipos.has(e.equipo)) { equipos.add(e.equipo); mete('equipos', s.fecha, `${e.nombre}: ${e.equipo}`, de(s.id)) }
      const u = ultima.get(e.id); if (u && diasEntre(u, s.fecha) >= 56) una('reencuentro', s.fecha, e.nombre, de(s.id)); ultima.set(e.id, s.fecha)
      if (e.id === 'press-banca' && z.kg > banca) { for (let k = Math.floor(banca / 20) * 20 + 20; k <= z.kg; k += 20) mete('banca', s.fecha, `${z.kg.toLocaleString('es-ES')} kg en press banca`, '/progreso/press-banca'); banca = z.kg }
    }
    // volver cuenta; irse no resta
    if (previa && diasEntre(previa, s.fecha) >= 14) mete('vueltas', s.fecha, `Volviste con ${nom}`, de(s.id))
    if (previa) { const p = x.pausas.findLast((q) => q.hasta < s.fecha && q.desde > previa); if (p) una('trasPausa', s.fecha, nom, de(s.id)); const les = p?.motivo === 'lesion' || p?.motivo === 'enfermedad'; if (les) una('recuperado', s.fecha, nom, de(s.id)) }
    previa = s.fecha
  }
  // constancia: semanas cumplidas y rachas. Las neutras se saltan sin romper
  let racha = 0, mejor = 0
  for (const q of sem) {
    if (q.cumple) { mete('semanas', q.f ?? q.l, `Semana del ${q.l}`); if (++racha > mejor) { mejor = racha; mete('racha', q.f ?? q.l, `Semana del ${q.l}`) } if (q.descarga) mete('descargas', q.f ?? q.l, 'Semana de descarga respetada') } else if (!q.neutra && !q.enCurso) racha = 0
    if (q.pedidos > 0 && q.hechos >= q.pedidos) mete('plenas', q.f ?? q.l, `Semana del ${q.l}`)
  }
  // el trofeo antiguo de semanas seguidas cuenta cualquier entreno: se conserva tal cual
  const conEntreno = new Set(ss.map((s) => lunes(s.fecha))); let r2 = 0, m2 = 0
  if (ss.length) for (let l = lunes(ss[0]!.fecha); l <= lunes(ref); l = sumar(l, 7)) { if (conEntreno.has(l)) { if (++r2 > m2) { m2 = r2; mete('seguidas', ss.find((s) => s.fecha >= l)!.fecha) } } else if (l !== lunes(ref) && diasPausa(x, l, sumar(l, 6)) < 7) r2 = 0 }
  // récords y avance sobre uno mismo
  const recs: Hito[] = [], subida: { f: string; p: number; t: string }[] = []
  for (const id of new Set(ss.flatMap((s) => s.filas.map((z) => z.ejercicioId)))) { const e = ej.get(id); if (!e) continue; const hi = historia(ss, e, x); let ini = 0, max = 0; for (const [i, fi] of hi.filas.entries()) { if (fi.marca) recs.push({ f: fi.fecha, t: e.nombre, ir: '/progreso/' + e.id }); if (!i) ini = fi.valor; if (hi.pct !== null && ini > 0 && fi.valor > max) { max = fi.valor; subida.push({ f: fi.fecha, p: (max / ini - 1) * 100, t: e.nombre }) } } }
  h.records = recs.sort((a, b) => a.f.localeCompare(b.f)); subida.sort((a, b) => a.f.localeCompare(b.f))
  for (const u of UMBRAL) { const q = subida.find((s) => s.p >= u - 1e-6); if (q) mete('avance', q.f, `${q.t}, +${u} % sobre tu primer día`) }
  // cuidarse y registrar
  const meta = x.ficha?.metas?.sueno ?? 7, revs = new Set<string>()
  for (const d of x.dias) { if (d.fecha > ref) break; if (d.sueno !== undefined) { mete('noches', d.fecha); if (d.sueno >= meta - 0.25) mete('descanso', d.fecha) } if (comio(d)) mete('comidas', d.fecha) }
  for (const r of [...x.revisiones].sort((a, b) => a.enviada.localeCompare(b.enviada))) if (!revs.has(r.semana)) { revs.add(r.semana); mete('revisiones', iso(new Date(r.enviada)), 'Revisión enviada', '/revision') }
  if (x.pausas.length) for (const p of x.pausas) if (p.desde <= ref) mete('pausas', p.desde, 'Avisaste a tiempo de una pausa')
  // aprender y ser reconocido
  const lec = new Set<string>()
  for (const v of (x.vitrina ?? []).flatMap((q) => q.tipo === 'leccion' && !q.leccion.startsWith('app:') /* saber usar la app no es saber entrenar */ ? [q] : []).sort((a, b) => a.fecha.localeCompare(b.fecha))) if (!lec.has(v.leccion)) { lec.add(v.leccion); mete('lecciones', v.fecha, undefined, '/arena/mastery'); una('lec-' + v.leccion, v.fecha) }
  const nodos = new Set<string>()
  for (const r of x.reconocimientos ?? []) { if (r.tipo === 'medalla') mete('medallas', r.fecha, r.titulo, '/arena/signature'); else if (!nodos.has(r.nodo)) { nodos.add(r.nodo); mete('tecnica', r.fecha, undefined, '/arena/mastery'); una(r.nodo, r.fecha, r.nota) } }
  // los de peso corporal se quedan fuera a propósito: adelgazar o engordar no se premia
  for (const o of x.objetivos) if (o.estado === 'logrado' && o.tipo !== 'peso') mete('objetivos', o.logrado ?? (o.para && o.para <= ref ? o.para : o.creado), o.titulo, '/progreso')
  h.objetivos?.sort((a, b) => a.f.localeCompare(b.f))
  const alta = [x.ficha?.alta, ss[0]?.fecha].filter((q): q is string => !!q).sort()[0]
  if (alta) for (let a = 1; ; a++) { const f = `${+alta.slice(0, 4) + a}${alta.slice(4)}`.replace('-02-29', '-02-28'); if (f > ref) break; mete('anos', f, a === 1 ? 'Un año con tu preparador' : `${a} años con tu preparador`) }
  return h
}
export const cerradasDe = (x: Expediente, ref: string) => cerradas(x.sesiones, ref)
export { series }
