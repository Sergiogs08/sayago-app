import type { Detalle, Perfil } from './vista.ts'
import type { IdModalidad } from './deporte/modalidades.ts'
import type { Actividad, Ajuste, Autorizacion, Convocatoria, Deporte, Marca, Referencia, SesionDeporte, Temporada, Variante } from './deporte/tipos.ts'
export type Rol = 'preparador' | 'atleta'
export interface Usuario { id: string; rol: Rol; nombre: string; atletaId: string | null }

export const MUSCULOS = {
  pecho_superior: { nombre: 'Pectoral superior', region: 'Pecho', vista: 'frente' },
  pecho_medio: { nombre: 'Pectoral medio e inferior', region: 'Pecho', vista: 'frente' },
  dorsal: { nombre: 'Dorsal ancho', region: 'Espalda', vista: 'espalda' },
  trapecio_medio: { nombre: 'Trapecio medio y romboides', region: 'Espalda', vista: 'espalda' },
  trapecio_superior: { nombre: 'Trapecio superior', region: 'Espalda', vista: 'espalda' },
  lumbar: { nombre: 'Erectores espinales', region: 'Espalda', vista: 'espalda' },
  manguito: { nombre: 'Rotadores externos', region: 'Hombro', vista: 'espalda' },
  deltoides_anterior: { nombre: 'Deltoides anterior', region: 'Hombro', vista: 'frente' },
  deltoides_lateral: { nombre: 'Deltoides lateral', region: 'Hombro', vista: 'lado' },
  deltoides_posterior: { nombre: 'Deltoides posterior', region: 'Hombro', vista: 'espalda' },
  biceps: { nombre: 'Bíceps', region: 'Brazo', vista: 'frente' },
  braquial: { nombre: 'Braquial y braquiorradial', region: 'Brazo', vista: 'frente' },
  triceps: { nombre: 'Tríceps', region: 'Brazo', vista: 'espalda' },
  antebrazo: { nombre: 'Antebrazo', region: 'Brazo', vista: 'frente' },
  abdomen: { nombre: 'Recto abdominal', region: 'Core', vista: 'frente' },
  oblicuos: { nombre: 'Oblicuos', region: 'Core', vista: 'lado' },
  serrato: { nombre: 'Serrato anterior', region: 'Core', vista: 'lado' },
  gluteo_mayor: { nombre: 'Glúteo mayor', region: 'Pierna', vista: 'espalda' },
  gluteo_medio: { nombre: 'Glúteo medio', region: 'Pierna', vista: 'lado' },
  cuadriceps: { nombre: 'Cuádriceps', region: 'Pierna', vista: 'frente' },
  isquios: { nombre: 'Isquiosurales', region: 'Pierna', vista: 'espalda' },
  aductores: { nombre: 'Aductores', region: 'Pierna', vista: 'frente' },
  gemelos: { nombre: 'Gemelos', region: 'Pierna', vista: 'espalda' },
  soleo: { nombre: 'Sóleo', region: 'Pierna', vista: 'espalda' },
  tibial: { nombre: 'Tibial anterior', region: 'Pierna', vista: 'frente' },
} as const satisfies Record<string, { nombre: string; region: string; vista: 'frente' | 'espalda' | 'lado' }>
export type Musculo = keyof typeof MUSCULOS
export const IDS_MUSCULO = Object.keys(MUSCULOS) as Musculo[]

export type Equipo = 'barra' | 'mancuernas' | 'polea' | 'máquina' | 'peso corporal' | 'multipower' | 'suspensión' | 'pesa rusa'
export interface Ejercicio {
  id: string; nombre: string; equipo: Equipo
  primarios: Musculo[]; secundarios: Musculo[]
  /** Salto mínimo de carga en kg */
  salto: number
  preparacion: string; claves: string[]; error: string
  propio?: boolean
}
/** Lo demás de la etiqueta. Si falta es que no se sabe: nunca vale cero. */
export interface Resto { /** fibra */ fib?: number; /** azúcares */ az?: number; /** saturadas */ sat?: number; sal?: number }
export interface Valores extends Resto { kcal: number; p: number; h: number; g: number }
export interface Alimento extends Resto { id: string; nombre: string; grupo: 'proteína' | 'hidratos' | 'grasa' | 'verdura' | 'fruta' | 'lácteo' | 'otro'; kcal: number; p: number; h: number; g: number; unidad?: { nombre: string; gramos: number }; propio?: boolean }

