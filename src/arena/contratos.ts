import { agenda, esMulti } from '../dominio/deporte/agenda.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { adelantados, planDeHoy, rutinaVigente } from '../dominio/analisis.ts'
import { lunes, sumar } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import type { Cerrada } from '../progreso/calculo.ts'
import { comio, type Hitos, type Semana } from './nucleo.ts'

/* Contratos: pequeños encargos que salen del plan de cada persona. Son siempre los mismos para un día dado, sin sorteos ni ruletas.
   · Un día de descanso tiene su contrato: descansar.
   · En pausa no hay contratos. Lo que no se cumple no se marca como fallo: desaparece.
   · Ninguno pide pesarse, comer menos ni entrenar algo que no esté en el plan. */
export type Plazo = 'dia' | 'semana' | 'mes' | 'secreto' | 'temporada'
export interface Contrato { id: string; plazo: Plazo; titulo: string; detalle: string; v: number; n: number; /** cuándo se cumplió */ f: string | null; xp: number; ir?: string }
export const PREMIO: Record<Plazo, number> = { dia: 10, semana: 40, mes: 150, secreto: 100, temporada: 300 }
/** Los contratos empiezan aquí: no se inventan contratos que nadie llegó a ver */
export const EMPIEZAN = '2026-12-28'

const azar = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0 }
const elige = <T>(xs: T[], semilla: string): T => xs[azar(semilla) % xs.length]!
const finMes = (m: string) => sumar(`${+m.slice(5, 7) === 12 ? +m.slice(0, 4) + 1 : m.slice(0, 4)}-${String((+m.slice(5, 7) % 12) + 1).padStart(2, '0')}-01`, -1)
const NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete']

