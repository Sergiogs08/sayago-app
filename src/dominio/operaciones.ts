import type { Actividad, Marca, Parcial } from './deporte/tipos.ts'
import type { Clase, Correccion, Dia, Lote, Medida, Operacion, Plan, Registro, Rutina, Dieta, Sesion, Toma, Usuario } from './tipos.ts'
import { validar } from './validar.ts'

export interface Lector { get(id: string): Promise<Registro | null>; planes(atletaId: string, tipo: 'rutina' | 'dieta'): Promise<Registro<'plan'>[]> }
export class Rechazo extends Error {}

const DEL_ATLETA: Clase[] = ['sesion', 'revision', 'cumplida', 'inicial', 'vitrina', 'acuse', 'actividad', 'salud', 'conexion']
/** También los puede escribir el preparador: las medidas que toma él, los días que trae de sus hojas y las pausas que le cuentan de palabra */
const DE_AMBOS: Clase[] = ['dia', 'medida', 'pausa', 'despensa', 'toma', 'marca']
/** Lo del estudio que el atleta no ve hasta que está enviado y sus archivos han llegado */
const CON_BORRADOR: Clase[] = ['correccion', 'cine']
/** Lo que el preparador puede retirar */
const BORRABLES: Clase[] = ['nota', 'aplazada', 'ejercicio', 'alimento', 'tarea', 'objetivo', 'video', 'medida', 'plantilla', 'pausa', 'despensa', 'excepcion', 'toma', 'correccion', 'evaluacion', 'eco', 'cine', 'reconocimiento', 'regla', 'flujo', 'marca', 'convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion']
/** Campos del día que se unen uno a uno. Los mismos que en privado.unir_dia. */
export const CAMPOS_DIA = ['peso', 'pasos', 'agua', 'sueno', 'cardio', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta', 'entreno', 'nota'] as const
const SOLO_PREPARADOR: Clase[] = ['nota', 'aplazada']
const COMUNES: Clase[] = ['ejercicio', 'alimento', 'video', 'plantilla', 'regla', 'flujo']
/** De lo común, lo que es solo del preparador */
const SUYAS: Clase[] = ['plantilla', 'regla', 'flujo']

/** Qué puede leer cada usuario. El servidor aplica la misma regla por su cuenta (privado.visible). */
export function puedeVer(u: Usuario, r: Registro): boolean {
  if (u.rol === 'preparador') return true
  if (SOLO_PREPARADOR.includes(r.clase)) return false
  if (r.atletaId === null) return COMUNES.includes(r.clase) && !SUYAS.includes(r.clase)
  if (r.atletaId !== u.atletaId) return false
  if (r.clase === 'plan') { const e = (r.datos as Plan).estado; return e === 'activo' || e === 'anterior' }
  if (CON_BORRADOR.includes(r.clase)) { const c = r.datos as Correccion; return c.estado !== 'borrador' && !!c.lista }
  return true
}

/**
 * Única puerta de escritura. Comprueba permisos y reglas y devuelve los registros que hay que guardar juntos.
 * Da la respuesta inmediata en el teléfono; la decisión final la toma el servidor con las mismas reglas (privado.aplicar).
 */
export async function aplicar(op: Operacion, u: Usuario, db: Lector): Promise<Registro[]> {
  if (op.tipo === 'lote') return aplicarLote(op, u, db)
  const previo = await db.get(op.id)
  const firma = { at: op.at, autor: u.id }

  if (op.tipo === 'aprobar' || op.tipo === 'descartar') {
    if (u.rol !== 'preparador') throw new Rechazo('Solo el preparador puede aprobar o descartar')
    if (!previo || previo.clase !== 'plan' || previo.borrado) throw new Rechazo('Ese borrador ya no existe')
    const plan = previo.datos as Plan
    if (plan.estado === 'activo' && op.tipo === 'aprobar') return []
    if (plan.estado !== 'borrador') throw new Rechazo('Solo se puede decidir sobre un borrador')
    if (op.tipo === 'descartar') return [{ ...previo, ...firma, datos: { ...plan, estado: 'descartado' } } as Registro]
    if (plan.motivo.trim().length < 8) throw new Rechazo('Escribe el motivo del cambio antes de aprobarlo')
    if (!contenidoCompleto(plan)) throw new Rechazo('El plan está vacío: añade contenido antes de aprobarlo')
    const otros = await db.planes(previo.atletaId!, plan.tipo)
    const version = Math.max(0, ...otros.filter((o) => o.datos.estado !== 'borrador' && o.datos.estado !== 'descartado').map((o) => o.datos.version)) + 1
    return [
      ...otros.filter((o) => o.id !== op.id && o.datos.estado === 'activo').map((o) => ({ ...o, ...firma, datos: { ...o.datos, estado: 'anterior' as const } })),
      { ...previo, ...firma, datos: { ...plan, estado: 'activo', version, aprobado: new Date(op.at).toISOString() } } as Registro,
    ]
  }

  if (op.tipo === 'borrar') {
    if (!previo) return []
    const suya = ['medida', 'pausa', 'despensa', 'toma', 'marca', 'actividad', 'salud', 'conexion'].includes(previo.clase) && previo.atletaId === u.atletaId
    if (!suya && (u.rol !== 'preparador' || !BORRABLES.includes(previo.clase))) throw new Rechazo('No se puede borrar este dato')
    // de lo que viene del móvil no queda ni el contenido, solo la marca de que se borró
    return [{ ...previo, ...firma, borrado: true, ...((previo.clase === 'salud' || previo.clase === 'conexion') && { datos: {} as never }) }]
  }

  const { clase, atletaId, id } = op
  if (previo && (previo.clase !== clase || previo.atletaId !== atletaId)) throw new Rechazo('El identificador pertenece a otro dato')
  if (COMUNES.includes(clase) !== (atletaId === null)) throw new Rechazo('Destino incorrecto')
  if (clase === 'sesion' && u.rol === 'preparador') { // entrenos que trae de sus hojas: nunca toca los que registró el atleta
    if (!(op.datos as Sesion)?.traida || (previo && !(previo.datos as Sesion).traida)) throw new Rechazo('Solo el propio atleta puede registrar esto')
  } else if (DEL_ATLETA.includes(clase)) {
    if (u.rol !== 'atleta' || u.atletaId !== atletaId) throw new Rechazo('Solo el propio atleta puede registrar esto')
  } else if (DE_AMBOS.includes(clase)) {
    if (u.rol !== 'preparador' && u.atletaId !== atletaId) throw new Rechazo('Sin permiso sobre este atleta')
  } else if (u.rol !== 'preparador') throw new Rechazo('Solo el preparador puede cambiar esto')

  let datos = validar(clase, op.datos)
  if (clase === 'atleta' && id !== atletaId) throw new Rechazo('Identificador de atleta incorrecto')
  if (clase === 'plan') {
    const nuevo = datos as Plan
    if (nuevo.estado !== 'borrador') throw new Rechazo('Los planes se guardan como borrador y se aprueban aparte')
    if (previo && (previo.datos as Plan).estado !== 'borrador') throw new Rechazo('Un plan aprobado no se modifica: crea un borrador nuevo')
  }
  // El vídeo original no se cambia por otro: una grabación nueva es otra toma
  if (clase === 'toma' && previo && !previo.borrado && (previo.datos as Toma).archivo.ruta !== (datos as Toma).archivo.ruta) throw new Rechazo('El vídeo original no se puede sustituir')
  if (clase === 'sesion' && u.rol === 'atleta' && !previo) delete (datos as Sesion).traida
  if (clase === 'marca') datos = conVisto(previo && !previo.borrado ? previo.datos as Marca : null, datos as Marca, u.rol)
  if (clase === 'dia' && u.rol === 'preparador') datos = traido(datos as Dia)
  if (previo && clase === 'sesion') datos = unirSesion(previo.datos as Sesion, datos as Sesion)
  else if (previo && clase === 'dia') datos = unirDia(previo.datos as Dia, datos as Dia)
  else if (previo && !previo.borrado && clase === 'actividad') datos = unirActividad(previo.datos as Actividad, datos as Actividad)
  else if (previo && !previo.borrado && clase === 'medida') datos = unirMedida(previo.datos as Medida, datos as Medida)
  else if (previo && previo.at > op.at) return [] // había una escritura posterior
  return [{ clase, id, atletaId, datos, ...firma, at: Math.max(op.at, previo?.at ?? 0) } as Registro]
}

/** Varias a la vez, o ninguna. Cada una ve lo que han dejado las anteriores. La misma regla que privado.aplicar_lote. */
async function aplicarLote(op: Lote, u: Usuario, db: Lector): Promise<Registro[]> {
  if (u.rol !== 'preparador') throw new Rechazo('Solo el preparador puede decidir')
  for (const q of op.si) { const r = await db.get(q.id), hay = r && !r.borrado
    if (q.at === null ? hay : !hay || r!.at !== q.at) throw new Rechazo(q.at === null ? 'Esto ya se ha decidido en otro dispositivo. Revísalo antes de aprobar.' : 'Han cambiado sus datos o su plan mientras decidías. No se ha publicado nada: revisa la propuesta nueva.') }
  const m = new Map<string, Registro>(), encima: Lector = { get: async (id) => m.get(id) ?? db.get(id), planes: async (a, t) => { const v = (await db.planes(a, t)).filter((r) => !m.has(r.id)); return [...v, ...[...m.values()].filter((r): r is Registro<'plan'> => r.clase === 'plan' && !r.borrado && r.atletaId === a && (r.datos as Plan).tipo === t)] } }
  for (const q of op.ops) {
    if (q.tipo === 'mensaje') { if (!q.texto.trim() || q.texto.length > 4000) throw new Rechazo('El mensaje no es válido'); continue }
    if (q.tipo === 'leidos') continue
    if (q.atletaId !== op.atletaId) throw new Rechazo('Una decisión es de una sola persona')
    for (const r of await aplicar(q, u, encima)) m.set(r.id, r)
  }
  return [...m.values()]
}

const contenidoCompleto = (p: Plan) => p.tipo === 'rutina'
  ? (p.contenido as Rutina).dias.some((d) => d.items.length) || !!(p.contenido as Rutina).otras?.length
  : (p.contenido as Dieta).dias.some((d) => (d.meta?.kcal ?? 0) > 0 || d.comidas.some((c) => c.items.length))

/** Une dos copias campo a campo: gana la marca de tiempo más reciente de cada uno, no la copia entera. */
function unirCampos<T extends { m: Record<string, number> }>(a: T, b: T, campos: (keyof T & string)[]): T {
  const r = { ...a, m: { ...a.m } }
  for (const c of campos) if ((b.m[c] ?? 0) > (a.m[c] ?? 0)) { if (b[c] === undefined) delete r[c]; else r[c] = b[c]; r.m[c] = b.m[c]! }
  return r
}
export function unirSesion(a: Sesion, b: Sesion): Sesion {
  const r = unirCampos(a, b, ['fin', 'esfuerzo', 'nota', 'variante'])
  r.inicio = Math.min(a.inicio, b.inicio)
  r.series = { ...a.series }
  for (const s of Object.values(b.series)) if (!r.series[s.id] || s.at > r.series[s.id].at) r.series[s.id] = s
  return r
}
export function unirDia(a: Dia, b: Dia): Dia {
  const r = unirCampos(a, b, [...CAMPOS_DIA])
  r.comidas = { ...a.comidas }
  for (const [k, v] of Object.entries(b.comidas)) { const c = 'c:' + k; if ((b.m[c] ?? 0) > (a.m[c] ?? 0)) { r.comidas[k] = v; r.m[c] = b.m[c]; const { [k]: _, ...z } = r.valores ?? {}, n = b.valores?.[k]; if (n || r.valores) r.valores = n ? { ...z, [k]: n } : z } }
  for (const [k, v] of Object.entries(b.m)) if (k.startsWith('k:') && v > (a.m[k] ?? 0)) { const i = k.slice(2), q = b.cambios?.[i], { [i]: _, ...z } = r.cambios ?? {}; r.cambios = q ? { ...z, [i]: q } : z; r.m[k] = v }
  if (a.extras || b.extras) { r.extras = { ...a.extras }; for (const e of Object.values(b.extras ?? {})) if (!r.extras[e.id] || e.at > r.extras[e.id]!.at) r.extras[e.id] = e }
  return r
}
/** Lo que trae el preparador rellena huecos y nunca pisa lo que anotó el atleta: sus marcas van en segundos y las del atleta en milésimas, así que siempre pierden. */
export function traido(d: Dia): Dia {
  const m = Object.fromEntries(CAMPOS_DIA.filter((c) => d.m[c]).map((c) => [c, Math.floor(d.m[c]! / 1000)])), r: Dia = { fecha: d.fecha, comidas: {}, m }
  for (const c of CAMPOS_DIA) if (m[c] && d[c] !== undefined) Object.assign(r, { [c]: d[c] })
  return r
}
export function unirMedida(a: Medida, b: Medida): Medida {
  const r = unirCampos(a, b, ['nota'])
  for (const g of ['v', 'fotos'] as const) {
    const q: Record<string, unknown> = { ...a[g] }, n: Record<string, unknown> = b[g]
    for (const [c, t] of Object.entries(b.m)) if (c.startsWith(g + ':') && t > (a.m[c] ?? 0)) { const k = c.slice(g.length + 1); if (n[k] === undefined) delete q[k]; else q[k] = n[k]; r.m[c] = t }
    Object.assign(r, { [g]: q })
  }
  return r
}
/** Quien revisa una marca es el preparador. El atleta la puede corregir, y entonces vuelve a quedar por revisar. */
export function conVisto(previa: Marca | null, m: Marca, rol: Usuario['rol']): Marca {
  if (rol === 'preparador') return m
  const { visto: _, ...suya } = m, igual = previa && JSON.stringify([previa.valor, previa.apto, previa.valida, previa.clase, previa.fecha, previa.pruebaId]) === JSON.stringify([m.valor, m.apto, m.valida, m.clase, m.fecha, m.pruebaId])
  return igual && previa.visto ? { ...suya, visto: previa.visto } : suya
}
/** Cada dato lleva su hora y cada parcial la suya: lo apuntado en dos móviles se suma, no se pisa ni se repite. */
export function unirActividad(a: Actividad, b: Actividad): Actividad {
  const r = unirCampos(a, b, ['fin', 'variante', 'hora', 'no', 'inicio']), v: Record<string, number | string> = { ...a.v }, ps: Record<string, Parcial> = { ...a.parciales }
  for (const [c, t] of Object.entries(b.m)) if (c.startsWith('v:') && t > (a.m[c] ?? 0)) { const k = c.slice(2); if (b.v[k] === undefined) delete v[k]; else v[k] = b.v[k]!; r.m[c] = t }
  for (const p of Object.values(b.parciales)) if (!ps[p.id] || p.at > ps[p.id]!.at) ps[p.id] = p
  return { ...r, v, parciales: ps }
}