export type Fase = 'definición' | 'volumen' | 'mantenimiento' | 'preparación' | 'aprendizaje'
export interface Atleta {
  nombre: string; nivel: 'principiante' | 'intermedio' | 'avanzado' | 'competición'; fase: Fase
  objetivo: string; alta: string; nacimiento?: number; alturaCm?: number; limitaciones?: string; /** solo para saber con qué baremo de fuerza se compara */ sexo?: 'hombre' | 'mujer'
  /** Variación de peso buscada, en % del peso corporal por semana [mín, máx] */
  ritmo: [number, number]
  /** Series semanales objetivo por músculo [mín, máx] */
  volumen: Partial<Record<Musculo, [number, number]>>
  pasos?: number; activo: boolean; competicion?: string
  /** Qué le lleva el preparador. Sin fijar, todo. */
  servicio?: 'completo' | 'entreno' | 'dieta'
  /** Día en que toca la revisión semanal (1 = lunes … 7 = domingo). Sin fijar, domingo. */
  diaRevision?: number
  /** Objetivos del seguimiento. Los pasos van aparte, en `pasos`. */
  metas?: Metas
  /** Cómo ve la app. Sin fijar, sale de su nivel y su fase. */
  vista?: { perfil?: Perfil; detalle?: Detalle }
  /** Qué modalidades, herramientas y registros usa. Sin él, la app de siempre: gimnasio, dieta y seguimiento. */
  deporte?: Deporte
}
export interface Metas { /** litros al día */ agua?: number; /** horas por noche */ sueno?: number; /** kcal por semana */ cardio?: number; /** peso al que se quiere llegar */ peso?: number; /** día del primer control de medidas; sin él, el del alta */ inicio?: string; /** semanas entre controles; 0 = sin medidas */ cada?: number }

export type Tecnica = 'rp' | 'myo' | 'drop' | 'parciales'
export interface SeriePauta { repMin: number; repMax: number; rir: number; /** «RIR 1–2» */ rirMax?: number; /** todas las repeticiones posibles */ amrap?: boolean; /** esfuerzo pedido en RPE: cuando está, es lo que se enseña, y el RIR solo queda como equivalente para las cuentas */ rpe?: [number, number]; /** por tiempo, en segundos: isométricos, planchas */ seg?: [number, number]; papel?: 'top' | 'backoff' | 'aprox' | 'tecnica'; /** repeticiones por cada lado */ lado?: boolean; /** «3-1-1-0» */ tempo?: string; kg?: number }
/** Lo que pide un ejercicio una semana. Sin series, esa semana no toca. */
export interface PautaSemana { series: SeriePauta[]; /** se hace en la última serie */ tecnica?: { tipo: Tecnica; detalle?: string }; /** manda sobre el vídeo fijo del ejercicio */ video?: boolean }
export interface SemanaBloque { nombre?: string; nota?: string; descarga?: boolean }
export interface ItemRutina { id: string; ejercicioId: string; series: number; repMin: number; repMax: number; rir: number; descanso: number; /** gesto técnico, prueba o calentamiento: se hace, pero no es volumen de hipertrofia */ tecnico?: boolean; /** la pauta de cada semana, como venía escrita */ textos?: string[]; nota?: string; /** el atleta tiene que mandar un vídeo de este ejercicio cada semana */ video?: boolean; /** pauta por semanas del bloque; null hereda la anterior. Sin ella valen los campos de arriba */ semanas?: (PautaSemana | null)[] }
export interface DiaRutina { id: string; nombre: string; /** 1 = lunes … 7 = domingo */ dia: number | null; items: ItemRutina[]; hora?: string; /** qué tener en cuenta ese día */ intro?: string; /** otras formas de hacerlo, ya autorizadas */ variantes?: Variante[] }
export interface Rutina { nombre: string; dias: DiaRutina[]; /** carrera, natación, pádel, pruebas…: todo lo que no es gimnasio. Puede haber varias el mismo día */ otras?: SesionDeporte[]; notas?: string; /** `inicio` es el lunes de la primera semana */ bloque?: { inicio: string; semanas: SemanaBloque[] } }

