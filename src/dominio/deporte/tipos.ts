/** Preparación multidisciplinar: lo que se prescribe, lo que se hace y contra qué se mide. Lo de gimnasio sigue en `DiaRutina` y `Sesion`. */
import type { ItemRutina } from '../tipos.ts'
import type { Campo, IdModalidad } from './modalidades.ts'

// ——— Lo que se prescribe ———
export type FaseTramo = 'calentamiento' | 'movilidad' | 'tecnica' | 'principal' | 'vuelta'
/** A qué hay que hacerlo. La fórmula usa las referencias del atleta («P + 3», «T100 / 2 + 6») y da segundos para la distancia del paso; si aún no se puede calcular, manda el RPE. */
export interface MetaPaso { rpe?: [number, number]; /** segundos para la distancia del paso */ tiempo?: [number, number]; /** segundos por km; en agua, por 100 m */ ritmo?: [number, number]; formula?: string; pulso?: [number, number]; texto?: string }
export interface PausaPaso { segundos?: number; metros?: number; activa?: boolean }
export interface Paso { id: string; tipo: 'trabajo' | 'pausa'; que?: string; /** repeticiones de este paso */ veces: number; metros?: number; segundos?: number; meta?: MetaPaso; /** entre repeticiones */ pausa?: PausaPaso; estilo?: string; nota?: string }
/** 2×(3×50) es un tramo que se repite dos veces con un paso de tres */
export interface Tramo { id: string; fase: FaseTramo; veces: number; pasos: Paso[]; /** entre vueltas del tramo */ pausa?: PausaPaso; nota?: string }
export interface PautaSesion {
  tramos: Tramo[]; objetivo?: string; ajuste?: string; minutos?: number; rpe?: [number, number]
  /** esa semana no se hace */ libre?: boolean
  /** lo que ponía el documento del que salió, tal cual */ texto?: Record<string, string>
}
export type TipoVariante = 'reducida' | 'alternativa' | 'recuperacion' | 'sin-material' | 'sin-tiempo' | 'fatiga' | 'previa' | 'autorizacion' | 'ensayo'
/** Otra forma de hacer la sesión, ya autorizada por el preparador. Lo que sustituye no cuenta como sin hacer. */
export interface Variante {
  id: string; nombre: string; tipo: TipoVariante; /** cuándo conviene, con palabras */ cuando: string
  /** semanas del bloque en que vale; sin ella, todas */ semanas?: number[]
  /** en gimnasio, la lista entera de lo que se hace */ items?: ItemRutina[]
  /** o solo lo que cambia: ejercicios que quita y que pone */ quita?: string[]; pone?: ItemRutina[]
  /** en el resto, su propia pauta */ pauta?: PautaSesion
  /** pide que esta autorización esté concedida */ requiere?: string
  /** lo que solo se hace si se cumple algo */ condicion?: string
}
export interface SesionDeporte {
  id: string; nombre: string; modalidad: IdModalidad; dia: number | null; hora?: string; intro?: string; nota?: string
  /** separada de la principal del día: acabar una no acaba la otra */ complementaria?: boolean; /** no hacerla se avisa */ importante?: boolean
  /** metros de la piscina de referencia */ piscina?: number; /** qué llevar */ material?: string
  pauta: PautaSesion; /** por semanas del bloque; null hereda la anterior */ semanas?: (PautaSesion | null)[]
  variantes?: Variante[]; /** pide que esta autorización esté concedida */ requiere?: string
}

// ——— Lo que se hace ———
export interface Parcial { id: string; orden: number; /** intervalo previsto al que corresponde */ k?: string; metros?: number; segundos?: number; /** lo descansado después */ pausa?: number; rpe?: number; brazadas?: number; nota?: string; /** se apunta, pero no cuenta en las medias ni en las referencias */ malo?: boolean; at: number; borrada?: boolean }
/** Una sesión que no es de gimnasio, hecha. Cada campo de `v` lleva su hora en `m`: así dos móviles no se pisan. */
export interface Actividad {
  planId: string | null; sesionId: string | null; modalidad: IdModalidad; nombre: string; fecha: string; hora?: string
  inicio: number | null; /** cuándo se dio por hecha; null, abierta */ fin: number | null; variante?: string
  v: Record<string, number | string>; parciales: Record<string, Parcial>; m: Record<string, number>
  /** no se hizo, y por qué */ no?: string
}

