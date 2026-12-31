import { adherencia, adherenciaDieta, cargaDe, ultimaVez, diferencias, evolucion, macrosDia, pesos, propuesta, recta, senalesFatiga, signo, tendencias, type Alimentos, type Ejercicios, type Expediente } from './analisis.ts'
import { balance } from './balance.ts'
import { conBloque, conSemanas, itemEn, pautaDescarga, semanaBloque, semanasDe, todasLasSemanas } from './bloque.ts'
import { equivalencia } from './buscar.ts'
import { ajusteDieta, aplicaAjuste, respuestaPropuesta } from './copiloto.ts'
import { decisiones, redactar, type Decision } from './decisiones.ts'
import { esMulti } from './deporte/agenda.ts'
import { efecto, kcalPlan, lineas } from './efecto.ts'
import { corta, DIAS, diaSemana, diasEntre, lunes, num, sumar } from './fechas.ts'
import { repetidas } from './memoria.ts'
import { informe, nombreM, volumenFuera, type Area, type Informe } from './informe.ts'
import { molestia } from './molestia.ts'
import { BORRADOR, DECISION } from './notas.ts'
import { enPausa } from './pausas.ts'
import { preguntas, serio } from './preguntas.ts'
import { confianza, type Confianza } from './previa.ts'
import { borradorDe, porRenovar } from './renovar.ts'
import type { Atleta, Dieta, EnLote, ItemDieta, ItemRutina, Lote, Mensaje, Plan, Regla, Revision, Rutina } from './tipos.ts'

/* El caso de una persona, con las decisiones ya preparadas: qué cambia, por qué, con qué datos y cuándo se vuelve a mirar.
   Aquí no se aplica nada. Todo sale de lo registrado con reglas fijas, en el dispositivo, y lo firma el preparador. */