export interface ItemDieta { id: string; alimentoId: string; gramos: number; /** cómo se pesa, si no es lo normal */ pesado?: 'crudo' | 'cocinado'; cambios?: { alimentoId: string; gramos: number }[] }
export interface Comida { id: string; nombre: string; hora: string; items: ItemDieta[]; nota?: string; /** foto elegida a mano; sin ella se busca la que más se parece */ foto?: string; /** el atleta come lo que quiera y lo apunta */ libre?: boolean }
/** Lo que hay que comer un día. La fibra es orientativa. */
export interface Meta { kcal: number; p: number; h: number; g: number; fib?: number }
export interface TipoDia { id: string; nombre: string; /** día libre dentro de una dieta cerrada o híbrida: come lo que elija y lo apunta; sus comidas son solo los apartados del diario */ libre?: boolean; /** objetivo del día en dietas flexibles e híbridas; en las cerradas manda la suma de las comidas */ meta?: Meta; /** fechas sueltas en las que toca este tipo de día (una recarga, un viaje); mandan sobre todo lo demás */ fechas?: string[]; /** se aplica los días con entreno, sin entreno o siempre */ cuando: 'entreno' | 'descanso' | 'siempre'; /** días concretos (1 = lunes … 7 = domingo); mandan sobre `cuando` */ dias?: number[]; /** el día que toca alguna de estas modalidades */ modalidades?: IdModalidad[]; /** solo si ese día hay dos sesiones o más */ sesiones?: 2; /** el día de una prueba, un control o una competición */ prueba?: true; /** lo que suma el menú según quien lo hizo: orienta, no es lo comido */ orientativo?: { kcal: number; p: number; h: number; g: number }; nota?: string; comidas: Comida[] }
/** Cerrada: se come lo que pone. Flexible: solo objetivos. Híbrida: unas comidas puestas y el resto libre hasta el objetivo. */
export type Modo = 'cerrada' | 'flexible' | 'hibrida'
export interface Dieta { nombre: string; /** sin fijar, cerrada */ modo?: Modo; dias: TipoDia[]; notas?: string }

export type EstadoPlan = 'borrador' | 'activo' | 'anterior' | 'descartado'
export interface Plan<C = Rutina | Dieta> { tipo: 'rutina' | 'dieta'; estado: EstadoPlan; version: number; motivo: string; contenido: C; basadoEn: string | null; creado: string; aprobado?: string; cambios?: string[]; /** último día previsto; sin él no caduca */ hasta?: string }

