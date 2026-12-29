import { cuando, van, type Hito, type Hitos, type Req } from './nucleo.ts'

/* Colecciones ocultas. Aparecen solas al vivir la temporada con normalidad: ninguna obliga a hacer algo raro ni avisa de lo que falta.
   Mientras no se encuentra la primera pieza, solo se ve que hay algo ahí. */
export interface Pieza { nombre: string; dice: string; q: Req; glifo: string }
export interface Coleccion { id: string; nombre: string; pista: string; dice: string; piezas: Pieza[]; /** adorno del gimnasio que deja */ premio: string }
const p = (nombre: string, dice: string, k: string, glifo: string, n = 1): Pieza => ({ nombre, dice, q: { k, n }, glifo })
export const COLECCIONES: Coleccion[] = [
  { id: 'estaciones', nombre: 'Las cuatro estaciones', pista: 'Tiene que ver con el calendario.', dice: 'Entrenaste con frío, con calor y con todo lo de en medio.', premio: 'ventanal', piezas: [p('Escarcha', 'Un entreno en invierno', 'est-invierno', 'copo'), p('Brote', 'Un entreno en primavera', 'est-primavera', 'hoja'), p('Solsticio', 'Un entreno en verano', 'est-verano', 'sol'), p('Hoja seca', 'Un entreno en otoño', 'est-otono', 'viento')] },
  { id: 'horas', nombre: 'Las horas', pista: 'Depende de cuándo abres la puerta.', dice: 'Has encontrado hueco a cualquier hora.', premio: 'reloj', piezas: [p('Primera luz', 'Empezaste antes de las ocho', 'hora-alba', 'sol'), p('Media mañana', 'Empezaste por la mañana', 'hora-manana', 'reloj'), p('Tarde', 'Empezaste por la tarde', 'hora-tarde', 'reloj'), p('Última luz', 'Empezaste después de las seis', 'hora-noche', 'luna')] },
  { id: 'regreso', nombre: 'El regreso', pista: 'Solo la encuentra quien ha parado alguna vez.', dice: 'Parar y volver también es una marca.', premio: 'puerta', piezas: [p('Avisar', 'Contaste una pausa a tu preparador', 'pausas', 'voz'), p('La vuelta', 'Entrenaste tras dos semanas fuera', 'vueltas', 'puerta'), p('Después de la pausa', 'Primer entreno tras una pausa avisada', 'trasPausa', 'camino'), p('Reencuentro', 'Volviste a un ejercicio que llevaba dos meses parado', 'reencuentro', 'aro')] },
  { id: 'herramientas', nombre: 'Caja de herramientas', pista: 'Está en lo que tocan tus manos.', dice: 'Has aprendido a trabajar con casi todo lo que hay en una sala.', premio: 'panel', piezas: [p('Primera herramienta', 'Un tipo de material', 'equipos', 'barra', 1), p('Segunda herramienta', 'Dos tipos de material', 'equipos', 'mancuerna', 2), p('Tercera herramienta', 'Tres tipos de material', 'equipos', 'polea', 3), p('Cuarta herramienta', 'Cuatro tipos de material', 'equipos', 'maquina', 4)] },
  { id: 'redondos', nombre: 'Números redondos', pista: 'Alguien ha ido contando.', dice: 'Sesiones que solo se notan cuando alguien las cuenta.', premio: 'contador', piezas: [33, 77, 111, 222, 333].map((n) => p(`La ${n}`, `Tu sesión número ${n}`, 'num-' + n, 'numero')) },
]
export interface EstadoCol { c: Coleccion; piezas: { p: Pieza; ya: Hito | null }[]; hechas: number; f: string | null }
export const colecciones = (h: Hitos): EstadoCol[] => COLECCIONES.map((c) => { const piezas = c.piezas.map((q) => ({ p: q, ya: cuando(h, q.q) })), hechas = piezas.filter((q) => q.ya).length; return { c, piezas, hechas, f: hechas === piezas.length ? piezas.map((q) => q.ya!.f).sort().at(-1)! : null } })
export { van }
