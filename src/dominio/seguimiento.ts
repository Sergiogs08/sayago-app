import { cumple, esMulti } from './deporte/agenda.ts'
import { cercania, adherencia, entrenada, entre, extrasDe, mediaMovil, pesos, rutinaVigente, tipoEn, type Expediente } from './analisis.ts'
import { diasEntre, hoy as deHoy, lunes, sumar } from './fechas.ts'
import type { Dia, Diario, Foto3, Medida } from './tipos.ts'

// ——— Qué se mide ———
export interface Punto_ { id: string; nombre: string; u: 'cm' | 'mm'; como: string; /** la otra mitad del cuerpo */ par?: string }
const par = (id: string, nombre: string, como: string): Punto_[] => [{ id: id + '-d', nombre: `${nombre} derecho`, u: 'cm', como, par: id + '-i' }, { id: id + '-i', nombre: `${nombre} izquierdo`, u: 'cm', como, par: id + '-d' }]
export const PERIMETROS: Punto_[] = [
  { id: 'cuello', nombre: 'Cuello', u: 'cm', como: 'Justo por debajo de la nuez, mirando al frente y sin apretar.' },
  { id: 'hombros', nombre: 'Hombros', u: 'cm', como: 'Por la parte más ancha de los hombros, con los brazos caídos.' },
  { id: 'pecho', nombre: 'Pecho', u: 'cm', como: 'A la altura de los pezones, al terminar de soltar el aire y sin sacar pecho.' },
  ...par('brazo', 'Brazo', 'Por la parte más gruesa, entre el hombro y el codo. Siempre igual: con el brazo relajado.'),
  ...par('antebrazo', 'Antebrazo', 'Por la parte más gruesa, cerca del codo, con la mano abierta.'),
  { id: 'cintura', nombre: 'Cintura', u: 'cm', como: 'Por la parte más estrecha, entre la última costilla y la cadera. Sin meter tripa.' },
  { id: 'abdomen', nombre: 'Abdomen', u: 'cm', como: 'A la altura del ombligo, con el abdomen suelto.' },
  { id: 'cadera', nombre: 'Cadera', u: 'cm', como: 'Por la parte más ancha de los glúteos, con los pies juntos.' },
  ...par('muslo', 'Muslo', 'A media altura entre la ingle y la rodilla, con el peso repartido en los dos pies.'),
  ...par('gemelo', 'Gemelo', 'Por la parte más gruesa, de pie y con el peso repartido.'),
]
export const PLIEGUES: Punto_[] = ([['triceps', 'Tríceps', 'Detrás del brazo, a media altura, con el pliegue vertical.'], ['subescapular', 'Subescapular', 'Justo debajo de la escápula, con el pliegue en diagonal.'], ['suprailiaco', 'Suprailíaco', 'Encima de la cresta de la cadera, con el pliegue en diagonal.'], ['abdominal', 'Abdominal', 'A unos tres centímetros del ombligo, con el pliegue vertical.'], ['muslo', 'Muslo', 'Por delante, a media altura del muslo, con el pliegue vertical.']] as const).map(([id, nombre, como]) => ({ id: 'pl-' + id, nombre, como, u: 'mm' }))
export const PUNTOS = [...PERIMETROS, ...PLIEGUES], PUNTO = new Map(PUNTOS.map((p) => [p.id, p]))
export const FOTOS: [Foto3, string][] = [['frontal', 'De frente'], ['perfil', 'De perfil'], ['espalda', 'De espaldas']]
export const sumaPliegues = (v: Medida['v']) => PLIEGUES.every((p) => v[p.id] !== undefined) ? PLIEGUES.reduce((a, p) => a + v[p.id]!, 0) : null
export const cinturaCadera = (v: Medida['v']) => v.cintura && v.cadera ? v.cintura / v.cadera : null