export type IdOpcion = 'mantener' | 'seguir' | 'datos' | 'kcal' | 'kcal-mitad' | 'pasos' | 'proteina' | 'estimulo' | 'ejercicio' | 'serie-mas' | 'serie-menos' | 'descarga' | 'bloque' | 'dia'
export interface CambioPlan { tipo: 'rutina' | 'dieta'; base: Plan & { id: string }; contenido: Rutina | Dieta; /** línea a línea, antes y después */ cambios: string[]; hasta?: string }
export interface Opcion {
  id: IdOpcion; area: Area; titulo: string; /** motivo concreto */ porque: string[]; /** con qué datos */ datos: string[]; confianza: { nivel: Confianza; por: string }
  limites: string[]; /** qué debería verse si acierta */ espera: string; dias: number; planes: CambioPlan[]; ficha?: Partial<Atleta>
  /** por si no se quiere tal cual: cuánto mueve */ n?: number; /** la apartó una regla suya */ fuera?: string
}
export interface Caso {
  f: Informe; conclusion: string; /** por qué no se puede aprobar sin leerlo */ freno: { que: string; frase?: string }[]; pide: string[]
  opciones: Opcion[]; elegida: IdOpcion; /** reglas suyas que han contado aquí */ reglas: string[]; confianza: { nivel: Confianza; falta: string[] }
  /** decisión anterior a la que ya le toca, con lo que se ha medido desde entonces */ anterior?: { q: Decision & { id: string }; medido: string }
}
const min = (s: string) => s[0]!.toLowerCase() + s.slice(1), y = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`

// ——— Dos, cuatro y ocho semanas ———
export interface Fila { t: string; v: (number | null)[]; di: (n: number) => string }
/** Los mismos datos a tres distancias: lo que cambia en dos semanas y no en ocho suele ser ruido */
export function comparativa(x: Expediente, ref: string): Fila[] {
  const ls = Array.from({ length: 8 }, (_, i) => sumar(lunes(ref), -7 * (i + 1))).filter((l) => l >= lunes(x.ficha.alta) && !enPausa(x, l)).map((l) => balance(x, l)), VENS = [2, 4, 8]
  const media = (g: (b: (typeof ls)[number]) => number | null) => VENS.map((n) => { const v = ls.slice(0, n).map(g).filter((q): q is number => q !== null); return v.length >= Math.min(2, n) && (n === 2 || ls.length > n / 2) ? v.reduce((a, b) => a + b, 0) / v.length : null })
  const ritmo = VENS.map((n) => { const ps = pesos(x.dias).filter((p) => p.fecha > sumar(ref, -7 * n) && p.fecha <= ref); if (ps.length < Math.max(5, n * 1.5) || diasEntre(ps[0]!.fecha, ps.at(-1)!.fecha) < 7 * n * 0.6) return null; const r = recta(ps); return ((r.b * 7) / r.media) * 100 })
  const filas: Fila[] = [
    { t: 'Ritmo de peso', v: ritmo, di: (n) => `${signo(n, 2)} %` }, { t: 'Entrenos', v: VENS.map((n) => ls.length > n / 2 || n === 2 ? adherencia(x, ref, n * 7)?.pct ?? null : null), di: (n) => `${num(n, 0)} %` },
    { t: 'Dieta', v: VENS.map((n) => ls.length > n / 2 || n === 2 ? adherenciaDieta(x, ref, n * 7)?.pct ?? null : null), di: (n) => `${num(n, 0)} %` },
    { t: 'Series por semana', v: media((b) => b.completas.length ? b.series : null), di: (n) => num(n, 0) }, { t: 'RIR medio', v: media((b) => b.rir), di: (n) => num(n, 1) },
    { t: 'Pasos al día', v: media((b) => b.pasos), di: (n) => num(n, 0) }, { t: 'Cardio por semana', v: media((b) => b.cardio), di: (n) => `${num(n, 0)} kcal` }, { t: 'Sueño', v: media((b) => b.sueno), di: (n) => `${num(n, 1)} h` },
    { t: 'Energía', v: media((b) => b.energia), di: (n) => `${num(n, 1)} de 10` }, { t: 'Hambre', v: media((b) => b.hambre), di: (n) => `${num(n, 1)} de 10` }, { t: 'Estrés', v: media((b) => b.estres), di: (n) => `${num(n, 1)} de 10` },
  ]
  return filas.filter((q) => q.v.some((n) => n !== null))
}

// ——— Ejercicio a ejercicio ———
export interface PorEjercicio { id: string; nombre: string; estado: 'sube' | 'igual' | 'baja' | 'poco'; pct: number | null; /** sesiones seguidas sin mejorar su mejor serie */ parado: number; ultima: string; proxima: string }
export function porEjercicio(x: Expediente, ej: Ejercicios, ref: string): PorEjercicio[] {
  if (!x.rutina) return []
  const t = new Map(tendencias(x, ej, ref).map((q) => [q.id, q.pct])), r = x.rutina.contenido, k = semanaBloque(r, ref)?.k ?? 0, baja = r.bloque?.semanas[k]?.descarga, vistos = new Set<string>()
  return r.dias.flatMap((d) => d.items).filter((i) => !i.tecnico && !vistos.has(i.ejercicioId) && vistos.add(i.ejercicioId)).flatMap((i): PorEjercicio[] => {
    const e = ej.get(i.ejercicioId); if (!e) return []
    const ev = evolucion(x.sesiones.filter((s) => s.fecha <= ref), e.id, cargaDe(x, e)).filter((q) => q.rm > 0), ult = ev.at(-1), pct = t.get(e.id) ?? null; let mejor = 0, parado = 0
    for (const q of ev) { if (q.rm > mejor * 1.004) { mejor = q.rm; parado = 0 } else parado++ }
    const p = propuesta(itemEn(i, k), e, ultimaVez(x.sesiones, e.id), 0, { ...(baja && { descarga: true }) })
    return [{ id: e.id, nombre: e.nombre, estado: pct === null ? 'poco' : pct >= 1 ? 'sube' : pct <= -3 ? 'baja' : 'igual', pct, parado, ultima: ult ? `${num(ult.mejor.kg, 2)} × ${ult.mejor.reps}${ult.mejor.rir === null ? '' : `, RIR ${ult.mejor.rir}`}` : '', proxima: p.texto }]
  }).sort((a, b) => ({ baja: 0, igual: 1, sube: 2, poco: 3 })[a.estado] - ({ baja: 0, igual: 1, sube: 2, poco: 3 })[b.estado] || (a.pct ?? 0) - (b.pct ?? 0))
}

// ——— Cambios sobre los planes, siempre sobre una copia ———
const otro = (r: Rutina, f: (i: ItemRutina, dia: string) => ItemRutina): Rutina => ({ ...r, dias: r.dias.map((d) => ({ ...d, items: d.items.map((i) => f(i, d.id)) })) })
/** Desde la semana que viene y sin tocar las de descarga, que llevan su propia dosis */
function desdeAhora(r: Rutina, i: ItemRutina, ref: string, f: (s: ReturnType<typeof todasLasSemanas>[number]) => ReturnType<typeof todasLasSemanas>[number]): ItemRutina { const n = semanasDe(r), k = semanaBloque(r, ref)?.k ?? 0; return conSemanas(i, todasLasSemanas(i, n).map((p, w) => (r.bloque && w <= k && n > 1 && k < n - 1) || r.bloque?.semanas[w]?.descarga ? p : f(p))) }
/** Otro rango de repeticiones en el mismo ejercicio: lo pesado pasa a medio y lo ligero, a algo más de carga */
export function cambiaRango(r: Rutina, ejercicioId: string, ref: string): Rutina { return otro(r, (i) => i.ejercicioId !== ejercicioId || i.tecnico ? i : desdeAhora(r, i, ref, (p) => ({ ...p, series: p.series.map((s) => { if (s.amrap || s.seg) return s; const m = s.repMin <= 7 ? [8, 10] : s.repMin <= 10 ? [6, 8] : [8, 12]; return { ...s, repMin: m[0]!, repMax: m[1]! } }) }))) }
export function masSeries(r: Rutina, itemId: string, n: 1 | -1, ref: string): Rutina { return otro(r, (i) => i.id !== itemId ? i : desdeAhora(r, i, ref, (p) => !p.series.length ? p : n > 0 ? { ...p, series: [...p.series, { ...p.series.at(-1)! }] } : p.series.length > 1 ? { ...p, series: p.series.slice(0, -1) } : p)) }
/** La semana que viene, de descarga. En un bloque se marca esa semana; sin bloque, empieza uno de cuatro con la primera suave. */
export function semanaSuave(r: Rutina, ref: string): Rutina | null {
  const l = sumar(lunes(ref), 7), d = semanaBloque(r, l)
  if (r.bloque) { if (!d || d.antes || l > sumar(r.bloque.inicio, r.bloque.semanas.length * 7 - 1) || r.bloque.semanas[d.k]?.descarga) return null; const n = semanasDe(r); return { ...otro(r, (i) => conSemanas(i, todasLasSemanas(i, n).map((p, w) => w === d.k ? pautaDescarga(p) : p))), bloque: { ...r.bloque, semanas: r.bloque.semanas.map((s, w) => w === d.k ? { ...s, nombre: 'Descarga', descarga: true } : s) } } }
  const b = conBloque(r, 4, l, false); return { ...otro(b, (i) => conSemanas(i, todasLasSemanas(i, 4).map((p, w) => w ? p : pautaDescarga(p)))), bloque: { ...b.bloque!, semanas: b.bloque!.semanas.map((s, w) => w ? s : { ...s, nombre: 'Descarga', descarga: true }) } }
}
/** El que más se le parece y ya sabe hacer con su material: el mismo músculo, sin repetir uno que ya tiene */
export function sustituto(r: Rutina, ejercicioId: string, ej: Ejercicios, /** si algo molesta, nada con barra: se ajusta peor el agarre y el recorrido */ suave = false): string | null {
  const e = ej.get(ejercicioId), tiene = new Set(r.dias.flatMap((d) => d.items.map((i) => i.ejercicioId))), material = new Set([...tiene].map((id) => ej.get(id)?.equipo)); if (!e) return null
  return [...ej.values()].filter((q) => q.id !== e.id && !tiene.has(q.id) && (suave ? q.equipo === 'máquina' || q.equipo === 'polea' || q.equipo === 'mancuernas' : material.has(q.equipo)) && q.primarios[0] === e.primarios[0]).map((q) => ({ q, n: equivalencia(e, q) + (q.equipo !== e.equipo ? 4 : 0) })).sort((a, b) => b.n - a.n || a.q.nombre.localeCompare(b.q.nombre))[0]?.q.id ?? null
}
export const cambiaEjercicio = (r: Rutina, de: string, a: string): Rutina => otro(r, (i) => i.ejercicioId === de ? (({ nota: _n, textos: _t, ...q }) => ({ ...q, ejercicioId: a }))(i) : i)
/** Más proteína con los alimentos que ya come y la misma energía: lo que sube por un lado se quita de hidratos */
export function subeProteina(dieta: Dieta, gramos: number, al: Alimentos): Dieta {
  if ((dieta.modo ?? 'cerrada') !== 'cerrada') return { ...dieta, dias: dieta.dias.map((d) => d.meta ? { ...d, meta: { ...d.meta, p: Math.round(d.meta.p + gramos), h: Math.max(0, Math.round(d.meta.h - gramos)) } } : d) }
  const dias = dieta.dias.map((d) => { if (d.libre) return d; const es = (i: ItemDieta) => al.get(i.alimentoId)?.grupo === 'proteína', tot = d.comidas.flatMap((c) => c.items).filter(es).reduce((a, i) => a + (al.get(i.alimentoId)!.p * i.gramos) / 100, 0); if (!tot) return d; const f = Math.min(0.5, gramos / tot)
    const comidas = d.comidas.map((c) => ({ ...c, items: c.items.map((i) => { if (!es(i)) return i; const a = al.get(i.alimentoId)!, paso = a.unidad ? a.unidad.gramos / 2 : 5, g = Math.max(paso, Math.round((i.gramos * (1 + f)) / paso) * paso); return { ...i, gramos: Math.round(g * 10) / 10 } }) })), mas = macrosDia({ ...d, comidas }, al).kcal - macrosDia(d, al).kcal
    return aplicaAjuste({ ...dieta, dias: [{ ...d, comidas }] }, -mas, al).dieta.dias[0]! })
  return { ...dieta, dias }
}
const proteinaPlan = (d: Dieta, al: Alimentos) => { const v = d.dias.filter((q) => !q.fechas?.length || q.cuando).map((q) => (d.modo ?? 'cerrada') !== 'cerrada' || q.libre ? q.meta?.p ?? 0 : macrosDia(q, al).p).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }

// ——— El caso ———
const regla = (rs: Regla[], que: Regla['que'], de?: string) => rs.find((r) => r.activa && r.que === que && (de === undefined || !r.de || r.de === de))
const FAMILIA: Record<IdOpcion, string> = { mantener: 'mantener', seguir: 'mantener', datos: 'datos', kcal: 'kcal', 'kcal-mitad': 'kcal', pasos: 'kcal', proteina: 'proteina', estimulo: 'estimulo', ejercicio: 'estimulo', 'serie-mas': 'volumen', 'serie-menos': 'volumen', descarga: 'descarga', bloque: 'bloque', dia: 'dia' }
export const familia = (id: string) => FAMILIA[id as IdOpcion] ?? id
/** Cómo se llama cada familia al hablar de ella en una regla */
export const FAMILIAS: Record<string, string> = { kcal: 'los ajustes de calorías', proteina: 'subir la proteína', estimulo: 'cambiar el rango o el ejercicio', volumen: 'mover series', descarga: 'las descargas', bloque: 'el bloque siguiente', dia: 'mover días', datos: 'pedir datos', mantener: 'mantener el plan' }

export function caso(x: Expediente, ej: Ejercicios, al: Alimentos, ref: string, { rev, mensajes = [], reglas = [] }: { rev?: (Revision & { id: string }) | undefined; /** suyos y sin leer */ mensajes?: Pick<Mensaje, 'texto' | 'creado'>[]; reglas?: Regla[] } = {}): Caso {
  const f = informe(x, ej, al, ref), conf = confianza(f, x), O: Opcion[] = [], usadas: string[] = [], n1 = x.ficha.nombre.split(' ')[0]!, servicio = x.ficha.servicio ?? 'completo', multi = esMulti(x), kg = f.semanas.findLast((s) => s.peso !== null)?.peso ?? null
  const usa = (r: Regla | undefined, di: string) => { if (r && !usadas.includes(di)) usadas.push(di); return r }
  const textos = [rev?.comentario, rev?.molestias, ...mensajes.map((m) => m.texto)], mol = [molestia(rev?.molestias), f.senales.find((s) => s.id === 'molestia' && !s.hasta)?.detalle].filter(Boolean)[0]
  // Lo que pide leerlo una persona antes de decidir nada
  const freno: Caso['freno'] = [], para = (que: string, frase?: string) => { if (!freno.some((q) => q.que === que)) freno.push({ que, ...(frase && { frase }) }) }
  if (mol) para('Cuenta una molestia', molestia(rev?.molestias) || mol)
  for (const t of textos) for (const s of serio(t)) para(s.que, s.frase)
  const pausa = x.pausas.find((p) => p.desde <= ref && p.hasta >= ref && (p.motivo === 'lesion' || p.motivo === 'enfermedad')); if (pausa) para(pausa.motivo === 'lesion' ? 'Está de baja por una lesión' : 'Está con una enfermedad', pausa.nota)
  const fat = enPausa(x, ref) || servicio === 'dieta' ? [] : senalesFatiga(x, ej, ref); if (fat.length >= 3) para('Varias señales de cansancio a la vez', `${y(fat)}.`)
  const rit = pesos(x.dias).filter((p) => p.fecha > sumar(ref, -21) && p.fecha <= ref), r3 = rit.length >= 6 && diasEntre(rit[0]!.fecha, rit.at(-1)!.fecha) >= 12 ? recta(rit) : null, pct = r3 && ((r3.b * 7) / r3.media) * 100
  if (pct !== null && pct <= -1.5) para('Pierde peso muy deprisa', `${signo(pct, 2)} % por semana en las tres últimas.`)
  if (rev && f.cobertura.sesiones === 0 && x.rutina && !multi && /\b(entrenad[oa]|entrenos? (?:bien|perfect|genial|complet))/i.test(rev.comentario ?? '')) para('Lo que cuenta y lo que hay apuntado no cuadran', 'Habla de sus entrenos, pero no hay ninguno registrado en dos semanas.')
  const dt = adherenciaDieta(x, ref); if (rev && dt && dt.pct >= 90 && pct !== null && x.ficha.ritmo[1] < 0 && pct > 0.3) para('Los datos se contradicen', `Marca el ${dt.pct} % de la dieta y el peso sube ${signo(pct, 2)} % por semana.`)

  const base = { limites: [] as string[], planes: [] as CambioPlan[] }, plazo = (id: IdOpcion, n: number) => { const r = regla(reglas, 'plazo', familia(id)); return r?.n ? (usa(r, `Revisar a los ${r.n} días`), r.n) : n }
  const pon = (o: Omit<Opcion, 'limites' | 'planes'> & Partial<Pick<Opcion, 'limites' | 'planes'>>) => { const r = regla(reglas, 'sin', familia(o.id)); O.push({ ...base, ...o, dias: plazo(o.id, o.dias), ...(r?.de && { fuera: `Regla tuya: no proponer ${FAMILIAS[r.de] ?? r.de}` }) }) }
  const cambia = (tipo: 'rutina' | 'dieta', contenido: Rutina | Dieta, hasta?: string): CambioPlan => { const b = (tipo === 'rutina' ? x.rutina : x.dieta)!; const cs = diferencias(b.contenido, contenido, tipo, ej, al); return { tipo, base: b, contenido, cambios: hasta && hasta !== b.hasta ? [`Vale hasta el ${corta(hasta)}${b.hasta ? `, antes hasta el ${corta(b.hasta)}` : ''}.`, ...cs] : cs, ...((hasta ?? b.hasta) && { hasta: hasta ?? b.hasta }) } }
  const de = (id: string) => f.propuestas.find((p) => p.id === id), vale = (q: CambioPlan) => q.cambios.length > 0, datosN = conf.nivel

  // Dieta
  const aj = servicio !== 'entreno' && !enPausa(x, ref) ? ajusteDieta(x, al, ref) : null, kb = x.dieta && kcalPlan(x.dieta.contenido, al)
  const rg = regla(reglas, 'registros'), pocos = !!rg?.n && Math.min(f.cobertura.dieta, f.cobertura.peso) < rg.n
  if (aj?.estado === 'ajustar' && pocos) usa(rg, `Sin tocar la dieta: pides ${rg!.n} días de peso y comida en dos semanas y hay ${Math.min(f.cobertura.dieta, f.cobertura.peso)}`)
  if (aj?.estado === 'ajustar' && x.dieta && !pocos) {
    const tope = regla(reglas, 'tope'), suelo = regla(reglas, 'suelo'), raw = aj.delta!, topado = tope?.n && Math.abs(raw) > tope.n ? (usa(tope, `Como mucho ${num(tope.n, 0)} kcal por cambio`), Math.sign(raw) * tope.n) : raw, margen = aj.mantiene!.mas, nivel: Confianza = margen <= 160 && f.cobertura.dieta >= 10 ? 'alta' : margen <= 280 && f.cobertura.dieta >= 7 ? 'media' : 'baja'
    const pone = (id: 'kcal' | 'kcal-mitad', d0: number) => { const s = aplicaAjuste(x.dieta!.contenido, d0, al), c = cambia('dieta', s.dieta), fin = kb !== null && kb !== undefined ? kb + s.delta : null; if (!vale(c) || Math.abs(s.delta) < 30) return; if (suelo?.n && fin !== null && fin < suelo.n) { usa(suelo, `Nunca menos de ${num(suelo.n, 0)} kcal`); return }
      pon({ id, area: 'dieta', titulo: `${s.delta > 0 ? 'Subir' : 'Bajar'} ${num(Math.abs(s.delta), 0)} kcal al día`, n: s.delta, porque: [aj.texto], datos: [`Come ${num(aj.come!, 0)} kcal de media`, `Su peso se mantendría con ${num(aj.mantiene!.kcal, 0)} ± ${num(margen, 0)}`, `${signo(aj.ritmo!.pct, 2)} % por semana en tres semanas`, ...(dt ? [`${dt.pct} % de la dieta cumplida`] : [])], confianza: { nivel, por: `${f.cobertura.peso} pesajes y ${f.cobertura.dieta} días de comida en 14 días; la cuenta puede bailar ${num(margen, 0)} kcal` },
        limites: ['Sale de lo que apunta: si falta comida por apuntar, la cuenta se queda corta.', 'Solo se mueven los hidratos. Proteína, grasa, verdura y sus alimentos de siempre no cambian.', ...(id === 'kcal-mitad' ? ['Puede quedarse corto y pedir otro paso en dos semanas.'] : [])], espera: `Que el peso entre entre ${signo(x.ficha.ritmo[0])} y ${signo(x.ficha.ritmo[1])} % por semana`, dias: 14, planes: [c] }) }
    pone('kcal', topado); if (Math.abs(topado) >= 100) pone('kcal-mitad', Math.round(topado / 2 / 25) * 25)
    const pa = f.semanas.slice(-3).map((s) => s.pasos).filter((q): q is number => q !== null), mp = pa.length ? pa.reduce((a, b) => a + b, 0) / pa.length : null
    if (topado < 0 && mp !== null && mp < 13000) { const meta = Math.round((Math.max(mp, x.ficha.pasos ?? 0) + 1500) / 500) * 500; pon({ id: 'pasos', area: 'dieta', titulo: `Subir los pasos a ${num(meta, 0)} y no tocar la dieta`, n: meta, porque: ['Gastar algo más en vez de comer menos.', aj.texto], datos: [`Anda ${num(mp, 0)} pasos de media`, x.ficha.pasos ? `Su objetivo es de ${num(x.ficha.pasos, 0)}` : 'No tiene objetivo de pasos'], confianza: { nivel: pa.length >= 3 && nivel !== 'baja' ? 'media' : 'baja', por: 'Los pasos que apunta son reales; lo que gastan de más es solo una estimación' }, limites: ['1.500 pasos vienen a ser entre 40 y 80 kcal: el efecto es menor que el de la dieta.', 'Depende de que tenga tiempo para andarlos.'], espera: 'Que el peso retome el ritmo sin más hambre', dias: 14, ficha: { pasos: meta } }) }
  } else if (aj?.estado === 'limite' && x.dieta) { const mp = f.semanas.findLast((s) => s.pasos !== null)?.pasos ?? null; if (mp !== null && mp < 13000) { const meta = Math.round((Math.max(mp, x.ficha.pasos ?? 0) + 1500) / 500) * 500; pon({ id: 'pasos', area: 'dieta', titulo: `Subir los pasos a ${num(meta, 0)}`, n: meta, porque: [aj.texto], datos: [`Anda ${num(mp, 0)} pasos de media`], confianza: { nivel: 'baja', por: 'Lo que gastan los pasos es una estimación' }, limites: ['La energía ya está en el límite: si no basta, toca parar unas semanas a mantenimiento.'], espera: 'Que el peso siga bajando sin quitar comida', dias: 14, ficha: { pasos: meta } }) } }
  const rp = regla(reglas, 'proteina'), pp = x.dieta && servicio !== 'entreno' ? proteinaPlan(x.dieta.contenido, al) : null, pide = rp?.n ?? 1.6
  if (pp && kg && pp / kg < pide - 0.05) { const g = Math.round(Math.min(40, pide * kg - pp)), c = cambia('dieta', subeProteina(x.dieta!.contenido, g, al)); if (vale(c)) { if (rp) usa(rp, `Al menos ${num(pide, 1)} g de proteína por kilo`); pon({ id: 'proteina', area: 'dieta', titulo: `Subir unos ${g} g la proteína, con la misma energía`, n: g, porque: [`Su plan lleva ${num(pp, 0)} g al día: ${num(pp / kg, 1)} por kilo, por debajo de ${num(pide, 1)}.`], datos: [`Peso medio de ${num(kg, 1)} kg`], confianza: { nivel: 'media', por: 'La cuenta del plan es exacta; cuánto le hará notar, no' }, limites: ['Lo que sube la proteína se quita de hidratos: puede notar menos energía al entrenar.', ...(rp ? [] : ['El mínimo de 1,6 g por kilo es el que trae la app. Cámbialo en tus reglas.'])], espera: 'Menos hambre y la fuerza igual o mejor', dias: 14, planes: [c] }) } }

  // Entreno
  if (x.rutina && servicio !== 'dieta' && !enPausa(x, ref)) {
    const r = x.rutina.contenido, es = porEjercicio(x, ej, ref), items = r.dias.flatMap((d) => d.items), sv = semanaSuave(r, ref)
    const duele = mol ? items.map((i) => ej.get(i.ejercicioId)).filter((e): e is NonNullable<typeof e> => !!e).find((e) => { const t = mol.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return e.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ').filter((w) => w.length > 4 || w === 'remo').slice(0, 1).some((w) => t.includes(w)) }) : undefined
    if (duele) { const s = sustituto(r, duele.id, ej, true); if (s) { const c = cambia('rutina', cambiaEjercicio(r, duele.id, s)); pon({ id: 'ejercicio', area: 'tecnica', titulo: `Cambiar ${min(duele.nombre)} por ${min(ej.get(s)!.nombre)}`, porque: [`Nombra ese ejercicio al contar la molestia: «${mol!.slice(0, 120)}»`], datos: [`Mismo músculo principal: ${min(nombreM(duele.primarios[0]!))}`, 'Sin barra: deja ajustar el agarre y el recorrido'], confianza: { nivel: 'baja', por: 'La app no sabe si el nuevo le molestará: solo que trabaja lo mismo' }, limites: ['La app no diagnostica. Si es intensa, nueva o no cede, que la vea un profesional sanitario.', 'Pierde la referencia de cargas: empieza suave.'], espera: 'Que pueda entrenar ese músculo sin molestia', dias: 7, planes: [c] }) } }
    if (de('recuperar') && sv && !mol) { const p = de('recuperar')!; pon({ id: 'descarga', area: 'recuperacion', titulo: 'Semana de descarga desde el lunes', porque: p.porque, datos: fat.map((t) => t.replace(/^./, (q) => q.toUpperCase())), confianza: { nivel: fat.length >= 3 ? 'media' : 'baja', por: `${fat.length} señales a la vez; el sueño, el trabajo o la dieta pueden explicarlas igual` }, limites: [p.limite, 'Baja un 40 % las series y deja dos repeticiones más en reserva.', ...(multi ? ['Solo toca el gimnasio: la carrera, el agua y lo demás siguen como están.'] : [])], espera: 'Que duerma mejor y recupere las cargas', dias: 10, planes: [cambia('rutina', sv)] }) }
    const falla = repetidas(x, ref).find((q) => q.id.startsWith('dia:')), dn = falla && +falla.id.slice(4), dd = dn && r.dias.find((q) => q.dia === dn)
    if (falla && dd && de('encajar')) { const ocupados = new Set([...r.dias.map((q) => q.dia), ...(r.otras ?? []).map((q) => q.dia)]), otroDia = [1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, n: x.sesiones.filter((s) => s.fin && s.fecha > sumar(ref, -56) && diaSemana(s.fecha) === k).length })).filter((q) => !ocupados.has(q.k)).sort((a, b) => b.n - a.n || Math.abs(a.k - dn) - Math.abs(b.k - dn))[0]
      if (otroDia) { const c = cambia('rutina', { ...r, dias: r.dias.map((q) => q === dd ? { ...q, dia: otroDia.k } : q) }); pon({ id: 'dia', area: 'plan', titulo: `Pasar ${dd.nombre} del ${DIAS[dn - 1]!.toLowerCase()} al ${DIAS[otroDia.k - 1]!.toLowerCase()}`, porque: [`${falla.dice}: ${falla.veces} de ${falla.de} semanas.`], datos: de('encajar')!.porque, confianza: { nivel: otroDia.n >= 2 ? 'media' : 'baja', por: otroDia.n >= 2 ? `Ese día ya ha entrenado ${otroDia.n} veces en ocho semanas` : 'No se sabe si ese día le viene bien: pregúntaselo' }, limites: ['Antes de moverlo conviene saber por qué no llega.', 'Mira que no se junten dos sesiones duras seguidas.'], espera: 'Que haga al menos tres de cada cuatro entrenos', dias: 14, planes: [c] }) } }
    const est = de('estanca'), baja = x.ficha.ritmo[1] <= 0, rq = regla(reglas, 'parado'), espera = rq?.n ?? 3
    if (est && !baja && !mol) {
      const p = es.filter((q) => q.estado === 'igual' && q.parado >= espera).sort((a, b) => b.parado - a.parado)[0] ?? (rq ? undefined : es.find((q) => q.estado === 'igual'))
      if (rq) usa(rq, `Cambiar un ejercicio desde ${espera} sesiones sin mejorar`)
      if (p) { const c = cambia('rutina', cambiaRango(r, p.id, ref)); if (vale(c)) pon({ id: 'estimulo', area: 'entreno', titulo: `Otro rango de repeticiones en ${min(p.nombre)}`, porque: [`${p.parado >= 3 ? `Lleva ${p.parado} sesiones sin mejorar su mejor serie` : 'No mejora en tres semanas'}: última, ${p.ultima}.`, ...est.porque.slice(0, 1)], datos: [`${p.pct === null ? 'Sin comparar' : `${signo(p.pct)} %`} en tres semanas frente a las tres anteriores`, ...(f.cobertura.rir !== null ? [`RIR apuntado en el ${f.cobertura.rir} % de las series`] : [])], confianza: { nivel: p.parado >= 4 && (f.cobertura.rir ?? 0) >= 70 ? 'media' : 'baja', por: 'Un ejercicio parado se parece mucho a una mala racha' }, limites: [est.limite, 'Las cargas cambian: la primera semana es para encontrar la nueva.'], espera: 'Que vuelva a sumar repeticiones o kilos', dias: 21, planes: [c] })
        const s = sustituto(r, p.id, ej); if (s) { const q = cambia('rutina', cambiaEjercicio(r, p.id, s)); if (vale(q) && !duele) pon({ id: 'ejercicio', area: 'entreno', titulo: `Cambiar ${min(p.nombre)} por ${min(ej.get(s)!.nombre)}`, porque: [`${p.parado >= 3 ? `${p.parado} sesiones sin mejorar` : 'No mejora en tres semanas'}.`], datos: [`Mismo músculo principal: ${min(nombreM(ej.get(p.id)!.primarios[0]!))}`, 'Con material que ya usa'], confianza: { nivel: 'baja', por: 'Un ejercicio nuevo siempre sube al principio: no demuestra que sea mejor' }, limites: ['Pierde la referencia de cargas de ese ejercicio.', est.limite], espera: 'Que ese músculo vuelva a progresar', dias: 28, planes: [q] }) } }
    }
    const fv = !mol && fat.length < 2 && (de('volumen') || de('estanca')) ? volumenFuera(x, ej, ref)[0] : undefined
    if (fv) { const suyos = items.filter((i) => !i.tecnico && ej.get(i.ejercicioId)?.primarios.includes(fv.m)), it = [...suyos].sort((a, b) => fv.alto ? b.series - a.series : a.series - b.series)[0]; if (it) { const c = cambia('rutina', masSeries(r, it.id, fv.alto ? -1 : 1, ref)); if (vale(c)) pon({ id: fv.alto ? 'serie-menos' : 'serie-mas', area: 'entreno', titulo: `Una serie ${fv.alto ? 'menos' : 'más'} de ${min(nombreM(fv.m))} por semana`, porque: [`Hace ${num(fv.v)} series por semana y tu rango es de ${fv.rango[0]} a ${fv.rango[1]}.`], datos: [`Media de ${fv.semanas} semanas completas`, `Se ${fv.alto ? 'quita' : 'añade'} en ${min(ej.get(it.ejercicioId)!.nombre)}`], confianza: { nivel: fv.semanas >= 4 ? 'media' : 'baja', por: 'Las series son las que ha hecho; el rango lo pusiste tú en su ficha' }, limites: ['Cuenta 1 por serie directa y 0,5 por indirecta.', ...(multi ? ['También corre, nada o compite: lo que hace fuera no está en estas series.'] : [])], espera: fv.alto ? 'Que progrese igual con menos trabajo' : 'Que progrese y se recupere bien', dias: 28, planes: [c] }) } }
    const ren = porRenovar([x], ref, 14).find((p) => p.tipo === 'rutina')
    if (ren) { const b = borradorDe(ren, new Date().toISOString()), p = es.filter((q) => q.estado === 'igual' && q.parado >= 3).slice(0, 2); let c = b.contenido as Rutina; if (!baja && !mol) for (const q of p) c = cambiaRango(c, q.id, sumar(ren.desde, -7)); pon({ id: 'bloque', area: 'plan', titulo: `Bloque siguiente, del ${corta(ren.desde)} al ${corta(ren.hasta)}`, porque: [`El de ahora ${ren.fin < ref ? 'terminó' : 'termina'} el ${corta(ren.fin)} y no hay otro aprobado.`], datos: [`Suben ${es.filter((q) => q.estado === 'sube').length} de ${es.filter((q) => q.estado !== 'poco').length} ejercicios con datos`, ...(p.length && !baja ? [`Cambia el rango de ${y(p.map((q) => min(q.nombre)))}, que no avanzaba${p.length > 1 ? 'n' : ''}`] : ['Mismos ejercicios: lo que funciona se queda'])], confianza: { nivel: datosN === 'alta' ? 'media' : 'baja', por: 'Parte de tu propia rutina: repite tu estructura con fechas nuevas' }, limites: ['Es tu bloque anterior con lo justo cambiado. Si quieres otra fase, prepárala en el editor o con una plantilla.', ...(multi ? ['Lleva también sus sesiones de fuera del gimnasio, iguales.'] : [])], espera: 'Que empiece el bloque sin una semana vacía', dias: 21, planes: [cambia('rutina', c, ren.hasta)] }) }
  }

  // Siempre se puede dejar como está, mirarlo antes o pedir lo que falta
  const pf = f.propuestas.find((p) => p.id === 'mantener'), bien = f.estado === 'bien'
  pon({ id: 'mantener', area: 'mantener', titulo: 'Mantener el plan', porque: pf?.porque ?? [f.frase], datos: f.senales.filter((s) => s.tono === 'bien').slice(0, 3).map((s) => s.titulo), confianza: { nivel: datosN, por: conf.falta.length ? `Falta: ${conf.falta.join(', ')}` : 'Hay registros suficientes de peso, comida y entrenos' }, limites: [bien ? 'Cambiar algo que funciona quita la posibilidad de saber qué lo hacía funcionar.' : 'Si lo que hoy llama la atención se repite, no se habrá hecho nada todavía.'], espera: bien ? 'Que siga igual de bien' : 'Si lo de hoy se repite o era una semana suelta', dias: bien ? 14 : 7 })
  pon({ id: 'seguir', area: 'mantener', titulo: 'Mantener y mirarlo en tres días', porque: ['No esperar a la próxima revisión.'], datos: f.senales.filter((s) => s.tono === 'alerta' || s.tono === 'mira').slice(0, 3).map((s) => s.titulo), confianza: { nivel: datosN, por: 'No cambia nada: solo adelanta el seguimiento' }, limites: ['Tres días no bastan para ver un cambio de peso.'], espera: 'Saber cómo sigue antes de decidir', dias: 3 })
  const falta = f.senales.find((s) => s.id === 'faltan'); pon({ id: 'datos', area: 'datos', titulo: 'Pedirle información', porque: [falta ? falta.detalle.replace(' Las conclusiones sobre eso valen menos.', '') : 'Hay algo que los datos no aclaran.'], datos: conf.falta, confianza: { nivel: 'alta', por: 'Preguntar no cambia nada de su plan' }, limites: ['Que falten registros no quiere decir que no lo haya hecho.'], espera: 'Tener con qué decidir', dias: 7 })

  // Cuál va delante
  const acaba = O.some((o) => o.id === 'bloque') && !!porRenovar([x], ref, 7).find((p) => p.tipo === 'rutina'), orden: IdOpcion[] = [...(acaba ? ['bloque' as const] : []), 'descarga', 'kcal', 'kcal-mitad', 'pasos', 'bloque', 'dia', 'estimulo', 'serie-menos', 'serie-mas', 'proteina', 'ejercicio'], hay = (id: IdOpcion) => O.find((o) => o.id === id && !o.fuera)
  let elegida: IdOpcion = freno.length ? 'seguir' : falta && datosN === 'baja' ? 'datos' : 'mantener'
  if (!freno.length && !(falta && datosN === 'baja')) { const espera = decisiones(x.notas).find((q) => !q.resultado && q.fecha > ref && /^Ajustar/.test(q.accion)), rc = regla(reglas, 'confianza'), NV = { baja: 0, media: 1, alta: 2 }, va = orden.find((id) => hay(id) && (!rc?.n || id === 'bloque' || NV[hay(id)!.confianza.nivel] >= rc.n || (usa(rc, `Solo propone cambios con confianza ${rc.n === 2 ? 'alta' : 'media o alta'}`), false)) && !(espera && id !== 'bloque') && (id !== 'proteina' || !!rp)); if (va) elegida = va
    if (elegida === 'kcal' && regla(reglas, 'mitad', 'kcal') && hay('kcal-mitad')) { usa(regla(reglas, 'mitad', 'kcal'), 'Hacer la mitad del ajuste que sale de las cuentas'); elegida = 'kcal-mitad' }
    if (familia(elegida) === 'kcal' && regla(reglas, 'pasos') && hay('pasos')) { usa(regla(reglas, 'pasos'), 'Antes más pasos que menos comida'); elegida = 'pasos' } }
  for (const r of reglas) if (r.activa && r.que === 'texto' && r.t) usadas.push(r.t)
  const ab = decisiones(x.notas).find((q) => !q.resultado && q.fecha <= ref), e = ab && efecto(x, sumar(ab.semana, 7), ref, ej), medido = e ? lineas(e).slice(0, 4).map((l) => `${l.t}: ${l.antes} → ${l.ahora}`).join('. ') : ''
  const alto = O.find((o) => o.id === elegida)!
  const conclusion = freno.length ? `${freno[0]!.que}. Léelo antes de decidir nada.` : elegida === 'mantener' ? `${n1} va ${bien ? 'bien: mantener' : 'aceptablemente: mantener y observar'}.` : elegida === 'datos' ? `No hay datos para decidir por ${n1}: pídele lo que falta.` : `Propuesta: ${min(alto.titulo)}.`
  return { f, conclusion, freno, pide: [...new Set(textos.flatMap((t) => preguntas(t)))], opciones: O.sort((a, b) => Number(b.id === elegida) - Number(a.id === elegida) || Number(!!a.fuera) - Number(!!b.fuera)), elegida, reglas: usadas, confianza: conf, ...(ab && { anterior: { q: ab, medido } }) }
}

// ——— Varias a la vez ———
/** Lo que toca cada una: dos cambios del mismo plan no se pueden publicar juntos, uno de dieta y otro de entreno sí */
export const toca = (o: Opcion): 'rutina' | 'dieta' | 'nada' => o.planes[0]?.tipo ?? (o.ficha ? 'dieta' : 'nada')
/** Pone o quita una. La que toca lo mismo sale; las que no cambian nada van solas. */
export function junta(os: Opcion[], o: Opcion): Opcion[] {
  if (os.some((q) => q.id === o.id)) return os.length > 1 ? os.filter((q) => q.id !== o.id) : os
  return toca(o) === 'nada' ? [o] : [...os.filter((q) => toca(q) !== 'nada' && toca(q) !== toca(o)), o]
}
/** El mismo ajuste de energía con otra cantidad, con la dieta entera rehecha */
export function conKcal(o: Opcion, n: number, ej: Ejercicios, al: Alimentos): Opcion {
  const b = o.planes[0]!, s = aplicaAjuste(b.base.contenido as Dieta, n, al)
  return { ...o, n: s.delta, titulo: s.delta ? `${s.delta > 0 ? 'Subir' : 'Bajar'} ${num(Math.abs(s.delta), 0)} kcal al día` : 'Dejar la energía como está', planes: [{ ...b, contenido: s.dieta, cambios: diferencias(b.base.contenido, s.dieta, 'dieta', ej, al) }] }
}

// ——— Lo que se le dice ———
const dos = (n: number, ...ops: string[]) => ops[n % ops.length]!
/** El cambio contado a quien lo va a hacer: con sus cifras y sin nombres internos */
export function explica(o: Opcion, k = 0): string {
  const c = o.planes[0]?.cambios ?? [], g = c.map((t) => /: (.+?), de ([\d.,]+) a ([\d.,]+) g\.$/.exec(t)).filter((m): m is RegExpExecArray => !!m), unicos = [...new Map(g.map((m) => [m[1]!, `${m[1]!.toLowerCase()}, de ${m[2]} a ${m[3]} g`])).values()].slice(0, 3), l = o.dias >= 14 ? `en ${['', 'una semana', 'dos semanas', 'tres semanas', 'cuatro semanas'][Math.round(o.dias / 7)] ?? `${Math.round(o.dias / 7)} semanas`}` : o.dias === 7 ? 'en una semana' : `en ${o.dias} días`
  switch (o.id) {
    case 'mantener': return dos(k, 'Mantenemos el plan tal cual.', 'Seguimos igual: no toco nada.', 'El plan se queda como está.')
    case 'seguir': return `De momento no cambio nada. Te escribo ${l} para ver cómo sigues.`
    case 'datos': return 'Para decidir bien necesito algo más de información.'
    case 'kcal': case 'kcal-mitad': return `Te ${o.n! > 0 ? 'subo' : 'bajo'} ${num(Math.abs(o.n!), 0)} kcal al día, solo en hidratos${unicos.length ? `: ${y(unicos)}` : ''}. Lo demás sigue igual. Lo miramos ${l}.`
    case 'pasos': return `La dieta no la toco. Vamos a subir los pasos a ${num(o.n!, 0)} al día. Lo miramos ${l}.`
    case 'proteina': return `Te subo un poco la proteína con la misma energía${unicos.length ? `: ${y(unicos)}` : ''}. Lo miramos ${l}.`
    case 'descarga': return 'La semana que viene bajamos el ritmo: menos series y sin apurar. Es parte del plan, no un paso atrás.'
    case 'bloque': return `Ya tienes preparado el bloque siguiente, ${min(o.titulo.replace('Bloque siguiente, ', ''))}.`
    case 'estimulo': return `Cambio las repeticiones en ${min(o.titulo.replace('Otro rango de repeticiones en ', ''))} para que vuelva a avanzar. La primera semana busca el peso con calma.`
    case 'ejercicio': return `${o.titulo.replace('Cambiar', 'Te cambio')}. Empieza suave hasta encontrar tu peso.`
    case 'dia': return `${o.titulo.replace('Pasar', 'Paso')}, a ver si así te encaja mejor. Si ese día no te viene bien, dímelo.`
    default: return `${o.titulo.replace('Una serie', 'Te pongo una serie')}.`
  }
}
const DATO: [RegExp, string][] = [[/peso/i, '¿Puedes pesarte en ayunas al menos cuatro días esta semana?'], [/comidas/i, 'Marca las comidas aunque no hayan salido perfectas: me sirve igual.'], [/rir/i, 'Apunta el RIR de cada serie, aunque sea a ojo.'], [/entrenos|sesi/i, '¿Has podido entrenar? Si lo has hecho y no lo apuntaste, dímelo.']]
/** El mensaje entero: lo que dicen sus datos, la decisión y cómo sigue. Es un borrador: sale cuando lo aprueba. */
export function mensajeDe(x: Expediente, c: Caso, os: Opcion[], ej: Ejercicios, { rev, reglas = [] }: { rev?: (Revision & { id: string }) | undefined; reglas?: Regla[] } = {}): string {
  const n1 = x.ficha.nombre.split(' ')[0]!, k = rev ? Math.round(Date.parse(rev.semana) / 6048e5) : 0, pon = (r?: Regla) => r?.t?.replace(/\{nombre\}/g, n1).trim(), saludo = pon(regla(reglas, 'saludo')), cierre = pon(regla(reglas, 'cierre'))
  const cuerpo = rev ? respuestaPropuesta(x, rev, ej) : `${n1}, he mirado tus datos.`, pideDatos = os.some((o) => o.id === 'datos') ? DATO.filter(([r]) => c.confianza.falta.some((t) => r.test(t)) || r.test(c.f.senales.find((s) => s.id === 'faltan')?.detalle ?? '')).map(([, t]) => t) : []
  // donde hay que leer despacio no se escribe nada por él; y sin revisión que contestar ni cambios, no hace falta escribirle
  if (c.freno.length || !rev && os.every((o) => o.id === 'mantener')) return ''
  const texto = [cuerpo, ...os.map((o) => explica(o, k)), ...pideDatos].filter(Boolean).join(' ')
  return [saludo, texto, cierre].filter(Boolean).join('\n\n')
}

// ——— Una sola aprobación ———
const ACCION: Record<Area, Decision['accion']> = { mantener: 'Mantener', entreno: 'Ajustar entrenamiento', recuperacion: 'Ajustar entrenamiento', plan: 'Ajustar entrenamiento', tecnica: 'Ajustar entrenamiento', dieta: 'Ajustar nutrición', datos: 'Solicitar datos' }
export const clave = (o: Pick<Opcion, 'id' | 'n'>) => o.id + (o.n === undefined ? '' : `:${o.n}`)
export interface Aprobar { x: Expediente; caso: Caso; os: Opcion[]; texto: string; dias: number; ref: string; ahora: string; rev?: (Revision & { id: string }) | undefined; /** hasta qué mensaje suyo se ha leído */ leido?: string | undefined; /** avisos que esta decisión atiende: no vuelven hasta el día en que toca mirarla */ atiende?: string[]; /** qué pasó con la anterior, para cerrarla */ cierra?: string | undefined; /** la propuesta que ha quitado de en medio, y por qué */ descarta?: { que: string; por: string } | undefined; nuevo: () => string; registro: (id: string) => { at: number } | null | undefined }
/** Todo lo que publica una decisión, y lo que tenía que seguir igual para poder publicarla */
/** Se puede aprobar tal cual: hay un cambio completo preparado, nada que leer despacio, nada que contestar y confianza suficiente para proponerlo */
export const seAprueba = (c: Caso) => { const o = c.opciones.find((q) => q.id === c.elegida); return !!o && toca(o) !== 'nada' && !c.freno.length && !c.pide.length && (o.planes.length > 0 || !!o.ficha) }
export function enLote(a: Aprobar): { ops: EnLote[]; si: Lote['si'] } | { error: string } {
  const { x, os, caso: c, rev } = a, ops: EnLote[] = [], si: Lote['si'] = [], mira = (id: string) => { const r = a.registro(id); si.push({ id, at: r?.at ?? null }) }, g = (clase: 'plan' | 'nota' | 'respuesta' | 'atleta' | 'aplazada', id: string, datos: unknown) => ops.push({ opId: a.nuevo(), tipo: 'guardar', clase, id, atletaId: x.id, datos, at: 0 })
  const semana = rev?.semana ?? lunes(a.ref)
  for (const o of os) for (const p of o.planes) { const motivo = `${o.titulo}. ${o.porque.join(' ')}`.slice(0, 900); mira(p.base.id); const id = a.nuevo(); g('plan', id, { tipo: p.tipo, estado: 'borrador', version: 0, motivo, contenido: p.contenido, basadoEn: p.base.id, creado: a.ahora, cambios: p.cambios.slice(0, 60), ...(p.hasta && { hasta: p.hasta }) } satisfies Plan); ops.push({ opId: a.nuevo(), tipo: 'aprobar', id, atletaId: x.id, at: 0 }) }
  const ficha = Object.assign({}, ...os.map((o) => o.ficha ?? {})) as Partial<Atleta>; if (Object.keys(ficha).length) { mira(x.id); g('atleta', x.id, { ...x.ficha, ...ficha }) }
  const t = a.texto.trim()
  if (rev) { mira(rev.id); if (!t) return { error: 'Escribe la respuesta antes de aprobar.' }; mira(rev.id + '-resp'); g('respuesta', rev.id + '-resp', { revisionId: rev.id, texto: t.slice(0, 3000), at: a.ahora }) } else if (t) ops.push({ tipo: 'mensaje', id: a.nuevo(), texto: t })
  if (c.anterior && a.cierra?.trim()) { const q = redactar({ ...c.anterior.q, resultado: a.cierra }); if (!q) return { error: 'El resultado de la decisión anterior es demasiado largo.' }; mira(c.anterior.q.id); g('nota', c.anterior.q.id, { texto: q, at: a.ahora }) }
  const planes = x.planes.filter((p) => p.estado === 'activo').map((p) => `${p.tipo} v${p.version}`).join(', ') || 'Sin plan activo', prop = c.opciones.find((q) => q.id === c.elegida)!
  const nota = redactar({ semana, fecha: sumar(a.ref, a.dias), accion: ACCION[os[0]!.area], motivo: (a.descarta ? `Propuesta descartada: ${a.descarta.que}.${a.descarta.por.trim() ? ` ${a.descarta.por.trim().replace(/\.?$/, '.')}` : ''} ` : '') + os.map((o) => `${o.titulo}. ${o.porque.join(' ')} Se espera: ${min(o.espera)}.`).join(' ').slice(0, 1200), planes, resultado: '', propuesta: clave(prop), elegida: os.map(clave).join('+') }); if (!nota) return { error: 'No se ha podido escribir la decisión.' }
  g('nota', DECISION + a.nuevo(), { texto: nota, at: a.ahora })
  if (x.notas.some((n) => n.id === BORRADOR + x.id)) ops.push({ opId: a.nuevo(), tipo: 'borrar', clase: 'nota', id: BORRADOR + x.id, atletaId: x.id, at: 0 })
  for (const k of a.atiende ?? []) g('aplazada', `${x.id}:apl:${k}`, { clave: k, hasta: sumar(a.ref, a.dias - 1) })
  if (a.leido) ops.push({ tipo: 'leidos', hasta: a.leido })
  return { ops, si }
}
