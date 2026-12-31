import { atencion } from './atencion.ts'
import { conPruebas, esMulti } from './deporte/agenda.ts'
import { avisosCarga } from './deporte/avisos.ts'
import type { Expediente } from './analisis.ts'
import { corta, diasEntre, hace, iso, num } from './fechas.ts'
import { enPausa, MOTIVOS, reciente, semanasPerdidas, tramo } from './pausas.ts'
import { deudas, enlaceAcuerdo, enlacePago, renovaciones } from './cuotas.ts'
import { decisiones } from './decisiones.ts'
import { finPrueba, pruebas } from './laboratorio.ts'
import { videosDe } from './notas.ts'
import { molestia } from './molestia.ts'
import { resumenMensaje } from './envios.ts'
import { anotado } from './seguimiento.ts'
import { diasDesde, ESPERA, estadoCorreccion, evaluacionDe, fichaTecnica, porCorregir, respuestaDe } from './tecnica.ts'
import type { Ejercicios } from './analisis.ts'
import type { Mensaje } from './tipos.ts'

export type ClasePendiente = 'carga' | 'video' | 'reevaluar' | 'cobro' | 'renovar' | 'revision' | 'mensajes' | 'borrador' | 'sin-plan' | 'caduca' | 'sin-registrar' | 'medidas' | 'cuestionario' | 'pausa' | 'vuelta' | 'validar' | 'tecnica' | 'duda' | 'remirar' | 'sin-grabar' | 'atencion'
export interface Pendiente { id: string; atletaId: string; clase: ClasePendiente; urgencia: number; quien: string; que: string; detalle: string; ir: string; /** qué lo provoca: apartado esto, si pasa otra cosa vuelve a salir */ huella: string }
/** Días sin registrar nada a partir de los que hay que escribirle, y días de aviso antes de que caduque un plan */
export const SILENCIO = 4, ANTES = 7
/** Qué prisa tiene de verdad. Urgente es una molestia, un plan caducado o alguien que lleva días esperando; una revisión de ayer no lo es. */
export type Prisa = 'urgente' | 'hoy' | 'espera'
export const prisa = (p: Pick<Pendiente, 'urgencia'>): Prisa => p.urgencia >= 80 ? 'urgente' : p.urgencia >= 50 ? 'hoy' : 'espera'
export const PRISAS: Record<Prisa, string> = { urgente: 'Urgente', hoy: 'Para hoy', espera: 'Puede esperar' }
const DIA = 864e5, dias = (n: number) => n === 1 ? '1 día' : `${n} días`

/**
 * Lo que espera una decisión del preparador, de más a menos urgente. No se guarda nada:
 * se deduce de los datos, así que cada línea desaparece en cuanto se resuelve.
 */
