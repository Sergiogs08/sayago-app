import type { DiaRutina, ItemRutina, Plan, Rutina, Sesion } from '../tipos.ts'
import { cargaDe, desdeCuando, diasFijos, entrenada, planDeHoy, rutinaVigente, series, type Ejercicios, type Expediente, type QueHay } from '../analisis.ts'
import { itemEn, semanaBloque } from '../bloque.ts'
import { diasEntre, diaSemana, iso, lunes, sumar } from '../fechas.ts'
import { enPausa } from '../pausas.ts'
import { conModulo } from '../vista.ts'
import { mod, type IdModalidad } from './modalidades.ts'
import { valores, type Datos, type Valor } from './referencias.ts'
import { minutosPauta, pautaEn } from './tramos.ts'
import type { Actividad, Ajuste, Autorizacion, PautaSesion, SesionDeporte, Variante } from './tipos.ts'

/** ¿Lleva algo más que gimnasio? De esto depende que vea la agenda de varias sesiones o la app de siempre. */
export const esMulti = (x: Pick<Expediente, 'ficha' | 'rutina' | 'actividades' | 'ajustes'>) => !!x.rutina?.contenido?.otras?.length || conModulo(x.ficha, 'deporte') || (x.actividades?.length ?? 0) > 0 || !!x.ajustes?.some((a) => a.accion === 'anadir')
/** Con qué pruebas se mide */
export const conPruebas = (x: Pick<Expediente, 'ficha' | 'convocatorias'>) => !!x.convocatorias?.some((c) => !c.archivada) || conModulo(x.ficha, 'pruebas')

const plan = (x: Pick<Expediente, 'planes'>, id: string | null) => id ? x.planes.find((p) => p.id === id && p.tipo === 'rutina') as (Plan<Rutina> & { id: string }) | undefined : undefined
/** Semana del bloque a la que pertenece una fecha: 1 la primera. Sin bloque, o fuera de él, null. */
export function semanaPlan(r: Rutina | null | undefined, fecha: string): number | null { const b = r?.bloque; if (!b) return null; const k = Math.floor(diasEntre(lunes(b.inicio), fecha) / 7) + 1; return k >= 1 && k <= b.semanas.length ? k : null }
export function datosRef(x: Expediente): Datos {
  return { actividades: x.actividades, marcas: x.marcas, semana: (f, id) => semanaPlan(plan(x, id)?.contenido ?? rutinaVigente(x, f), f), carga: (id, reps) => { const xs = x.sesiones.flatMap(series).filter((s) => s.ejercicioId === id && s.reps >= reps && s.kg > 0); return xs.length ? Math.max(...xs.map((s) => s.kg)) : null } }
}
const guarda = new WeakMap<Expediente, Map<string, Valor>>()
export const refsDe = (x: Expediente): Map<string, Valor> => { let v = guarda.get(x); if (!v) guarda.set(x, v = valores(x.referencias, datosRef(x))); return v }

// ——— Permisos ———
export function permitido(as: Autorizacion[], que: string | undefined, fecha: string): 'si' | 'no' | 'pendiente' {
  if (!que) return 'si'
  const a = as.filter((q) => q.que.trim().toLowerCase() === que.trim().toLowerCase()).at(-1); if (!a) return 'pendiente'
  return a.estado === 'si' && ((a.desde && fecha < a.desde) || (a.hasta && fecha > a.hasta)) ? 'pendiente' : a.estado
}

// ——— Lo que toca un día ———
export type Situacion = 'pendiente' | 'en-curso' | 'hecha' | 'no-hecha'
export interface Toca {
  clave: string; tipo: 'gym' | 'deporte'; id: string; nombre: string; modalidad: IdModalidad; hora?: string | undefined; minutos: number | null; rpe?: [number, number] | undefined
  dia?: DiaRutina; /** el día sin variante */ entero?: DiaRutina; sesion?: SesionDeporte; pauta?: PautaSesion; variante?: Variante | undefined; /** las que se pueden elegir hoy */ variantes: Variante[]
  situacion: Situacion; registro?: string; /** cambio del preparador que la ha puesto aquí */ ajuste?: Ajuste & { id: string }; complementaria: boolean; importante: boolean; /** falta una autorización */ espera?: string
}
const valeEn = (v: Variante, semana: number | null) => !v.semanas?.length || (semana !== null && v.semanas.includes(semana))
/** La lista de gimnasio con la variante puesta: lo que se quita desaparece y lo que se añade va detrás */
export function conVariante(items: ItemRutina[], v: Variante | undefined): ItemRutina[] { return !v ? items : v.items ? v.items : [...items.filter((i) => !v.quita?.includes(i.id)), ...(v.pone ?? [])] }
/** El día resuelto con esa variante, listo para abrirlo */
export const diaCon = (dia: DiaRutina, v: Variante | undefined, semana: number | null): DiaRutina => !v ? dia : { ...dia, items: conVariante(dia.items, v).map((i) => 'pauta' in i ? i : itemEn(i, (semana ?? 1) - 1)).filter((i) => i.series > 0) }
export const previstasDe = (items: ItemRutina[]) => items.reduce((a, i) => a + i.series, 0)

