import { conPlanDesde, revisionPendiente, type Expediente } from './analisis.ts'
import { deudas, renovaciones } from './cuotas.ts'
import { corta, diasEntre, iso, sumar } from './fechas.ts'
import { enPausa } from './pausas.ts'
import type { Flujo, Mensaje } from './tipos.ts'


/* Los avisos administrativos. La app dice a quién le toca y deja el mensaje escrito; lo envía el preparador.
   Cuatro clases pueden salir solas, y solo si él lo enciende y lo autoriza: de eso se encarga el servidor (privado.enviar_flujos), con las mismas reglas. */
export type Que = Flujo['que']
export const FLUJOS: Record<Que, { t: string; cuando: (n: number) => string; solo: boolean; base: Omit<Flujo, 'que'> }> = {
  cuestionario: { t: 'Cuestionario sin responder', cuando: (n) => `${n === 1 ? 'Un día' : `${n} días`} después del alta`, solo: true, base: { activo: false, solo: false, dias: 2, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Para prepararte el plan necesito que respondas el cuestionario que tienes al entrar en la app. Si algo no lo ves claro, dímelo y te ayudo.' } },
  revision: { t: 'Revisión sin enviar', cuando: (n) => n ? `${n === 1 ? 'Un día' : `${n} días`} después de su día de revisión` : 'El mismo día de su revisión', solo: true, base: { activo: false, solo: false, dias: 1, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Te falta enviar la revisión de la semana. Tardas un minuto y con eso ajusto lo que haga falta.' } },
  registros: { t: 'Sin registrar nada', cuando: (n) => `A los ${n} días sin apuntar`, solo: true, base: { activo: false, solo: false, dias: 4, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Hace unos días que no apuntas nada. ¿Va todo bien? Si te está costando seguir el plan, dímelo y lo ajustamos.' } },
  tras: { t: 'Cómo lleva un cambio de plan', cuando: (n) => `${n === 1 ? 'Un día' : `${n} días`} después de publicarlo`, solo: true, base: { activo: false, solo: false, dias: 4, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Hace unos días te cambié el plan. ¿Cómo lo llevas? ¿Hay algo que no te encaje?' } },
  vence: { t: 'Su plan se acaba', cuando: (n) => `${n === 1 ? 'Un día' : `${n} días`} antes`, solo: false, base: { activo: false, solo: false, dias: 7, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Tu plan termina el {fecha}. Estoy preparando el siguiente: si quieres cambiar algo, dímelo ahora.' } },
  renovar: { t: 'Termina lo acordado', cuando: (n) => `${n === 1 ? 'Un día' : `${n} días`} antes`, solo: false, base: { activo: false, solo: false, dias: 7, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Lo que acordamos termina el {fecha}. ¿Quieres que sigamos?' } },
  cobro: { t: 'Pago pendiente', cuando: (n) => n ? `${n === 1 ? 'Un día' : `${n} días`} después del vencimiento` : 'El día que vence', solo: false, base: { activo: false, solo: false, dias: 3, desde: '10:00', hasta: '20:00', texto: 'Hola, {nombre}. Me consta pendiente el pago del {fecha}. Si ya lo has hecho, dímelo y lo apunto.' } },
}
export const QUES = Object.keys(FLUJOS) as Que[]
/** Lo que haya guardado o, si no lo ha tocado, como viene: apagado */
export const flujoDe = (fs: Flujo[], que: Que): Flujo => fs.find((f) => f.que === que) ?? { que, ...FLUJOS[que].base }

/** Qué se avisa y con qué fecha, o null. La clave es lo que impide repetirlo. */
export function tocaA(x: Expediente, f: Flujo, ref: string): { clave: string; fecha: string } | null {
  if (enPausa(x, ref) || !x.ficha.activo) return null
  const desde = conPlanDesde(x), si = (c: string | undefined | null, fecha = c) => c ? { clave: c, fecha: fecha! } : null
  switch (f.que) {
    case 'cuestionario': { const n = diasEntre(x.ficha.alta, ref); return !x.inicial?.enviada && !desde && n >= Math.max(1, f.dias) && n < 30 ? si(x.ficha.alta) : null }
    case 'revision': { const s = revisionPendiente(x, sumar(ref, -f.dias)); return s && !x.revisiones.some((r) => r.semana === s) && diasEntre(sumar(s, (x.ficha.diaRevision ?? 7) - 1), ref) <= 6 ? si(s) : null }
    case 'registros': { if (!desde) return null; const u = [desde, x.sesiones.at(-1)?.fecha, x.actividades?.at(-1)?.fecha, x.dias.at(-1)?.fecha].filter((q): q is string => !!q).sort().at(-1)!, n = diasEntre(u, ref); return n >= Math.max(2, f.dias) && n <= 21 ? si(u) : null }
    case 'tras': { const p = x.planes.filter((q) => q.estado === 'activo' && q.basadoEn && q.aprobado).sort((a, b) => a.aprobado!.localeCompare(b.aprobado!)).at(-1), n = p ? diasEntre(iso(new Date(p.aprobado!)), ref) : -1; return p && n >= Math.max(1, f.dias) && n <= f.dias + 3 ? si(p.id, iso(new Date(p.aprobado!))) : null }
    case 'vence': { const p = [x.siguiente ?? x.rutina, x.dieta].filter((q) => q?.hasta && diasEntre(ref, q.hasta) >= 0 && diasEntre(ref, q.hasta) <= f.dias).sort((a, b) => a!.hasta!.localeCompare(b!.hasta!))[0]; return p ? si(p.id, p.hasta!) : null }
    case 'renovar': { const r = renovaciones([x], ref, f.dias)[0]; return r ? si(r.a.hasta) : null }
    case 'cobro': { const q = deudas(x, ref).find((z) => diasEntre(z.vence, ref) >= f.dias); return q ? si(q.vence) : null }
  }
}
export interface Preparado { id: string; que: Que; x: Expediente; texto: string; clave: string }
/** Los que hoy tocan, con el mensaje listo. Lo que ya sale solo no se repite aquí, ni lo que se ha enviado o descartado. */
export function preparados(xs: Expediente[], fs: Flujo[], charla: (id: string) => Pick<Mensaje, 'autorId' | 'creado'>[], yo: string, ref: string, ahora = Date.now()): Preparado[] {
  return fs.filter((f) => f.activo && !f.solo).flatMap((f) => xs.flatMap((x): Preparado[] => { const t = tocaA(x, f, ref); if (!t) return []; const clave = `flu:${f.que}:${t.clave}`.slice(0, 80); if (x.aplazadas.some((q) => q.clave === clave)) return []
    // si se le ha escrito hoy, otro mensaje administrativo sobra
    if (charla(x.id).some((m) => m.autorId === yo && ahora - Date.parse(m.creado) < 20 * 36e5)) return []
    return [{ id: `${x.id}:${clave}`, que: f.que, x, clave, texto: f.texto.replace(/\{nombre\}/g, x.ficha.nombre.split(' ')[0]!).replace(/\{fecha\}/g, corta(t.fecha)) }] }))
}
