import { cuando, van, type Hito, type Hitos, type Req } from './nucleo.ts'

/* Forge: medallas que evolucionan. Cada familia es una sola pieza que cambia de forma y de metal con cada escalón, con el acontecimiento real grabado.
   Se calculan de los registros, así que conseguir una no depende de haber abierto la app ese día. */
export type Forma = 'disco' | 'hexagono' | 'engranaje' | 'escudo' | 'estrella' | 'octogono'
export type Metal = 'hierro' | 'bronce' | 'plata' | 'oro' | 'fuego'
export const METALES: Metal[] = ['hierro', 'bronce', 'plata', 'oro', 'fuego']
export interface Familia { id: string; k: string; nombre: string; unidad: [string, string]; dice: string; forma: Forma; glifo: string; grados: [number, string, Metal][] }
const f = (id: string, k: string, nombre: string, unidad: [string, string], dice: string, forma: Forma, glifo: string, grados: [number, string, Metal][]): Familia => ({ id, k, nombre, unidad, dice, forma, glifo, grados })
export const FAMILIAS: Familia[] = [
  f('semanas', 'semanas', 'Plan cumplido', ['semana cumplida', 'semanas cumplidas'], 'Cuenta igual con dos días que con cinco.', 'escudo', 'camino', [[4, 'Cuatro semanas', 'hierro'], [12, 'Un trimestre de plan', 'bronce'], [26, 'Medio año de plan', 'plata'], [52, 'Un año de plan', 'oro'], [104, 'Dos años de plan', 'fuego']]),
  f('dias', 'dias', 'Días entrenados', ['día entrenado', 'días entrenados'], 'Cada día cuenta una vez.', 'disco', 'barra', [[1, 'Primer paso', 'hierro'], [10, 'En marcha', 'hierro'], [50, 'Medio siglo', 'bronce'], [100, 'Veterano', 'plata'], [200, 'Doble centena', 'oro'], [500, 'Leyenda', 'fuego']]),
  f('racha', 'seguidas', 'Semanas seguidas', ['semana seguida', 'semanas seguidas'], 'Las semanas de pausa no la rompen.', 'octogono', 'llama', [[2, 'Dos seguidas', 'hierro'], [13, 'Un trimestre', 'plata'], [52, 'Un año', 'fuego']]),
  f('records', 'records', 'Récords propios', ['récord propio', 'récords propios'], 'Solo contra tus propios registros.', 'estrella', 'flecha', [[1, 'Primer récord', 'hierro'], [10, 'Diez veces mejor', 'bronce'], [50, 'Cincuenta marcas', 'plata'], [150, 'Ciento cincuenta marcas', 'oro'], [400, 'Cuatrocientas marcas', 'fuego']]),
  f('avance', 'avance', 'Sobre tu primer día', ['escalón', 'escalones'], 'Cuánto ha subido tu mejor ejercicio desde que empezaste.', 'hexagono', 'monte', [[1, '+5 %', 'hierro'], [2, '+10 %', 'bronce'], [3, '+20 %', 'plata'], [4, '+35 %', 'oro'], [5, '+50 %', 'fuego']]),
  f('banca', 'banca', 'Press banca', ['escalón', 'escalones'], 'Tus propios escalones en press banca.', 'disco', 'barra', [[5, 'Club 100', 'bronce'], [7, 'Club 140', 'plata'], [10, 'Club 200', 'fuego']]),
  f('jefes', 'jefes', 'Jefes vencidos', ['jefe vencido', 'jefes vencidos'], 'Uno por mesociclo cumplido.', 'escudo', 'yelmo', [[1, 'Primer jefe', 'bronce'], [3, 'Tres corazas', 'bronce'], [6, 'Seis corazas', 'plata'], [10, 'Diez corazas', 'oro'], [20, 'Veinte corazas', 'fuego']]),
  f('temporadas', 'temporadas', 'Expediciones', ['temporada completa', 'temporadas completas'], 'Una por mapa terminado.', 'octogono', 'brujula', [[1, 'Primer mapa', 'bronce'], [2, 'Segundo mapa', 'bronce'], [3, 'Tercer mapa', 'plata'], [4, 'Cuarto mapa', 'plata'], [5, 'Quinto mapa', 'oro'], [6, 'Atlas completo', 'fuego']]),
  f('revisiones', 'revisiones', 'Conversación', ['revisión enviada', 'revisiones enviadas'], 'Lo que cuentas hace mejor tu plan.', 'hexagono', 'voz', [[1, 'Primera revisión', 'hierro'], [10, 'Diez revisiones', 'bronce'], [25, 'Veinticinco revisiones', 'plata'], [50, 'Cincuenta revisiones', 'oro'], [100, 'Cien revisiones', 'fuego']]),
  f('descargas', 'descargas', 'Saber parar', ['descarga respetada', 'descargas respetadas'], 'Bajar cuando toca también es entrenar.', 'octogono', 'luna', [[1, 'Primera descarga', 'hierro'], [3, 'Tres descargas', 'bronce'], [6, 'Seis descargas', 'plata'], [10, 'Diez descargas', 'oro']]),
  f('saber', 'lecciones', 'Conocimiento', ['lección', 'lecciones'], 'Entender lo que haces.', 'engranaje', 'libro', [[3, 'Aprendiz', 'hierro'], [8, 'Buen criterio', 'plata'], [15, 'Escuela completa', 'oro']]),
  f('tecnica', 'tecnica', 'Técnica validada', ['gesto validado', 'gestos validados'], 'La concede tu preparador, gesto a gesto.', 'engranaje', 'diana', [[1, 'Primer gesto', 'bronce'], [4, 'Cuatro gestos', 'plata'], [7, 'Todos los gestos', 'fuego']]),
  f('objetivos', 'objetivos', 'Objetivos', ['objetivo conseguido', 'objetivos conseguidos'], 'Los que acordaste con tu preparador. Los de peso corporal no dan medalla.', 'estrella', 'bandera', [[1, 'Primer objetivo', 'bronce'], [3, 'Tres objetivos', 'plata'], [10, 'Diez objetivos', 'oro']]),
  f('anos', 'anos', 'Aniversarios', ['año', 'años'], 'El tiempo que llevas construyendo esto.', 'hexagono', 'aro', [[1, 'Primer año', 'plata'], [2, 'Dos años', 'oro'], [3, 'Tres años', 'oro'], [5, 'Cinco años', 'fuego']]),
]
/** `banca` guarda un hito cada 20 kg: el quinto son los 100 */
const cuenta = (q: Familia, n: number) => q.id === 'banca' ? `${n * 20}` : q.id === 'avance' ? ['5 %', '10 %', '20 %', '35 %', '50 %'][n - 1]! : String(n)
export interface Medalla { id: string; familia: Familia; grado: number; nombre: string; meta: number; metal: Metal; /** lo que va grabado */ grabado: string; ya: Hito | null; v: number; q: Req }
export const medallas = (h: Hitos): Medalla[] => FAMILIAS.flatMap((q) => q.grados.map(([n, nombre, metal], i): Medalla => { const r = { k: q.k, n }; return { id: `medalla:${q.id}:${n}`, familia: q, grado: i, nombre, meta: n, metal, grabado: cuenta(q, n), ya: cuando(h, r), v: van(h, r), q: r } }))
/** Cuenta en palabras: «26 semanas cumplidas» */
export const enPalabras = (m: Medalla) => m.familia.id === 'banca' ? `${m.meta * 20} kg en press banca` : m.familia.id === 'avance' ? `${m.nombre} sobre tu primer día en un ejercicio` : `${m.meta} ${m.familia.unidad[m.meta === 1 ? 0 : 1]}`
export const llevas = (m: Medalla) => m.familia.id === 'banca' ? `${m.v * 20} kg` : m.familia.id === 'avance' ? (m.v ? `+${[5, 10, 20, 35, 50][m.v - 1]} %` : 'todavía sin comparar') : `${m.v} de ${m.meta}`
