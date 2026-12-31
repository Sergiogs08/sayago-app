import { IDS_PERFIL } from './vista.ts'
import { diasEntre } from './fechas.ts'
import { MAX_PAUSA } from './pausas.ts'
import type { Clase, Figura, Pausa } from './tipos.ts'
import { MUSCULOS } from './tipos.ts'
import { IDS_MODALIDAD } from './deporte/modalidades.ts'
import { usa } from './deporte/referencias.ts'
import { Rechazo } from './operaciones.ts'
import { LIMITES, METRICAS } from './salud.ts'

/** Validación de forma y límites. Lo que no está en el esquema se elimina. */
type V = (x: unknown, ruta: string) => unknown
const no = (r: string, m: string): never => { throw new Rechazo(`${r}: ${m}`) }
const txt = (max = 400): V => (x, r) => typeof x === 'string' && x.length <= max ? x : no(r, `texto de hasta ${max} caracteres`)
const nro = (a: number, b: number): V => (x, r) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b ? x : no(r, `número entre ${a} y ${b}`)
const uno = (...o: unknown[]): V => (x, r) => o.includes(x) ? x : no(r, 'valor no admitido')
const bool: V = (x, r) => typeof x === 'boolean' ? x : no(r, 'sí o no')
const fecha: V = (x, r) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)) ? x : no(r, 'fecha no válida')
const instante: V = (x, r) => typeof x === 'string' && !isNaN(Date.parse(x)) ? x : no(r, 'fecha no válida')
const opc = (v: V): V => (x, r) => x === undefined || x === null ? undefined : v(x, r)
const nulo = (v: V): V => (x, r) => x === null ? null : v(x, r)
const lista = (v: V, max: number): V => (x, r) => Array.isArray(x) && x.length <= max ? x.map((e, i) => v(e, `${r}[${i}]`)) : no(r, `lista de hasta ${max}`)
const esObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const obj = (e: Record<string, V>): V => (x, r) => {
  if (!esObj(x)) return no(r, 'objeto')
  const o: Record<string, unknown> = {}
  for (const k in e) { const v = e[k](x[k], r ? `${r}.${k}` : k); if (v !== undefined) o[k] = v }
  return o
}
const mapa = (v: V, max: number, clave = /^[\w:.-]{1,80}$/): V => (x, r) => {
  if (!esObj(x) || Object.keys(x).length > max) return no(r, 'demasiados elementos')
  return Object.fromEntries(Object.entries(x).filter(([k]) => k !== '__proto__').map(([k, y]) => [clave.test(k) ? k : no(r, 'clave no válida'), v(y, `${r}.${k}`)]))
}
const ruta: V = (x, r) => typeof x === 'string' && /^[\w-]{1,40}\/[0-9a-f-]{36}\.jpg$/.test(x) ? x : no(r, 'foto no válida')
const id = txt(80), tiempo = nro(0, 4e12), musc = uno(...Object.keys(MUSCULOS))
const par = (a: number, b: number): V => (x, r) => { const l = lista(nro(a, b), 2)(x, r) as number[]; return l.length === 2 && l[0] <= l[1] ? l : no(r, 'rango no válido') }

