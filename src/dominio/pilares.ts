import { adherencia, adherenciaDieta, porFicha, ritmoPeso, rutinaVigente, signo, type Ejercicios, type Expediente } from './analisis.ts'
import { balance } from './balance.ts'
import { semanaBloque } from './bloque.ts'
import { corta, diasEntre, iso, lunes, num, sumar } from './fechas.ts'
import { diasPausa, enPausa, MOTIVOS } from './pausas.ts'
import { ritmos } from './perfil.ts'
import { ejecucion, porConfirmar, serieDe } from './seguimiento.ts'

// ——— Qué fue cada semana ———
/** Un cero, un hueco, unas vacaciones y una semana sin acabar no son lo mismo: aquí se decide qué es cada una, y las gráficas lo dicen. */
export type Marca = 'curso' | 'pausa' | 'descarga' | 'vacia' | 'antes'
export interface Semana_ { lunes: string; /** nada: una semana normal y acabada */ marca?: Marca; /** cómo se lee */ dice: string; /** estrenó rutina o dieta */ plan?: boolean; /** días que han pasado de ella */ van: number }
const DICE: Record<Marca, string> = { curso: 'en curso', pausa: 'en pausa', descarga: 'semana de descarga', vacia: 'sin registros', antes: 'antes de empezar' }
export function semanaDe(x: Expediente, l: string, ref: string): Semana_ {
  const fin = sumar(l, 6), van = Math.max(0, Math.min(7, diasEntre(l, ref) + 1)), r = rutinaVigente(x, fin), b = r && semanaBloque(r, l), plan = x.planes.some((p) => { if (!p.aprobado || (p.estado !== 'activo' && p.estado !== 'anterior')) return false; const f = lunes(iso(new Date(p.aprobado))); return f === l && x.planes.some((q) => q.tipo === p.tipo && q.aprobado && q.aprobado < p.aprobado!) })
  const parada = diasPausa(x, l, fin) >= 4 ? x.pausas.find((p) => p.desde <= fin && p.hasta >= l) : undefined
  const marca: Marca | undefined = fin < x.ficha.alta ? 'antes' : parada ? 'pausa' : ref >= l && ref <= fin ? 'curso' : b?.descarga && !b.antes && !b.despues ? 'descarga' : !x.sesiones.some((s) => s.fecha >= l && s.fecha <= fin) && !x.dias.some((d) => d.fecha >= l && d.fecha <= fin) ? 'vacia' : undefined
  return { lunes: l, van, ...(marca && { marca }), ...(plan && { plan }), dice: [marca === 'pausa' ? MOTIVOS[parada!.motivo].estado.toLowerCase() : marca ? DICE[marca] : '', plan ? 'plan nuevo' : ''].filter(Boolean).join(', ') }
}
/** Las `n` semanas hasta la que empieza en `hasta`, con lo que pasó en cada una. Un total de una semana sin registros no es un cero: no se sabe. */
export function semanas(x: Expediente, hasta: string, n: number, ref: string) {
  return Array.from({ length: n }, (_, i) => sumar(hasta, -7 * (n - 1 - i))).map((l) => { const s = semanaDe(x, l, ref), b = balance(x, l), nada = s.marca === 'vacia' || s.marca === 'antes' || (s.marca === 'pausa' && !b.entrenos); return { ...b, ...s, ...(nada && { entrenos: null, series: null }) } })
}
export type Semanas = ReturnType<typeof semanas>

