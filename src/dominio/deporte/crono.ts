import type { Intervalo } from './tramos.ts'
import { red } from './tiempo.ts'

/** Cronómetro por intervalos. No cuenta segundos: guarda a qué hora empezó cada cosa. Por eso da igual que se apague la pantalla, se cambie de app o se cierre: al volver, el tiempo se rehace. */
export interface Vuelta { k: string; n: number; tipo: Intervalo['tipo']; fase: Intervalo['fase']; metros?: number; segundos: number; /** lo que pedía */ de?: number }
export interface Crono { /** a qué registro pertenece */ id: string; xs: Intervalo[]; i: number; /** cuándo empezó este intervalo, en ms */ desde: number; /** cuándo se paró; null, en marcha */ parado: number | null; vueltas: Vuelta[]; inicio: number; fin: number | null; /** sin pauta: cada vuelta se marca a mano */ libre?: boolean }
export const LIBRE: Intervalo = { k: 'libre', tipo: 'trabajo', fase: 'principal', que: 'En marcha', n: 1, de: 1, vuelta: 1, vueltas: 1 }
export const nuevo = (id: string, xs: Intervalo[], ahora: number): Crono => ({ id, xs: xs.length ? xs : [LIBRE], i: 0, desde: ahora, parado: null, vueltas: [], inicio: ahora, fin: null, ...(!xs.length && { libre: true }) })
/** Segundos del intervalo en curso */
export const lleva = (c: Crono, ahora: number) => Math.max(0, ((c.parado ?? c.fin ?? ahora) - c.desde) / 1000)
/** Con solo tiempo, pasa solo. Con distancia, lo marca quien corre: el móvil no sabe cuándo ha llegado. */
export const solo = (i: Intervalo | undefined) => !!i && !i.metros && !!i.segundos
const cierra = (c: Crono, hasta: number): Crono => {
  const q = c.xs[c.i]!, v: Vuelta = { k: q.k, n: c.vueltas.length + 1, tipo: q.tipo, fase: q.fase, segundos: red((hasta - c.desde) / 1000), ...(q.metros && { metros: q.metros }), ...(q.segundos && { de: q.segundos }) }, sigue = c.libre || c.i + 1 < c.xs.length
  return { ...c, vueltas: [...c.vueltas, v], i: c.libre ? c.i : sigue ? c.i + 1 : c.i, desde: hasta, fin: sigue ? null : hasta }
}
/** Pone al día lo que pasa solo. Si estuvo cerrada diez minutos, recorre todos los intervalos que cupieron, cada uno con su hora. */
export function alDia(c: Crono, ahora: number): Crono {
  let q = c; for (let n = 0; n < 2000 && !q.parado && q.fin === null && solo(q.xs[q.i]) && !q.libre; n++) { const hasta = q.desde + q.xs[q.i]!.segundos! * 1000; if (hasta > ahora) break; q = cierra(q, hasta) } return q
}
export const marca = (c: Crono, ahora: number): Crono => { const q = alDia(c, ahora); return q.fin !== null || q.parado ? q : cierra(q, ahora) }
export const para = (c: Crono, ahora: number): Crono => { const q = alDia(c, ahora); return q.fin !== null || q.parado ? q : { ...q, parado: ahora } }
/** Al seguir, la pausa no cuenta: el comienzo se corre lo que se estuvo parado */
export const sigue = (c: Crono, ahora: number): Crono => c.parado === null ? c : { ...c, desde: c.desde + (ahora - c.parado), parado: null }
/** Quita la última vuelta y vuelve a su intervalo, con el tiempo que llevaba más el que ha pasado desde entonces */
export function deshaz(c: Crono): Crono { const v = c.vueltas.at(-1); if (!v) return c; const i = c.libre ? c.i : c.xs.findIndex((q) => q.k === v.k); return { ...c, vueltas: c.vueltas.slice(0, -1), i: Math.max(0, i), desde: c.desde - v.segundos * 1000, fin: null, parado: c.parado } }
export const acaba = (c: Crono, ahora: number): Crono => { const q = alDia(c, ahora); return q.fin !== null ? q : lleva(q, ahora) >= 1 ? { ...cierra(q, q.parado ?? ahora), fin: q.parado ?? ahora } : { ...q, fin: q.parado ?? ahora } }
/** En cuánto acaba lo que se cuenta hacia atrás; null si no se sabe */
export const queda = (c: Crono, ahora: number): number | null => { const q = c.xs[c.i]; return q?.segundos && c.fin === null ? Math.max(0, q.segundos - lleva(c, ahora)) : null }
/** Avisos entre dos lecturas del reloj: los tres últimos segundos, el cambio y el final */
export function avisos(antes: Crono, a: number, c: Crono, ahora: number): ('cuenta' | 'cambio' | 'fin')[] {
  if (c.fin !== null && antes.fin === null) return ['fin']; if (c.i !== antes.i || c.vueltas.length !== antes.vueltas.length) return ['cambio']
  const x = queda(antes, a), y = queda(c, ahora); return x !== null && y !== null && y > 0 && [3, 2, 1].some((s) => x > s && y <= s) ? ['cuenta'] : []
}
/** Lo que hay que guardar como parciales: el trabajo principal, con lo que se descansó después. El calentamiento no entra: estropearía las medias y las referencias */
export const parcialesDe = (c: Crono) => c.vueltas.flatMap((v, i) => v.tipo !== 'trabajo' || v.fase !== 'principal' ? [] : [{ k: v.k, orden: i, segundos: v.segundos, ...(v.metros && { metros: v.metros }), ...(c.vueltas[i + 1]?.tipo === 'pausa' && { pausa: c.vueltas[i + 1]!.segundos }) }])
export const total = (c: Crono, ahora: number) => ((c.fin ?? c.parado ?? ahora) - c.inicio) / 1000