function gimnasio(x: Expediente, r: Rutina, f: string, semana: number | null, dia: DiaRutina, aj?: Ajuste & { id: string }): Toca {
  const original = r.dias.find((q) => q.id === dia.id), vs = (original?.variantes ?? []).filter((v) => valeEn(v, semana) && permitido(x.autorizaciones, v.requiere, f) === 'si'), s = x.sesiones.findLast((q) => q.fecha === f && q.diaId === dia.id && (entrenada(q) || !q.fin)), v = vs.find((q) => q.id === (s?.variante ?? aj?.variante))
  return { clave: 'g:' + dia.id, tipo: 'gym', id: dia.id, nombre: dia.nombre, modalidad: 'musculacion', ...((aj?.hora ?? original?.hora) && { hora: aj?.hora ?? original?.hora }), minutos: null, dia: diaCon(dia, v, semana), entero: dia, variante: v, variantes: vs, situacion: s ? s.fin ? 'hecha' : 'en-curso' : 'pendiente', ...(s && { registro: s.id }), ...(aj && { ajuste: aj }), complementaria: false, importante: true }
}
function deporte(x: Expediente, f: string, semana: number | null, s: SesionDeporte, aj?: Ajuste & { id: string }): Toca {
  const a = x.actividades.findLast((q) => q.sesionId === s.id && q.fecha === f), vs = (s.variantes ?? []).filter((v) => valeEn(v, semana) && permitido(x.autorizaciones, v.requiere, f) === 'si'), v = vs.find((q) => q.id === (a?.variante ?? aj?.variante)), base = pautaEn(s, semana), pauta = v?.pauta ?? base, falta = permitido(x.autorizaciones, s.requiere, f)
  return { clave: 'd:' + s.id, tipo: 'deporte', id: s.id, nombre: s.nombre, modalidad: s.modalidad, ...((aj?.hora ?? s.hora) && { hora: aj?.hora ?? s.hora }), minutos: minutosPauta(pauta, s), rpe: pauta.rpe ?? s.pauta.rpe, sesion: s, pauta, variante: v, variantes: vs, situacion: a ? a.no ? 'no-hecha' : a.fin !== null ? 'hecha' : 'en-curso' : 'pendiente', ...(a && { registro: a.id }), ...(aj && { ajuste: aj }), complementaria: !!s.complementaria, importante: s.importante ?? !s.complementaria, ...(falta !== 'si' && { espera: s.requiere! }) }
}
/** Antes de su primer plan no se le pedía nada, y esas semanas no cuentan como falladas */
const sinPlanAun = (x: Expediente, f: string) => { const ps = x.planes.filter((p) => p.tipo === 'rutina' && p.aprobado && (p.estado === 'activo' || p.estado === 'anterior')); return ps.length > 0 && ps.every((p) => desdeCuando(p) > f) }
/** Todo lo de una fecha, en orden de hora: lo del plan, con los cambios de ese día, más lo que se haya añadido. Con lo hecho aparte de lo previsto: cambiar el plan no toca lo que ya pasó. */
export function agenda(x: Expediente, f: string): Toca[] {
  const r = sinPlanAun(x, f) ? null : rutinaVigente(x, f), n = diaSemana(f), out: Toca[] = [], salen = x.ajustes.filter((a) => a.fecha === f && (a.accion === 'mover' || a.accion === 'quitar')).map((a) => a.sesionId), cambia = (id: string) => x.ajustes.findLast((a) => a.fecha === f && a.accion === 'variante' && a.sesionId === id)
  if (r && !enPausa(x, f)) {
    const b = semanaBloque(r, f), /* acabado el bloque se queda en la última, igual que el gimnasio */ semana = b && !b.antes ? b.k + 1 : null, dia = planDeHoy(r, f); if (dia && !salen.includes(dia.id)) out.push(gimnasio(x, r, f, semana, dia, cambia(dia.id)))
    for (const s of r.otras ?? []) if (s.dia === n && !salen.includes(s.id) && !(semana !== null && pautaEn(s, semana).libre)) out.push(deporte(x, f, semana, s, cambia(s.id)))
  }
  for (const a of x.ajustes) {
    if (a.accion === 'mover' && a.a === f) {
      const de = rutinaVigente(x, a.fecha), semana = semanaPlan(de, a.fecha), s = de?.otras?.find((q) => q.id === a.sesionId), dia = de && de.dias.find((q) => q.id === a.sesionId) ? planDeHoy(de, a.fecha) : null
      if (s) out.push(deporte(x, f, semana, s, a)); else if (dia && dia.id === a.sesionId) out.push(gimnasio(x, de!, f, semana, dia, a))
    }
    if (a.accion === 'anadir' && a.fecha === f && a.sesion) out.push(deporte(x, f, null, a.sesion, a))
  }
  // lo que hizo sin estar en el plan, o con un plan que ya no está
  for (const a of x.actividades) if (a.fecha === f && !out.some((t) => t.registro === a.id)) out.push({ clave: 'a:' + a.id, tipo: 'deporte', id: a.sesionId ?? a.id, nombre: a.nombre, modalidad: a.modalidad, ...(a.hora && { hora: a.hora }), minutos: null, variantes: [], situacion: a.no ? 'no-hecha' : a.fin !== null ? 'hecha' : 'en-curso', registro: a.id, complementaria: true, importante: false })
  // las que tienen hora van en su sitio; sin hora, las del plan antes que las complementarias
  return out.map((t, i) => ({ t, i })).sort((a, b) => (a.t.hora ?? (a.t.complementaria ? '19:00' : '10:00')).localeCompare(b.t.hora ?? (b.t.complementaria ? '19:00' : '10:00')) || a.i - b.i).map((q) => q.t)
}
/** Lo que decide el menú de un día. A quien solo va al gimnasio no le cambia nada: null. */
export function delDia(x: Expediente, f: string): QueHay | null { if (!esMulti(x)) return null; const ts = agenda(x, f).filter((t) => t.situacion !== 'no-hecha' && !t.espera), prueba = x.temporadas.some((t) => t.hitos.some((h) => h.fecha === f && h.tipo !== 'revision')) || x.convocatorias.some((c) => !c.archivada && c.confirmada === f); return { modalidades: [...new Set(ts.map((t) => t.modalidad))], sesiones: ts.length, prueba } }
/** La que va ahora: la que está a medias o, si no, la primera sin hacer */
export const siguiente = (ts: Toca[]) => ts.find((t) => t.situacion === 'en-curso') ?? ts.find((t) => t.situacion === 'pendiente' && !t.espera) ?? null

