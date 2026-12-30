import { porFicha, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import type { Cerrada } from '../progreso/calculo.ts'
import { ADORNOS, ENTORNOS, type Adorno, type Entorno } from './entornos.ts'
import { colecciones, type EstadoCol } from './colecciones.ts'
import { contratos, type Contrato } from './contratos.ts'
import { expediciones, type EstadoTemp } from './expediciones.ts'
import { medallas, type Medalla } from './forja.ts'
import { jefes, type Jefe } from './jefes.ts'
import { maestria, type EstadoNodo } from './maestria.ts'
import { cerradasDe, hitosDe, semanas, XP, xpSemana, type Hitos, type Semana } from './nucleo.ts'

export interface Gana { f: string; xp: number; por: 'plan' | 'revision' | 'leccion' | 'tecnica' | 'objetivo' | 'medalla' | 'jefe' | 'contrato' }
export const POR: Record<Gana['por'], string> = { plan: 'Cumplir tu plan', revision: 'Revisiones', leccion: 'Lecciones', tecnica: 'Técnica validada', objetivo: 'Objetivos', medalla: 'Medallas de tu preparador', jefe: 'Jefes vencidos', contrato: 'Contratos' }
/** Cada 25 niveles se graba un prestigio. No se vuelve a empezar: se añade encima. */
export const CADA = 25
export const PRESTIGIOS = ['', 'Hierro templado', 'Bronce viejo', 'Plata de ley', 'Oro forjado', 'Fuego vivo']
export const prestigioDe = (nivel: number) => Math.min(PRESTIGIOS.length - 1, Math.floor(nivel / CADA))

export interface Lucible { id: string; nombre: string; ya: boolean; como: string }
/** `por` es el logro que lo da: un nivel, una medalla, un jefe, una temporada, una colección o nada si viene de serie */
interface Regla { id: string; nombre: string; por?: string; como?: string }
const TITULOS: Regla[] = [
  { id: 'obra', nombre: 'Atleta SAYAGO' }, { id: 'constancia', nombre: 'Mano firme', por: 'medalla:semanas:4', como: '4 semanas cumplidas' }, { id: 'cantera', nombre: 'Primera piedra', por: 'temporada:cantera', como: 'Temporada I' }, { id: 'coraza', nombre: 'Rompecorazas', por: 'medalla:jefes:3', como: 'Tres desafíos superados' },
  { id: 'altura', nombre: 'Gente de altura', por: 'temporada:norte', como: 'Temporada II' }, { id: 'pausa', nombre: 'Quien vuelve', por: 'coleccion:regreso', como: 'Una colección oculta' }, { id: 'criterio', nombre: 'Con criterio', por: 'medalla:saber:8', como: 'Ocho lecciones' }, { id: 'calma', nombre: 'Calma y carga', por: 'medalla:descargas:3', como: 'Tres descargas respetadas' },
  { id: 'turno', nombre: 'Primer turno', por: 'temporada:hierro', como: 'Temporada III' }, { id: 'pulso', nombre: 'Pulso de cirujano', por: 'maestria:esfuerzo-30', como: 'Control del esfuerzo, nodo 5' }, { id: 'gesto', nombre: 'Gesto limpio', por: 'medalla:tecnica:4', como: 'Cuatro gestos validados' }, { id: 'arena', nombre: 'Paciencia de arena', por: 'temporada:paciencia', como: 'Temporada IV' },
  { id: 'rumbo', nombre: 'Rumbo propio', por: 'temporada:mar', como: 'Temporada V' }, { id: 'ano', nombre: 'Un año de plan', por: 'medalla:semanas:52', como: '52 semanas cumplidas' }, { id: 'manual', nombre: 'Manual en mano', por: 'aprende:20', como: '20 lecciones de Academy' }, { id: 'academia', nombre: 'Maestro SAYAGO', por: 'aprende:120', como: '120 lecciones de Academy' }, { id: 'cumbre', nombre: 'Sin nadie a quien ganar', por: 'temporada:cumbre', como: 'Temporada VI' }, { id: 'legado', nombre: 'Legado', por: 'nivel:100', como: 'Nivel 100' },
]
const MARCOS: Regla[] = [{ id: 'liso', nombre: 'Sin marco' }, { id: 'remache', nombre: 'Remaches', por: 'nivel:5', como: 'Nivel 5' }, { id: 'eslabon', nombre: 'Eslabones', por: 'medalla:jefes:1', como: 'Primer desafío superado' }, { id: 'laurel', nombre: 'Laurel', por: 'medalla:objetivos:1', como: 'Primer objetivo conseguido' }, { id: 'ascua', nombre: 'Ascua', por: 'nivel:25', como: 'Prestigio I' }, { id: 'plata', nombre: 'Plata de ley', por: 'nivel:75', como: 'Prestigio III' }, { id: 'firma', nombre: 'Con firma', por: 'medalla:firma:1', como: 'Una medalla de tu preparador' }]
const FONDOS: Regla[] = [{ id: 'grafito', nombre: 'Grafito' }, { id: 'malla', nombre: 'Malla', por: 'nivel:3', como: 'Nivel 3' }, { id: 'veta', nombre: 'Veta de cantera', por: 'temporada:cantera', como: 'Temporada I' }, { id: 'brasa', nombre: 'Brasa', por: 'medalla:racha:2', como: 'Dos semanas seguidas' }, { id: 'nieve', nombre: 'Paso nevado', por: 'temporada:norte', como: 'Temporada II' }, { id: 'planos', nombre: 'Planos', por: 'medalla:saber:3', como: 'Tres lecciones' }, { id: 'oleaje', nombre: 'Oleaje', por: 'temporada:mar', como: 'Temporada V' }]

export interface Novedad { id: string; f: string; que: 'medalla' | 'jefe' | 'temporada' | 'entorno' | 'coleccion' | 'pieza' | 'capitulo' | 'firma' | 'prestigio' | 'maestria' | 'nivel'; nombre: string; ir: string }
export interface Arena {
  ref: string; ss: Cerrada[]; sem: Semana[]; h: Hitos; gana: Gana[]
  xp: number; nivel: number; en: number; prestigio: number; nivelEn: (f: string) => number; /** qué día se llegó a un nivel */ fechaNivel: (n: number) => string | null
  jefes: Jefe[]; jefe: Jefe | null; temporadas: EstadoTemp[]; medallas: Medalla[]; contratos: Contrato[]; maestria: EstadoNodo[]; colecciones: EstadoCol[]
  titulos: Lucible[]; marcos: Lucible[]; fondos: Lucible[]; entornos: (typeof ENTORNOS[number] & { ya: string | null })[]; adornos: (Adorno & { ya: boolean })[]
  /** semanas cumplidas seguidas, sin que las pausas la rompan */ racha: number
  novedades: Novedad[]
}

/** Todo Arena de una persona. Función pura: los mismos registros dan siempre lo mismo, en cualquier móvil y sin conexión. */
export const arena = porFicha((x: Expediente, ej: Ejercicios, ref: string): Arena => {
  const ss = cerradasDe(x, ref), sem = semanas(x, ss, ref), h = hitosDe(x, ej, ref, ss, sem), js = jefes(x, sem, ref)
  h.jefes = js.filter((j) => j.vencido).sort((a, b) => a.vencido!.localeCompare(b.vencido!)).map((j) => ({ f: j.vencido!, t: j.tipo.nombre, ir: '/arena/boss' }))
  const temporadas = expediciones(h, !ss.length && !x.rutina && !!x.dieta)
  h.temporadas = temporadas.filter((t) => t.f).sort((a, b) => a.f!.localeCompare(b.f!)).map((t) => ({ f: t.f!, t: t.t.nombre, ir: '/arena/expeditions/' + t.t.id }))
  const cs = contratos(x, h, sem, ss, ref), meds = medallas(h), cols = colecciones(h), ma = maestria(h)
  const gana: Gana[] = [...sem.flatMap((q) => xpSemana(q, ss).map((g): Gana => ({ ...g, por: 'plan' })))]
  const suma = (k: string, por: Gana['por'], xp: number) => { for (const q of h[k] ?? []) gana.push({ f: q.f, xp, por }) }
  suma('revisiones', 'revision', XP.revision); suma('lecciones', 'leccion', XP.leccion); suma('tecnica', 'tecnica', XP.tecnica); suma('objetivos', 'objetivo', XP.objetivo); suma('medallas', 'medalla', XP.medalla); suma('jefes', 'jefe', XP.jefe)
  for (const c of cs) if (c.f) gana.push({ f: c.f, xp: c.xp, por: 'contrato' })
  gana.sort((a, b) => a.f.localeCompare(b.f))
  const total = gana.reduce((a, g) => a + g.xp, 0), acum: { f: string; t: number }[] = []; { let t = 0; for (const g of gana) { t += g.xp; acum.push({ f: g.f, t }) } }
  const de = (xp: number) => 1 + Math.floor(xp / XP.nivel), nivel = de(total)
  const fechaNivel = (n: number) => n <= 1 ? x.ficha?.alta ?? ss[0]?.fecha ?? ref : acum.find((q) => q.t >= (n - 1) * XP.nivel)?.f ?? null
  const cuandoDio = (por?: string): string | null => {
    if (!por) return ''
    // saber usar la app se luce, pero no da experiencia ni cuenta como técnica
    if (por.startsWith('aprende:')) return [...new Map((x.vitrina ?? []).flatMap((v) => v.tipo === 'leccion' && v.leccion.startsWith('app:') ? [[v.leccion.split(':')[1]!, v.fecha] as const] : [])).values()].sort()[+por.slice(8) - 1] ?? null
    if (por.startsWith('nivel:')) return fechaNivel(+por.slice(6)); if (por === 'medalla:firma:1') return h.medallas?.[0]?.f ?? null
    if (por.startsWith('temporada:')) return temporadas.find((t) => t.t.id === por.slice(10))?.f ?? null; if (por.startsWith('coleccion:')) return cols.find((c) => c.c.id === por.slice(10))?.f ?? null
    if (por.startsWith('maestria:')) return ma.find((m) => m.n.id === por.slice(9))?.ya?.f ?? null
    return meds.find((m) => m.id === por)?.ya?.f ?? null
  }
  const luce = (rs: Regla[]): Lucible[] => rs.map((r) => ({ id: r.id, nombre: r.nombre, ya: cuandoDio(r.por) !== null, como: r.como ?? 'De serie' }))
  const entornos = ENTORNOS.map((e) => ({ ...e, ya: nivel >= e.nivel ? fechaNivel(e.nivel) : null })), adornos = ADORNOS.map((a) => ({ ...a, ya: cuandoDio(a.por) !== null }))
  let racha = 0; for (const q of sem) if (q.cumple) racha++; else if (!q.neutra && !q.enCurso) racha = 0
  const nov: Novedad[] = [
    ...meds.flatMap((m): Novedad[] => m.ya ? [{ id: m.id, f: m.ya.f, que: 'medalla', nombre: m.nombre, ir: '/arena/forge' }] : []), ...js.flatMap((j): Novedad[] => j.vencido ? [{ id: j.id, f: j.vencido, que: 'jefe', nombre: j.tipo.nombre, ir: '/arena/boss' }] : []),
    ...temporadas.flatMap((t): Novedad[] => [...t.capitulos.flatMap((c, i): Novedad[] => c.f && i < 4 ? [{ id: `cap:${t.t.id}:${i}`, f: c.f, que: 'capitulo', nombre: c.nombre, ir: '/arena/expeditions/' + t.t.id }] : []), ...(t.f ? [{ id: 'temporada:' + t.t.id, f: t.f, que: 'temporada', nombre: t.t.reliquia, ir: '/arena/expeditions/' + t.t.id } as Novedad] : [])]),
    ...entornos.flatMap((e): Novedad[] => e.ya && e.nivel > 1 ? [{ id: 'entorno:' + e.id, f: e.ya, que: 'entorno', nombre: e.nombre, ir: '/arena/evolution' }] : []), ...cols.flatMap((c): Novedad[] => [...c.piezas.flatMap((p, i): Novedad[] => p.ya ? [{ id: `pieza:${c.c.id}:${i}`, f: p.ya.f, que: 'pieza', nombre: p.p.nombre, ir: '/arena/collections' }] : []), ...(c.f ? [{ id: 'coleccion:' + c.c.id, f: c.f, que: 'coleccion', nombre: c.c.nombre, ir: '/arena/collections' } as Novedad] : [])]),
    ...x.reconocimientos.map((r): Novedad => r.tipo === 'medalla' ? { id: 'firma:' + r.id, f: r.fecha, que: 'firma', nombre: r.titulo, ir: '/arena/signature' } : { id: 'maestria:' + r.nodo, f: r.fecha, que: 'maestria', nombre: ma.find((m) => m.n.id === r.nodo)?.n.nombre ?? 'Técnica', ir: '/arena/mastery' }),
    ...Array.from({ length: Math.floor(nivel / CADA) }, (_, i): Novedad => ({ id: 'prestigio:' + (i + 1), f: fechaNivel((i + 1) * CADA)!, que: 'prestigio', nombre: PRESTIGIOS[Math.min(PRESTIGIOS.length - 1, i + 1)]!, ir: '/arena/legacy' })),
  ]
  return { ref, ss, sem, h, gana, xp: Math.round(total), nivel, en: Math.round(total % XP.nivel), prestigio: Math.floor(nivel / CADA), nivelEn: (f) => { let t = 0; for (const q of acum) { if (q.f > f) break; t = q.t } return de(t) }, fechaNivel, jefes: js, jefe: js.findLast((j) => j.actual) ?? null, temporadas, medallas: meds, contratos: cs, maestria: ma, colecciones: cols, titulos: luce(TITULOS), marcos: luce(MARCOS), fondos: luce(FONDOS), entornos, adornos, racha, novedades: nov.sort((a, b) => b.f.localeCompare(a.f)) }
})
export type Estilo = Extract<Expediente['vitrina'][number], { tipo: 'estilo' }>
export const idEstilo = (atletaId: string) => atletaId + ':vitrina:estilo'
export const idLeccion = (atletaId: string, leccion: string) => `${atletaId}:vitrina:lec:${leccion}`
/** Lo que lleva puesto. Si algo elegido dejara de estar conseguido (una serie corregida), se enseña lo de serie sin borrar la elección. */
export function estiloDe(x: Expediente, a: Arena) {
  const e = x.vitrina.find((v): v is Estilo => v.tipo === 'estilo'), vale = (xs: Lucible[], id?: string) => xs.find((q) => q.id === id && q.ya) ?? xs[0]!
  const ultimo = a.entornos.findLast((q) => q.ya !== null)!, piezas: Record<string, string> = {}
  for (const q of a.adornos) if (q.ya && !q.por) piezas[q.hueco] = q.id
  for (const [h, id] of Object.entries(e?.piezas ?? {})) if (a.adornos.some((q) => q.id === id && q.hueco === h && q.ya)) piezas[h] = id
  const ya = a.medallas.filter((m) => m.ya), elegidas = (e?.insignias ?? []).flatMap((id) => ya.filter((m) => m.id === id))
  return { titulo: vale(a.titulos, e?.titulo), marco: vale(a.marcos, e?.marco), fondo: vale(a.fondos, e?.fondo), entorno: (a.entornos.find((q) => q.id === e?.entorno && q.ya) ?? ultimo).id as Entorno, piezas, insignias: elegidas.length ? elegidas : lucidas(ya), expedicion: e?.expedicion }
}
/** Las tres más altas, de familias distintas */
const lucidas = (ya: Medalla[]) => { const v: Medalla[] = [], PESO = { hierro: 0, bronce: 1, plata: 2, oro: 3, fuego: 4 }; for (const m of [...ya].sort((a, b) => PESO[b.metal] - PESO[a.metal] || b.ya!.f.localeCompare(a.ya!.f))) if (v.length < 3 && !v.some((q) => q.familia.id === m.familia.id)) v.push(m); return v }
/** Lo que está más cerca, para que siempre haya algo que esperar. Nunca invita a entrenar de más: son cosas que llegan siguiendo el plan. */
export const cerca = (a: Arena) => { const v = new Map<string, Medalla>(); for (const m of a.medallas) if (!m.ya && !v.has(m.familia.id) && m.v > 0) v.set(m.familia.id, m); return [...v.values()].sort((p, q) => q.v / q.meta - p.v / p.meta) }