export interface Serie { id: string; ejercicioId: string; itemId: string; orden: number; kg: number; reps: number; rir: number | null; at: number; /** lo que midió la cámara en cada repetición: grados de recorrido y segundos de subida */ cam?: { g: number[]; s: number[] }; borrada?: boolean; /** repeticiones de más con la técnica de la última serie */ extra?: number; /** esfuerzo dicho en RPE, si la pauta va en RPE */ rpe?: number; /** segundos aguantados */ seg?: number; /** gesto técnico: no suma volumen ni marcas */ tec?: true }
export interface Sesion { planId: string; diaId: string; nombre: string; fecha: string; inicio: number; fin: number | null; esfuerzo?: number; nota?: string; series: Record<string, Serie>; previstas: number; m: Record<string, number>; /** la pasó el preparador desde sus hojas: se sabe la semana, no la hora */ traida?: true; /** la variante que se eligió al empezar */ variante?: string }
/** Lo que el atleta anota de su día. Sin dato no es lo mismo que cero. */
export interface Diario {
  /** kg, en ayunas */ peso?: number; pasos?: number; /** litros */ agua?: number; /** horas */ sueno?: number; /** kcal */ cardio?: number
  /** De 0 a 10 */ calidad?: number; energia?: number; hambre?: number; estres?: number; digestion?: number
  molestia?: boolean; dieta?: 'si' | 'parcial' | 'no'; /** solo en días traídos de una hoja: en la app se deduce de las sesiones */ entreno?: boolean; nota?: string
}
export type Foto3 = 'frontal' | 'perfil' | 'espalda'
/** Control de medidas. `v` guarda cada medida por su clave: cm en los perímetros y mm en los pliegues. */
export interface Medida { fecha: string; v: Record<string, number>; /** ruta en el almacén privado */ fotos: Partial<Record<Foto3, string>>; nota?: string; m: Record<string, number> }
/** Registro diario: cada campo lleva su marca de tiempo en `m` para poder unir cambios de varios dispositivos */
export interface Dia extends Diario { fecha: string; comidas: Record<string, boolean>; /** lo que sumaba cada comida del plan al marcarla: no cambia aunque cambie el plan o el alimento */ valores?: Record<string, Valores>; extras?: Record<string, Extra>; /** ese día ha comido otra de las opciones que da el plan: ítem de la dieta y alimento elegido */ cambios?: Record<string, string>; m: Record<string, number> }
/** Algo comido que el atleta apunta por su cuenta. Guarda sus valores: no cambian aunque cambie el alimento. */
export interface Extra extends Resto { id: string; nombre: string; alimentoId?: string; gramos?: number; kcal: number; p: number; h: number; g: number; /** comida trampa o libre */ libre?: boolean; /** comida del día en la que va; en una dieta cerrada, la que sustituye */ comidaId?: string; /** cómo se midió: «2 rebanadas», «250 ml» */ medida?: string; /** macros que la etiqueta no dice: se guardan como 0, pero no se sabe cuánto son */ sin?: ('p' | 'h' | 'g')[]; /** marca o tienda */ marca?: string; /** código de barras */ codigo?: string; /** apuntado de antemano, sin comer todavía */ previsto?: boolean; at: number; borrada?: boolean }
export interface Revision { semana: string; energia: number; sueno: number; hambre: number; estres: number; agujetas: number; dieta: number; molestias: string; comentario: string; enviada: string }
export interface Respuesta { revisionId: string; texto: string; at: string }
export interface Nota { texto: string; at: string }
/** Encargo del preparador. El atleta marca cada periodo en un registro `cumplida` propio. */
/** Un paso de una guía hecha por el preparador. `en` señala algo que ya existe en la pantalla; no hay código. */
export interface PasoGuia { t: string; en?: string; haz?: 'pulsa' | { escribe: string }; /** explicación grabada */ voz?: string }
export interface GuiaPropia { titulo: string; /** pantalla en la que empieza */ ruta: string; v: number; pasos: PasoGuia[] }
/** Lo que el preparador le enseña a alguien: una lección de Academy o una guía suya */
export type GuiaTarea = { leccion: string; voz?: string } | { propia: GuiaPropia; voz?: string }
export interface Tarea { /** se cumple al acabar la lección */ guia?: GuiaTarea; titulo: string; detalle?: string; repetir: 'una' | 'diaria' | 'semanal'; para?: string; creada: string; activa: boolean }
export interface Cumplida { tareaId: string; /** fecha del día, lunes de la semana, o 'una' */ periodo: string; hecha: boolean; at: string }
export interface Objetivo { tipo: 'peso' | 'marca' | 'libre'; titulo: string; meta?: number; reps?: number; ejercicioId?: string; desde?: number; para?: string; estado: 'abierto' | 'logrado' | 'cerrado'; creado: string; /** día en que se dio por logrado; los de antes no lo llevan */ logrado?: string }
/** Vídeo propio del preparador que sustituye al de la biblioteca. `ruta` en el almacén privado. */
export interface VideoPropio { ejercicioId: string; ruta: string; at: string }
export interface Adjunto { tipo: 'video' | 'foto' | 'audio'; ruta: string; /** miniatura en data URI */ mini?: string; ancho?: number; alto?: number; dur?: number; /** ejercicio y lugar de la rutina que se ha grabado */ ejercicioId?: string; itemId?: string; /** cómo se llama el ejercicio y qué serie es */ titulo?: string; detalle?: string; borrado?: boolean }
export interface Mensaje { id: string; atletaId: string; autorId: string; texto: string; creado: string; leido: string | null; editado?: string | null; adjunto?: Adjunto; /** por qué no se pudo enviar */ fallo?: string; /** aún en este dispositivo */ pendiente?: boolean; /** sale con una decisión, no por su cuenta */ lote?: string; leidoPendiente?: boolean }
/** Tiempo sin entrenar que se avisa: lo apunta el atleta o su preparador. Las dos fechas entran. */
export interface Pausa { desde: string; hasta: string; motivo: 'vacaciones' | 'enfermedad' | 'lesion' | 'otro'; nota?: string; creada: string }
/** Ingrediente o parte de una comida guardada: lleva sus valores por 100 g, así no depende de que el alimento siga existiendo */
export interface Parte extends Valores { nombre: string; gramos: number; alimentoId?: string; codigo?: string; marca?: string; medida?: string; sin?: ('p' | 'h' | 'g')[] }
/** Lo que el atleta guarda para apuntar deprisa. Una receta reparte lo cocinado: `peso` es lo que pesa hecha. */
export type Despensa =
  | ({ tipo: 'alimento'; nombre: string; marca?: string; codigo?: string; unidad?: { nombre: string; gramos: number }; ml?: boolean; sin?: ('p' | 'h' | 'g')[]; creado: string } & Valores)
  | { tipo: 'comida'; nombre: string; partes: Parte[]; creado: string }
  | { tipo: 'receta'; nombre: string; partes: Parte[]; raciones: number; peso?: number; nota?: string; version: number; creado: string }
  | { tipo: 'favorito'; clave: string; si: boolean; creado: string }