export function contratos(x: Expediente, h: Hitos, sem: Semana[], ss: Cerrada[], ref: string): Contrato[] {
  const ini = [x.ficha?.alta ?? EMPIEZAN, EMPIEZAN].sort().at(-1)!; if (ref < ini) return []
  const out: Contrato[] = [], porDia = new Map(x.dias.map((d) => [d.fecha, d])), dieta = !!x.dieta, antes = adelantados(x)
  const mete = (plazo: Plazo, id: string, titulo: string, detalle: string, n: number, fs: string[], ir?: string) => out.push({ id: `${plazo}:${id}`, plazo, titulo, detalle, n, v: Math.min(n, fs.length), f: fs[n - 1] ?? null, xp: PREMIO[plazo], ...(ir && { ir }) })
  const entre = (k: string, a: string, b: string) => (h[k] ?? []).map((q) => q.f).filter((f) => f >= a && f <= b)

  for (let f = ini; f <= ref; f = sumar(f, 1)) {
    if (enPausa(x, f)) continue
    const r = rutinaVigente(x, f), toca = antes.has(f) ? null : r && planDeHoy(r, f), hoyS = ss.filter((s) => s.fecha === f), d = porDia.get(f), l = lunes(f)
    // lo que adelantó no se le vuelve a pedir, y entrenando lo que no tocaba no se le manda a descansar
    const abierta = f === ref ? x.sesiones.findLast((s) => !s.fin && s.fecha === f) : undefined
    // con más de un deporte, lo de hoy puede ser una piscina: se pide la primera sesión que no sea complementaria
    const ag = r?.otras?.length ? agenda(x, f).filter((t) => !t.complementaria && !t.espera) : [], dep = ag.find((t) => t.situacion === 'pendiente' || t.situacion === 'en-curso') ?? ag[0]
    if (dep && !toca) mete('dia', f + ':plan', `Haz ${dep.nombre}`, 'Es lo que toca hoy en tu plan.', 1, dep.situacion === 'hecha' ? [f] : [], `/sesion/${f}/${encodeURIComponent(dep.id)}`)
    else if (toca) mete('dia', f + ':plan', `Haz ${toca.nombre}`, 'Es lo que toca hoy en tu plan.', 1, hoyS.length ? [f] : [], '/entreno')
    else if (r && abierta && !hoyS.length) mete('dia', f + ':plan', `${abierta.nombre}, en curso`, 'Hoy tenías descanso. Acabarla o dejarla vale igual.', 1, [], '/entreno/' + abierta.id)
    else if (r) {
      // descansar se cumple al acabar el día sin repetir nada; mover aquí un entreno de otro día no lo rompe
      const repite = hoyS.some((s) => s.dia && ss.some((q) => q.fecha >= l && q.fecha < f && q.dia === s.dia))
      mete('dia', f + ':plan', hoyS.length && !repite ? 'Recupera un entreno de la semana' : 'Descansa', hoyS.length && !repite ? 'Has movido un día del plan. Cuenta igual.' : 'Hoy no toca entrenar. Descansar es parte del plan.', 1, repite ? [] : hoyS.length || f < ref ? [f] : [])
    }
    const ops: [string, string, string, boolean, string][] = [['sueno', 'Apunta cómo has dormido', 'Tu preparador ajusta mejor si sabe cómo descansas.', d?.sueno !== undefined, '/dia']]
    if (x.ficha?.metas?.agua) ops.push(['agua', 'Apunta el agua de hoy', 'Solo registrarla. No hace falta llegar a nada.', d?.agua !== undefined, '/dia'])
    if (dieta) ops.push(['comida', 'Apunta una comida', 'La que sea, tal como fue.', !!d && comio(d), '/dieta'])
    if (toca) ops.push(['rir', 'Anota el RIR de todas las series', 'Cuánto te quedaba en cada una.', hoyS.some((s) => s.filas.length > 0 && s.filas.every((z) => z.rir !== null)), '/entreno'])
    const [id, t, det, ya, ir] = elige(ops, x.id + f); mete('dia', `${f}:${id}`, t, det, 1, ya ? [f] : [], ir)
  }
  for (const q of sem) {
    const fin = sumar(q.l, 6); if (fin < ini || q.neutra) continue
    if (q.plan) out.push({ id: `semana:${q.l}:plan`, plazo: 'semana', titulo: 'Cumple tu semana', detalle: `${esMulti(x) ? `${q.pedidos} ${q.pedidos === 1 ? 'sesión' : 'sesiones'}, las` : `${q.pedidos === 1 ? 'Un día' : `${q.pedidos} días`}, los`} de tu plan. Entrenar más no suma.`, v: q.hechos, n: q.pedidos, f: q.pedidos > 0 && q.hechos >= q.pedidos ? q.f : null, xp: PREMIO.semana, ir: '/entreno' })
    if (q.plan) mete('semana', q.l + ':revision', 'Envía tu revisión', 'Cuéntale a tu preparador cómo ha ido.', 1, x.revisiones.some((r) => r.semana === q.l) ? [x.revisiones.find((r) => r.semana === q.l)!.enviada.slice(0, 10)] : [], '/revision')
    const ops: [string, string, string, number, string[], string][] = [['noches', 'Apunta cinco noches', 'Basta con las horas.', 5, entre('noches', q.l, fin), '/dia'], ['leccion', 'Aprende algo', 'Una lección de un minuto en Habilidades.', 1, entre('lecciones', q.l, fin), '/arena/mastery']]
    if (dieta) ops.push(['comidas', 'Apunta comidas cuatro días', 'Registrar ya es avanzar.', 4, entre('comidas', q.l, fin), '/nutricion'])
    if (q.pedidos > 1) ops.push(['rir', 'Dos sesiones con todo el RIR', 'Cuánto te quedaba en cada serie.', 2, entre('rir', q.l, fin), '/entreno'])
    const [id, t, det, n, fs, ir] = elige(ops, x.id + q.l); mete('semana', `${q.l}:${id}`, t, det, n, fs, ir)
  }
  for (let m = ini.slice(0, 7); m <= ref.slice(0, 7); m = finMes(m + '-01') < ref ? sumar(finMes(m + '-01'), 1).slice(0, 7) : '9999') {
    const a = m + '-01', b = finMes(a); if (a < ini && sumar(ini, 13) > b) continue // el mes ya se acababa cuando empezó
    const suyas = sem.filter((q) => q.l >= a && q.l <= b && !q.neutra).length, vienen = [0, 1, 2, 3, 4].map((i) => sumar(lunes(sumar(a, 6)), i * 7)).filter((l) => l > lunes(ref) && l <= b).length, n = Math.max(1, Math.min(3, suyas + vienen))
    const ops: [string, string, string, number, string[], string][] = [['semanas', n === 1 ? 'Una semana cumplida' : `${NUM[n]![0]!.toUpperCase() + NUM[n]!.slice(1)} semanas cumplidas este mes`, 'Las que quepan fuera de tus pausas.', n, sem.filter((q) => q.l >= a && q.l <= b && q.cumple).map((q) => q.f!), '/entreno'], ['lecciones', 'Tres lecciones este mes', 'Entender lo que haces también es entrenar.', 3, entre('lecciones', a, b), '/arena/mastery'], ['revisiones', `${n === 1 ? 'Una revisión enviada' : `${NUM[n]![0]!.toUpperCase() + NUM[n]!.slice(1)} revisiones enviadas`}`, 'Es la conversación con la que se ajusta tu plan.', n, entre('revisiones', a, b), '/revision']]
    { const [id, t, det, q, fs, ir] = elige(ops, x.id + m); mete('mes', `${m}:${id}`, t, det, q, fs, ir) }
    // secreto: no se enseña qué es hasta que se cumple solo, haciendo lo de siempre
    const seguidas = (k: string, n: number) => { const fs = entre(k, a, b), z = new Set(fs); return fs.filter((f) => Array.from({ length: n }, (_, i) => sumar(f, -i)).every((q) => z.has(q))).slice(0, 1) }
    const sec: [string, string, string, string[]][] = [['noches', 'Tres noches seguidas', 'Apuntaste tu descanso tres días seguidos.', seguidas('noches', 3)], ['redonda', 'Sesión redonda', 'Una sesión completa y con el RIR de todas las series.', entre('rir', a, b).filter((f) => entre('completas', a, b).includes(f)).slice(0, 1)], ['diana', 'En la diana', 'Clavaste el esfuerzo que pedía tu plan en una sesión.', entre('fino', a, b).slice(0, 1)], ['carta', 'Con tus palabras', 'Escribiste a tu preparador algo más que números en la revisión.', x.revisiones.filter((r) => r.enviada.slice(0, 10) >= a && r.enviada.slice(0, 10) <= b && r.comentario.trim().length >= 40).map((r) => r.enviada.slice(0, 10)).slice(0, 1)]]
    const [id, t, det, fs] = elige(ss.length || x.rutina ? sec : [sec[0]!, sec[3]!], x.id + 'secreto' + m); mete('secreto', `${m}:${id}`, t, det, 1, fs)
  }
  // temporada: el trimestre natural
  const trimestre = (f: string) => { const m = Math.floor((+f.slice(5, 7) - 1) / 3) * 3 + 1; return `${f.slice(0, 4)}-${String(m).padStart(2, '0')}-01` }
  for (let a = trimestre(ini); a <= ref; a = sumar(finMes(sumar(a, 62)), 1)) {
    const b = finMes(sumar(a, 62)), desde = a < ini ? ini : a, suyas = sem.filter((q) => q.l >= lunes(desde) && q.l <= b && !q.neutra), n = Math.floor((suyas.length + Math.max(0, Math.floor((Date.parse(b) - Date.parse(sumar(lunes(ref), 7))) / 6048e5) + 1)) * 0.75)
    if (n < 6) continue // con menos semanas no da para una temporada
    mete('temporada', a, `${n} semanas cumplidas este trimestre`, 'Tres de cada cuatro. Las semanas de pausa no cuentan.', n, suyas.filter((q) => q.cumple).map((q) => q.f!), '/entreno')
  }
  return out
}