// ——— Controles cada pocas semanas ———
export const CADA = 6
export interface Control { n: number; semana: number; prevista: string; medida: (Medida & { id: string }) | null }
export const inicioDe = (x: Expediente) => x.ficha.metas?.inicio ?? x.ficha.alta
/** Calendario de controles: el inicial, uno cada `cada` semanas y el siguiente que toca. Cada medida cuenta en el control que le queda más cerca. */
export function controles(x: Expediente, ref = deHoy()): Control[] {
  const paso = (x.ficha.metas?.cada ?? CADA) * 7; if (!paso) return []
  const ini = inicioDe(x), ult = x.medidas.at(-1)?.fecha ?? ref, hasta = Math.max(0, diasEntre(ini, ult > ref ? ult : ref)), n = Math.floor(hasta / paso) + 1, cs: Control[] = Array.from({ length: n + 1 }, (_, i) => ({ n: i, semana: (i * paso) / 7, prevista: sumar(ini, i * paso), medida: null }))
  for (const m of x.medidas) { const c = cs[Math.max(0, Math.min(n, Math.round(diasEntre(ini, m.fecha) / paso)))]!; if (!c.medida || m.fecha > c.medida.fecha) c.medida = m }
  return cs
}
/** El primer control sin hacer al que ya le toca o le falta poco; si no, el siguiente. Los que se saltaron no se reclaman. */
export function proximoControl(x: Expediente, ref = deHoy()) {
  const cs = controles(x, ref); if (!cs.length) return null
  const pasados = cs.filter((c) => c.prevista <= ref), ultimo = pasados.at(-1), c = ultimo && !ultimo.medida ? ultimo : cs.find((q) => q.prevista > ref && !q.medida)
  return c ? { ...c, faltan: diasEntre(ref, c.prevista) } : null
}
/** Valores de una medida a lo largo del tiempo */
export const serieDe = (x: Expediente, id: string) => x.medidas.filter((m) => m.v[id] !== undefined).map((m) => ({ fecha: m.fecha, v: m.v[id]! }))
export function cambioDe(x: Expediente, id: string) { const s = serieDe(x, id); return s.length ? { primera: s[0]!, ultima: s.at(-1)!, anterior: s.at(-2) ?? null, cambio: s.length > 1 ? s.at(-1)!.v - s[0]!.v : null } : null }