/** Cambio del preparador para un día concreto. Manda sobre el plan y no lo toca. */
export interface Excepcion { fecha: string; meta: Meta; motivo: string; creada: string }
export interface Aplazada { clave: string; hasta: string }

/** Lo que cuenta el cliente antes de tener plan. Uno por cliente; se guarda a medias y se envía al final. */
export type Grupo = 'pecho' | 'espalda' | 'hombro' | 'brazo' | 'pierna' | 'gluteo'
export interface Inicial {
  meta?: string; para?: string
  experiencia?: 'nada' | 'menos1' | 'de1a3' | 'mas3'; dias?: number[]; minutos?: number
  lugar?: 'gimnasio' | 'casa' | 'ambos'; material?: string; gusta?: string; evita?: string
  lesiones?: string; salud?: string
  comidas?: number; horario?: 'mañana' | 'mediodía' | 'tarde' | 'noche'; alergias?: string; noCome?: string
  trabajo?: 'sentado' | 'de pie' | 'físico'; sueno?: number; alturaCm?: number; nacimiento?: number; /** baremo de fuerza */ sexo?: 'hombre' | 'mujer'; mas?: string
  /** qué busca, para poder preparar un borrador */ busca?: 'perder' | 'ganar' | 'mantener' | 'fuerza' | 'oposicion'; /** grupos que quiere mejorar antes */ prioridades?: Grupo[]; /** kg de hoy, dichos por él */ peso?: number
  enviada?: string
}
/** Coach DNA: con cuántas sesiones, qué caída y qué esfuerzo un preparador quiere que se le avise */
export interface Criterio { /** sesiones seguidas que se miran */ sesiones: 3 | 4 | 5; /** repeticiones de menos con el mismo peso */ caida: 1 | 2 | 3; /** RIR igual o por debajo de este en todas */ rir: 0 | 1 | 2 }
/** Trabajo del preparador para usar con cualquiera: planes enteros y respuestas escritas. Los clientes no la ven. */
export type Plantilla = { nombre: string; creada: string } & ({ tipo: 'guia'; guia: GuiaPropia; archivada?: boolean } | { tipo: 'rutina'; contenido: Rutina } | { tipo: 'convocatoria'; /** para reutilizarla con otras personas */ contenido: Convocatoria } | { tipo: 'sesion'; contenido: SesionDeporte } | { tipo: 'dieta'; contenido: Dieta } | { tipo: 'mensaje'; texto: string } | { tipo: 'criterio'; /** qué mira el preparador para revisar un ejercicio; con `para`, solo en ese cliente o en ese ejercicio */ criterio: Criterio; para?: { atletaId: string; ejercicioId?: string } } | { tipo: 'indicacion'; /** la voz vive en la carpeta del preparador y vale para todos sus clientes */ texto: string; voz?: Archivo; ejercicioId?: string; error?: string })

