import type { Alimento, Atleta, Comida, DiaRutina, Dieta, Ejercicio, ItemRutina, PautaSemana, Plan, Rutina, TipoDia } from '../tipos.ts'
import type { Expediente } from '../analisis.ts'
import { conSemanas } from '../bloque.ts'
import { DIAS } from '../fechas.ts'
import { alimentosParecidos, leerLinea } from '../importarDieta.ts'
import { parecidos } from '../importarRutina.ts'
import { leeDuracion, leePausa, leeRpe, leeSeries, leeTramos, llano, ponPausas } from './lee.ts'
import type { IdModalidad } from './modalidades.ts'
import { leeValor, TIPOS_PRUEBA } from './pruebas.ts'
import { usa } from './referencias.ts'
import { despliega } from './tramos.ts'
import type { Convocatoria, Deporte, Escalon, PautaSesion, Prueba, Referencia, SesionDeporte, TipoPrueba, Tramo, Unidad, Variante } from './tipos.ts'

/** Contrato de planificación, versión 1. Lo que no encaja se conserva y se enseña: nada se descarta en silencio. */
export interface Duda { /** «Sábado, semana 3» */ donde: string; que: string; /** lo que ponía */ original?: string; /** si no se resuelve, no se puede crear */ frena?: boolean }
export interface Casa { nombre: string; claves: string[]; /** ítems del borrador que lo usan */ items: string[]; id: string; seguro: boolean; parecidos: string[] }
export interface Importacion {
  huella: string; titulo: string; rutina: Rutina; dieta: Dieta | null; convocatorias: { id: string; datos: Convocatoria }[]; referencias: { id: string; datos: Referencia }[]; deporte: Partial<Deporte>; metas: Atleta['metas']
  ejercicios: Casa[]; alimentos: Casa[]; dudas: Duda[]; /** campos del archivo que no tienen sitio propio */ aparte: { ruta: string; texto: string }[]
  cuenta: { semanas: number; ejercicios: number; pautas: number; cardio: number; pruebas: number; tomas: number; variantes: number; sesiones: number; complementarias: number }
}
export class NoVale extends Error {}
type O = Record<string, unknown>
const esO = (x: unknown): x is O => typeof x === 'object' && x !== null && !Array.isArray(x)
/** Cualquier valor, legible */
export function enTexto(x: unknown): string { return x === null || x === undefined ? '' : typeof x === 'object' ? Array.isArray(x) ? x.map(enTexto).filter(Boolean).join('\n') : Object.entries(x).map(([k, v]) => { const t = enTexto(v); return t && `${k}: ${t}` }).filter(Boolean).join('\n') : String(x) }
const corto = (x: unknown, n: number) => enTexto(x).trim().slice(0, n)
/** Huella del contenido: el mismo archivo da siempre los mismos identificadores, así que traerlo dos veces no duplica nada */
export function huella(t: string): string { let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < t.length; i++) { a = Math.imul(a ^ t.charCodeAt(i), 0x01000193) >>> 0; b = Math.imul(b + t.charCodeAt(i), 0x85ebca6b) >>> 0 } return a.toString(36) + b.toString(36) }
const estable = (x: unknown): string => Array.isArray(x) ? `[${x.map(estable).join()}]` : esO(x) ? `{${Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + estable(x[k])).join()}}` : JSON.stringify(x) ?? 'null'
const ficha = (t: string) => llano(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x'
const SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
export function leeDia(x: unknown): number | null { if (typeof x === 'number' && x >= 1 && x <= 7) return Math.round(x); const t = llano(esO(x) ? x.dia ?? x.nombre : x), i = SEMANA.findIndex((d) => t.includes(d)); return i < 0 ? null : i + 1 }
/** Listas y objetos con clave valen igual: `[{…}]` o `{ "1": {…} }` */
const entradas = (x: unknown): [string, unknown][] => Array.isArray(x) ? x.map((v, i) => [String(i + 1), v]) : esO(x) ? Object.entries(x) : []
const porSemana = (x: unknown): unknown[] => { const e = entradas(x), nums = e.map(([k]) => Number(/\d+/.exec(k)?.[0] ?? NaN)); return Array.isArray(x) || nums.some(Number.isNaN) ? e.map(([, v]) => v) : e.map(([, v], i) => [nums[i]!, v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v) }
const MOD: [RegExp, IdModalidad][] = [[/nata|piscina|nado|agua/, 'natacion'], [/pista|3\.?000|1\.?500|200|intervalo|series/, 'pista'], [/velocidad|sprint/, 'velocidad'], [/rodaje|carrera|correr|aerobic|continu/, 'carrera'], [/bici|cicl/, 'ciclismo'], [/remo erg|remoerg/, 'remo'], [/padel/, 'padel'], [/circuito/, 'circuito'], [/movilidad/, 'movilidad'], [/recupera/, 'recuperacion']]
const modalidadDe = (t: string): IdModalidad | null => MOD.find(([re]) => re.test(llano(t)))?.[1] ?? null

const RAIZ = ['version', 'titulo', 'fechaDeInicio', 'antesDeEmpezar', 'semanas', 'dias', 'guia', 'gym', 'cardio', 'pruebas', 'fuente', 'menu', 'consejos', 'volumenDirecto', 'volumenIndirecto', 'criterioVolumen', 'seguimiento', 'variantes', 'padel']
export function interpreta(crudo: unknown, o: { atletaId: string; ejercicios: Iterable<Ejercicio>; alimentos: Iterable<Alimento>; ahora?: string }): Importacion {
  if (!esO(crudo)) throw new NoVale('El archivo no tiene el formato esperado: tiene que ser un objeto con «version» y «titulo».')
  if (Number(crudo.version) !== 1) throw new NoVale(`Solo se leen planificaciones de la versión 1. Este archivo dice «${corto(crudo.version, 20) || 'nada'}».`)
  if (!Array.isArray(crudo.gym) && !crudo.cardio && !crudo.menu && !crudo.pruebas) throw new NoVale('No hay entrenos, pruebas ni menú en el archivo.')
  const h = huella(estable(crudo)), ej = [...o.ejercicios], al = [...o.alimentos], dudas: Duda[] = [], aparte: Importacion['aparte'] = [], ahora = o.ahora ?? new Date().toISOString(), casaE = new Map<string, Casa>(), casaA = new Map<string, Casa>()
  const duda = (donde: string, que: string, original?: unknown, frena?: boolean) => dudas.push({ donde, que, ...(original !== undefined && { original: corto(original, 600) }), ...(frena && { frena: true }) }), guarda = (ruta: string, x: unknown) => { const t = enTexto(x).trim(); if (t) aparte.push({ ruta, texto: t.slice(0, 4000) }) }
  const sobra = (x: O, conoce: string[], ruta: string) => { for (const k of Object.keys(x)) if (!conoce.includes(k)) { guarda(`${ruta ? ruta + ' › ' : ''}${k}`, x[k]); duda(ruta || 'Archivo', `No conozco el campo «${k}». Lo conservo aparte.`, x[k]) } }
  sobra(crudo, RAIZ, '')

  // ——— Bloque ———
  const inicio = /^\d{4}-\d\d-\d\d/.exec(String(crudo.fechaDeInicio ?? ''))?.[0] ?? (() => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(String(crudo.fechaDeInicio ?? '').trim()); return m ? `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : null })()
  if (!inicio) duda('Bloque', 'No entiendo la fecha de inicio. Ponla antes de crear el borrador.', crudo.fechaDeInicio, true)
  const nSem = Math.max(1, Math.min(16, porSemana(crudo.semanas).length || 6)), semanas = Array.from({ length: nSem }, (_, k) => { const s = porSemana(crudo.semanas)[k], t = esO(s) ? enTexto(s.nombre ?? s.titulo ?? s.fase ?? s.objetivo ?? s) : enTexto(s), nota = esO(s) ? Object.entries(s).filter(([c]) => !['nombre', 'titulo', 'fase', 'semana', 'numero'].includes(c)).map(([, v]) => enTexto(v)).filter((q) => q && q !== t).join('. ') : ''; const nombre = t.replace(/^\s*semana\s*\d+\s*[.:–-]?\s*/i, '').split('\n')[0]!.trim(); return { ...(nombre && { nombre: nombre.slice(0, 60) }), ...((nota || nombre.length > 60) && { nota: (nota || nombre).slice(0, 300) }), ...(/descarga/i.test(t) && { descarga: true }) } })
  const enSemanas = (n: number, donde: string) => { if (n !== nSem) duda(donde, `Trae ${n} semanas y el bloque tiene ${nSem}. ${n < nSem ? 'Las que faltan repiten la última.' : 'Las que sobran no se usan.'}`) }

  // ——— Gimnasio ———
  let pautas = 0; const dias: DiaRutina[] = [], de = new Map<string, { dia: DiaRutina; item: ItemRutina; nombre: string }>()
  entradas(crudo.gym).forEach(([, g], i) => {
    if (!esO(g)) return duda(`Gimnasio ${i + 1}`, 'No es un día de entrenamiento.', g)
    const d = leeDia(g.dia), nombreD = d ? DIAS[d - 1]! : corto(g.dia, 40) || `Día ${i + 1}`, letra = String.fromCharCode(65 + i); sobra(g, ['dia', 'intro', 'ejercicios', 'nombre', 'titulo'], nombreD); if (!d) duda(nombreD, 'No reconozco el día de la semana: queda sin día fijo.', g.dia)
    const dia: DiaRutina = { id: `imp-${h}-g${i + 1}`, nombre: corto(g.nombre ?? g.titulo, 60) || `Fuerza ${letra}`, dia: d, items: [], ...(enTexto(g.intro) && { intro: corto(g.intro, 1500) }) }
    entradas(g.ejercicios).forEach(([, e], j) => {
      if (!esO(e)) return duda(nombreD, 'Hay un ejercicio que no se puede leer.', e)
      const clave = corto(e.id, 20) || `${letra}${j + 1}`, nombre = corto(e.nombre, 120) || clave, donde = `${nombreD}, ${clave} ${nombre}`; sobra(e, ['id', 'nombre', 'descanso', 'pista', 'guia', 'campos', 'pautas'], donde)
      const k = llano(nombre); let c = casaE.get(k); if (!c) { const q = parecidos(nombre, ej), [a, b] = q; casaE.set(k, c = { nombre, claves: [], items: [], id: a?.id ?? '', seguro: !!a && (a.nota === 1 || (a.nota > 0.85 && a.nota - (b?.nota ?? 0) > 0.12)), parecidos: q.slice(0, 5).map((z) => z.id) }) } c.claves.push(clave)
      const ps = porSemana(e.pautas); if (!ps.length) duda(donde, 'No trae pautas.', undefined, false); else enSemanas(ps.length, donde)
      const textos: string[] = [], todas: PautaSemana[] = []
      for (let s = 0; s < nSem; s++) { const p = ps[Math.min(s, ps.length - 1)]; if (s < ps.length) pautas++; const q = esO(p) ? p : { pauta: p }, n = Number(q.series), txt = corto(q.pauta, 300), det = corto(q.detalle, 1000), r = leeSeries(Number.isFinite(n) ? n : Number(/^(\d+)\s*[×x]/.exec(txt)?.[1] ?? 0), txt, det); textos.push([txt && `${Number.isFinite(n) ? `${n} × ` : ''}${txt}`, det].filter(Boolean).join('. ').slice(0, 1000)); if (s < ps.length) { for (const m of r.dudas) duda(`${donde}, semana ${s + 1}`, m, det || txt); if (r.pauta.series.length === 0 && n !== 0) duda(`${donde}, semana ${s + 1}`, 'No sé cuántas series son.', q) } todas.push(r.pauta) }
      const dt = llano(e.descanso), ds = leePausa(dt)?.segundos ?? leeDuracion(dt) ?? (typeof e.descanso === 'number' ? e.descanso : null); if (ds === null && dt) duda(donde, 'No entiendo el descanso: queda en 2 minutos.', e.descanso)
      const tecnico = /tecnic|gesto|aproxim|calent|movilidad|activaci/.test(llano(`${nombre} ${enTexto(e.campos)}`)) || /cuerda|salto|palea|equilibrio|barra de equilibrio|torre/.test(k), nota = [enTexto(e.pista), enTexto(e.guia)].filter(Boolean).join('\n').slice(0, 1500), base: ItemRutina = { id: `imp-${h}-${ficha(clave)}`, ejercicioId: c.id, series: 1, repMin: 1, repMax: 1, rir: 3, descanso: Math.max(0, Math.min(600, Math.round(ds ?? 120))), ...(nota && { nota }), ...(tecnico && { tecnico: true }) }
      const item = { ...conSemanas(base, todas), ...(textos.some(Boolean) && { textos }) }; dia.items.push(item); c.items.push(item.id); de.set(clave.toUpperCase(), { dia, item, nombre }); if (e.campos !== undefined && !tecnico) guarda(`${donde} › campos`, e.campos)
    }); dias.push(dia)
  })

  // ——— Cardio y pádel ———
  const otras: SesionDeporte[] = []; let cardio = 0; const formulas = new Set<string>()
  const CLAVES: [string, Tramo['fase']][] = [['Calentamiento', 'calentamiento'], ['Bloque principal', 'principal'], ['Vuelta a la calma', 'vuelta']]
  entradas(crudo.cardio).forEach(([clave, c], i) => {
    if (!esO(c)) return duda(`Cardio ${clave}`, 'No se puede leer.', c)
    const d = leeDia(c.dia) ?? leeDia(clave), titulo = corto(c.nombre ?? c.modalidad ?? c.titulo, 60) || (Array.isArray(crudo.cardio) ? '' : clave[0]!.toUpperCase() + clave.slice(1)), nombreD = d ? DIAS[d - 1]! : titulo || `Cardio ${i + 1}`; sobra(c, ['dia', 'intro', 'semanas', 'nombre', 'modalidad', 'titulo', 'piscina', 'hora'], nombreD); if (!d) duda(nombreD, 'No reconozco el día: queda sin día fijo.', c.dia)
    const ss = porSemana(c.semanas), todo = `${titulo} ${clave} ${enTexto(c.intro)}`, m = modalidadDe(titulo) ?? modalidadDe(clave) ?? modalidadDe(enTexto(c.intro)) ?? modalidadDe(enTexto(ss[0])) ?? 'carrera', agua = m === 'natacion'; enSemanas(ss.length, nombreD)
    const pi = Number(c.piscina) || Number(/piscina de (\d{2})/.exec(llano(todo + enTexto(ss)))?.[1] ?? 0)
    const pautaDe = (s: unknown, k: number): PautaSesion => {
      const donde = `${nombreD}, semana ${k + 1}`; if (!esO(s)) { const r = leeTramos(enTexto(s), 'principal', `c${i}s${k}`); r.dudas.forEach((q) => duda(donde, 'No veo distancia ni tiempo.', q)); return { tramos: r.tramos, texto: { Sesión: corto(s, 1500) } } }
      sobra(s, ['objetivo', 'Calentamiento', 'Bloque principal', 'Pausas', 'Vuelta a la calma', 'Ajuste', 'parcialesPrincipalesM', 'semana', 'minutos'], donde)
      const texto: Record<string, string> = {}; let tramos: Tramo[] = []
      for (const [q, fase] of CLAVES) if (enTexto(s[q]).trim()) { texto[q] = corto(s[q], 1500); const r = leeTramos(enTexto(s[q]), fase, `${fase.slice(0, 2)}${k + 1}`); tramos.push(...r.tramos); r.dudas.forEach((z) => duda(donde, 'No veo distancia ni tiempo en el bloque principal. Queda como texto.', z)) }
      if (enTexto(s.Pausas).trim()) { texto.Pausas = corto(s.Pausas, 1500); const r = ponPausas(tramos, enTexto(s.Pausas)); tramos = r.tramos; if (!r.entendido && !/sin pausa|no hay|continu/.test(llano(s.Pausas))) duda(donde, 'No entiendo las pausas: se conservan como texto.', s.Pausas) }
      // los parciales, si vienen, mandan sobre lo que se haya entendido de la frase
      const pide = Array.isArray(s.parcialesPrincipalesM) ? s.parcialesPrincipalesM.map(Number).filter((q) => q > 0) : null
      if (pide?.length) {
        const hay = despliega({ tramos: tramos.filter((t) => t.fase === 'principal') }).filter((q) => q.tipo === 'trabajo' && q.metros).map((q) => q.metros!)
        if (hay.join() !== pide.join()) { const viejo = tramos.filter((t) => t.fase === 'principal').flatMap((t) => t.pasos), grupos = pide.reduce<{ m: number; n: number }[]>((a, q) => { const u = a.at(-1); if (u?.m === q) u.n++; else a.push({ m: q, n: 1 }); return a }, []); if (hay.length) duda(donde, `La frase suma ${hay.reduce((a, b) => a + b, 0)} m y los parciales, ${pide.reduce((a, b) => a + b, 0)} m. Mandan los parciales.`, s['Bloque principal']); const nuevo: Tramo = { id: `pr${k + 1}m`, fase: 'principal', veces: 1, pasos: grupos.map((g, z) => { const v = viejo.find((q) => q.metros === g.m) ?? viejo.find((q) => q.meta || q.pausa); return { id: `pr${k + 1}m${z + 1}`, tipo: 'trabajo', veces: g.n, metros: g.m, ...(v?.meta && { meta: v.meta }), ...(v?.pausa && { pausa: v.pausa }), ...(v?.estilo && { estilo: v.estilo }) } }) }; const p = tramos.findIndex((t) => t.fase === 'principal'); tramos = tramos.filter((t) => t.fase !== 'principal'); tramos.splice(p < 0 ? tramos.filter((t) => t.fase === 'calentamiento').length : p, 0, nuevo); tramos = ponPausas(tramos, enTexto(s.Pausas)).tramos }
      }
      for (const t of tramos) for (const q of t.pasos) if (q.meta?.formula) for (const u of usa(q.meta.formula)) formulas.add(u)
      const objetivo = corto(s.objetivo, 600), rpe = leeRpe(enTexto(s.objetivo)) ?? leeRpe(enTexto(s['Bloque principal'])), min = Number(s.minutos) || (/(\d{2,3})\s*min/.exec(llano(s.objetivo))?.[1] ? Number(/(\d{2,3})\s*min/.exec(llano(s.objetivo))![1]) : 0)
      return { tramos, ...(objetivo && { objetivo }), ...(enTexto(s.Ajuste).trim() && { ajuste: corto(s.Ajuste, 1000) }), ...(rpe && { rpe }), ...(min >= 5 && { minutos: min }), ...(Object.keys(texto).length && { texto }) }
    }
    const ps = ss.slice(0, nSem).map(pautaDe); cardio += ss.length
    otras.push({ id: `imp-${h}-c${i + 1}`, nombre: titulo || { natacion: 'Natación', pista: 'Pista', carrera: 'Rodaje', velocidad: 'Velocidad' }[m as string] || 'Cardio', modalidad: m, dia: d, ...(enTexto(c.intro) && { intro: corto(c.intro, 1500) }), ...(agua && { piscina: pi || 25 }), ...(/^\d{1,2}:\d{2}$/.test(String(c.hora ?? '')) && { hora: String(c.hora).padStart(5, '0') }), importante: true, pauta: ps[0] ?? { tramos: [] }, semanas: ps }); if (agua && !pi) duda(nombreD, 'No dice la longitud de la piscina: pongo 25 m.')
  })
  if (esO(crudo.padel)) { const p = crudo.padel; sobra(p, ['dia', 'hora', 'sesionIndependiente', 'minutos', 'nombre'], 'Pádel'); const hora = /(\d{1,2})[:.](\d{2})/.exec(String(p.hora ?? '')); otras.push({ id: `imp-${h}-padel`, nombre: 'Pádel', modalidad: 'padel', dia: leeDia(p.dia), ...(hora && { hora: `${hora[1]!.padStart(2, '0')}:${hora[2]}` }), complementaria: true, pauta: { tramos: [], ...(Number(p.minutos) > 0 && { minutos: Number(p.minutos) }) } }); if (p.sesionIndependiente === false) duda('Pádel', 'El archivo dice que no es una sesión aparte. Se crea como complementaria.') }

  // ——— Variantes ———
  const ids = (t: string) => [...new Set([...t.matchAll(/\b([A-H]\d{1,2})\b/g)].map((m) => m[1]!))].filter((q) => de.has(q)); let nVar = 0
  const lineas = (x: unknown) => enTexto(x).split(/\n|;|(?<=[a-z0-9)])\.\s+(?=[A-ZÁÉÍÓÚ])/).map((q) => q.trim()).filter(Boolean)
  if (crudo.variantes !== undefined && !esO(crudo.variantes)) { guarda('variantes', crudo.variantes); duda('Variantes', 'No tienen la forma esperada. Se conservan aparte.', crudo.variantes) }
  for (const [k, v] of Object.entries(esO(crudo.variantes) ? crudo.variantes : {})) {
    const t = enTexto(v), pon = (dia: DiaRutina | undefined, q: Omit<Variante, 'id'>) => { if (!dia) { guarda(`variantes › ${k}`, v); return duda('Variantes', `No encuentro el día de «${k}».`, v) } dia.variantes = [...(dia.variantes ?? []), { id: `imp-${h}-v${++nVar}`, ...q }] }
    const cuando = (esO(v) ? corto(v.cuando ?? v.condicion ?? v.uso, 600) : lineas(v).find((q) => /^si |cuando|solo si/i.test(q))) || t.slice(0, 600)
    if (k === 'viernesCorto') {
      const dia = dias.find((d) => d.dia === 5), items: ItemRutina[] = [], cond: string[] = []
      for (const l of (esO(v) && Array.isArray(v.ejercicios) ? v.ejercicios.map((q) => esO(q) ? `${enTexto(q.id ?? '')} ${enTexto(q.nombre ?? '')} ${q.series ? `${enTexto(q.series)}×` : ''}${enTexto(q.pauta ?? q.repeticiones)}` : enTexto(q)) : lineas(esO(v) ? Object.fromEntries(Object.entries(v).filter(([q]) => !['cuando', 'condicion', 'uso'].includes(q)).map(([, q], z) => [String(z), q])) : v)).map((q) => q.replace(/^\d+: /, '')).filter((q) => q !== cuando)) {
        const m = /(\d{1,2})\s*[×x]\s*(\d+.*)$/i.exec(l), id = ids(l)[0], quien = dia?.items.find((i) => id ? de.get(id)?.item === i : (() => { const n = llano([...de.values()].find((q) => q.item === i)?.nombre), p = llano(l.slice(0, m?.index ?? 40)).split(/[^a-z]+/).filter((w) => w.length > 3); return p.length > 0 && p.some((w) => n.includes(w)) })())
        if (m && quien) { const r = leeSeries(+m[1]!, m[2]!), n = [...de.values()].find((q) => q.item === quien)!; if (!items.some((i) => i.id === quien.id)) items.push({ ...conSemanas({ ...quien, semanas: [] }, [r.pauta]), id: quien.id, textos: [l.slice(0, 1000)], ...(quien.nota && { nota: quien.nota }) }); r.dudas.forEach((q) => duda(`Viernes corto, ${n.nombre}`, q, l)) }
        else if (/unicamente si|solo si|si el |hasta /.test(llano(l))) cond.push(l); else if (m) duda('Viernes corto', 'No encuentro este ejercicio en el día. Añádelo a la variante.', l)
      }
      if (!items.length) duda('Viernes corto', 'No he podido sacar los ejercicios. La variante queda vacía hasta que los pongas.', v, false)
      pon(dia, { nombre: 'Viernes corto', tipo: 'reducida', cuando, ...(items.length ? { items } : { quita: [] }), ...(cond.length && { condicion: cond.join(' ').slice(0, 600) }) })
    } else if (k === 'paleadoCompletoS6') {
      const quita = ids(t), dia = de.get(quita[0] ?? '')?.dia ?? dias.find((d) => d.dia === 3), pal = dia?.items.find((i) => [...de.values()].some((q) => q.item === i && /palea/.test(llano(q.nombre)))), fuera = quita.filter((q) => de.get(q)!.item !== pal).map((q) => de.get(q)!.item.id); if (!fuera.length) duda('Paleado completo', 'No dice qué ejercicios sustituye con su clave (B3, B4…). Elígelos en la variante.', v)
      pon(dia, { nombre: 'Ensayo completo de paleado', tipo: 'ensayo', cuando, semanas: [6], quita: [...fuera, ...(pal ? [pal.id] : [])], ...(pal && { pone: [{ ...conSemanas({ ...pal, semanas: [] }, [{ series: [{ repMin: 1, repMax: 1, rir: 0, rpe: [8, 9], papel: 'tecnica' }] }]), id: `${pal.id}-ens`, tecnico: true, nota: t.slice(0, 1500) }] }) })
    } else if (k === 'sentadillaS4') {
      const s = [...de.values()].find((q) => /sentadilla/.test(llano(q.nombre))), m = /(\d{1,2})\s*[×x]\s*(\d+[^.;\n]*)/i.exec(t), r = m ? leeSeries(+m[1]!, m[2]!) : null
      if (s && r) pon(s.dia, { nombre: 'Sentadilla de la semana 4', tipo: 'alternativa', cuando, semanas: [4], quita: [s.item.id], pone: [{ ...conSemanas({ ...s.item, semanas: [] }, [r.pauta]), id: `${s.item.id}-s4`, textos: [t.slice(0, 1000)] }] }); else { guarda('variantes › sentadillaS4', v); duda('Sentadilla de la semana 4', 'No entiendo la pauta alternativa. Créala en el día.', v) }
    } else { guarda(`variantes › ${k}`, v); duda('Variantes', `No conozco la variante «${k}». La conservo aparte.`, v) }
  }

  // ——— Pruebas ———
  const convs = new Map<string, Convocatoria>()
  entradas(crudo.pruebas).forEach(([, p], i) => {
    if (!esO(p)) return duda(`Prueba ${i + 1}`, 'No se puede leer.', p)
    const cn = corto(p.convocatoria, 120) || 'Sin convocatoria', nombre = corto(p.nombre, 80) || `Prueba ${i + 1}`, donde = `${cn}, ${nombre}`, n = llano(`${nombre}`), todo = llano(`${nombre} ${enTexto(p.protocolo)}`); sobra(p, ['convocatoria', 'nombre', 'unidad', 'protocolo', 'corte', 'sentido', 'referenciaMaxima', 'referenciaInicial', 'umbralesSEPAenSegundos', 'eliminatoria', 'intentos', 'material'], donde)
    const tipo: TipoPrueba = /vertigo/.test(n) ? 'vertigo' : /buceo|subacua|apnea/.test(todo) ? 'buceo' : /cuerda|trepa/.test(n) ? 'cuerda' : /salto/.test(n) ? 'salto' : /equilibrio/.test(n) ? 'equilibrio' : /palea|arena/.test(n) ? 'paleado' : /torre|carga|escalera/.test(n) ? 'torre' : /nata|libres|piscina/.test(n) ? 'natacion' : /barra|levanta/.test(n) ? 'barra' : /carrera|\d{3,4}\s*m|3\.?000|1\.?500/.test(n) ? 'carrera' : /dominada/.test(n) ? 'dominadas' : /arrastre/.test(n) ? 'arrastre' : /agilidad/.test(n) ? 'agilidad' : 'otra'
    const u = llano(p.unidad), unidad: Unidad = /apto/.test(u) || /apto/.test(llano(p.sentido)) ? 'apto' : /^(s|seg|segundos?|tiempo|min.*|mm:ss.*)$/.test(u) ? 's' : /^(cm|centimetros?)$/.test(u) ? 'cm' : /^(m|metros?)$/.test(u) ? tipo === 'salto' ? 'cm' : 'm' : /^(kg|kilos?)$/.test(u) ? 'kg' : /^(l|litros?)$/.test(u) ? 'l' : /rep/.test(u) ? 'reps' : TIPOS_PRUEBA[tipo].unidad; if (u && !/apto|^(s|seg|segundos?|tiempo|min.*|mm:ss.*|cm|centimetros?|m|metros?|kg|kilos?|l|litros?)$|rep/.test(u)) duda(donde, `No conozco la unidad «${corto(p.unidad, 30)}»: pongo la habitual de esta prueba.`)
    const st = llano(p.sentido), sentido = unidad === 'apto' ? 'apto' as const : /men|baj|inferior|asc.*tiempo/.test(st) ? 'menos' as const : /may|mas|sub|superior/.test(st) ? 'mas' as const : unidad === 's' ? 'menos' as const : 'mas' as const, valor = (x: unknown, que: string) => { if (x === undefined || x === null || x === '' || unidad === 'apto') return undefined; const enM = unidad === 'cm' && /^(m|metros?)$/.test(u), v = typeof x === 'number' ? enM ? x * 100 : x : leeValor(enM && !/[a-z]/i.test(String(x)) ? `${String(x)}m` : String(x), unidad); if (v === null) duda(donde, `No entiendo ${que}.`, x); return v ?? undefined }
    const corte = valor(p.corte, 'la marca mínima'), maxima = valor(p.referenciaMaxima, 'la referencia máxima'), ri = p.referenciaInicial, iv = valor(esO(ri) ? ri.valor : ri, 'la referencia de partida'), metros = Number(/(\d{1,2}\.\d{3}|\d{2,5})\s*(?:m|metros)\b/.exec(n)?.[1]?.replace('.', '') ?? 0)
    const um = p.umbralesSEPAenSegundos, baremo: Escalon[] = []; if (um !== undefined && um !== null) { for (const [k, q] of entradas(um)) { if (esO(q)) { const v = valor(q.segundos ?? q.valor ?? q.hasta, 'un umbral'), pt = Number(q.puntos ?? q.puntuacion ?? q.nota); if (v !== undefined && Number.isFinite(pt)) baremo.push({ v, p: pt }) } else if (!Array.isArray(um) && /\d/.test(k)) { const v = valor(q, 'un umbral'), pt = Number(k.replace(',', '.').replace(/[^\d.-]/g, '')); if (v !== undefined && Number.isFinite(pt)) baremo.push({ v, p: pt }) } } if (!baremo.length) duda(donde, 'Trae umbrales de tiempo, pero no cuántos puntos da cada uno. Ponlos en el baremo.', um) }
    const prueba: Prueba = { id: ficha(nombre), nombre, tipo, unidad, sentido, ...(corte !== undefined && { corte, objetivo: corte }), ...(maxima !== undefined && { maxima }), ...(enTexto(p.protocolo) && { protocolo: corto(p.protocolo, 2000) }), ...(metros > 0 && ['carrera', 'natacion', 'buceo'].includes(tipo) && { metros }), ...(baremo.length && { baremo }), ...(TIPOS_PRUEBA[tipo].exigente && { exigente: true }), ...(tipo === 'buceo' && { requiere: nombre.slice(0, 80) }), ...(iv !== undefined && { inicial: { valor: iv, origen: (esO(ri) ? corto(ri.origen, 300) : '') || 'Del documento importado' } }), ...(p.eliminatoria === true && { eliminatoria: true }), ...(baremo.length === 0 && um !== undefined && um !== null && { nota: `Umbrales del documento, en segundos, sin puntos asignados: ${enTexto(um).replace(/\n/g, ', ')}`.slice(0, 1000) }) }
    if (corte === undefined && unidad !== 'apto') duda(donde, 'No trae marca mínima.')
    const c = convs.get(cn) ?? { nombre: cn, bases: { version: 'Del documento importado, sin contrastar' }, pruebas: [], creada: ahora }; while (c.pruebas.some((q) => q.id === prueba.id)) { duda(donde, 'Hay otra prueba con el mismo nombre en esta convocatoria.'); prueba.id += '-2' } c.pruebas.push(prueba); convs.set(cn, c)
  })

  // ——— Referencias que piden las fórmulas ———
  const busca = (m: IdModalidad[], f: (p: PautaSesion) => boolean) => { for (const s of otras) if (m.includes(s.modalidad)) { const k = (s.semanas ?? []).findIndex((p) => p && f(p)); if (k >= 0) return { sesionId: s.id, semana: k + 1 } } return null }, tiene = (metros: number, n = 1) => (p: PautaSesion) => despliega({ tramos: p.tramos.filter((t) => t.fase === 'principal') }).filter((q) => q.tipo === 'trabajo' && q.metros === metros).length >= n
  const refs: Importacion['referencias'] = [], ref = (clave: string, r: Omit<Referencia, 'clave' | 'creada' | 'unidad'>) => refs.push({ id: `${o.atletaId}:ref:${clave}`, datos: { clave, unidad: 's', creada: ahora, ...r } }), rod = otras.find((s) => s.modalidad === 'carrera'), r400 = busca(['pista', 'intervalos', 'velocidad', 'carrera'], tiene(400, 5)), r3 = busca(['pista', 'carrera', 'intervalos'], tiene(3000)), r100 = busca(['natacion'], tiene(100))
  if (rod) ref('P0', { nombre: 'Ritmo cómodo por kilómetro', por: 1000, fuente: { tipo: 'ritmo', sesionId: rod.id, semanas: [1, 2] } })
  if (r400) ref('R', { nombre: 'Mediana de los 400', por: 400, fuente: { tipo: 'parciales', ...r400, metros: 400, como: 'mediana' } })
  if (r3) ref('P', { nombre: 'Vuelta de 400 al ritmo del 3.000', por: 400, fuente: { tipo: 'total', ...r3, metros: 3000 } })
  if (r100) ref('T100', { nombre: '100 m de natación de referencia', por: 100, fuente: { tipo: 'total', ...r100, metros: 100 } })
  for (const f of formulas) if (!refs.some((r) => r.datos.clave === f)) { ref(f, { nombre: `Referencia ${f}`, fuente: { tipo: 'manual' } }); duda('Referencias', `Hay objetivos que usan «${f}» y no sé de dónde sale. Ponle un valor o elige su origen.`) }

  // ——— Menú ———
  let tomas = 0, dieta: Dieta | null = null; const HORA: [RegExp, string][] = [[/desayun/, '08:00'], [/media manana|almuerzo/, '11:00'], [/comida/, '14:30'], [/meriend|pre/, '17:30'], [/post/, '20:00'], [/cena/, '21:30'], [/recena/, '23:00']]
  if (crudo.menu !== undefined) {
    const tipos: TipoDia[] = entradas(crudo.menu).flatMap(([, m], i): TipoDia[] => {
      if (!esO(m)) { duda(`Menú, día ${i + 1}`, 'No se puede leer.', m); return [] }
      const d = leeDia(m.dia), nombre = d ? DIAS[d - 1]! : corto(m.dia, 60) || `Día ${i + 1}`; sobra(m, ['dia', 'resumen', 'tomas', 'nota', 'totalesOrientativos'], `Menú, ${nombre}`)
      const t = m.totalesOrientativos, libre = t === null || (esO(t) && Object.values(t).every((q) => q === null)), orientativo = esO(t) && !libre ? { kcal: Number(t.kcal) || 0, p: Number(t.proteinaG) || 0, h: Number(t.hidratosG) || 0, g: Number(t.grasaG) || 0 } : null; if (t !== null && t !== undefined && !esO(t)) duda(`Menú, ${nombre}`, 'No entiendo los totales.', t)
      const comidas = entradas(m.tomas).map(([, q], j): Comida => {
        tomas++; const nom = esO(q) ? corto(q.nombre, 60) || `Toma ${j + 1}` : `Toma ${j + 1}`, cont = esO(q) ? enTexto(q.contenido) : enTexto(q), donde = `Menú, ${nombre}, ${nom}`; if (esO(q)) sobra(q, ['nombre', 'contenido', 'hora'], donde)
        const items: Comida['items'] = [], sin: string[] = []
        if (!libre) for (const l of cont.split(/\n|;|\s\+\s|,\s+(?=\d|[A-Za-zÁÉÍÓÚáéíóú])|\.\s+(?=[A-ZÁÉÍÓÚ])/)) {
          const w = leerLinea(l.replace(/\.$/, '')); if (!w || !w.nombre) continue; if (w.gramos === undefined && w.piezas === undefined) { sin.push(l.trim()); continue }
          const k = llano(w.nombre); let c = casaA.get(k); if (!c) { const z = alimentosParecidos(w.nombre, al), [a, b] = z; casaA.set(k, c = { nombre: w.nombre, claves: [], items: [], id: a?.id ?? '', seguro: !!a && (a.nota === 1 || (a.nota > 0.8 && a.nota - (b?.nota ?? 0) > 0.1)), parecidos: z.slice(0, 5).map((y) => y.id) }) } c.claves.push(donde)
          const a = al.find((y) => y.id === c!.id), id = `imp-${h}-m${i + 1}t${j + 1}i${items.length + 1}`; if (w.piezas !== undefined && !a?.unidad) duda(donde, 'Va por unidades y no sé cuánto pesa una: se cuentan 100 g. Revísalo.', l); if (w.piezas !== undefined && w.piezas % 1 !== 0) duda(donde, 'Pide una cantidad que no se puede partir bien. Pon una alternativa si la hay.', l); c.items.push(id); items.push({ id, alimentoId: c.id, gramos: w.gramos ?? Math.round((w.piezas ?? 1) * (a?.unidad?.gramos ?? 100)) })
        }
        if (sin.length && !libre) duda(donde, 'Sin cantidad: queda escrito en la nota de la comida, sin contar calorías.', sin.join(', '))
        return { id: `imp-${h}-m${i + 1}t${j + 1}`, nombre: nom, hora: /^\d{1,2}:\d{2}$/.test(String((q as O)?.hora ?? '')) ? String((q as O).hora).padStart(5, '0') : HORA.find(([re]) => re.test(llano(nom)))?.[1] ?? `${String(8 + j * 3).padStart(2, '0')}:00`, items: items.slice(0, 20), ...(cont && { nota: cont.slice(0, 1500) }), ...(libre && { libre: true }) }
      })
      return [{ id: `imp-${h}-m${i + 1}`, nombre, cuando: 'siempre', ...(d && { dias: [d] }), ...(libre && { libre: true }), ...(orientativo && { orientativo }), ...([enTexto(m.resumen), enTexto(m.nota)].some(Boolean) && { nota: [enTexto(m.resumen), enTexto(m.nota)].filter(Boolean).join('\n').slice(0, 1000) }), comidas: comidas.slice(0, 10) }]
    })
    if (tipos.length) dieta = { nombre: 'Menú de siete días', dias: tipos.slice(0, 7), ...(enTexto(crudo.consejos) && { notas: corto(crudo.consejos, 2000) }) }
  } else if (crudo.consejos) guarda('consejos', crudo.consejos)

  // ——— Seguimiento ———
  const deporte: Partial<Deporte> = { modulos: ['gimnasio', 'deporte', ...(convs.size ? ['pruebas' as const] : []), 'carga', ...(dieta ? ['nutricion' as const] : []), 'medidas', 'arena'], disciplinas: [...new Set<IdModalidad>([...(dias.length ? ['musculacion' as const] : []), ...otras.map((s) => s.modalidad)])] }; let metas: Atleta['metas']
  if (esO(crudo.seguimiento)) {
    const s = crudo.seguimiento; sobra(s, ['inicioDiario', 'semanasDeRegistro', 'metasParaRevisar', 'campos', 'sesiones', 'revision', 'controles', 'medidas', 'fotos', 'revisionesDelBloque'], 'Seguimiento')
    const ini = /^\d{4}-\d\d-\d\d/.exec(String(s.inicioDiario ?? ''))?.[0], n = Number(s.semanasDeRegistro) || Number(/\d+/.exec(enTexto(s.semanasDeRegistro))?.[0] ?? 0); if (ini && n > 0) deporte.seguimiento = { inicio: ini, semanas: Math.min(104, n) }; else if (s.inicioDiario || s.semanasDeRegistro) duda('Seguimiento', 'No entiendo cuándo empieza o cuánto dura el registro.', { inicioDiario: s.inicioDiario, semanasDeRegistro: s.semanasDeRegistro })
    const rv = [...enTexto(s.revisionesDelBloque).matchAll(/\d+/g)].map((m) => +m[0]).filter((q) => q >= 1 && q <= nSem); if (rv.length) deporte.revisiones = [...new Set(rv)]
    const REG: [RegExp, string][] = [[/peso/, 'peso'], [/agua/, 'agua'], [/paso/, 'pasos'], [/calidad/, 'calidad'], [/sue/, 'sueno'], [/energ/, 'energia'], [/hambre/, 'hambre'], [/estres/, 'estres'], [/digest/, 'digestion'], [/molest/, 'molestia'], [/fatiga/, 'fatiga'], [/entren|sesion|rpe|carga/, 'entreno'], [/dieta|adheren|comida/, 'dieta']], regs: Record<string, 'diario'> = {}
    for (const c of entradas(s.campos)) { const t = llano(esO(c[1]) ? c[1].nombre ?? c[1].id ?? c[0] : typeof c[1] === 'string' ? c[1] : c[0]), r = REG.find(([re]) => re.test(t)); if (r) regs[r[1]] = 'diario'; else { duda('Seguimiento', `No sé a qué registro corresponde «${t}».`, c[1]); guarda(`seguimiento › campos › ${t}`, c[1]) } } if (Object.keys(regs).length) deporte.registros = regs
    const mt = llano(enTexto(s.metasParaRevisar)), agua = /agua[^\d]{0,20}(\d+(?:[.,]\d+)?)/.exec(mt), sue = /sue[nñ]o[^\d]{0,20}(\d+(?:[.,]\d+)?)/.exec(mt); if (agua || sue) metas = { ...(agua && { agua: Number(agua[1]!.replace(',', '.')) }), ...(sue && { sueno: Number(sue[1]!.replace(',', '.')) }) }
    for (const k of ['metasParaRevisar', 'sesiones', 'revision', 'controles', 'medidas', 'fotos']) guarda(`seguimiento › ${k}`, s[k])
  }
  for (const k of ['volumenDirecto', 'volumenIndirecto', 'criterioVolumen', 'fuente', 'dias', 'guia']) guarda(k, crudo[k])
  const notas = [enTexto(crudo.antesDeEmpezar), enTexto(crudo.guia)].filter(Boolean).join('\n\n'), rutina: Rutina = { nombre: corto(crudo.titulo, 80) || 'Bloque importado', dias: dias.slice(0, 7), otras, ...(notas && { notas: notas.slice(0, 4000) }), bloque: { inicio: inicio ?? ahora.slice(0, 10), semanas } }; if (dias.length > 7) duda('Gimnasio', `Trae ${dias.length} días de gimnasio y caben 7.`, undefined, true)
  for (const c of casaE.values()) if (!c.seguro) duda(c.claves.join(', '), `¿Qué ejercicio es «${c.nombre}»?`, undefined, true)
  for (const c of casaA.values()) if (!c.seguro) duda('Menú', `¿Qué alimento es «${c.nombre}»?`, undefined, true)
  return { huella: h, titulo: rutina.nombre, rutina, dieta, convocatorias: [...convs].map(([n, datos]) => ({ id: `${o.atletaId}:conv:${ficha(n)}`, datos })), referencias: refs, deporte, metas, ejercicios: [...casaE.values()], alimentos: [...casaA.values()], dudas, aparte, cuenta: { semanas: nSem, ejercicios: dias.reduce((a, d) => a + d.items.length, 0), pautas, cardio, pruebas: [...convs.values()].reduce((a, c) => a + c.pruebas.length, 0), tomas, variantes: nVar, sesiones: (dias.length + otras.filter((s) => !s.complementaria).length) * nSem, complementarias: otras.filter((s) => s.complementaria).length * nSem } }
}
/** Pone los ejercicios y alimentos elegidos */
export function resuelve(t: Importacion, ej: Map<string, string>, al: Map<string, string>): { rutina: Rutina; dieta: Dieta | null } {
  const mapa = (cs: Casa[], el: Map<string, string>) => new Map<string, string>(cs.flatMap((c) => { const id = el.get(c.nombre) ?? c.id; return c.items.map((k): [string, string] => [k, id]) })), deE = mapa(t.ejercicios, ej), deA = mapa(t.alimentos, al), it = (i: ItemRutina): ItemRutina => ({ ...i, ejercicioId: deE.get(i.id.replace(/-(ens|s4)$/, '')) ?? i.ejercicioId })
  return { rutina: { ...t.rutina, dias: t.rutina.dias.map((d) => ({ ...d, items: d.items.map(it), ...(d.variantes && { variantes: d.variantes.map((v) => ({ ...v, ...(v.items && { items: v.items.map(it) }), ...(v.pone && { pone: v.pone.map(it) }) })) }) })) }, dieta: t.dieta && { ...t.dieta, dias: t.dieta.dias.map((d) => ({ ...d, comidas: d.comidas.map((c) => ({ ...c, items: c.items.map((i) => ({ ...i, alimentoId: deA.get(i.id) ?? i.alimentoId })) })) })) } }
}
export interface Existente { rutina: 'nueva' | 'borrador' | 'aprobada'; dieta: 'nueva' | 'borrador' | 'aprobada'; convocatorias: { id: string; nombre: string; estado: 'nueva' | 'igual' | 'distinta' }[]; referencias: number }
export const idPlan = (t: Importacion, atletaId: string, tipo: 'rutina' | 'dieta') => `${atletaId}:imp:${t.huella}:${tipo}`
/** Qué hay ya de este archivo en la ficha. Traerlo otra vez no crea nada nuevo. */
export function compara(t: Importacion, x: Expediente): Existente {
  const p = (tipo: 'rutina' | 'dieta') => { const q = x.planes.find((z: Plan & { id: string }) => z.id === idPlan(t, x.id, tipo)); return !q || q.estado === 'descartado' ? 'nueva' as const : q.estado === 'borrador' ? 'borrador' as const : 'aprobada' as const }, pr = (c: Convocatoria) => estable(c.pruebas)
  return { rutina: p('rutina'), dieta: p('dieta'), convocatorias: t.convocatorias.map((c) => { const y = x.convocatorias.find((q) => q.id === c.id); return { id: c.id, nombre: c.datos.nombre, estado: !y ? 'nueva' : pr(y) === pr(c.datos) ? 'igual' : 'distinta' } }), referencias: t.referencias.filter((r) => !x.referencias.some((q) => q.id === r.id)).length }
}