// ——— Preparación multidisciplinar ———
const hora: V = (x, r) => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : no(r, 'hora no válida'), modalidad = uno(...IDS_MODALIDAD), rpe2 = par(0, 10), seg2 = par(0, 36000)
const formula: V = (x, r) => { const t = txt(80)(x, r) as string; try { usa(t); return t } catch (e) { return no(r, (e as Error).message) } }
const enlace: V = (x, r) => typeof x === 'string' && x.length <= 500 && /^https:\/\/[^\s<>"]+$/.test(x) ? x : no(r, 'enlace no válido')
const pausaP = obj({ segundos: opc(nro(0, 7200)), metros: opc(nro(0, 50000)), activa: opc(bool) })
const paso = obj({ id: txt(40), tipo: uno('trabajo', 'pausa'), que: opc(txt(120)), veces: nro(1, 100), metros: opc(nro(1, 300000)), segundos: opc(nro(1, 36000)), meta: opc(obj({ rpe: opc(rpe2), tiempo: opc(seg2), ritmo: opc(par(1, 3600)), formula: opc(formula), pulso: opc(par(30, 250)), texto: opc(txt(200)) })), pausa: opc(pausaP), estilo: opc(txt(30)), nota: opc(txt(300)) })
const pautaS = obj({ tramos: lista(obj({ id: txt(40), fase: uno('calentamiento', 'movilidad', 'tecnica', 'principal', 'vuelta'), veces: nro(1, 60), pasos: lista(paso, 24), pausa: opc(pausaP), nota: opc(txt(300)) }), 24), objetivo: opc(txt(600)), ajuste: opc(txt(1000)), minutos: opc(nro(1, 1440)), rpe: opc(rpe2), libre: opc(bool), texto: opc((x, r) => { if (!esObj(x) || Object.keys(x).length > 12) return no(r, 'texto no válido'); return Object.fromEntries(Object.entries(x).filter(([k]) => k !== '__proto__' && k.length <= 60).map(([k, q]) => [k, txt(1500)(q, r)])) }) })
const pauta = obj({ series: lista(obj({ repMin: nro(1, 60), repMax: nro(1, 60), rir: nro(0, 6), rirMax: opc(nro(0, 6)), amrap: opc(bool), rpe: opc(rpe2), seg: opc(seg2), papel: opc(uno('top', 'backoff', 'aprox', 'tecnica')), lado: opc(bool), tempo: opc(txt(20)), kg: opc(nro(0, 1000)) }), 12), tecnica: opc(obj({ tipo: uno('rp', 'myo', 'drop', 'parciales'), detalle: opc(txt(80)) })), video: opc(bool) })
const item = obj({ id, ejercicioId: id, series: nro(1, 12), repMin: nro(1, 60), repMax: nro(1, 60), rir: nro(0, 6), descanso: nro(0, 600), tecnico: opc(bool), textos: opc(lista(txt(1000), 16)), video: opc(bool), nota: opc(txt(1500)), semanas: opc(lista(nulo(pauta), 16)) })
const variante = obj({ id: txt(40), nombre: txt(80), tipo: uno('reducida', 'alternativa', 'recuperacion', 'sin-material', 'sin-tiempo', 'fatiga', 'previa', 'autorizacion', 'ensayo'), cuando: txt(600), semanas: opc(lista(nro(1, 16), 16)), items: opc(lista(item, 20)), quita: opc(lista(id, 20)), pone: opc(lista(item, 20)), pauta: opc(pautaS), requiere: opc(txt(80)), condicion: opc(txt(600)) })
const sesionD = obj({ id, nombre: txt(60), modalidad, dia: nulo(nro(1, 7)), hora: opc(hora), intro: opc(txt(1500)), nota: opc(txt(1000)), complementaria: opc(bool), importante: opc(bool), piscina: opc(nro(10, 100)), material: opc(txt(300)), pauta: pautaS, semanas: opc(lista(nulo(pautaS), 16)), variantes: opc(lista(variante, 8)), requiere: opc(txt(80)) })
const rutina = obj({
  nombre: txt(80), notas: opc(txt(4000)), bloque: opc(obj({ inicio: fecha, semanas: lista(obj({ nombre: opc(txt(60)), nota: opc(txt(300)), descarga: opc(bool) }), 16) })),
  dias: lista(obj({
    id, nombre: txt(60), dia: nulo(nro(1, 7)), hora: opc(hora), intro: opc(txt(1500)), variantes: opc(lista(variante, 8)), items: lista(item, 60),
  }), 7), otras: opc(lista(sesionD, 21)),
})
const resto = { fib: opc(nro(0, 1500)), az: opc(nro(0, 1500)), sat: opc(nro(0, 1000)), sal: opc(nro(0, 1000)) }, valores = { kcal: nro(0, 10000), p: nro(0, 1000), h: nro(0, 1500), g: nro(0, 1000), ...resto }, sin = opc(lista(uno('p', 'h', 'g'), 3)), codigo = opc(txt(14))
const meta = obj({ kcal: nro(500, 10000), p: nro(0, 600), h: nro(0, 1500), g: nro(0, 500), fib: opc(nro(0, 150)) })
const dieta = obj({
  nombre: txt(80), notas: opc(txt(2000)), modo: opc(uno('cerrada', 'flexible', 'hibrida')),
  dias: lista(obj({
    id, nombre: txt(60), cuando: uno('entreno', 'descanso', 'siempre'), dias: opc(lista(nro(1, 7), 7)), meta: opc(meta), fechas: opc(lista(fecha, 60)), libre: opc(bool), modalidades: opc(lista(modalidad, 12)), sesiones: opc(uno(2)), prueba: opc(uno(true)), orientativo: opc(obj({ kcal: nro(0, 12000), p: nro(0, 800), h: nro(0, 1800), g: nro(0, 600) })), nota: opc(txt(1000)),
    comidas: lista(obj({
      id, nombre: txt(60), hora: txt(5), nota: opc(txt(1500)), foto: opc(txt(40)), libre: opc(bool),
      items: lista(obj({ id, alimentoId: id, gramos: nro(0, 3000), pesado: opc(uno('crudo', 'cocinado')), cambios: opc(lista(obj({ alimentoId: id, gramos: nro(0, 3000) }), 6)) }), 20),
    }), 10),
  }), 7),
})
const plan: V = (x, r) => {
  const b = obj({ tipo: uno('rutina', 'dieta'), estado: uno('borrador', 'activo', 'anterior', 'descartado'), version: nro(0, 9999), motivo: txt(1000), basadoEn: nulo(id), creado: instante, aprobado: opc(instante), cambios: opc(lista(txt(300), 60)), hasta: opc(fecha) })(x, r) as Record<string, unknown>
  return { ...b, contenido: (b.tipo === 'rutina' ? rutina : dieta)((x as Record<string, unknown>).contenido, 'contenido') }
}
/** Trazo de una firma: solo órdenes de dibujo y números */
const lleno = (m: number): V => (x, r) => { const t = txt(m)(x, r) as string; return t.trim() ? t : no(r, 'no puede ir vacío') }
const trazo: V = (x, r) => typeof x === 'string' && x.length <= 12000 && /^[MLQ0-9 .-]+$/.test(x) ? x : no(r, 'firma no válida')
/** El servidor no admite registros de más de 200.000 bytes: la voz va dentro del suyo y tiene que caber con todo lo demás */
export const MAX_AUDIO = 180_000, MAX_GUIA = 190_000
/** Una guía solo puede señalar por nombre lo que ya hay en pantalla y pedir que se pulse o se escriba. Nada de código. */
const guiaPropia: V = (x, r) => obj({ titulo: lleno(80), ruta: (q, s) => typeof q === 'string' && /^\/[\w/-]{0,60}$/.test(q) ? q : no(s, 'pantalla no válida'), v: nro(1, 999), pasos: lista(obj({ t: lleno(400), en: opc((q, s) => typeof q === 'string' && /^(boton|enlace|campo|titulo|seccion|toca|css):[^<>{}\n]{1,120}$/.test(q) ? q : no(s, 'señal no válida')), haz: opc((q, s) => q === 'pulsa' ? q : obj({ escribe: lleno(60) })(q, s)), voz: opc(voz) }), 25) })(x, r)
const cabe = (f: V): V => (x, r) => { const q = f(x, r); return JSON.stringify(q).length > MAX_GUIA ? no(r, 'lleva demasiada voz') : q }
const guiaTarea: V = (x, r) => obj('propia' in Object(x) ? { propia: guiaPropia, voz: opc(voz) } : { leccion: clave, voz: opc(voz) })(x, r)
const voz: V = (x, r) => typeof x === 'string' && x.length <= MAX_AUDIO && /^data:audio\/(mp4|webm|ogg|mpeg)(;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/=]+$/.test(x) ? x : no(r, 'nota de voz no válida')
const clave: V = (x, r) => typeof x === 'string' && /^[\w:-]{1,60}$/.test(x) ? x : no(r, 'clave no válida')
const nota5 = nro(1, 5), nota10 = nro(0, 10)
// ——— Coaching Studio ———
const guardado: V = (x, r) => typeof x === 'string' && /^[\w-]{1,40}\/[0-9a-f-]{36}\.(mp4|mov|webm|m4a|weba)$/.test(x) ? x : no(r, 'archivo no válido')
const archivo = obj({ ruta: guardado, dur: opc(nro(0, 7200)), ancho: opc(nro(0, 8000)), alto: opc(nro(0, 8000)), bytes: opc(nro(0, 1e9)), imagen: opc(uno(true)) })
const ms = nro(0, 36e5), coord = nro(-20000, 30000), modo2 = uno('solo', 'lado', 'capa')
const figura = obj({ id: txt(40), tipo: uno('linea', 'flecha', 'circulo', 'punto', 'libre', 'angulo', 'texto'), c: nro(0, 5), g: nro(1, 3), p: lista(coord, 800), en: nro(0, 7200), dura: nro(-1, 7200), t: opc(ms), q: opc(ms), ms: opc(nro(0, 60000)), txt: opc(txt(120)), dos: opc(uno(true)), esc: opc(id) })
const FORMA_EV: Record<string, V[]> = { v: [nro(0, 7200), nro(0, 4)], z: [nro(1, 8), coord, coord], m: [modo2, nro(0, 1), nro(-7200, 7200), nro(0.1, 10)], p: [coord, coord], e: [nro(0, 60)] }
const evento: V = (x, r) => { const f = Array.isArray(x) ? FORMA_EV[x[0] as string] : undefined; return !f || (x as unknown[]).length !== f.length + 2 ? no(r, 'suceso no válido') : [(x as unknown[])[0], ms((x as unknown[])[1], r), ...f.map((v, i) => v((x as unknown[])[i + 2], r))] }
/** Trazos que llegan en directo del otro aparato: el que venga roto se descarta y los demás se dibujan */
export const trazosBuenos = (v: unknown): Figura[] => Array.isArray(v) ? v.slice(0, 400).flatMap((q) => { try { return [figura(q, 'trazo') as Figura] } catch { return [] } }) : []
const narracion = obj({ dur: ms, voz: opc(archivo), ev: lista(evento, 6000) }), figuras = lista(figura, 400)
const foto2 = obj({ ruta, fecha })
const escena: V = (x, r) => {
  const b = obj({ id, titulo: txt(80), tipo: uno('portada', 'cifras', 'grafica', 'fotos', 'video', 'texto') })(x, r) as { tipo: string }
  return { ...b, ...(obj(b.tipo === 'portada' ? { texto: opc(txt(300)) } : b.tipo === 'cifras' ? { datos: lista(obj({ t: txt(40), v: txt(20), u: opc(txt(12)), antes: opc(txt(30)) }), 8) }
    : b.tipo === 'grafica' ? { forma: uno('linea', 'barras'), u: txt(12), puntos: lista(obj({ e: txt(16), v: nro(-1e6, 1e7) }), 120), texto: opc(txt(200)) } : b.tipo === 'fotos' ? { a: foto2, b: foto2 }
    : b.tipo === 'video' ? { tomaId: id, con: opc(id) } : { puntos: lista(txt(200), 6) })(x, r) as object) }
}

const campoP = obj({ id: clave, t: txt(60), tipo: uno('tiempo', 'numero', 'texto', 'opcion', 'escala', 'si'), u: opc(txt(12)), min: opc(nro(-1e6, 1e7)), max: opc(nro(-1e6, 1e7)), dec: opc(nro(0, 3)), op: opc(lista(txt(40), 12)), mejor: opc(uno('menos', 'mas')), ayuda: opc(txt(200)), pide: opc(bool) })
const cifraP = nro(0, 1e6), claveMarca = uno('ensayo', 'simulacro', 'submaximo', 'parcial', 'entrenamiento', 'declarada', 'historica', 'estimada')
const prueba = obj({ id: clave, nombre: txt(80), tipo: uno('carrera', 'natacion', 'buceo', 'cuerda', 'salto', 'barra', 'paleado', 'torre', 'equilibrio', 'vertigo', 'dominadas', 'arrastre', 'agilidad', 'otra'), unidad: uno('s', 'cm', 'kg', 'reps', 'l', 'm', 'apto'), sentido: uno('menos', 'mas', 'apto'), corte: opc(cifraP), objetivo: opc(cifraP), maxima: opc(cifraP), protocolo: opc(txt(2000)), elimina: opc(txt(1000)), intentos: opc(nro(1, 20)), material: opc(txt(500)), metros: opc(nro(1, 100000)), eliminatoria: opc(bool), baremo: opc(lista(obj({ v: cifraP, p: nro(-1000, 1000) }), 60)), lineal: opc(bool), campos: opc(lista(campoP, 20)), exigente: opc(bool), requiere: opc(txt(80)), inicial: opc(obj({ valor: cifraP, origen: txt(300) })), nota: opc(txt(1000)) })
const convocatoria = obj({ nombre: txt(120), organismo: opc(txt(120)), localidad: opc(txt(80)), prevista: opc(fecha), confirmada: opc(fecha), bases: obj({ version: txt(80), url: opc(enlace), fecha: opc(fecha), contrastada: opc(instante) }), documentos: opc(lista(obj({ t: txt(120), url: enlace }), 20)), pruebas: lista(prueba, 40), nota: opc(txt(2000)), anteriores: opc(lista(obj({ at: instante, version: txt(80), pruebas: lista(prueba, 40) }), 6)), creada: instante, archivada: opc(bool) })
const dato: V = (x, r) => typeof x === 'boolean' ? x : typeof x === 'string' ? txt(1000)(x, r) : nro(-1e6, 1e7)(x, r)
const orden: (a: string, b: string) => (f: V) => V = (a, b) => (f) => (x, r) => { const q = f(x, r) as Record<string, string>; return q[b]! < q[a]! ? no(r, 'termina antes de empezar') : q }

const fuente = uno('apple', 'android'), claveS = uno(...METRICAS.map((q) => q.id))
const vSalud: V = (x, r) => { const o = mapa(nro(0, 150000), 24)(x, r) as Record<string, number>; for (const [k, n] of Object.entries(o)) { const l = LIMITES[k]; if (!l || n < l[0] || n > l[1]) no(`${r}.${k}`, 'valor no admitido') } return o }
const ESQUEMAS: Record<Clase, V> = {
  salud: obj({ fecha, de: fuente, conexion: id, v: vSalud, completo: bool, entrenos: opc(lista(obj({ tipo: txt(40), ini: tiempo, fin: tiempo, min: nro(0, 1440), km: opc(nro(0, 1000)), kcal: opc(nro(0, 15000)), fc: opc(nro(25, 250)), app: opc(txt(80)) }), 40)), hrvm: opc(uno('sdnn', 'rmssd')), origen: opc(lista(txt(80), 12)), zona: txt(60), leido: instante }),
  conexion: obj({ de: fuente, aparato: txt(80), metricas: lista(claveS, 20), estado: uno('activa', 'quitada', 'sustituida'), alta: instante, ultima: opc(instante), fondo: opc(bool), fallo: opc(txt(200)), vacias: opc(lista(claveS, 20)) }),
  actividad: obj({ planId: nulo(id), sesionId: nulo(id), modalidad, nombre: txt(60), fecha, hora: opc(hora), inicio: nulo(tiempo), fin: nulo(tiempo), variante: opc(id), no: opc(txt(300)), v: mapa((x, r) => typeof x === 'string' ? txt(1000)(x, r) : nro(-1000, 1e6)(x, r), 40),
    parciales: mapa(obj({ id: txt(80), orden: nro(0, 1e6), k: opc(txt(120)), metros: opc(nro(0, 300000)), segundos: opc(nro(0, 86400)), pausa: opc(nro(0, 86400)), rpe: opc(nro(0, 10)), brazadas: opc(nro(0, 2000)), nota: opc(txt(300)), malo: opc(bool), at: tiempo, borrada: opc(bool) }), 300), m: mapa(tiempo, 80) }),
  marca: obj({ convocatoriaId: id, pruebaId: clave, clase: claveMarca, fecha, hora: opc(hora), valor: nulo(cifraP), apto: opc(bool), valida: bool, porque: opc(txt(300)), intentos: opc(lista(obj({ v: nulo(cifraP), valido: bool, nota: opc(txt(200)) }), 20)), datos: mapa(dato, 40), rpe: opc(nro(0, 10)), nota: opc(txt(1000)), actividadId: opc(id), tomaId: opc(id), creada: instante, visto: opc(obj({ at: instante, valida: bool, nota: opc(txt(500)) })) }),
  convocatoria,
  referencia: obj({ clave: (x, r) => typeof x === 'string' && /^[A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-z0-9ÁÉÍÓÚÑáéíóúñ_]{0,19}$/.test(x) ? x : no(r, 'la clave es una palabra corta, sin espacios'), nombre: txt(120), por: opc(nro(1, 100000)), unidad: uno('s', 'kg', 'cm'), valor: opc(cifraP), confirmada: opc(obj({ at: instante, valor: cifraP })), nota: opc(txt(500)), creada: instante,
    fuente: (x, r) => { const b = obj({ tipo: uno('manual', 'parciales', 'total', 'ritmo', 'marca', 'carga') })(x, r) as { tipo: string }, sm = nro(1, 16); return { ...b, ...(obj(b.tipo === 'parciales' ? { sesionId: id, semana: sm, metros: nro(1, 100000), como: uno('mediana', 'media', 'mejor') } : b.tipo === 'total' ? { sesionId: id, semana: sm, metros: nro(1, 100000) } : b.tipo === 'ritmo' ? { sesionId: id, semanas: lista(sm, 16) } : b.tipo === 'marca' ? { convocatoriaId: id, pruebaId: clave, cual: uno('mejor', 'ultima') } : b.tipo === 'carga' ? { ejercicioId: id, reps: nro(1, 60) } : {})(x, r) as object) } } }),
  temporada: orden('desde', 'hasta')(obj({ nombre: txt(100), desde: fecha, hasta: fecha, objetivo: opc(txt(600)), creada: instante, etapas: lista(orden('desde', 'hasta')(obj({ id: txt(40), nivel: uno('macro', 'meso', 'puesta', 'descarga', 'competicion', 'recuperacion'), nombre: txt(80), desde: fecha, hasta: fecha, objetivo: opc(txt(400)) })), 40), hitos: lista(obj({ id: txt(40), tipo: uno('prueba', 'control', 'simulacro', 'competicion', 'revision'), nombre: txt(100), fecha, hora: opc(hora), convocatoriaId: opc(id), pruebaId: opc(clave), nota: opc(txt(400)) }), 80), reglas: opc(obj({ ensayos: opc(nro(0, 14)), horas: opc(nro(0, 336)) })) })),
  ajuste: (x, r) => { const q = obj({ fecha, sesionId: opc(id), accion: uno('mover', 'quitar', 'variante', 'anadir'), a: opc(fecha), hora: opc(hora), variante: opc(id), sesion: opc(sesionD), motivo: txt(400), creado: instante })(x, r) as { accion: string; a?: string; variante?: string; sesion?: unknown; sesionId?: string }; return (q.accion === 'mover' && !q.a) || (q.accion === 'variante' && !q.variante) || (q.accion === 'anadir' && !q.sesion) || (q.accion !== 'anadir' && !q.sesionId) ? no(r, 'al cambio le falta un dato') : q },
  autorizacion: obj({ que: lleno(80), estado: uno('si', 'no', 'pendiente'), desde: opc(fecha), hasta: opc(fecha), quien: opc(txt(120)), condiciones: opc(txt(600)), creada: instante }),
  toma: obj({ ejercicioId: id, archivo, mini: opc(txt(16000)), fps: opc(nro(1, 480)), angulo: opc(uno('lado', 'frente', 'detras', 'diagonal')), fecha, creada: instante, serie: opc(obj({ kg: nro(0, 1000), reps: nro(0, 200), rir: opc(nro(0, 10)) })), sesionId: opc(id), itemId: opc(id), nota: opc(txt(500)), de: opc(id), lista: opc(instante), sinVideo: opc(instante) }),
  correccion: obj({ ejercicioId: id, tomaId: id, con: opc(id), modo: opc(modo2), desfase: opc(nro(-7200, 7200)), compas: opc(nro(0.1, 10)), opacidad: opc(nro(0, 1)), titulo: txt(80), texto: txt(1500), errores: lista(txt(60), 8), figuras, apuntes: lista(obj({ id: txt(40), en: nro(0, 7200), texto: txt(300) }), 40), narracion: opc(narracion), sigue: opc(id), estado: uno('borrador', 'enviada', 'cerrada'), creada: instante, enviada: opc(instante), para: opc(fecha), lista: opc(instante) }),
  acuse: obj({ sobre: id, tipo: uno('correccion', 'eco', 'cine'), primera: instante, ultima: instante, veces: nro(0, 1e5), respuesta: opc(uno('entendida', 'duda')), texto: opc(txt(500)), at: opc(instante) }),
  evaluacion: obj({ ejercicioId: id, tomaId: id, correccionId: opc(id), veredicto: uno('conseguida', 'casi', 'todavia', 'bien'), notas: mapa(uno(1, 2, 3), 12), texto: txt(1500), at: instante }),
  pasaporte: obj({ ejercicioId: id, criterios: lista(obj({ id: txt(40), nombre: txt(60) }), 8), mejor: opc(id), reevaluar: opc(fecha) }),
  eco: obj({ ejercicioId: id, texto: txt(300), voz: opc(archivo), cuando: uno('antes', 'entre', 'ultima'), correccionId: opc(id), activa: bool, creada: instante, lista: opc(instante) }),
  cine: obj({ titulo: txt(80), semana: fecha, escenas: lista(escena, 16), figuras, narracion: opc(narracion), estado: uno('borrador', 'enviada'), creada: instante, enviada: opc(instante), lista: opc(instante) }),
  inicial: obj({
    meta: opc(txt(300)), para: opc(fecha), experiencia: opc(uno('nada', 'menos1', 'de1a3', 'mas3')), dias: opc(lista(nro(1, 7), 7)), minutos: opc(nro(10, 300)), lugar: opc(uno('gimnasio', 'casa', 'ambos')), material: opc(txt(500)), gusta: opc(txt(500)), evita: opc(txt(500)),
    lesiones: opc(txt(500)), salud: opc(txt(450)), comidas: opc(nro(1, 8)), horario: opc(uno('mañana', 'mediodía', 'tarde', 'noche')), alergias: opc(txt(500)), noCome: opc(txt(500)), trabajo: opc(uno('sentado', 'de pie', 'físico')), sueno: opc(nro(0, 24)), alturaCm: opc(nro(100, 230)), nacimiento: opc(nro(1920, 2020)), sexo: opc(uno('hombre', 'mujer')), mas: opc(txt(1000)), busca: opc(uno('perder', 'ganar', 'mantener', 'fuerza', 'oposicion')), prioridades: opc(lista(uno('pecho', 'espalda', 'hombro', 'brazo', 'pierna', 'gluteo'), 3)), peso: opc(nro(25, 350)), enviada: opc(instante),
  }),
  regla: obj({ que: uno('mitad', 'tope', 'suelo', 'proteina', 'plazo', 'sin', 'pasos', 'registros', 'parado', 'confianza', 'bloque', 'saludo', 'cierre', 'texto'), de: opc(clave), n: opc(nro(0, 20000)), t: opc(txt(600)), activa: bool, creada: instante, vista: opc(txt(300)) }),
  flujo: obj({ que: uno('cuestionario', 'revision', 'registros', 'vence', 'renovar', 'cobro', 'tras'), activo: bool, solo: bool, dias: nro(0, 60), desde: hora, hasta: hora, texto: txt(1500), autorizado: opc(instante) }),
  plantilla: (x, r) => {
    const b = obj({ nombre: txt(80), creada: fecha, tipo: uno('rutina', 'dieta', 'mensaje', 'criterio', 'indicacion', 'guia', 'convocatoria', 'sesion') })(x, r) as Record<string, unknown>, o = x as Record<string, unknown>
    if (b.tipo === 'criterio') return { ...b, criterio: obj({ sesiones: uno(3, 4, 5), caida: uno(1, 2, 3), rir: uno(0, 1, 2) })(o.criterio, 'criterio'), ...(o.para !== undefined && { para: obj({ atletaId: id, ejercicioId: opc(id) })(o.para, 'para') }) }
    if (b.tipo === 'guia') return { ...b, ...(obj({ guia: cabe(guiaPropia), archivada: opc(bool) })(o, r) as object) }
    if (b.tipo === 'indicacion') return { ...b, ...(obj({ texto: txt(300), voz: opc(archivo), ejercicioId: opc(id), error: opc(txt(60)) })(o, r) as object) }
    return b.tipo === 'mensaje' ? { ...b, texto: txt(2000)(o.texto, 'texto') } : { ...b, contenido: (b.tipo === 'rutina' ? rutina : b.tipo === 'convocatoria' ? convocatoria : b.tipo === 'sesion' ? sesionD : dieta)(o.contenido, 'contenido') }
  },
  atleta: obj({
    nombre: txt(80), nivel: uno('principiante', 'intermedio', 'avanzado', 'competición'), fase: uno('definición', 'volumen', 'mantenimiento', 'preparación', 'aprendizaje'),
    objetivo: txt(300), alta: fecha, nacimiento: opc(nro(1920, 2020)), alturaCm: opc(nro(100, 230)), limitaciones: opc(txt(1000)), sexo: opc(uno('hombre', 'mujer')),
    ritmo: par(-3, 3), volumen: mapa((x, r) => { musc(r.split('.').pop(), r); return par(0, 40)(x, r) }, 30), pasos: opc(nro(0, 60000)), activo: bool, competicion: opc(fecha), diaRevision: opc(nro(1, 7)), servicio: opc(uno('completo', 'entreno', 'dieta')),
    metas: opc(obj({ agua: opc(nro(0, 15)), sueno: opc(nro(0, 24)), cardio: opc(nro(0, 30000)), peso: opc(nro(25, 350)), inicio: opc(fecha), cada: opc(nro(0, 26)) })),
    vista: opc(obj({ perfil: opc(uno(...IDS_PERFIL)), detalle: opc(uno('sencilla', 'completa')) })),
    deporte: opc(obj({ modulos: lista(uno('gimnasio', 'deporte', 'pruebas', 'carga', 'nutricion', 'medidas', 'arena'), 7), disciplinas: lista(modalidad, 30), registros: opc(mapa(uno('diario', 'semanal', 'nunca'), 30)), seguimiento: opc(obj({ inicio: fecha, semanas: nro(1, 104) })), revisiones: opc(lista(nro(1, 16), 16)) })),
  }),
  plan,
  sesion: obj({
    planId: id, diaId: id, nombre: txt(60), fecha, inicio: tiempo, fin: nulo(tiempo), esfuerzo: opc(nro(1, 10)), nota: opc(txt(1000)), previstas: nro(0, 200), traida: opc(uno(true)), variante: opc(id),
    series: mapa(obj({ id, ejercicioId: id, itemId: id, orden: nro(0, 60), kg: nro(0, 1000), reps: nro(0, 200), rir: nulo(nro(0, 10)), rpe: opc(nro(0, 10)), seg: opc(nro(0, 7200)), tec: opc(uno(true)), at: tiempo, borrada: opc(bool), extra: opc(nro(0, 60)), cam: opc(obj({ g: lista(nro(0, 360), 100), s: lista(nro(0, 60), 100) })) }), 200), m: mapa(tiempo, 10),
  }),
  dia: obj({ fecha, peso: opc(nro(25, 350)), pasos: opc(nro(0, 100000)), agua: opc(nro(0, 15)), sueno: opc(nro(0, 24)), cardio: opc(nro(0, 10000)), calidad: opc(nota10), energia: opc(nota10), hambre: opc(nota10), estres: opc(nota10), digestion: opc(nota10),
    molestia: opc(bool), dieta: opc(uno('si', 'parcial', 'no')), entreno: opc(bool), nota: opc(txt(500)), comidas: mapa(bool, 30), valores: opc(mapa(obj(valores), 30)), cambios: opc(mapa(id, 60)), m: mapa(tiempo, 120),
    extras: opc(mapa(obj({ id, nombre: txt(80), alimentoId: opc(id), gramos: opc(nro(0, 5000)), ...valores, medida: opc(txt(40)), sin, marca: opc(txt(40)), codigo, previsto: opc(bool), libre: opc(bool), comidaId: opc(id), at: tiempo, borrada: opc(bool) }), 200)) }),
  revision: obj({ semana: fecha, energia: nota5, sueno: nota5, hambre: nota5, estres: nota5, agujetas: nota5, dieta: nota5, molestias: txt(1000), comentario: txt(2000), enviada: instante }),
  medida: obj({ fecha, v: mapa(nro(1, 400), 40), nota: opc(txt(500)), m: mapa(tiempo, 60), fotos: obj({ frontal: opc(ruta), perfil: opc(ruta), espalda: opc(ruta) }) }),
  respuesta: obj({ revisionId: id, texto: txt(3000), at: instante }),
  nota: obj({ texto: txt(3000), at: instante }),
  pausa: (x, r) => { const p = obj({ desde: fecha, hasta: fecha, motivo: uno('vacaciones', 'enfermedad', 'lesion', 'otro'), nota: opc(txt(300)), creada: instante })(x, r) as Pausa; return p.hasta < p.desde ? no(r, 'termina antes de empezar') : diasEntre(p.desde, p.hasta) >= MAX_PAUSA ? no(r, `una pausa dura ${MAX_PAUSA} días como mucho`) : p },
  despensa: (x, r) => {
    const b = obj({ tipo: uno('alimento', 'comida', 'receta', 'favorito') })(x, r) as { tipo: string }, parte = obj({ nombre: txt(80), gramos: nro(0, 5000), ...valores, alimentoId: opc(id), codigo, marca: opc(txt(40)), medida: opc(txt(40)), sin })
    return { ...b, ...(obj(b.tipo === 'favorito' ? { clave: txt(120), si: bool, creado: instante }
      : b.tipo === 'alimento' ? { nombre: txt(80), marca: opc(txt(40)), codigo, unidad: opc(obj({ nombre: txt(30), gramos: nro(0.1, 2000) })), ml: opc(bool), sin, creado: instante, ...valores, kcal: nro(0, 950), p: nro(0, 100), h: nro(0, 100), g: nro(0, 100) }
      : { nombre: txt(80), partes: lista(parte, 40), creado: instante, ...(b.tipo === 'receta' && { raciones: nro(0.5, 100), peso: opc(nro(1, 50000)), nota: opc(txt(1000)), version: nro(1, 9999) }) })(x, r) as object) }
  },
  reconocimiento: (x, r) => {
    const b = obj({ tipo: uno('medalla', 'maestria'), fecha, de: txt(80) })(x, r) as { tipo: string }
    return { ...b, ...(obj(b.tipo === 'medalla' ? { titulo: lleno(40), motivo: lleno(300), dedicatoria: opc(txt(600)), forma: uno('escudo', 'disco', 'hexagono', 'estrella'), metal: uno('bronce', 'plata', 'oro'), firma: opc(trazo), audio: opc(voz), dur: opc(nro(0, 60)) } : { nodo: clave, nota: opc(txt(300)) })(x, r) as object) }
  },
  vitrina: (x, r) => {
    const b = obj({ tipo: uno('estilo', 'leccion') })(x, r) as { tipo: string }
    return { ...b, ...(obj(b.tipo === 'estilo' ? { titulo: opc(clave), marco: opc(clave), fondo: opc(clave), entorno: opc(clave), expedicion: opc(clave), piezas: opc(mapa(clave, 12)), insignias: opc(lista(clave, 3)) } : { leccion: clave, fecha })(x, r) as object) }
  },
  excepcion: obj({ fecha, meta, motivo: txt(200), creada: instante }),
  aplazada: obj({ clave: txt(80), hasta: fecha }),
  video: obj({ ejercicioId: id, ruta: txt(300), at: instante }),
  tarea: obj({ guia: opc(cabe(guiaTarea)), titulo: txt(120), detalle: opc(txt(1000)), repetir: uno('una', 'diaria', 'semanal'), para: opc(fecha), creada: fecha, activa: bool }),
  cumplida: obj({ tareaId: id, periodo: txt(10), hecha: bool, at: instante }),
  objetivo: obj({ tipo: uno('peso', 'marca', 'libre'), titulo: txt(120), meta: opc(nro(0, 1000)), reps: opc(nro(1, 60)), ejercicioId: opc(id), desde: opc(nro(0, 1000)), para: opc(fecha), estado: uno('abierto', 'logrado', 'cerrado'), creado: fecha, logrado: opc(fecha) }),
  ejercicio: obj({ id, nombre: txt(80), equipo: uno('barra', 'mancuernas', 'polea', 'máquina', 'peso corporal', 'multipower', 'suspensión', 'pesa rusa'), primarios: lista(musc, 6), secundarios: lista(musc, 8), salto: nro(0, 20), preparacion: txt(600), claves: lista(txt(300), 8), error: txt(400), propio: opc(bool) }),
  alimento: obj({ id, nombre: txt(80), grupo: uno('proteína', 'hidratos', 'grasa', 'verdura', 'fruta', 'lácteo', 'otro'), kcal: nro(0, 950), p: nro(0, 100), h: nro(0, 100), g: nro(0, 100), ...resto, unidad: opc(obj({ nombre: txt(30), gramos: nro(1, 1000) })), propio: opc(bool) }),
}
export const validar = (c: Clase, x: unknown) => ESQUEMAS[c] ? ESQUEMAS[c](x, '') : no('clase', 'desconocida')