/** Previsto y hecho entre dos fechas. Lo sustituido por una variante autorizada, lo quitado y las pausas no cuentan como sin hacer; las complementarias van aparte. */
export function cumple(x: Expediente, desde: string, hasta: string) {
  const r = { previstas: 0, hechas: 0, extra: 0, complementarias: 0, complementariasHechas: 0, faltan: [] as { fecha: string; toca: Toca }[] }
  for (let f = desde; f <= hasta; f = sumar(f, 1)) for (const t of agenda(x, f)) {
    const si = t.situacion === 'hecha'
    if (t.clave.startsWith('a:')) { if (si) r.extra++; continue }
    if (t.espera) continue
    if (t.complementaria) { r.complementarias++; if (si) r.complementariasHechas++; continue }
    r.previstas++; if (si) r.hechas++; else r.faltan.push({ fecha: f, toca: t })
  }
  return r
}
/** La semana entera de un vistazo, para el atleta y para revisar sin abrir cada sesión */
export const semanaDe = (x: Expediente, l: string) => Array.from({ length: 7 }, (_, i) => sumar(l, i)).map((fecha) => ({ fecha, toca: agenda(x, fecha) }))
/** Sesiones por semana del plan, contando todo */
export const sesionesPlan = (r: Rutina) => diasFijos(r) + (r.otras ?? []).filter((s) => !s.complementaria && s.dia).length

// ——— Última vez comparable ———
/** La misma sesión en la semana anterior del bloque, para comparar serie con serie */
export function anterior(x: Expediente, sesionId: string, antes: string): (Actividad & { id: string }) | null { return x.actividades.findLast((a) => a.sesionId === sesionId && a.fecha < antes && a.fin !== null && !a.no) ?? null }
/** Un ejercicio serie a serie, semana a semana. Solo compara lo comparable: mismo ejercicio y mismo número de serie; si cambió la pauta, lo dice. */
export function porSemanas(x: Expediente, ejercicioId: string, serie: number) {
  return x.sesiones.filter((s) => s.fin).flatMap((s) => { const xs = series(s).filter((q) => q.ejercicioId === ejercicioId), q = xs[serie]; if (!q) return []; const r = plan(x, s.planId)?.contenido, k = semanaPlan(r, s.fecha); return [{ fecha: s.fecha, semana: k, serie: q, plan: s.planId }] })
}
export const cargaEj = (x: Expediente, ej: Ejercicios, id: string) => cargaDe(x, ej.get(id))

