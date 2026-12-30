import { CURSOS } from './cursos/indice.ts'
import type { Curso, Leccion, Rol } from './tipos.ts'

const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Lo que no ayuda a saber de qué se habla */
const VACIAS = new Set('como que cual cuando donde quien por para de del la el los las lo un una unos unas y o a al en con sin mi mis tu tus me te se su sus es son hay puedo puede quiero hacer hago hace app sayago veo'.split(' '))
/** Palabras que una persona usa para lo mismo. La primera es la que manda; los verbos pesan poco porque salen en todas partes. */
const FAMILIAS = `registrar apuntar anotar meter poner guardar introducir escribir marcar|consultar mirar encontrar leer revisar enseña|cambiar sustituir modificar reemplazar otro alternativa equivalente equivalencia sustitucion|borrar eliminar quitar|corregir arreglar editar rectificar equivocado error equivocacion|enviar mandar subir adjuntar
entreno entrenamiento sesion entrenar|comida comer dieta alimentacion nutricion menu alimento|video grabar grabacion filmar|preparador sergio entrenador coach|respuesta contesto contestado respondio respondido responder|medalla trofeo premio logro insignia|descanso pausa temporizador cronometro crono|molestia dolor lesion duele daño|gimnasio sala gym|recuperar retomar continuar seguir interrumpida abierta|progreso evolucion mejora avance|sueño dormir dormido noche|kcal calorias energia|macro macros proteina hidratos grasa|peso bascula pesarme pesarse|serie series|repeticiones reps rep|carga kilos kg|cliente asesorado atleta persona|cuota pago cobro cobrar dinero factura|foto fotos imagen|medidas perimetros cinta contorno|audio voz nota|movil telefono iphone android|instalar descargar icono|contraseña clave cuenta|record marca maximo|musculo musculos volumen|receta cocinar ingredientes nevera casa|restaurante fuera viaje|codigo barras escanear escaner|dropset drop descendente|restpause rest|maquina asiento agarre|semana semanal|rutina plan bloque mesociclo programacion|excel hoja csv|plantilla copia copiar duplicar`.split(/[|\n]/).map((f) => llano(f).split(' '))
const VERBOS = 6, FAMILIA = new Map<string, number>(); FAMILIAS.forEach((f, i) => f.forEach((p) => { if (!FAMILIA.has(p)) FAMILIA.set(p, i) }))
const raiz = (p: string) => p.length > 4 ? p.replace(/(?:es|s)$/, '') : p
/** «cambio», «cambiar» y «cambiado» son lo mismo para quien pregunta */
const tallo = (p: string) => p.length > 4 ? p.replace(/(?:ando|iendo|ados?|idos?|adas?|idas?|aron|ieron|amos|emos|imos|ar|er|ir|an|en|as|es|o|a|e|s)$/, '') : p
const TALLO = new Map<string, number>(); FAMILIAS.forEach((f, i) => f.forEach((p) => { const t = tallo(p); if (t.length > 3 && !TALLO.has(t)) TALLO.set(t, i) }))
const familia = (p: string) => FAMILIA.get(p) ?? FAMILIA.get(raiz(p)) ?? TALLO.get(tallo(p)) ?? -1
export const palabras = (t: string) => llano(t).replace(/rest[ -]pause/g, 'restpause').replace(/drop[ -]sets?/g, 'dropset').split(/[^a-z0-9ñ]+/).filter(Boolean)
/** Una o dos letras cambiadas, de más o de menos */
export function parecidas(a: string, b: string): boolean {
  const max = Math.min(a.length, b.length) < 4 ? 0 : Math.min(a.length, b.length) < 7 ? 1 : 2; if (Math.abs(a.length - b.length) > max) return false; if (!max) return a === b
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i), otra: number[] = []
  for (let i = 1; i <= a.length; i++) { const f = [i]; for (let j = 1; j <= b.length; j++) f[j] = Math.min(ant[j]! + 1, f[j - 1]! + 1, ant[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? otra[j - 2]! + 1 : 99); otra = ant; ant = f }
  return ant[b.length]! <= max
}
interface Ficha { l: Leccion; c: Curso; /** palabra: cuánto dice de esta lección */ p: Map<string, number>; f: Map<number, number> }
const guardadas = new Map<Rol, Ficha[]>()
function fichas(rol: Rol): Ficha[] {
  let xs = guardadas.get(rol); if (xs) return xs
  xs = CURSOS.filter((c) => c.rol === rol).flatMap((c) => c.lecciones.map((l) => {
    const p = new Map<string, number>(), f = new Map<number, number>()
    for (const [t, k] of [[l.t, 10], [l.claves ?? '', 7], [c.t, 3], [l.s, 3], [l.pasos.map((q) => q.t).join(' '), 1]] as const) for (const w of palabras(t)) { if (VACIAS.has(w)) continue; p.set(w, Math.max(p.get(w) ?? 0, k)); const i = familia(w); if (i >= 0) f.set(i, Math.max(f.get(i) ?? 0, k * 0.72)) }
    return { l, c, p, f }
  })); guardadas.set(rol, xs); return xs
}
/** Lecciones para una pregunta escrita como se diría en voz alta, con faltas y sinónimos. Todo en el propio dispositivo. */
export function buscaLeccion(q: string, rol: Rol, max = 12): { l: Leccion; c: Curso }[] {
  const todas = palabras(q), utiles = todas.filter((w) => !VACIAS.has(w)), ws = utiles.length ? utiles : todas; if (!ws.length) return []
  const k = (n: number) => n >= 0 && n < VERBOS ? 0.3 : 1, sale: { l: Leccion; c: Curso; n: number }[] = []
  for (const { l, c, p, f } of fichas(rol)) {
    let n = 0, dan = 0, piden = 0
    ws.forEach((w, i) => {
      const fam = familia(w), pesa = k(fam), ultima = i === ws.length - 1; let v = p.get(w) ?? p.get(raiz(w)) ?? 0
      if (fam >= 0) v = Math.max(v, f.get(fam) ?? 0)
      if (v < 7) for (const [t, m] of p) { if (m <= v || t.length < 3) continue; if (w.length > 2 && (ultima ? t.startsWith(w) : t.startsWith(raiz(w))) || m > 1 && w.length > 3 && parecidas(w, t)) v = Math.max(v, m * 0.8) }
      n += v * pesa; piden += pesa; if (v > 0) dan += pesa
    })
    if (dan >= piden * 0.6 && n > 0) sale.push({ l, c, n: (n / piden) * (dan / piden) })
  }
  const mejor = Math.max(0, ...sale.map((s) => s.n)); return sale.filter((s) => s.n >= mejor * 0.35).sort((a, b) => b.n - a.n).slice(0, max)
}