// ——— Los cuatro pilares ———
export type Tono = 'bien' | 'igual' | 'mira' | 'sin'
export interface Pilar {
  id: 'cuerpo' | 'rendimiento' | 'adherencia' | 'recuperacion'; nombre: string; tono: Tono
  /** la conclusión, en una frase que se entiende sin saber de esto */ dice: string
  /** la cifra que resume el pilar: la misma que sale escrita en la frase o en el detalle */ cifra?: { v: string; u: string }
  /** con qué cifras */ detalle: string
  /** de dónde sale y qué puede engañar */ base: string
}
const nPor = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const med = (xs: (number | undefined)[]) => { const v = xs.filter((q): q is number => q !== undefined); return v.length ? { v: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null }

/** Cuántos ejercicios suben, se mantienen o bajan. Medio punto al mes arriba o abajo es ruido. */
export function balanza(x: Expediente, ej: Ejercicios, ref: string) {
  const rs = ritmos(x, ej, ref).sort((a, b) => b.pct - a.pct)
  return { todos: rs, suben: rs.filter((r) => r.pct > 0.5), igual: rs.filter((r) => Math.abs(r.pct) <= 0.5), bajan: rs.filter((r) => r.pct < -0.5) }
}
function cuerpo(x: Expediente, ref: string): Pilar {
  const r = ritmoPeso(x, ref), [a, b] = x.ficha.ritmo, c = serieDe(x, 'cintura'), dc = c.length > 1 ? c.at(-1)!.v - c[0]!.v : null, cin = dc !== null ? `Cintura ${Math.abs(dc) < 0.5 ? 'igual que' : `${signo(dc)} cm desde`} el ${corta(c[0]!.fecha)}.` : '', y = { id: 'cuerpo' as const, nombre: 'Evolución física' }
  if (!r) return { ...y, tono: 'sin', dice: cin ? 'Aún no se puede leer tu peso' : 'Faltan datos para verla', detalle: `${cin} Hacen falta tres pesadas esta semana y otras tres de hace dos.`.trim(), base: 'Se compara la media de siete días con la de hace dos semanas. Un peso suelto no dice nada.' }
  const m = 0.1, p = r.pct, baja = p < -0.05, quieto = Math.abs(p) <= 0.05 || (Math.abs(p) < 0.12 && a <= 0 && b >= 0), en = p >= a - m && p <= b + m, va = quieto ? 'Tu peso se mantiene' : baja ? 'Tu peso baja' : 'Tu peso sube'
  const dice = en ? `${va}, como busca tu plan` : a > 0 || b < 0 ? (p > 0) === (a > 0) && !quieto ? `${va} ${Math.abs(p) > Math.max(Math.abs(a), Math.abs(b)) ? 'más deprisa' : 'más despacio'} de lo previsto` : `${va} y tu plan busca ${a > 0 ? 'que suba' : 'que baje'}` : `${va} y tu plan busca mantenerlo`
  return { ...y, cifra: { v: num(r.ahora), u: 'kg' }, tono: en ? 'bien' : 'mira', dice, detalle: `${num(r.ahora)} kg de media esta semana, ${signo(p)} % por semana. ${cin}`.trim(), base: `Tu plan busca entre ${signo(a)} y ${signo(b)} % por semana. El agua, la sal y la comida mueven el peso de un día para otro: por eso cuenta la media.` }
}
function rendimiento(x: Expediente, ej: Ejercicios, ref: string): Pilar {
  const q = balanza(x, ej, ref), n = q.todos.length, y = { id: 'rendimiento' as const, nombre: 'Rendimiento' }, l = lunes(ref), raras = [0, 1, 2].map((k) => semanaDe(x, sumar(l, -7 * k), ref)).find((s) => s.marca === 'descarga' || s.marca === 'pausa')
  if (n < 2) { const hay = new Set(x.sesiones.flatMap((s) => Object.values(s.series).map((z) => z.ejercicioId))).size; return { ...y, tono: 'sin', dice: hay ? 'Aún es pronto para ver una tendencia' : 'Empieza con tu primer entreno', detalle: 'Hacen falta seis sesiones del mismo ejercicio repartidas en un mes.', base: 'Con menos sesiones, un buen día parece una mejora y uno malo, una caída.' } }
  const adelgaza = x.ficha.ritmo[1] <= 0, sube = q.suben.length > n / 2, cae = q.bajan.length > n / 2, dice = sube ? `Mejoras en ${q.suben.length} de ${n} ejercicios` : cae ? `Bajas en ${q.bajan.length} de ${n} ejercicios` : adelgaza ? 'Mantienes tus marcas' : 'Tus marcas están estables', mejor = q.todos[0]!, peor = q.todos.at(-1)!
  return { ...y, cifra: { v: String(sube || !cae ? q.suben.length : q.bajan.length), u: `de ${n} ${sube || !cae ? 'suben' : 'bajan'}` }, tono: sube ? 'bien' : cae ? 'mira' : adelgaza ? 'bien' : 'igual', dice, detalle: `${cae ? `El que más baja: ${peor.nombre.toLowerCase()}, ${signo(peor.pct)} % al mes en 16 semanas.${adelgaza ? ' Adelgazando es habitual perder algo.' : ''}` : mejor.pct > 0.5 ? `El que más sube: ${mejor.nombre.toLowerCase()}, ${signo(mejor.pct)} % al mes, visto en 16 semanas.` : `${nPor(q.igual.length, 'ejercicio se mantiene', 'ejercicios se mantienen')}.`}${raras && !sube ? ` Hay una semana ${raras.marca === 'descarga' ? 'de descarga' : 'parada'} por medio: es normal levantar menos.` : ''}`, base: 'Sale de tu mejor serie de cada sesión en las últimas 16 semanas, contando peso, repeticiones y RIR. Solo entran ejercicios con seis sesiones o más.' }
}
function constancia(x: Expediente, ref: string): Pilar {
  const y = { id: 'adherencia' as const, nombre: 'Adherencia' }, e = (x.ficha.servicio ?? 'completo') !== 'dieta' ? adherencia(x, ref) : null, di = (x.ficha.servicio ?? 'completo') !== 'entreno' ? adherenciaDieta(x, ref) : null, p = diasPausa(x, sumar(ref, -28), sumar(ref, -1)), pausa = p ? ` Sin contar ${nPor(p, 'día', 'días')} de pausa.` : ''
  if (!e?.previstas && !di) return { ...y, tono: 'sin', dice: enPausa(x, ref) ? 'En pausa: no cuenta nada' : 'Todavía no hay nada que comparar', detalle: enPausa(x, ref) ? 'Al volver sigue donde la dejaste.' : 'Aparece con una semana de rutina o tres días de dieta marcados.', base: 'Compara lo que hiciste con lo que tenías previsto.' }
  const pe = e?.previstas ? e.pct : null, k = Math.min(pe ?? 100, di?.pct ?? 100), hecho = e?.previstas ? ejecucion(x, [sumar(ref, -28), x.ficha.alta].sort().at(-1)!, sumar(ref, -1)) : null, sr = hecho?.series, llena = !sr || sr.hechas >= sr.previstas * 0.9
  const dice = e?.previstas ? `${e.hechas >= e.previstas ? llena ? 'Has hecho todos tus entrenos' : 'Has ido a todos tus entrenos' : `Has hecho ${e.hechas} de ${e.previstas} entrenos`}` : `Sigues tu dieta al ${di!.pct} %`
  return { ...y, cifra: e?.previstas ? { v: String(e.hechas), u: `de ${e.previstas} entrenos` } : { v: String(di!.pct), u: '%' }, tono: k >= 85 ? sr && sr.hechas < sr.previstas * 0.7 ? 'igual' : 'bien' : k >= 65 ? 'igual' : 'mira', dice, detalle: `${e?.previstas ? `En las últimas cuatro semanas.${sr ? ` En esas sesiones, ${num(sr.hechas, 0)} de ${num(sr.previstas, 0)} series.` : ''}` : 'En dos semanas.'}${e?.previstas && di ? ` Dieta al ${di.pct} % los ${di.dias} días que marcaste.` : ''}${pausa}`, base: `Hoy no cuenta hasta que acabe el día. ${e?.previstas ? 'Entrenos y series van aparte: ir y dejar series sin hacer no es lo mismo que completar la sesión. Las que tu preparador adapta cuentan con lo que pedían ese día. ' : ''}${di ? 'De la dieta solo cuentan los días que apuntas: los demás no se dan por malos, no se saben.' : 'Las pausas no cuentan como faltas.'}` }
}
type Lectura = { dice: string; tono: Tono; detalle: string; horas: number | null; noches: number }
/** Qué se lee del descanso, dejando fuera las noches que se digan */
function lee(x: Expediente, ref: string, fuera: ReadonlySet<string>): Lectura | null {
  const ds = (a: number, b: number) => x.dias.filter((d) => d.fecha > sumar(ref, -a) && d.fecha <= sumar(ref, -b)), a = ds(14, 0), b = ds(42, 14), sue = (q: typeof a) => med(q.map((d) => fuera.has(d.fecha) ? undefined : d.sueno)), s = sue(a), s0 = sue(b), e = med(a.map((d) => d.energia)), e0 = med(b.map((d) => d.energia)), es = med(a.map((d) => d.estres)), mol = a.filter((d) => d.molestia).length, meta = x.ficha.metas?.sueno, ok = (q: ReturnType<typeof med>) => !!q && q.n >= 4
  if (!ok(s) && !ok(e)) return null
  const corto = ok(s) && meta !== undefined && s!.v < meta - 0.5, menos = ok(s) && ok(s0) && s!.v < s0!.v - 0.5, floja = ok(e) && (e!.v < 5 || (ok(e0) && e!.v < e0!.v - 1)), mejor = (ok(s) && ok(s0) && s!.v > s0!.v + 0.5) || (ok(e) && ok(e0) && e!.v > e0!.v + 1)
  const dice = corto ? `Duermes ${num(meta! - s!.v)} h menos de lo que buscas` : menos ? 'Duermes menos que antes' : floja ? 'Tienes menos energía de lo habitual' : mejor ? 'Descansas mejor que antes' : 'Descansas como siempre'
  return { dice, tono: corto || menos || floja ? 'mira' : 'bien', horas: s?.v ?? null, noches: s?.n ?? 0, detalle: `${[ok(s) && `${num(s!.v)} h de sueño en ${nPor(s!.n, 'noche', 'noches')}`, ok(e) && `energía ${num(e!.v)} de 10`, ok(es) && `estrés ${num(es!.v)} de 10`].filter(Boolean).join(', ')}.${mol ? ` Molestias ${nPor(mol, 'día', 'días')} de 14.` : ''}`.replace(/^./, (c) => c.toUpperCase()) }
}
const nada: ReadonlySet<string> = new Set()
function recuperacion(x: Expediente, ref: string, amplio: boolean): Pilar {
  const y = { id: 'recuperacion' as const, nombre: 'Recuperación' }, rv = x.revisiones.at(-1), rev = rv && diasEntre(rv.semana, ref) <= 21 ? rv : null, raras = porConfirmar(x, sumar(ref, -41), ref), sin = new Set(raras.map((d) => d.fecha)), con = lee(x, ref, nada), limpia = raras.length ? lee(x, ref, sin) : con
  const base = 'Media de los días que has anotado en dos semanas, frente a las cuatro anteriores. Son sensaciones: orientan, no diagnostican. Una noche muy fuera de lo normal no cambia la conclusión hasta que la confirmas.'
  if (!con) return rev ? { ...y, tono: rev.sueno <= 2 || rev.energia <= 2 ? 'mira' : rev.sueno >= 4 && rev.energia >= 4 ? 'bien' : 'igual', dice: rev.sueno <= 2 || rev.energia <= 2 ? 'En tu última revisión ibas justo' : 'En tu última revisión ibas bien', detalle: `Sueño ${rev.sueno} de 5 y energía ${rev.energia} de 5, en la semana del ${corta(rev.semana)}.${amplio ? ' Anota tu día para verlo al detalle.' : ''}`, base: 'Sale de tu revisión semanal: es una foto de esa semana, no una tendencia.' }
    : { ...y, tono: 'sin', dice: 'Faltan datos para verla', detalle: amplio ? 'Anota cuatro días de sueño o de energía en «Mi día».' : 'Sale de tu sueño y tu energía. Primero hay que activarlo.', base }
  const cifra = (q: Lectura) => q.horas === null ? {} : { cifra: { v: num(q.horas), u: 'h de sueño' } }
  if (!raras.length) return { ...y, ...cifra(con), tono: con.tono, dice: con.dice, detalle: con.detalle, base }
  const u = raras.at(-1)!, cual = raras.length === 1 ? `Anotaste ${num(u.sueno!)} h el ${corta(u.fecha)}` : `Hay ${raras.length} noches fuera de lo normal`
  // si la conclusión depende de un dato sin confirmar, no hay conclusión
  if (limpia?.dice !== con.dice) return { ...y, tono: 'igual', dice: 'No está claro cómo descansas', detalle: `${cual}. Con ${raras.length === 1 ? 'ese dato' : 'ellas'}, ${con.horas === null ? 'sin media' : `${num(con.horas)} h de media en ${nPor(con.noches, 'noche', 'noches')}`}; sin ${raras.length === 1 ? 'él' : 'ellas'}, ${limpia?.horas == null ? 'no hay noches suficientes' : `${num(limpia.horas)} h en ${limpia.noches}`}. Confírmalo o corrígelo.`, base }
  return { ...y, ...cifra(limpia), tono: limpia.tono, dice: limpia.dice, detalle: `${limpia.detalle} ${cual}, sin confirmar: no cuenta en la media.`, base }
}
const calcula = (amplio: boolean) => porFicha((x: Expediente, ej: Ejercicios, ref: string): Pilar[] => { const sv = x.ficha.servicio ?? 'completo'; return [cuerpo(x, ref), ...(sv === 'dieta' ? [] : [rendimiento(x, ej, ref)]), constancia(x, ref), recuperacion(x, ref, amplio)] }), CON = calcula(true), SIN = calcula(false)
/** Cómo va, en cuatro frases. Ninguna compara una semana a medias con una entera. */
export const pilares = (x: Expediente, ej: Ejercicios, ref: string, amplio = true) => (amplio ? CON : SIN)(x, ej, ref)