// ——— Reglas de planificación ———
export interface Ensayo { fecha: string; hora?: string | undefined; nombre: string; id: string }
/** Ensayos exigentes hechos o programados. Son los que no conviene juntar. */
export function ensayos(x: Expediente, desde: string, hasta: string): Ensayo[] {
  const p = (c: string, id: string) => x.convocatorias.find((q) => q.id === c)?.pruebas.find((q) => q.id === id), out: Ensayo[] = []
  for (const m of x.marcas) { const q = p(m.convocatoriaId, m.pruebaId); if (q?.exigente && ['ensayo', 'simulacro'].includes(m.clase) && m.fecha >= desde && m.fecha <= hasta) out.push({ fecha: m.fecha, hora: m.hora, nombre: q.nombre, id: m.id }) }
  for (const t of x.temporadas) for (const h of t.hitos) if (h.fecha >= desde && h.fecha <= hasta && h.tipo !== 'revision' && !out.some((e) => e.fecha === h.fecha && p(h.convocatoriaId ?? '', h.pruebaId ?? '')?.nombre === e.nombre)) { const q = p(h.convocatoriaId ?? '', h.pruebaId ?? ''); if (!q || q.exigente) out.push({ fecha: h.fecha, hora: h.hora, nombre: h.nombre, id: h.id }) }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''))
}
export interface Choque { tipo: 'cerca' | 'muchos' | 'sin-hora'; texto: string; de: Ensayo[] }
/** Mira las horas de verdad. Si falta una hora y de ella depende la respuesta, lo dice en vez de suponerla. */
export function choques(x: Expediente, desde: string, hasta: string, regla: { ensayos?: number | undefined; horas?: number | undefined } | undefined = x.temporadas.findLast((t) => t.desde <= hasta && t.hasta >= desde)?.reglas): Choque[] {
  if (!regla) return []
  const xs = ensayos(x, sumar(desde, -7), hasta), out: Choque[] = [], h = regla.horas
  if (h) xs.slice(1).forEach((b, i) => {
    const a = xs[i]!; if (b.fecha < desde) return
    const d = diasEntre(a.fecha, b.fecha) * 24, min = (q: Ensayo) => { const [z, m] = (q.hora ?? '0:0').split(':').map(Number); return z! + m! / 60 }
    if (a.hora && b.hora) { const t = d + min(b) - min(a); if (t < h) out.push({ tipo: 'cerca', texto: `Entre «${a.nombre}» y «${b.nombre}» hay ${Math.round(t)} horas; pediste ${h}.`, de: [a, b] }) }
    else if (d + 24 <= h) out.push({ tipo: 'cerca', texto: `«${a.nombre}» y «${b.nombre}» van con menos de ${h} horas entre ellos.`, de: [a, b] })
    else if (d - 24 < h) out.push({ tipo: 'sin-hora', texto: `No se puede saber si hay ${h} horas entre «${a.nombre}» y «${b.nombre}»: falta la hora.`, de: [a, b] })
  })
  if (regla.ensayos !== undefined) for (let l = lunes(desde); l <= hasta; l = sumar(l, 7)) { const q = xs.filter((e) => e.fecha >= l && e.fecha <= sumar(l, 6)); if (q.length > regla.ensayos) out.push({ tipo: 'muchos', texto: `${q.length} ensayos exigentes en la semana; pediste ${regla.ensayos} como mucho.`, de: q }) }
  return out
}
/** Cuándo conviene la variante corta: lo dicen los datos y lo decide quien entrena o su preparador */
export function convieneCorta(x: Expediente, f: string): string[] {
  const m = sumar(f, 1), man = agenda(x, m), out: string[] = [], dia = x.dias.find((d) => d.fecha === f), hito = x.temporadas.flatMap((t) => t.hitos).find((h) => h.fecha === m && h.tipo !== 'revision')
  if (hito) out.push(`Mañana hay ${hito.tipo === 'prueba' ? 'prueba' : hito.tipo}: ${hito.nombre}`)
  const dura = man.find((t) => (t.rpe?.[1] ?? 0) >= 7 || (t.tipo === 'deporte' && ['pista', 'velocidad', 'intervalos', 'pruebas'].includes(t.modalidad) && (t.rpe?.[1] ?? 7) >= 6)); if (dura && !hito) out.push(`Mañana toca ${dura.nombre.toLowerCase()}, que es exigente`)
  if (dia?.energia !== undefined && dia.energia <= 3) out.push(`Has puesto energía ${dia.energia} de 10`)
  const ult = x.actividades.filter((a) => a.fecha >= sumar(f, -2) && a.fecha < f && typeof a.v.fatiga === 'number' && a.v.fatiga >= 8).at(-1); if (ult) out.push(`Acabaste ${ult.nombre.toLowerCase()} con fatiga ${ult.v.fatiga} de 10`)
  return out
}
export const nombreMod = (m: IdModalidad) => mod(m).t
export type { Sesion }
export const hoyIso = () => iso(new Date())