export function pendientes(xs: Expediente[], charla: (atletaId: string) => Mensaje[], yo: string, ahora = new Date(), ejercicios?: Ejercicios): Pendiente[] {
  const ref = iso(ahora), ps: Pendiente[] = [], ej = (id: string) => (ejercicios?.get(id)?.nombre ?? 'Un ejercicio')
  for (const x of xs) {
    const base = `/equipo/${x.id}`, quien = x.ficha.nombre, add = (clase: ClasePendiente, clave: string, urgencia: number, que: string, detalle: string, ir: string, huella = clave) => ps.push({ id: `${x.id}:${clase}:${clave}`, atletaId: x.id, clase, urgencia, quien, que, detalle, ir: base + ir, huella })
    for (const r of x.revisiones) if (!x.respuestas.has(r.id)) {
      const e = iso(new Date(r.enviada)), mol = molestia(r.molestias)
      add('revision', r.id, 65 + Math.min(25, Math.max(0, diasEntre(e, ref)) * 5) + (mol ? 25 : 0), mol ? 'Revisión con molestias' : 'Revisión sin responder', `${mol ? `«${mol.slice(0, 90).replace(/[.,;:]+$/, '')}». ` : ''}La envió ${hace(e, ref)}.`, `/revision/${r.semana}`)
    }
    const med = x.medidas.filter((m) => !x.aplazadas.some((q) => q.clave === 'med:' + m.fecha)).at(-1)
    if (med) { const nf = Object.keys(med.fotos).length, k = Object.keys(med.v).length; add('medidas', med.fecha, 46, 'Medidas nuevas', `${k} ${k === 1 ? 'medida' : 'medidas'}${nf ? ` y ${nf} ${nf === 1 ? 'foto' : 'fotos'}` : ''} del ${corta(med.fecha)}.`, '/seguimiento/medidas') }
    if (x.inicial?.enviada && !x.aplazadas.some((q) => q.clave === 'inicial:' + x.inicial!.enviada)) add('cuestionario', x.inicial.enviada, 72, 'Cuestionario respondido', x.inicial.meta ? `«${x.inicial.meta.slice(0, 90)}»` : 'Ya puedes preparar su plan.', '/alta')
    // Técnica: primero lo que cierra un ciclo, después lo nuevo
    if (x.tomas?.length || x.correcciones?.length || x.cines?.length) {
      for (const c of x.correcciones) {
        const e = estadoCorreccion(x, c), t = respuestaDe(x, c.id), a = x.acuses.get(c.id)
        if (e === 'por-validar' && t) add('validar', c.id, 68 + Math.min(20, diasDesde(t.creada, ref) * 5), 'Ha vuelto a grabarlo', `${ej(c.ejercicioId)}: ${c.titulo}. ${hace(t.fecha, ref).replace(/^./, (q) => q.toUpperCase())}.`, `/tecnica/validar-${c.id}`)
        else if (e === 'duda' && a?.at && !charla(x.id).some((m) => m.autorId === yo && m.creado > a.at!)) add('duda', c.id, 76, 'Duda sobre una corrección', `«${(a.texto ?? '').slice(0, 90)}»`, `/tecnica/ver-${c.id}`)
        else if ((e === 'vista' || e === 'repetir' || e === 'enviada') && !x.aplazadas.some((q) => q.clave === 'tec:' + c.id && q.hasta >= ref)) { const desde = evaluacionDe(x, c.id)?.at ?? c.enviada ?? c.creada, n = diasDesde(desde, ref), tarde = c.para && !evaluacionDe(x, c.id) ? c.para < ref : n >= ESPERA; if (tarde && x.sesiones.some((s) => s.fecha > iso(new Date(desde)) && Object.values(s.series).some((z) => z.ejercicioId === c.ejercicioId && !z.borrada))) add('sin-grabar', c.id, 34 + Math.min(20, n), 'No ha vuelto a grabarlo', `${ej(c.ejercicioId)}: ${c.titulo}. ${e === 'enviada' ? 'Aún no ha abierto la corrección.' : `Se la mandaste ${hace(iso(new Date(desde)), ref)}.`}`, `/tecnica/ver-${c.id}`) }
      }
      for (const c of x.cines) { const a = x.acuses.get(c.id); if (a?.respuesta === 'duda' && !charla(x.id).some((m) => m.autorId === yo && m.creado > a.at!)) add('duda', c.id, 74, 'Duda sobre su revisión', `«${(a.texto ?? '').slice(0, 90)}»`, `/cine/${c.id}`) }
      const nuevas = porCorregir(x); if (nuevas.length) add('tecnica', nuevas.at(-1)!.id, 62 + Math.min(25, diasDesde(nuevas[0]!.creada, ref) * 6), nuevas.length === 1 ? 'Serie por corregir' : `${nuevas.length} series por corregir`, `${[...new Set(nuevas.map((t) => ej(t.ejercicioId)))].slice(0, 3).join(', ')}.`, nuevas.length === 1 ? `/estudio/${nuevas[0]!.id}` : '/tecnica')
      for (const p of x.pasaportes.values()) if (p.reevaluar && p.reevaluar <= ref && fichaTecnica(x, p.ejercicioId, ref)?.estado === 'reevaluar') add('remirar', p.ejercicioId, 40, 'Toca volver a mirar su técnica', `${ej(p.ejercicioId)}. Pídele una serie nueva.`, `/tecnica/${p.ejercicioId}`)
    }
    // Una pausa se decide dos veces: al saberla (qué hace mientras) y al volver (por dónde sigue)
    const vista = (k: string) => x.aplazadas.some((q) => q.clave === k)
    for (const p of x.pausas) if (p.hasta >= ref && !vista('pausa:' + p.id)) add('pausa', p.id, p.motivo === 'lesion' ? 88 : p.motivo === 'enfermedad' ? 70 : 50, p.motivo === 'lesion' ? 'Avisa de una lesión' : p.motivo === 'enfermedad' ? 'Avisa de una enfermedad' : 'Avisa de una pausa', `${MOTIVOS[p.motivo].estado} ${tramo(p)}.${p.nota ? ` «${p.nota.slice(0, 90)}»` : ''}`, '')
    const v = reciente(x, ref)
    if (v && !vista('vuelta:' + v.id)) { const n = semanasPerdidas(x, v); add('vuelta', v.id, 74, `Vuelve ${MOTIVOS[v.motivo].de}`, n ? `Su bloque ha seguido contando ${n === 1 ? 'una semana' : `${n} semanas`}. Decide por dónde sigue.` : 'Decide por dónde sigue.', '') }
    const parado = enPausa(x, ref), ms = charla(x.id), vs = videosDe(x, ms, yo).filter((v) => v.estado === 'pendiente'), deVideo = new Set(vs.map((v) => v.m.id)), sin = ms.filter((m) => m.autorId !== yo && !m.leido && !deVideo.has(m.id))
    // un vídeo sin corregir ya dice que hay algo por leer: no se cuenta dos veces
    if (vs.length) { const v = vs.at(-1)!, f = iso(new Date(v.m.creado)); add('video', v.m.id, 62 + Math.min(30, Math.max(0, diasEntre(f, ref)) * 8), vs.length === 1 ? 'Vídeo por corregir' : `${vs.length} vídeos por corregir`, `${v.titulo}. Llegó ${hace(f, ref)}.`, `/mensajes/${encodeURIComponent(v.m.id)}`) }
    for (const q of decisiones(x.notas)) if (!q.resultado && q.fecha <= ref) add('reevaluar', q.id, 58 + Math.min(20, diasEntre(q.fecha, ref) * 2), 'Decisión por reevaluar', `${q.accion}: ${q.motivo.slice(0, 90)}`, x.revisiones.some((r) => r.semana === q.semana) ? `/revision/${q.semana}` : '/revision')
    for (const p of pruebas(x.notas)) if (!p.decision && finPrueba(p) <= ref) add('reevaluar', p.id, 58 + Math.min(20, diasEntre(finPrueba(p), ref) * 2), 'Prueba terminada: toca decidir', p.que, '/perfil')
    const falta = deudas(x, ref)
    if (falta.length) ps.push({ id: `${x.id}:cobro:`, atletaId: x.id, clase: 'cobro', urgencia: 34, quien, que: falta.some((q) => !q.nueva) ? 'Pago vencido' : 'Pago sin apuntar', detalle: `${num(falta.reduce((a, q) => a + q.centimos, 0) / 100, 2)} € desde el ${corta(falta[0]!.vence)}.`, ir: enlacePago(x.id, falta[0]!.vence), huella: `${falta.at(-1)!.vence}-${falta.length}` })
    // diez días antes: da tiempo a hablarlo sin prisas
    const ren = renovaciones([x], ref, 10)[0]; if (ren) ps.push({ id: `${x.id}:renovar:${ren.a.hasta}`, atletaId: x.id, clase: 'renovar', urgencia: ren.vencido ? 44 : 36, quien, que: ren.vencido ? 'Lo acordado ha terminado' : 'Termina lo acordado', detalle: `${ren.vencido ? 'Terminó' : 'Termina'} el ${corta(ren.a.hasta!)}. Habla con ${quien.split(' ')[0]} y apunta si sigue.`, ir: enlaceAcuerdo(x.id), huella: ren.a.hasta! })
    if (sin.length) add('mensajes', '', 60 + Math.min(35, ((ahora.getTime() - Date.parse(sin[0]!.creado)) / DIA) * 12), sin.length === 1 ? 'Mensaje sin leer' : `${sin.length} mensajes sin leer`, resumenMensaje(sin.at(-1)!, 90), '/mensajes', sin.at(-1)!.id)
    const lleva = x.ficha.servicio ?? 'completo', faltan: string[] = [], leer = ps.some((p) => p.atletaId === x.id && p.clase === 'cuestionario')
    for (const tipo of ['rutina', 'dieta'] as const) {
      const b = x.planes.findLast((p) => p.tipo === tipo && p.estado === 'borrador'), act = tipo === 'rutina' ? x.siguiente ?? x.rutina : x.dieta, toca = lleva === 'completo' || (lleva === 'entreno') === (tipo === 'rutina')
      const queda = act?.hasta ? diasEntre(ref, act.hasta) : null, vence = queda !== null && queda <= ANTES && toca
      const corre = !act && toca ? 78 : vence ? (queda < 0 ? 84 : 50 + (ANTES - queda) * 4) : 0
      if (b) { const n = Math.max(0, diasEntre(iso(new Date(b.creado)), ref)); add('borrador', b.id, Math.max(corre, 40 + Math.min(30, n * 4)), `${tipo === 'rutina' ? 'Rutina' : 'Dieta'} sin aprobar`, !act ? `Es la primera: hasta que la apruebes no tiene ${tipo}.` : vence ? `La que tiene ${queda < 0 ? 'ha caducado' : 'está a punto de caducar'}.` : `Borrador de ${hace(iso(new Date(b.creado)), ref)}.`, `/${tipo}`) }
      else if (!act && toca) faltan.push(tipo)
      else if (vence) add('caduca', act!.id, corre, `${tipo === 'rutina' ? 'Rutina' : 'Dieta'} ${queda < 0 ? 'caducada' : 'a punto de caducar'}`, queda < 0 ? `Terminó el ${corta(act!.hasta!)}.` : queda === 0 ? 'Termina hoy.' : `Le ${queda === 1 ? 'queda' : 'quedan'} ${dias(queda)}, hasta el ${corta(act!.hasta!)}.`, tipo === 'rutina' && 'bloque' in act!.contenido ? '/proponer' /* allí está el bloque que sigue, comparado con repetir, descargar o cambiar */ : `/${tipo}`)
    }
    // Una persona sin plan es una sola cosa que hacer, no una por plan. Con el cuestionario por leer, eso va antes; sin cuestionario no se le puede preparar nada, así que no corre tanta prisa.
    if (faltan.length && !leer) { const ya = x.inicial?.enviada, lleva = Math.max(0, diasEntre(ya ? iso(new Date(ya)) : x.ficha.alta, ref)); add('sin-plan', faltan.length > 1 ? 'plan' : faltan[0]!, ya ? 78 + Math.min(14, lleva * 2) : 52 + Math.min(20, lleva * 2), `Sin ${faltan.join(' ni ')}`, `Cliente desde ${hace(x.ficha.alta, ref)}. ${ya ? 'Ya ha respondido el cuestionario.' : 'Todavía no ha respondido el cuestionario.'}`, ya ? '/alta' : `/${faltan[0]}`) }
    // quien entrena más de un deporte: lo que dicen su carga y sus marcas. Como mucho dos, las que más pesan
    if (esMulti(x) || conPruebas(x)) for (const a of avisosCarga(x, ref).filter((q) => q.peso >= 55 && !vista(`rad:carga:${q.id}`.slice(0, 80))).slice(0, 2)) add('carga', a.id, a.peso, a.t, a.q, `/${a.ir}`)
    // Solo cuenta si ya tiene algo que registrar. Al escribirle se da por atendido durante tres días.
    const desde = [x.rutina?.aprobado, x.dieta?.aprobado].filter((q): q is string => !!q).map((q) => iso(new Date(q))).sort()[0]
    if (desde) {
      const ult = [x.sesiones.at(-1)?.fecha, x.actividades?.at(-1)?.fecha, x.dias.findLast((q) => anotado(q) > 0 || Object.values(q.comidas).some(Boolean) || Object.keys(q.extras ?? {}).length)?.fecha, desde, x.pausas.findLast((p) => p.hasta < ref)?.hasta].filter((q): q is string => !!q).sort().at(-1)!
      const n = diasEntre(ult, ref), escrito = ms.findLast((m) => m.autorId === yo)
      if (n >= SILENCIO && !parado && !(escrito && ahora.getTime() - Date.parse(escrito.creado) < 3 * DIA)) add('sin-registrar', '', 48 + Math.min(40, n * 3), `${dias(n)} sin registrar nada`, 'Escríbele para saber qué pasa.', '/mensajes', ult)
    }
    // solo si no hay ya otra cosa suya que obligue a hablarle: entonces sobra
    if (!ps.some((p) => p.atletaId === x.id && ['mensajes', 'revision', 'sin-registrar', 'sin-plan', 'cuestionario', 'video'].includes(p.clase))) { const t = atencion(x, ms, yo, ref, ejercicios); if (t) add('atencion', '', t.motivos.length > 1 ? 54 : 44, t.que, t.motivos.join(' '), '/mensajes', t.desde) }
  }
  return ps.sort((a, b) => b.urgencia - a.urgencia || a.quien.localeCompare(b.quien) || a.id.localeCompare(b.id))
}

