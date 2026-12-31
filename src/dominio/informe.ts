import { avisosSalud } from './salud.ts'
import { adherencia, adherenciaDieta, entre, enSemana, entrenada, nivelVolumen, porFicha, ritmoPeso, senalesFatiga, series, signo, tendencias, volumenHecho, type Alimentos, type Aviso, type Ejercicios, type Expediente } from './analisis.ts'
import { finBloque, notaNoCuadra, rutinaEn } from './bloque.ts'
import { ajusteDieta } from './copiloto.ts'
import { decisiones } from './decisiones.ts'
import { corta, diasEntre, lunes, num, sumar } from './fechas.ts'
import { molestia } from './molestia.ts'
import { enPausa } from './pausas.ts'
import { ejecucion, porConfirmar, semana, type Semana } from './seguimiento.ts'
import { IDS_MUSCULO, MUSCULOS, type Musculo } from './tipos.ts'

/* Una revisión leída por adelantado. Junta lo que ya calculan los demás módulos, dice con qué datos y hasta dónde llegan, y propone sin tocar nada:
   todo cambio pasa por el editor y por la aprobación del preparador. */

export type Tono = 'bien' | 'mira' | 'alerta' | 'falta'
export interface Senal { id: string; tono: Tono; titulo: string; /** los números en los que se apoya */ detalle: string; /** qué días se han mirado */ periodo: string; ir: Aviso['ir']; /** pospuesta por el preparador hasta ese día: se ve, pero no pide nada */ hasta?: string }
export type Area = 'mantener' | 'entreno' | 'dieta' | 'recuperacion' | 'tecnica' | 'datos' | 'plan'
export interface Propuesta { id: string; area: Area; titulo: string; /** qué se ha visto y en qué datos */ porque: string[]; /** lo que no se sabe o puede engañar */ limite: string; ir: Aviso['ir']
  /** el cambio más pequeño que podría valorarse */ minima: string; /** otras salidas */ otras: string[]; /** cuándo volver a mirarlo y qué mirar */ vuelve: { fecha: string; dias: number; que: string } }
export interface Informe {
  estado: 'bien' | 'revisar' | 'alerta' | 'sin-datos'; frase: string
  senales: Senal[]; propuestas: Propuesta[]
  /** doce semanas, de antigua a reciente */ semanas: Semana[]
  /** días con dato de los últimos 14 */ cobertura: { peso: number; diario: number; dieta: number; /** % de series con RIR */ rir: number | null; sesiones: number }
}
export const AREA: Record<Area, string> = { mantener: 'Mantener', entreno: 'Entreno', dieta: 'Dieta', recuperacion: 'Recuperación', tecnica: 'Técnica', datos: 'Datos', plan: 'Planificación' }

