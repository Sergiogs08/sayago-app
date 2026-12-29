import { cuando, van, type Hitos, type Req } from './nucleo.ts'

/* Temporadas de una sola persona. No tienen fecha de fin: se avanza al ritmo del propio plan y lo que se dejó a medias sigue ahí.
   Las semanas se cuentan desde el primer día, así que quien ya llevaba camino hecho lo encuentra reconocido. */
export interface Capitulo { nombre: string; relato: string; pide: Req[]; /** sitio en el mapa, de 0 a 100 */ x: number; y: number }
export interface Temporada { id: string; nombre: string; lugar: string; relato: string; reliquia: string; reliquiaDice: string; /** paisaje del mapa */ tierra: 'cantera' | 'nieve' | 'hierro' | 'desierto' | 'mar' | 'cumbre'; capitulos: Capitulo[] }
const s = (n: number): Req => ({ k: 'semanas', n }), r = (k: string, n: number): Req => ({ k, n })
export const TEMPORADAS: Temporada[] = [
  { id: 'cantera', nombre: 'La primera piedra', lugar: 'La cantera', tierra: 'cantera', relato: 'Todo lo que se construye empieza por elegir una piedra y volver a por la siguiente.', reliquia: 'Piedra fundacional', reliquiaDice: 'La primera que pusiste. Todo lo demás se apoya en ella.', capitulos: [
    { nombre: 'La señal', relato: 'Llegas al borde. Abajo hay trabajo para años, pero hoy solo hace falta bajar un escalón.', pide: [r('dias', 1)], x: 12, y: 80 },
    { nombre: 'El primer corte', relato: 'La sierra encuentra la veta cuando se repite el mismo gesto. Dos semanas bastan para que deje de ser nuevo.', pide: [s(2)], x: 32, y: 60 },
    { nombre: 'El cuaderno', relato: 'Quien apunta no trabaja a ciegas. Tu preparador lee lo que escribes y ajusta el siguiente corte.', pide: [s(3), r('revisiones', 2)], x: 52, y: 72 },
    { nombre: 'Saber por qué', relato: 'Mover piedra lo hace cualquiera. Saber por qué se mueve esa y no otra es oficio.', pide: [s(5), r('lecciones', 2)], x: 70, y: 46 },
    { nombre: 'La primera piedra', relato: 'La colocas. No es grande ni perfecta, pero aguanta tu peso.', pide: [s(7)], x: 87, y: 24 }] },
  { id: 'norte', nombre: 'El paso del norte', lugar: 'La montaña', tierra: 'nieve', relato: 'La montaña no se sube deprisa: se sube descansado.', reliquia: 'Brújula de altura', reliquiaDice: 'Señala siempre el siguiente campamento, nunca la cima.', capitulos: [
    { nombre: 'Campo base', relato: 'Montas la tienda. Aquí se aprende que dormir también es avanzar.', pide: [s(9)], x: 10, y: 82 },
    { nombre: 'Dos semanas de sueño', relato: 'Apuntas las noches y empiezas a ver cuáles te devuelven fuerzas.', pide: [s(11), r('noches', 14)], x: 30, y: 66 },
    { nombre: 'La cordada', relato: 'Al otro lado de la cuerda está tu preparador. Le cuentas cómo va el terreno.', pide: [s(13), r('revisiones', 6)], x: 48, y: 48 },
    { nombre: 'Ventisca', relato: 'No se ve el camino. Sigues porque sabes leerlo, no porque lo veas.', pide: [s(15), r('lecciones', 4)], x: 68, y: 54 },
    { nombre: 'El paso', relato: 'Cruzas. Detrás queda la persona que dudaba de poder llegar.', pide: [s(18)], x: 88, y: 22 }] },
  { id: 'hierro', nombre: 'Ciudad de hierro', lugar: 'La fábrica', tierra: 'hierro', relato: 'Aquí nada se hace a ojo: cada pieza se mide.', reliquia: 'Llave maestra', reliquiaDice: 'Abre todas las máquinas de la ciudad. Se gana midiendo.', capitulos: [
    { nombre: 'Primer turno', relato: 'Suena la sirena. Ya no preguntas dónde está cada cosa.', pide: [s(20)], x: 10, y: 60 },
    { nombre: 'Medir el esfuerzo', relato: 'Anotas cuánto te queda en cada serie. Es la única medida que solo puedes tomar tú.', pide: [s(22), r('rir', 10)], x: 30, y: 38 },
    { nombre: 'Los planos', relato: 'Entiendes el dibujo entero, no solo tu pieza.', pide: [s(24), r('lecciones', 6)], x: 50, y: 58 },
    { nombre: 'Control de calidad', relato: 'Revisar no es buscar fallos: es querer que dure.', pide: [s(27), r('revisiones', 12)], x: 70, y: 34 },
    { nombre: 'La llave', relato: 'Te la entregan sin ceremonia. En la ciudad de hierro, la confianza se nota en eso.', pide: [s(30)], x: 89, y: 52 }] },
  { id: 'paciencia', nombre: 'El desierto de la paciencia', lugar: 'Las dunas', tierra: 'desierto', relato: 'Hay tramos en los que no cambia el paisaje. Son los que deciden el viaje.', reliquia: 'Cantimplora sellada', reliquiaDice: 'Sigue llena. Aprendiste a beber antes de tener sed.', capitulos: [
    { nombre: 'Arena', relato: 'Los números se mueven despacio. Los pasos cuentan igual.', pide: [s(32)], x: 10, y: 66 },
    { nombre: 'Noches frías', relato: 'De día se camina, de noche se repara. Cuarenta noches apuntadas lo demuestran.', pide: [s(35), r('noches', 40)], x: 31, y: 44 },
    { nombre: 'Espejismo', relato: 'Un mal día parece un retroceso. Desde la duna siguiente se ve que no lo era.', pide: [s(38), r('lecciones', 8)], x: 50, y: 62 },
    { nombre: 'Caravana de una persona', relato: 'Nadie marca tu paso. Solo cuentas cómo vas a quien te guía.', pide: [s(41), r('revisiones', 18)], x: 70, y: 40 },
    { nombre: 'El pozo', relato: 'Estaba donde decía el mapa. Hacía falta llegar.', pide: [s(44)], x: 89, y: 56 }] },
  { id: 'mar', nombre: 'Mar abierto', lugar: 'La travesía', tierra: 'mar', relato: 'Sin costa a la vista solo queda el rumbo.', reliquia: 'Astrolabio', reliquiaDice: 'Mide dónde estás con lo único que no se mueve: tus propias marcas.', capitulos: [
    { nombre: 'Soltar amarras', relato: 'Ya no necesitas ver tierra para salir a entrenar.', pide: [s(47)], x: 10, y: 48 },
    { nombre: 'Cartas de navegación', relato: 'Diez lecciones. Lees el agua antes de entrar en ella.', pide: [s(50), r('lecciones', 10)], x: 30, y: 64 },
    { nombre: 'Mano al timón', relato: 'Te quedas dentro de lo que pide cada serie. Ni corto ni pasado.', pide: [s(54), r('fino', 20)], x: 51, y: 40 },
    { nombre: 'Cuaderno de bitácora', relato: 'Un año de anotaciones. Es tu historia escrita por ti.', pide: [s(57), r('revisiones', 24)], x: 71, y: 60 },
    { nombre: 'Tierra', relato: 'La costa es la misma de la que saliste. Quien desembarca, no.', pide: [s(60)], x: 89, y: 34 }] },
  { id: 'cumbre', nombre: 'La cumbre', lugar: 'El último tramo', tierra: 'cumbre', relato: 'Arriba no hay público. Solo se ve todo lo andado.', reliquia: 'Bandera sin nombre', reliquiaDice: 'No lleva nombre porque no hay nadie a quien ganarle.', capitulos: [
    { nombre: 'La arista', relato: 'Un pie delante del otro. Lo has hecho más de sesenta semanas.', pide: [s(64)], x: 10, y: 84 },
    { nombre: 'Aire fino', relato: 'Cuanto más arriba, más cuenta lo que sabes y menos lo que aprietas.', pide: [s(68), r('lecciones', 12)], x: 30, y: 62 },
    { nombre: 'Vivac', relato: 'Ochenta noches apuntadas. Descansar ya es parte del oficio.', pide: [s(74), r('noches', 80)], x: 50, y: 56 },
    { nombre: 'La última conversación', relato: 'Repasas con tu preparador todo el camino. Queda poco y no hay prisa.', pide: [s(80), r('revisiones', 32)], x: 69, y: 34 },
    { nombre: 'La cumbre', relato: 'Llegas. El silencio dice lo que tenía que decir.', pide: [s(90)], x: 87, y: 14 }] },
]
export interface EstadoCap extends Capitulo { f: string | null; van: { q: Req; v: number }[] }
export interface EstadoTemp { t: Temporada; capitulos: EstadoCap[]; hechos: number; /** cuándo se completó */ f: string | null; /** se puede entrar: la anterior va por la mitad o ya hay algo hecho */ abierta: boolean }
/** Lo que no le toca a esta persona no se le pide: sin rutina no hay series que anotar */
export function expediciones(h: Hitos, sinRutina: boolean): EstadoTemp[] {
  let abierta = true
  return TEMPORADAS.map((t) => {
    const capitulos = t.capitulos.map((c): EstadoCap => { const pide = c.pide.filter((q) => !(sinRutina && (q.k === 'rir' || q.k === 'fino' || q.k === 'dias'))).map((q) => q); const real = pide.length ? pide : [s(1)]; let f: string | null = ''; for (const q of real) { const z = cuando(h, q); if (!z) { f = null; break } if (z.f > f!) f = z.f } return { ...c, pide: real, f, van: real.map((q) => ({ q, v: van(h, q) })) } })
    const hechos = capitulos.filter((c) => c.f).length, f = hechos === capitulos.length ? capitulos.map((c) => c.f!).sort().at(-1)! : null, e = { t, capitulos, hechos, f, abierta: abierta || hechos > 0 }
    abierta = hechos >= 3; return e
  })
}