// ——— Coaching Studio ———
/** Archivo privado del estudio. Nunca se reescribe: lo que se dibuja o se dice encima va aparte. */
export interface Archivo { ruta: string; /** segundos */ dur?: number; ancho?: number; alto?: number; bytes?: number; /** la voz viene con la imagen del preparador */ imagen?: boolean }
export type Angulo = 'lado' | 'frente' | 'detras' | 'diagonal'
/** Una serie grabada para mirar la técnica */
export interface Toma { ejercicioId: string; archivo: Archivo; mini?: string; fps?: number; angulo?: Angulo; fecha: string; creada: string; serie?: { kg: number; reps: number; rir?: number | null }; sesionId?: string; itemId?: string; nota?: string; /** corrección a la que responde */ de?: string; /** el archivo ya ha llegado al servidor */ lista?: string; /** se liberó el archivo y queda la ficha */ sinVideo?: string }
export type TipoFigura = 'linea' | 'flecha' | 'circulo' | 'punto' | 'libre' | 'angulo' | 'texto'
/** Trazo sobre el vídeo. Coordenadas de 0 a 10.000 respecto a la imagen: valen para cualquier pantalla. */
export interface Figura { id: string; tipo: TipoFigura; c: number; g: number; p: number[]; /** segundo del vídeo en que se dibujó */ en: number; /** segundos que se queda; -1, todo el vídeo */ dura: number; /** milisegundo de la explicación en que aparece y en que se quita */ t?: number; q?: number; /** lo que se tardó en trazarla */ ms?: number; txt?: string; /** va sobre el segundo vídeo */ dos?: true; /** escena de la revisión en que está */ esc?: string }
export type Modo2 = 'solo' | 'lado' | 'capa'
/** v: vídeo en `pos` a `ritmo` (0, parado) · z: aumento y centro · m: comparación, transparencia y desfase del segundo · p: puntero (x negativa, oculto) · e: escena */
export type Evento = ['v', number, number, number] | ['z', number, number, number, number] | ['m', number, Modo2, number, number, number] | ['p', number, number, number] | ['e', number, number]
/** Explicación grabada: la voz manda y todo lo demás se rehace a partir de los sucesos, sin volver a crear el vídeo */
export interface Narracion { /** milisegundos */ dur: number; voz?: Archivo; ev: Evento[] }
export interface Apunte { id: string; /** segundo del vídeo */ en: number; texto: string }
export interface Correccion { ejercicioId: string; tomaId: string; /** segunda toma con la que se compara */ con?: string; modo?: Modo2; /** segundos que se adelanta la segunda y cuánto más deprisa va */ desfase?: number; compas?: number; opacidad?: number; titulo: string; texto: string; errores: string[]; figuras: Figura[]; apuntes: Apunte[]; narracion?: Narracion; /** corrección anterior a la que da continuidad */ sigue?: string; estado: 'borrador' | 'enviada' | 'cerrada'; creada: string; enviada?: string; /** para cuándo se le pide la nueva grabación */ para?: string; lista?: string }
/** Lo que el atleta hace con lo que recibe: verlo, entenderlo o preguntar */
export interface Acuse { sobre: string; tipo: 'correccion' | 'eco' | 'cine'; primera: string; ultima: string; veces: number; respuesta?: 'entendida' | 'duda'; texto?: string; at?: string }
export type Veredicto = 'conseguida' | 'casi' | 'todavia' | 'bien'
export interface Evaluacion { ejercicioId: string; tomaId: string; correccionId?: string; veredicto: Veredicto; /** criterio → 1 todavía no, 2 a veces, 3 siempre */ notas: Record<string, number>; texto: string; at: string }
export interface Pasaporte { ejercicioId: string; criterios: { id: string; nombre: string }[]; mejor?: string; reevaluar?: string }
export type Cuando = 'antes' | 'entre' | 'ultima'
/** Indicación que vuelve a sonar cada vez que toca el ejercicio */
export interface Eco { ejercicioId: string; texto: string; voz?: Archivo; cuando: Cuando; correccionId?: string; activa: boolean; creada: string; lista?: string }
export interface Cifra { t: string; v: string; u?: string; antes?: string }
export type Escena = { id: string; titulo: string } & ({ tipo: 'portada'; texto?: string } | { tipo: 'cifras'; datos: Cifra[] } | { tipo: 'grafica'; forma: 'linea' | 'barras'; u: string; puntos: { e: string; v: number }[]; texto?: string } | { tipo: 'fotos'; a: { ruta: string; fecha: string }; b: { ruta: string; fecha: string } } | { tipo: 'video'; tomaId: string; con?: string } | { tipo: 'texto'; puntos: string[] })
/** Revisión semanal narrada. Las cifras se congelan al prepararla: enseña lo que había ese día. */
export interface Cine { titulo: string; semana: string; escenas: Escena[]; figuras: Figura[]; narracion?: Narracion; estado: 'borrador' | 'enviada'; creada: string; enviada?: string; lista?: string }