/** La misma clave que usan los avisos de la ficha: aplazar en un sitio vale en los dos */
export const APLAZA: Record<string, string> = { estanca: 'estancamiento', caida: 'estancamiento', entrenos: 'adherencia', fatiga: 'fatiga', peso: 'peso', molestia: 'molestia' }
const y = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`, min = (s: string) => s[0]!.toLowerCase() + s.slice(1), mas = (n: number, u: string, p = u + 's') => `${n} ${n === 1 ? u : p}`
/** Músculos fuera de su rango, con la media de las cuatro últimas semanas completas en las que se le esperaba */
export function volumenFuera(x: Expediente, ej: Ejercicios, ref: string) {
  const l = lunes(ref), ls = [1, 2, 3, 4].map((k) => sumar(l, -7 * k)).filter((q) => q >= lunes(x.ficha.alta) && !enPausa(x, q) && enSemana(x.sesiones, q).some(entrenada)); if (ls.length < 2) return []
  const vs = ls.map((q) => volumenHecho(enSemana(x.sesiones, q).filter((s) => s.fin), ej))
  return IDS_MUSCULO.flatMap((m) => { const r = x.ficha.volumen[m]; if (!r) return []; const v = vs.reduce((a, q) => a + q[m], 0) / vs.length, n = nivelVolumen(v, r); return n === 'bajo' || n === 'nada' || n === 'alto' ? [{ m, v, rango: r, alto: n === 'alto', semanas: ls.length, falta: n === 'alto' ? v - r[1] : r[0] - v }] : [] }).sort((a, b) => b.falta / b.rango[1] - a.falta / a.rango[1])
}
export const nombreM = (m: Musculo) => MUSCULOS[m].nombre

/** Las que cambian algo de lo que hace la persona */
const TOCA_PLAN = new Set(['recuperar', 'encajar', 'estanca', 'volumen', 'kcal'])
type Guia = [minima: string, otras: string[], dias: number, que: string]
/** Para cada propuesta, el cambio más pequeño, las otras salidas y cuándo comprobarlo. Escrito una vez: las pantallas no añaden consejos por su cuenta. */
const GUIA: Record<string, Guia> = {
  molestia: ['Cambiar o quitar solo el ejercicio que la provoca y dejar el resto igual.', ['Menos carga o menos recorrido en ese ejercicio hasta que no moleste', 'Que la vea un profesional sanitario si es intensa, nueva o no cede'], 7, 'si la sigue marcando'],
  recuperar: ['Un punto más de RIR en los ejercicios grandes durante una semana.', ['Una semana de descarga, con menos series', 'Hablar antes del sueño, el estrés y la comida'], 7, 'si duerme mejor y recupera las cargas'],
  caida: ['Repetir la semana con las mismas cargas y un punto más de RIR.', ['Bajar algo la carga del ejercicio que cae y volver a subir', 'Preguntar si ha cambiado de material, de orden o de descanso'], 7, 'si las cargas vuelven a su sitio'],
  encajar: ['Mover el día que más se le escapa, sin tocar nada más.', ['Quitar un día y repartir lo principal en los demás', 'Preguntarle qué se lo impide antes de cambiar el plan'], 14, 'si llega a tres de cada cuatro entrenos'],
  estanca: ['Cambiar el rango de repeticiones de uno solo de esos ejercicios.', ['Cambiar un ejercicio por otro parecido', 'Esperar una semana más si la última fue mala'], 21, 'si ese ejercicio vuelve a subir'],
  'estanca-corto': ['Una serie más por semana, en un solo ejercicio de ese grupo.', ['Cambiar el rango de repeticiones antes que el volumen', 'Esperar una semana más si la última fue mala'], 21, 'si ese ejercicio vuelve a subir y se recupera bien'],
  'volumen-alto': ['Quitar una serie por semana a ese grupo.', ['Dejarlo así si progresa y se recupera', 'Ajustar el rango de su ficha, si el de ahora le va bien'], 28, 'si progresa igual con menos trabajo'],
  'volumen-bajo': ['Añadir una serie por semana a ese grupo.', ['Dejarlo así si progresa', 'Comprobar que registra todas las series'], 28, 'si progresa y se recupera bien'],
  'kcal-ajustar': ['Mover solo hidratos o grasa y dejar la proteína como está.', ['Hacer la mitad del cambio y esperar', 'Comprobar antes que apunta todo lo que come'], 14, 'si el peso entra en el ritmo buscado'],
  'kcal-limite': ['Dejar la energía como está y alargar el plazo.', ['Unas semanas comiendo para mantenerse', 'Revisar si el ritmo buscado es realista ahora'], 14, 'cómo van el peso, el hambre y el rendimiento'],
  'kcal-sin-cumplir': ['Simplificar solo la comida que más se le escapa.', ['Preguntarle qué comidas le cuestan', 'Una dieta con más margen y las mismas metas'], 14, 'si cumple más días'],
  datos: ['Pedirle un solo dato, el que más falta hace.', ['Dejarlo para la próxima revisión si lo demás va bien'], 7, 'si ya hay datos para decidir'],
  bloque: ['Repetir el bloque con fechas nuevas y cambiar solo lo que no avanza.', ['Una semana de descarga antes de empezar otro', 'Partir de una de tus plantillas'], 7, 'que el siguiente esté aprobado antes de que acabe este'],
  reevaluar: ['Apuntar qué pasó y cerrarla.', ['Alargar el plazo si todavía faltan datos'], 7, 'que no quede abierta'],
  mantener: ['No cambiar nada.', [], 14, 'que siga igual de bien'], 'mantener-mira': ['No cambiar nada.', [], 7, 'si lo que hoy llama la atención se repite'],
}
const hacer = (al: Alimentos) => porFicha((x: Expediente, ej: Ejercicios, ref: string): Informe => {
  const S: Senal[] = [], P: Propuesta[] = [], parado = enPausa(x, ref), servicio = x.ficha.servicio ?? 'completo', entrena = servicio !== 'dieta', come = servicio !== 'entreno'
  const senal = (id: string, tono: Tono, titulo: string, detalle: string, periodo: string, ir: Senal['ir']) => { const q = x.aplazadas.find((p) => p.clave === (APLAZA[id] ?? 'inf:' + id) && p.hasta >= ref); S.push({ id, tono, titulo, detalle: detalle.replace(/^\p{Ll}/u, (c) => c.toUpperCase()), periodo, ir, ...(q && { hasta: q.hasta }) }) }, propone = (id: string, area: Area, titulo: string, porque: string[], limite: string, ir: Propuesta['ir'], guia = id) => { const [minima, otras, dias, que] = GUIA[guia]!, espera = TOCA_PLAN.has(id) && curso; P.push({ id, area, titulo, porque, limite: espera ? `Ya hay un cambio en marcha (${min(espera.accion)}) que se revisa el ${corta(espera.fecha)}. Con otro encima no sabrás cuál ha funcionado. ${limite}` : limite, ir, minima, otras: espera ? [`Esperar al ${corta(espera.fecha)} antes de tocar nada`, ...otras] : otras, vuelve: { fecha: sumar(ref, dias), dias, que } }) }
  // un ajuste que aún no ha cumplido su plazo: lo que se proponga encima tiene que decirlo
  const curso = decisiones(x.notas).find((q) => !q.resultado && q.fecha > ref && /^Ajustar/.test(q.accion))
  const d14 = entre(x.dias, sumar(ref, -13), ref), ss14 = entre(x.sesiones, sumar(ref, -13), ref).filter(entrenada), q14 = ss14.flatMap(series)
  const cobertura = { peso: d14.filter((d) => d.peso !== undefined).length, diario: d14.filter((d) => d.sueno !== undefined || d.energia !== undefined).length, dieta: d14.filter((d) => d.dieta || Object.values(d.comidas).some(Boolean)).length, rir: q14.length ? Math.round((q14.filter((q) => q.rir !== null).length / q14.length) * 100) : null, sesiones: ss14.length }

  const rp = come ? ritmoPeso(x, ref) : null
  // Rendimiento
  const t = entrena ? tendencias(x, ej, ref) : [], suben = t.filter((q) => q.pct >= 1).reverse(), caen = t.filter((q) => q.pct <= -3), baja = x.ficha.ritmo[1] <= 0, planos = t.filter((q) => q.pct < 0.5 && q.pct > -3), tres = 'Tres semanas frente a las tres anteriores', di = (q: { nombre: string; pct: number }) => `${min(q.nombre)} ${signo(q.pct)} %`
  if (caen.length >= 2 || (caen.length && caen.length >= t.length * 0.25)) senal('caida', 'alerta', `Baja el rendimiento en ${mas(caen.length, 'ejercicio')}`, `${y(caen.slice(0, 3).map(di))}. ${mas(t.length, 'ejercicio')} con datos para comparar.`, tres, 'progreso')
  else if (!baja && planos.length >= 3 && planos.length >= t.length * 0.4) senal('estanca', 'mira', `Sin progresar en ${mas(planos.length, 'ejercicio')}`, `${y(planos.slice(0, 3).map(di))}. Mejoran ${suben.length} de ${t.length}.`, tres, 'progreso')
  else if (t.length >= 3 && suben.length >= t.length / 2) senal('sube', 'bien', `Progresa en ${suben.length} de ${mas(t.length, 'ejercicio')}`, `${y(suben.slice(0, 3).map(di))}.`, tres, 'progreso')
  else if (baja && t.length >= 3) senal('mantiene', 'bien', rp && rp.pct < -0.1 ? 'Mantiene la fuerza mientras baja de peso' : 'Mantiene la fuerza', `${t.length - caen.length} de ${mas(t.length, 'ejercicio')} se sostienen.`, tres, 'progreso')
  // Cumplimiento
  const ad = entrena ? adherencia(x, ref, 28) : null, dt = come ? adherenciaDieta(x, ref) : null
  const ej28 = ad ? ejecucion(x, [sumar(ref, -28), x.ficha.alta].sort().at(-1)!, sumar(ref, -1)).series : null
  if (ad) senal('entrenos', ad.pct < 60 ? 'alerta' : ad.pct < 80 ? 'mira' : 'bien', `${ad.pct} % de los entrenos`, `${ad.hechas} de ${ad.previstas} sesiones previstas.${ej28 ? ` En ellas, ${num(ej28.hechas, 0)} de ${num(ej28.previstas, 0)} series.` : ''}`, 'Últimas 4 semanas', 'historial')
  // lo escrito a mano que ya no cuadra con la semana: lo arregla quien lo escribió
  if (entrena && x.rutina && !parado) { const mal = [...new Set(rutinaEn(x.rutina.contenido, ref).dias.flatMap((q) => q.items.filter((i) => notaNoCuadra(i)).map((i) => ej.get(i.ejercicioId)?.nombre ?? 'un ejercicio')))]; if (mal.length) senal('nota', 'mira', mal.length === 1 ? 'Una nota no cuadra con la pauta' : `${mal.length} notas no cuadran con la pauta`, `Hablan de otras series que las de esta semana: ${y(mal.slice(0, 3).map(min))}.`, 'Esta semana', 'rutina') }
  const raras = porConfirmar(x, sumar(ref, -13), ref)
  if (raras.length) senal('dato', 'falta', raras.length === 1 ? 'Un dato de sueño por confirmar' : `${raras.length} datos de sueño por confirmar`, `${y(raras.slice(-3).map((q) => `${num(q.sueno!)} h el ${corta(q.fecha)}`))}. Sus medias de la semana los incluyen.`, 'Últimas 2 semanas', 'seguimiento')
  if (dt) senal('dieta', dt.pct < 60 ? 'alerta' : dt.pct < 80 ? 'mira' : 'bien', `${dt.pct} % de la dieta`, `Con ${mas(dt.dias, 'día', 'días')} apuntados.`, 'Últimas 2 semanas', 'dieta')
  // Peso
  const [lo, hi] = x.ficha.ritmo, fuera = !!rp && (rp.pct < lo - 0.15 || rp.pct > hi + 0.15)
  if (rp) senal('peso', fuera ? 'mira' : 'bien', fuera ? 'Peso fuera del ritmo' : rp.pct < lo - 0.05 || rp.pct > hi + 0.05 ? 'Peso cerca del ritmo buscado' : 'Peso al ritmo buscado', `${signo(rp.pct, 2)} % por semana; buscas de ${signo(lo)} a ${signo(hi)} %. Media de ${num(rp.ahora)} kg.`, 'Últimas 3 semanas', 'dieta')
  // Molestias y recuperación
  const rev = x.revisiones.at(-1), dolor = rev && diasEntre(rev.semana, ref) <= 14 ? molestia(rev.molestias) : '', duele = entre(x.dias, sumar(ref, -13), ref).filter((d) => d.molestia)
  if (dolor || duele.length > 1) senal('molestia', 'alerta', 'Cuenta una molestia', dolor ? `«${dolor.slice(0, 140)}»${duele.length ? ` La marca ${mas(duele.length, 'día', 'días')} en el diario.` : ''}` : `La marca ${mas(duele.length, 'día', 'días')} en el diario.`, dolor ? `Revisión del ${corta(rev!.semana)}` : 'Últimas 2 semanas', 'revisiones')
  const fat = parado || !entrena ? [] : senalesFatiga(x, ej, ref)
  if (fat.length >= 2) senal('fatiga', 'alerta', `${mas(fat.length, 'señal', 'señales')} de cansancio a la vez`, y(fat).replace(/^./, (c) => c.toUpperCase()) + '.', 'Última revisión y últimas 2 semanas', 'seguimiento')
  // Lo que no se sabe
  const faltan = parado ? [] : [come && cobertura.peso < 6 ? `peso (${cobertura.peso} de 14 días)` : '', come && x.dieta && cobertura.dieta < 7 ? `comidas (${cobertura.dieta} de 14 días)` : '', entrena && cobertura.rir !== null && cobertura.rir < 70 ? `RIR (${cobertura.rir} % de las series)` : '', entrena && x.rutina && !cobertura.sesiones ? 'entrenos' : ''].filter(Boolean)
  // lo que cambia según su móvil y dura días, comparado con lo suyo; si dormir menos ya sale arriba, no se repite
  for (const a of avisosSalud(x, ref)) senal('movil-' + a.k, 'mira', a.que, `${a.detalle} ${a.limite}`, 'Últimos 7 días', 'seguimiento')
  if (faltan.length) senal('faltan', 'falta', 'Faltan registros', `${y(faltan).replace(/^./, (c) => c.toUpperCase())}. Las conclusiones sobre eso valen menos.`, 'Últimas 2 semanas', 'seguimiento')
  // Calendario
  const fin = x.rutina ? [finBloque(x.rutina.contenido), x.rutina.hasta].filter((q): q is string => !!q).sort()[0] : undefined, queda = fin ? diasEntre(ref, fin) : null
  if (queda !== null && queda <= 10) senal('fin', x.siguiente ? 'bien' : 'mira', queda < 0 ? 'Su bloque ya ha terminado' : queda ? `Su bloque termina en ${mas(queda, 'día', 'días')}` : 'Su bloque termina hoy', x.siguiente ? 'El siguiente ya está aprobado.' : `El ${corta(fin!)}. No hay otro aprobado.`, 'Calendario', 'rutina')
  const abiertas = decisiones(x.notas).filter((q) => !q.resultado && q.fecha <= ref)
  if (abiertas.length) senal('reevaluar', 'mira', abiertas.length === 1 ? 'Una decisión por reevaluar' : `${abiertas.length} decisiones por reevaluar`, `${abiertas[0]!.accion}: ${abiertas[0]!.motivo.slice(0, 120)}`, `Prevista para el ${corta(abiertas[0]!.fecha)}`, 'revisiones')

  // Propuestas. Primero la salud, luego que cumpla, después los números y al final el calendario
  const cumple = (!ad || ad.pct >= 75) && !parado
  if (dolor || duele.length > 1) propone('molestia', 'tecnica', 'Hablar de la molestia antes de tocar cargas', [dolor ? `La cuenta en su revisión: «${dolor.slice(0, 90)}»` : `La marca ${duele.length} días en el diario.`], 'La app no diagnostica. Si es intensa o no cede, lo indicado es que la vea un profesional sanitario.', 'revisiones')
  if (fat.length >= 2) propone('recuperar', 'recuperacion', caen.length ? 'Valorar una semana de descarga' : 'Bajar un punto el esfuerzo unos días', [y(fat).replace(/^./, (c) => c.toUpperCase()) + '.', ...(caen.length ? [`Cae ${y(caen.slice(0, 2).map(di))}.`] : [])], 'Son datos apuntados a mano. El trabajo, el sueño o la dieta pueden explicarlo igual que el entreno.', 'rutina')
  if (ad && ad.pct < 75 && !parado) propone('encajar', 'plan', 'Ajustar los días a los que puede', [`Cumple ${ad.hechas} de ${ad.previstas} entrenos en cuatro semanas.`], 'Antes de cambiar series o cargas conviene saber por qué no llega.', 'rutina')
  if (caen.length && fat.length < 2 && cumple && !dolor && S.some((q) => q.id === 'caida')) propone('caida', 'entreno', 'Averiguar por qué baja antes de cambiar el plan', [`Cae ${y(caen.slice(0, 3).map(di))}, en tres semanas frente a las tres anteriores.`], 'Otro material, menos descanso o una semana mala se ven igual en los números.', 'progreso')
  const fv = entrena && cumple ? volumenFuera(x, ej, ref) : []
  if (fat.length < 2 && cumple && planos.length >= 3 && planos.length >= t.length * 0.4 && !baja) { const ms = new Set(planos.flatMap((q) => ej.get(q.id)?.primarios ?? [])), corto = fv.filter((q) => !q.alto && ms.has(q.m)); propone('estanca', 'entreno', corto.length ? `Revisar el volumen de ${y(corto.slice(0, 2).map((q) => min(nombreM(q.m))))}` : 'Cambiar el estímulo de lo que no avanza', [`Sin progresar: ${y(planos.slice(0, 3).map((q) => min(q.nombre)))}.`, corto.length ? y(corto.slice(0, 2).map((q) => `${min(nombreM(q.m))} con ${num(q.v)} series por semana y un objetivo de ${q.rango[0]} a ${q.rango[1]}`)).replace(/^./, (c) => c.toUpperCase()) + '.' : 'El volumen está dentro de lo previsto y cumple los entrenos: quedan el rango, el ejercicio o el esfuerzo.'], 'Tres semanas es poco margen: una mala racha se parece a un estancamiento.', 'rutina', corto.length ? 'estanca-corto' : 'estanca') }
  else if (fv.length && fat.length < 2 && !S.some((q) => q.id === 'sube')) /* si progresa, el rango es lo que hay que revisar, no a la persona */ { const q = fv[0]!; propone('volumen', 'entreno', `${q.alto ? 'Más' : 'Menos'} series de ${min(nombreM(q.m))} de las previstas`, [`${num(q.v)} por semana de media en ${q.semanas} semanas; tu rango es de ${q.rango[0]} a ${q.rango[1]}.`], 'Cuenta 1 por serie directa y 0,5 por indirecta. El rango lo pones tú en su ficha.', 'rutina', q.alto ? 'volumen-alto' : 'volumen-bajo') }
  const aj = come && !parado ? ajusteDieta(x, al, ref) : null
  if (aj?.estado === 'ajustar') propone('kcal', 'dieta', `${aj.delta! > 0 ? 'Subir' : 'Bajar'} ${num(Math.abs(aj.delta!), 0)} kcal al día`, [aj.texto, `Come ${num(aj.come!, 0)} de media y su peso se mantendría con ${num(aj.mantiene!.kcal, 0)} ± ${num(aj.mantiene!.mas, 0)}.`], 'Sale de lo que apunta y de su peso. Si falta comida por apuntar, la cuenta se queda corta.', 'dieta', 'kcal-ajustar')
  else if (aj && (aj.estado === 'limite' || aj.estado === 'sin-cumplir')) propone('kcal', 'dieta', aj.estado === 'limite' ? 'No bajar más la energía' : 'Facilitar la dieta antes de cambiarla', [aj.texto], 'Es una estimación con lo que apunta.', 'dieta', 'kcal-' + aj.estado)
  if (abiertas.length) propone('reevaluar', 'plan', 'Cerrar la decisión anterior', [`${abiertas[0]!.accion}: ${abiertas[0]!.motivo.slice(0, 120)}`, `Tocaba mirarla el ${corta(abiertas[0]!.fecha)}.`], 'Sin apuntar qué pasó, no se aprende si aquello funcionó.', 'revisiones')
  if (faltan.length) propone('datos', 'datos', `Pedirle que registre ${y(faltan.map((f) => f.split(' (')[0]!))}`, [`Últimas dos semanas: ${y(faltan)}.`], 'Sin eso, parte de esta revisión es a ciegas.', 'seguimiento')
  if (queda !== null && queda <= 10 && !x.siguiente) propone('bloque', 'plan', 'Preparar el bloque siguiente', [queda < 0 ? `Terminó el ${corta(fin!)}.` : `Termina el ${corta(fin!)}.`], 'Puedes partir de la rutina actual y ajustar solo lo que cambia.', 'rutina')
  if (!P.length && !parado && (t.length >= 3 || rp)) propone('mantener', 'mantener', S.some((q) => q.tono === 'mira') ? 'Mantener y volver a mirarlo en una semana' : 'Mantener el plan', [[suben.length ? `progresa en ${suben.length} de ${t.length} ejercicios` : '', ad ? `cumple el ${ad.pct} % de los entrenos` : '', rp && !fuera ? 'el peso va al ritmo buscado' : ''].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) + '.'], 'Cambiar algo que funciona quita la posibilidad de saber qué lo hacía funcionar.', 'progreso', S.some((q) => q.tono === 'mira') ? 'mantener-mira' : 'mantener')

  const alerta = S.filter((q) => q.tono === 'alerta' && !q.hasta), mira = S.filter((q) => q.tono === 'mira' && !q.hasta), nada = !t.length && !rp && !ad && !dt
  const estado: Informe['estado'] = alerta.length ? 'alerta' : nada ? 'sin-datos' : mira.length ? 'revisar' : 'bien', n = x.ficha.nombre.split(' ')[0]
  // lo que pide algo va delante; si además hay algo que va bien, se dice: cambia la conversación
  const pega = (xs: Senal[]) => xs.map((q, i) => i ? q.titulo[0]!.toLowerCase() + q.titulo.slice(1) : q.titulo).join(' y '), bueno = S.find((q) => q.id === 'sube')
  const frase = parado ? `${n} está en pausa: no se le exige lo de estos días.` : estado === 'alerta' || estado === 'revisar' ? `${pega((estado === 'alerta' ? alerta : mira).slice(0, 2))}.${bueno ? ` Aun así, ${bueno.titulo[0]!.toLowerCase()}${bueno.titulo.slice(1)}.` : ''}` : estado === 'bien' ? 'Evolución favorable: no hay nada que obligue a cambiar.' : faltan.length ? `Para valorarlo ${faltan.length === 1 ? 'falta' : 'faltan'} ${y(faltan)}.` : 'Todavía no hay datos suficientes para valorar.'
  const orden: Record<Tono, number> = { alerta: 0, mira: 1, falta: 2, bien: 3 }
  return { estado, frase, senales: S.sort((a, b) => Number(!!a.hasta) - Number(!!b.hasta) || orden[a.tono] - orden[b.tono]), propuestas: P, semanas: Array.from({ length: 12 }, (_, i) => semana(x, sumar(lunes(ref), -7 * (11 - i)))), cobertura }
})
const por = new WeakMap<Alimentos, ReturnType<typeof hacer>>()
export const informe = (x: Expediente, ej: Ejercicios, al: Alimentos, ref: string): Informe => { let f = por.get(al); if (!f) por.set(al, f = hacer(al)); return f(x, ej, ref) }
