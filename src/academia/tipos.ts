/** Dónde está algo en la pantalla: «boton:Guardar», «enlace:Revisión», «campo:Peso», «titulo:Tu semana», «seccion:Tu semana», «css:.curva» o «#identificador» (data-tour-id). Se busca por lo que se lee, como haría una persona. */
export type Sitio = string
export interface Paso {
  /** Explicación grabada por el preparador */
  voz?: string
  /** Lo que se dice. Una idea por paso. */
  t: string
  /** El motivo o el criterio que hay detrás: qué cambia si se hace mal, cuándo conviene */
  pq?: string
  /** Qué se ilumina. Con varios, el primero que esté en pantalla: el móvil y el ordenador no siempre enseñan lo mismo. */
  en?: Sitio | Sitio[]
  /** Lo que tiene que hacer quien aprende. Sin esto, el paso solo explica. */
  haz?: 'pulsa' | { escribe: string; /** vale cualquier texto */ libre?: boolean } | { elige: string }
  veces?: number
  /** El paso acaba cuando esto aparece */
  hasta?: Sitio | Sitio[]
  pregunta?: { op: string[]; bien: number; porque: string }
  /** Cambia de pantalla antes de explicar */
  ir?: string
  /** Si lo que señala no está (depende del día o de los datos), se pasa al siguiente */
  opcional?: boolean
}
export type Rol = 'atleta' | 'preparador'
export type Nivel = 1 | 2 | 3
export interface Leccion {
  id: string; t: string; /** para qué sirve, en una frase */ s: string
  /** pantalla en la que empieza */ desde: string
  /** otras pantallas en las que se ofrece como ayuda */ sale?: string[]
  nivel?: Nivel
  /** otras formas de pedirlo en el buscador */ claves?: string
  /** pasos que se dan solos, sin enseñarlos, para llegar al punto de partida */ previa?: Paso[]
  pasos: Paso[]
  /** solo existe con la pantalla ancha: en el móvil se lee, pero no se practica */ ancha?: true
  /** lo que hay que saber decidir al acabar */ criterio?: string
  /** el error que más se repite */ error?: string
  /** con qué situación de partida: ver escenario.ts */ mundo?: Mundo
  /** se pone en `VERSIONES` (punto.ts) al cambiar lo que se enseña: quien ya la hizo la ve como novedad */ v?: number
}
export interface Curso { id: string; t: string; s: string; rol: Rol; /** solo para quien usa esa parte de la app */ para?: 'multi'; lecciones: Leccion[] }
/** Guiado, reproducido solo, o la misma tarea sin ninguna ayuda */
export type Modo = 'guia' | 'demo' | 'examen'
export type Mundo = 'a-medias' | 'sin-revision' | 'rp' | 'myo' | 'drop' | 'parciales' | 'amrap' | 'lastre' | 'asistida' | 'unilateral' | 'descarga' | 'flexible' | 'sin-plan' | 'hibrido'
export const NIVELES = ['', 'Básico', 'Intermedio', 'Avanzado'] as const
/** Segundos que lleva una lección: leer y hacer */
export const dura = (l: Leccion) => l.pasos.reduce((a, p) => a + 2 + (p.t.length + (p.pq?.length ?? 0)) / 16 + (p.haz ? 2 : 0) + (p.pregunta ? 6 : 0), 6)
export const minutos = (s: number) => s < 50 ? 'Menos de un minuto' : `${Math.max(1, Math.round(s / 60))} min`