// ——— Diario ———
export const ESCALAS = [['calidad', 'Calidad del sueño', 'Mala', 'Muy buena'], ['energia', 'Energía', 'Nada', 'Mucha'], ['hambre', 'Hambre', 'Nada', 'Mucha'], ['estres', 'Estrés', 'Nada', 'Mucho'], ['digestion', 'Digestión', 'Mala', 'Muy buena']] as const
/** Lo que se le pide cada día según lo que le lleva su preparador */
export const APARTADOS: (keyof Diario)[] = ['peso', 'agua', 'pasos', 'sueno', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta']
export const anotado = (d: Dia | undefined) => d ? APARTADOS.filter((k) => d[k] !== undefined).length : 0
/** Objetivos diarios cumplidos. Solo cuentan los que tienen meta y dato. */
export function cumplidos(x: Expediente, d: Dia | undefined) {
  const m = x.ficha.metas, qs = ([['agua', m?.agua], ['sueno', m?.sueno], ['pasos', x.ficha.pasos]] as const).filter(([, q]) => !!q).map(([k, q]) => ({ k, meta: q!, v: d?.[k] }))
  return { hechos: qs.filter((q) => q.v !== undefined && q.v >= q.meta).length, total: qs.length, con: qs.filter((q) => q.v !== undefined).length }
}
/** Días seguidos con algo anotado, contando hoy si ya lo hay */
export function racha(x: Expediente, ref = deHoy()) {
  const con = new Set(x.dias.filter((d) => anotado(d) > 0 || Object.values(d.comidas).some(Boolean) || extrasDe(d).length > 0).map((d) => d.fecha))
  let n = 0; for (let f = con.has(ref) ? ref : sumar(ref, -1); con.has(f); f = sumar(f, -1)) n++
  return n
}
const media = (xs: (number | undefined)[]) => { const v = xs.filter((x): x is number => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
/** ¿Siguió la dieta? Lo que dijo; si no lo dijo, lo que marcó comida a comida. */
export function dietaDia(x: Expediente, d: Dia): 'si' | 'parcial' | 'no' | null {
  if (d.dieta) return d.dieta
  const c = cercania(x, d); if (c !== null) return c === 1 ? 'si' : c ? 'parcial' : 'no'
  const t = Object.keys(d.comidas).length ? tipoEn(x, d.fecha) : null; if (!t?.comidas.length) return null
  const k = Object.values(d.comidas).filter(Boolean).length / t.comidas.length; return k >= 0.99 ? 'si' : k >= 0.5 ? 'parcial' : 'no'
}
/** Lo que se ha entrenado entre dos fechas, en tres cuentas que no son la misma: sesiones cerradas, días con entreno y series. Las series se miden contra lo que pedía cada sesión registrada: una sesión adaptada no sale perdiendo, y las que faltan ya se ven en las sesiones. */
export function ejecucion(x: Pick<Expediente, 'sesiones' | 'dias'> & Partial<Pick<Expediente, 'actividades'>>, desde: string, hasta: string) {
  const ss = x.sesiones.filter((s) => entrenada(s) && s.fecha >= desde && s.fecha <= hasta), otras = (x.actividades ?? []).filter((a) => a.fin !== null && !a.no && a.fecha >= desde && a.fecha <= hasta), dias = new Set([...ss, ...otras].map((s) => s.fecha)), sueltos = x.dias.filter((d) => d.entreno && d.fecha >= desde && d.fecha <= hasta && !dias.has(d.fecha)).length, con = ss.filter((s) => s.previstas > 0)
  const hechas = con.reduce((a, s) => a + Math.min(s.previstas, Object.values(s.series).filter((q) => !q.borrada).length), 0), previstas = con.reduce((a, s) => a + s.previstas, 0)
  return { sesiones: ss.length + otras.length + sueltos, dias: dias.size + sueltos, series: previstas ? { hechas, previstas } : null }
}
/** ¿Quedó a medias? Cerrarla así es válido; lo que no vale es llamarla completa. */
export const parcial = (s: { previstas: number; series: Record<string, { borrada?: boolean }> }) => { const n = Object.values(s.series).filter((q) => !q.borrada).length; return n < s.previstas ? { hechas: n, previstas: s.previstas } : null }

// ——— Datos raros ———
/** Horas de sueño que piden una segunda mirada: casi seguro un dedo de más, pero puede ser verdad */
export const suenoRaro = (h: number, otros: number[] = []) => { if (h < 3 || h > 12) return true; if (otros.length < 5) return false; const v = [...otros].sort((a, b) => a - b), m = v[Math.floor(v.length / 2)]!; return Math.abs(h - m) > 4 }
/** Un peso que no cuadra con los últimos: devuelve el de referencia para preguntar antes de guardarlo, o null si es normal. De un día a otro cabe un 5 %; tras semanas sin pesarse, más. */
export function pesoDudoso(dias: Dia[], fecha: string, v: number): number | null {
  const ps = pesos(dias.filter((d) => d.fecha < fecha)).slice(-5), u = ps.at(-1); if (!u) return null
  const n = diasEntre(u.fecha, fecha); if (n > 180) return null
  const m = [...ps].sort((a, b) => a.v - b.v)[Math.floor(ps.length / 2)]!.v; return Math.abs(v - m) > m * (0.05 + Math.max(0, n - 7) * 0.0015) ? m : null
}
const CONFIRMA = 'dato-sueno'
/** «Sí, dormí eso»: se guarda aparte y el dato no se toca. Si luego lo cambia, hay que volver a confirmarlo. */
export const confirmacion = (atletaId: string, fecha: string, at = new Date().toISOString()) => ({ id: `${atletaId}:${CONFIRMA}:${fecha}`, datos: { tareaId: CONFIRMA, periodo: fecha, hecha: true, at } })
export const confirmado = (x: Pick<Expediente, 'cumplidas'>, d: Dia) => { const c = x.cumplidas?.get(`${CONFIRMA}:${d.fecha}`); return !!c?.hecha && Date.parse(c.at) >= (d.m?.sueno ?? 0) }
/** Las noches raras sin confirmar de un periodo */
export function porConfirmar(x: Pick<Expediente, 'cumplidas' | 'dias'>, desde: string, hasta: string): Dia[] {
  const ds = entre(x.dias, desde, hasta).filter((d) => d.sueno !== undefined); return ds.filter((d) => suenoRaro(d.sueno!, ds.filter((q) => q !== d).map((q) => q.sueno!)) && !confirmado(x, d))
}
export const entreno = (x: Expediente, f: string) => x.sesiones.some((s) => entrenada(s) && s.fecha === f) || !!x.actividades?.some((a) => a.fin !== null && !a.no && a.fecha === f) || !!x.dias.find((d) => d.fecha === f)?.entreno

/** Resumen de una semana: lo que antes se copiaba a mano en el check-in */
export function semana(x: Expediente, l: string) {
  const fin = sumar(l, 6), ds = entre(x.dias, l, fin), antes = entre(x.dias, sumar(l, -7), sumar(l, -1)), peso = media(ds.map((d) => d.peso)), pesoAntes = media(antes.map((d) => d.peso)), dietas = ds.map((d) => dietaDia(x, d)).filter((q) => q !== null)
  const metas = ds.map((d) => cumplidos(x, d)), con = metas.reduce((a, q) => a + q.con, 0), hecho = ejecucion(x, l, fin)
  return {
    lunes: l, peso, pesajes: ds.filter((d) => d.peso !== undefined).length, variacion: peso !== null && pesoAntes !== null ? peso - pesoAntes : null,
    entrenos: hecho.sesiones, /** en cuántos días distintos */ activos: hecho.dias, /** de las sesiones registradas */ ejecutadas: hecho.series, previstos: (esMulti(x) ? cumple(x, l, fin).previstas : rutinaVigente(x, fin)?.dias.filter((d) => d.dia).length) || null,
    dieta: dietas.length ? { bien: dietas.filter((q) => q === 'si').length, parcial: dietas.filter((q) => q === 'parcial').length, total: dietas.length } : null,
    agua: media(ds.map((d) => d.agua)), sueno: media(ds.map((d) => d.sueno)), calidad: media(ds.map((d) => d.calidad)), pasos: media(ds.map((d) => d.pasos)), cardio: ds.some((d) => d.cardio !== undefined) ? ds.reduce((a, d) => a + (d.cardio ?? 0), 0) : null,
    energia: media(ds.map((d) => d.energia)), hambre: media(ds.map((d) => d.hambre)), estres: media(ds.map((d) => d.estres)), digestion: media(ds.map((d) => d.digestion)), molestias: ds.filter((d) => d.molestia).length,
    objetivos: con ? Math.round((metas.reduce((a, q) => a + q.hechos, 0) / con) * 100) : null, dias: ds.filter((d) => anotado(d) > 0).length,
  }
}
export type Semana = ReturnType<typeof semana>
/** Cuadro general del seguimiento completo */
export function cuadro(x: Expediente, ref = deHoy()) {
  const ini = inicioDe(x), ds = entre(x.dias, ini, ref), ps = pesos(ds), mm = mediaMovil(ps), total = diasEntre(ini, ref) + 1, d28 = entre(x.dias, sumar(ref, -27), ref), dietas = d28.map((d) => dietaDia(x, d)).filter((q) => q !== null), metas = d28.map((d) => cumplidos(x, d)), con = metas.reduce((a, q) => a + q.con, 0)
  return { semana: Math.floor((total - 1) / 7) + 1, peso: mm.at(-1)?.v ?? null, cambio: mm.length > 6 ? mm.at(-1)!.v - ps.slice(0, 7).reduce((a, p) => a + p.v, 0) / Math.min(7, ps.length) : null, pesado: total > 0 ? Math.round((ps.length / total) * 100) : 0,
    dieta: dietas.length ? Math.round((dietas.reduce((a, q) => a + (q === 'si' ? 1 : q === 'parcial' ? 0.5 : 0), 0) / dietas.length) * 100) : null, entrenos: adherencia(x, ref)?.pct ?? null,
    agua: media(d28.map((d) => d.agua)), sueno: media(d28.map((d) => d.sueno)), pasos: media(d28.map((d) => d.pasos)), objetivos: con ? Math.round((metas.reduce((a, q) => a + q.hechos, 0) / con) * 100) : null }
}
/** Todas las semanas con algún dato, de la más reciente a la más antigua */
export function semanas(x: Expediente, ref = deHoy(), n = 26) {
  const ini = [x.dias[0]?.fecha, x.sesiones[0]?.fecha].filter((q): q is string => !!q).sort()[0]; if (!ini) return []
  const r: Semana[] = []; for (let l = lunes(ref); l >= lunes(ini) && r.length < n; l = sumar(l, -7)) r.push(semana(x, l))
  return r.filter((s) => s.dias || s.entrenos)
}
/** De 0–10 en el diario a 1–5 en la revisión */
export const aCinco = (v: number | null) => v === null ? undefined : Math.max(1, Math.min(5, Math.round(v / 2.5) + 1))