/** Lo que concede el preparador a una sola persona: una medalla firmada o el visto bueno a una habilidad técnica. Nadie más lo ve. */
export type Reconocimiento =
  | { tipo: 'medalla'; titulo: string; motivo: string; dedicatoria?: string; fecha: string; /** quién la firma */ de: string; forma: 'escudo' | 'disco' | 'hexagono' | 'estrella'; metal: 'bronce' | 'plata' | 'oro'; /** trazo dibujado a mano, en una caja de 300 × 120 */ firma?: string; /** nota de voz corta, dentro del propio registro para que no caduque */ audio?: string; dur?: number }
  | { tipo: 'maestria'; nodo: string; nota?: string; fecha: string; de: string }
/** Lo que el atleta elige o completa en su Arena. Lo ganado no se guarda: se calcula de su historia. */
export type Vitrina =
  | { tipo: 'estilo'; titulo?: string; marco?: string; fondo?: string; /** entorno elegido, entre los que ya ha alcanzado */ entorno?: string; /** pieza de cada hueco del gimnasio */ piezas?: Record<string, string>; /** medallas que lleva en la tarjeta */ insignias?: string[]; /** temporada que está siguiendo */ expedicion?: string }
  | { tipo: 'leccion'; leccion: string; fecha: string }

// ——— Apple Salud y Health Connect ———
export type Fuente = 'apple' | 'android'
/** Un entreno contado por el reloj o por otra app. Las horas, en milisegundos. */
export interface EntrenoSalud { tipo: string; ini: number; fin: number; /** minutos de esfuerzo, sin pausas */ min: number; km?: number; /** estimación del dispositivo */ kcal?: number; /** pulso medio */ fc?: number; /** app que lo apuntó */ app?: string }
/** Resumen de un día según el móvil: nunca lecturas sueltas. Lo que falta no está; nunca es un cero. */
export interface Salud { fecha: string; de: Fuente; conexion: string; v: Record<string, number>; /** se leyó con el día ya acabado */ completo: boolean; entrenos?: EntrenoSalud[]; /** cómo mide la variabilidad: las dos no se comparan */ hrvm?: 'sdnn' | 'rmssd'; /** apps y aparatos de los que sale */ origen?: string[]; zona: string; leido: string }
/** El móvil que comparte. Solo hay uno activo: al conectar otro, el anterior queda sustituido. */
export interface Conexion { de: Fuente; aparato: string; metricas: string[]; estado: 'activa' | 'quitada' | 'sustituida'; alta: string; ultima?: string; /** también con la app cerrada, si el sistema lo permite */ fondo?: boolean; fallo?: string; /** pedidas y de las que no llega nada: puede ser que no haya datos o que falte el permiso */ vacias?: string[] }
/** Lo que ha aceptado compartir, aparte del permiso general */
export interface PermisoSalud { metricas: string[]; /** también con su preparador */ compartir: boolean; version: string; dado: string }