// ——— Contra qué se mide ———
export type Unidad = 's' | 'cm' | 'kg' | 'reps' | 'l' | 'm' | 'apto'
export type Sentido = 'menos' | 'mas' | 'apto'
export type TipoPrueba = 'carrera' | 'natacion' | 'buceo' | 'cuerda' | 'salto' | 'barra' | 'paleado' | 'torre' | 'equilibrio' | 'vertigo' | 'dominadas' | 'arrastre' | 'agilidad' | 'otra'
/** `v` es el corte del escalón en la unidad de la prueba: con tiempos, «hasta»; con distancias y cargas, «desde» */
export interface Escalon { v: number; p: number }
export interface Prueba {
  id: string; nombre: string; tipo: TipoPrueba; unidad: Unidad; sentido: Sentido
  corte?: number; objetivo?: number; maxima?: number; protocolo?: string; elimina?: string; intentos?: number; material?: string
  /** metros que se corren o se nadan */ metros?: number; eliminatoria?: boolean
  baremo?: Escalon[]; /** entre dos escalones reparte en proporción */ lineal?: boolean
  /** datos propios además de los de su tipo */ campos?: Campo[]
  /** el esfuerzo que supone: cuenta para separar ensayos */ exigente?: boolean; requiere?: string
  /** dato de partida, con de dónde sale: nunca vale como marca */ inicial?: { valor: number; origen: string }
  nota?: string
}
export interface Convocatoria {
  nombre: string; organismo?: string; localidad?: string; /** todavía sin confirmar */ prevista?: string; confirmada?: string
  bases: { version: string; url?: string; fecha?: string; /** cuándo comprobó el preparador que coinciden con las bases vigentes */ contrastada?: string }
  documentos?: { t: string; url: string }[]; pruebas: Prueba[]; /** cómo estaban las pruebas antes de cada cambio */ anteriores?: { at: string; version: string; pruebas: Prueba[] }[]; nota?: string; creada: string; archivada?: boolean
}
export type ClaseMarca = 'ensayo' | 'simulacro' | 'submaximo' | 'parcial' | 'entrenamiento' | 'declarada' | 'historica' | 'estimada'
export interface Intento { v: number | null; valido: boolean; nota?: string }
export interface Marca {
  convocatoriaId: string; pruebaId: string; clase: ClaseMarca; fecha: string; hora?: string
  /** en la unidad de la prueba; null si es apto o no apto */ valor: number | null; apto?: boolean; /** se hizo entera y con las condiciones de la prueba */ valida: boolean; porque?: string
  intentos?: Intento[]; datos: Record<string, number | string | boolean>; rpe?: number; nota?: string; actividadId?: string; tomaId?: string; creada: string
  /** lo que decide el preparador al revisarla: manda sobre lo que dijo el atleta */ visto?: { at: string; valida: boolean; nota?: string }
}

// ——— Referencias ———
export type Fuente =
  | { tipo: 'manual' }
  /** parciales de esa distancia en una sesión y semana */ | { tipo: 'parciales'; sesionId: string; semana: number; metros: number; como: 'mediana' | 'media' | 'mejor' }
  /** el tiempo de un esfuerzo entero, repartido a `por` metros */ | { tipo: 'total'; sesionId: string; semana: number; metros: number }
  /** ritmo por km de lo continuo, en esas semanas */ | { tipo: 'ritmo'; sesionId: string; semanas: number[] }
  | { tipo: 'marca'; convocatoriaId: string; pruebaId: string; cual: 'mejor' | 'ultima' }
  | { tipo: 'carga'; ejercicioId: string; reps: number }
export interface Referencia { clave: string; nombre: string; /** distancia a la que se refiere el valor, en metros */ por?: number; unidad: 's' | 'kg' | 'cm'; fuente: Fuente; /** puesto a mano: manda sobre el calculado */ valor?: number; confirmada?: { at: string; valor: number }; nota?: string; creada: string }

// ——— Temporada, cambios de un día y permisos ———
export type TipoHito = 'prueba' | 'control' | 'simulacro' | 'competicion' | 'revision'
export interface Etapa { id: string; nivel: 'macro' | 'meso' | 'puesta' | 'descarga' | 'competicion' | 'recuperacion'; nombre: string; desde: string; hasta: string; objetivo?: string }
export interface Hito { id: string; tipo: TipoHito; nombre: string; fecha: string; hora?: string; convocatoriaId?: string; pruebaId?: string; nota?: string }
export interface Temporada { nombre: string; desde: string; hasta: string; objetivo?: string; etapas: Etapa[]; hitos: Hito[]; /** ensayos exigentes: cuántos por semana y con cuántas horas entre ellos */ reglas?: { ensayos?: number; horas?: number }; creada: string }
/** Un cambio para una fecha concreta. No toca el plan ni lo ya hecho. */
export interface Ajuste { fecha: string; /** sesión del plan a la que afecta; sin ella, es una sesión añadida */ sesionId?: string; accion: 'mover' | 'quitar' | 'variante' | 'anadir'; a?: string; hora?: string; variante?: string; sesion?: SesionDeporte; motivo: string; creado: string }
export interface Autorizacion { que: string; estado: 'si' | 'no' | 'pendiente'; desde?: string; hasta?: string; /** quién lo autoriza */ quien?: string; condiciones?: string; creada: string }

// ——— Qué necesita cada persona ———
export type Modulo = 'gimnasio' | 'deporte' | 'pruebas' | 'carga' | 'nutricion' | 'medidas' | 'arena'
export type Cada = 'diario' | 'semanal' | 'nunca'
export interface Deporte {
  modulos: Modulo[]; disciplinas: IdModalidad[]; /** qué se le pide anotar y cada cuánto */ registros?: Partial<Record<string, Cada>>
  /** el seguimiento puede empezar y durar distinto que el bloque */ seguimiento?: { inicio: string; semanas: number }
  /** semanas del bloque en que se revisa a fondo */ revisiones?: number[]
}