/** Con qué clave se guarda lo apartado. Va en una clase que el servidor no enseña al cliente. */
export const claveAparte = (p: Pick<Pendiente, 'clase' | 'huella'>) => `rad:${p.clase}:${p.huella}`.slice(0, 80)
/** Sin fecha de vuelta: descartado */
export const NUNCA = '9999-12-31'
/** Descartar no vale para todo: sin plan no se queda nadie por un toque de más, solo se pospone */
export const descartable = (p: Pick<Pendiente, 'clase'>) => p.clase !== 'sin-plan'
export interface Aparte { p: Pendiente; hasta: string }
/** Separa lo que espera de lo que el preparador ha apartado. Lo apartado sigue a la vista en su lista y vuelve solo al llegar su día. */
export function separar(ps: Pendiente[], xs: Pick<Expediente, 'id' | 'aplazadas'>[], ref: string): { vivos: Pendiente[]; aparte: Aparte[] } {
  const de = new Map(xs.map((x) => [x.id, new Map(x.aplazadas.map((a) => [a.clave, a.hasta]))])), vivos: Pendiente[] = [], aparte: Aparte[] = []
  for (const p of ps) { const h = de.get(p.atletaId)?.get(claveAparte(p)); if (h && h >= ref) aparte.push({ p, hasta: h }); else vivos.push(p) }
  return { vivos, aparte }
}