export interface Contenidos {
  salud: Salud; conexion: Conexion
  toma: Toma; correccion: Correccion; acuse: Acuse; evaluacion: Evaluacion; pasaporte: Pasaporte; eco: Eco; cine: Cine
  atleta: Atleta; plan: Plan; sesion: Sesion; dia: Dia; revision: Revision; respuesta: Respuesta
  nota: Nota; aplazada: Aplazada; ejercicio: Ejercicio; alimento: Alimento
  actividad: Actividad; marca: Marca; convocatoria: Convocatoria; referencia: Referencia; temporada: Temporada; ajuste: Ajuste; autorizacion: Autorizacion
  tarea: Tarea; cumplida: Cumplida; objetivo: Objetivo; video: VideoPropio; medida: Medida; inicial: Inicial; plantilla: Plantilla; regla: Regla; flujo: Flujo; pausa: Pausa; despensa: Despensa; excepcion: Excepcion; reconocimiento: Reconocimiento; vitrina: Vitrina
}
export type Clase = keyof Contenidos
export interface Registro<K extends Clase = Clase> {
  clase: K; id: string; /** null = biblioteca común */ atletaId: string | null
  datos: Contenidos[K]; borrado?: boolean; at: number; autor: string; seq?: number
}
export type Operacion =
  | { opId: string; tipo: 'guardar'; clase: Clase; id: string; atletaId: string | null; datos: unknown; at: number }
  | { opId: string; tipo: 'borrar'; clase: Clase; id: string; atletaId: string | null; at: number }
  | { opId: string; tipo: 'aprobar'; id: string; atletaId: string | null; at: number }
  | { opId: string; tipo: 'descartar'; id: string; atletaId: string | null; at: number }
  | Lote
/** Una decisión entera: plan, respuesta, nota, mensaje y leídos. O entra todo o no entra nada. `si` es lo que se tenía delante al decidir (sin `at`, no existía) y `visto`, lo último suyo que había llegado: si algo de eso cambia, no se publica. */
export interface Lote { opId: string; tipo: 'lote'; id: string; atletaId: string; at: number; ops: EnLote[]; si: { id: string; at: number | null }[]; visto: number }
export type EnLote = Exclude<Operacion, Lote> | { tipo: 'mensaje'; id: string; texto: string } | { tipo: 'leidos'; hasta: string }

/** Una regla del preparador: lo que quiere que se tenga en cuenta al proponer. Solo la ve él, la edita y la borra cuando quiere. */
export interface Regla { que: 'mitad' | 'tope' | 'suelo' | 'proteina' | 'plazo' | 'sin' | 'pasos' | 'registros' | 'parado' | 'confianza' | 'bloque' | 'saludo' | 'cierre' | 'texto'; /** a qué propuesta se refiere, si es de una */ de?: string; n?: number; t?: string; activa: boolean; creada: string; /** la app la propuso al ver lo que decide y él la aceptó */ vista?: string }
/** Un aviso administrativo preparado. Apagado mientras no lo encienda él; `solo` deja que salga sin que lo mire uno a uno. */
export interface Flujo { que: 'cuestionario' | 'revision' | 'registros' | 'vence' | 'renovar' | 'cobro' | 'tras'; activo: boolean; solo: boolean; dias: number; desde: string; hasta: string; texto: string; /** cuándo dio permiso para que salga solo */ autorizado?: string }
