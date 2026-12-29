import type { Musculo } from '../dominio/tipos.ts'

/** Carpeta de la estatua. Cambia de número cada vez que se vuelve a renderizar */
export const FIGURA = '/figura/11'
/* Las 45 porciones que distingue la estatua. El orden es el número con el que cada una va pintada en la máscara (tools/render): no se cambia sin volver a renderizar. */
interface Porcion { nombre: string; de: Musculo; hace: string }
const p = (nombre: string, de: Musculo, hace: string): Porcion => ({ nombre, de, hace })
export const PARTES = {
  pec_clavicular: p('Porción clavicular', 'pecho_superior', 'Lleva el brazo arriba y hacia dentro'),
  pec_esternal: p('Porción esternal', 'pecho_medio', 'Cierra el brazo por delante del pecho'),
  pec_abdominal: p('Porción abdominal', 'pecho_medio', 'Cierra el brazo hacia abajo y hacia dentro'),
  delt_anterior: p('Deltoides anterior', 'deltoides_anterior', 'Sube el brazo por delante'),
  delt_lateral: p('Deltoides lateral', 'deltoides_lateral', 'Separa el brazo del cuerpo'),
  delt_posterior: p('Deltoides posterior', 'deltoides_posterior', 'Lleva el brazo hacia atrás'),
  trap_ascendente: p('Trapecio inferior', 'trapecio_medio', 'Baja la escápula y la rota hacia arriba'),
  trap_transverso: p('Trapecio medio', 'trapecio_medio', 'Junta las escápulas'),
  trap_descendente: p('Trapecio superior', 'trapecio_superior', 'Eleva la escápula'),
  romboides: p('Romboides', 'trapecio_medio', 'Junta las escápulas, por debajo del trapecio'),
  dorsal: p('Dorsal ancho', 'dorsal', 'Baja el brazo y lo lleva hacia atrás'),
  redondo_mayor: p('Redondo mayor', 'dorsal', 'Acompaña al dorsal al bajar el brazo'),
  infraespinoso: p('Infraespinoso', 'manguito', 'Rota el brazo hacia fuera y centra el hombro'),
  redondo_menor: p('Redondo menor', 'manguito', 'Rota el brazo hacia fuera'),
  erectores: p('Erectores espinales', 'lumbar', 'Extienden la columna y la mantienen firme'),
  biceps_larga: p('Cabeza larga', 'biceps', 'Dobla el codo y gira la palma hacia arriba. Es la de fuera'),
  biceps_corta: p('Cabeza corta', 'biceps', 'Dobla el codo y gira la palma hacia arriba. Es la de dentro'),
  braquial: p('Braquial', 'braquial', 'Dobla el codo con cualquier agarre'),
  braquiorradial: p('Braquiorradial', 'braquial', 'Dobla el codo, sobre todo con agarre neutro'),
  triceps_larga: p('Cabeza larga', 'triceps', 'Extiende el codo y lleva el brazo hacia atrás'),
  triceps_lateral: p('Cabeza lateral', 'triceps', 'Extiende el codo. Es la de fuera'),
  triceps_medial: p('Cabeza medial', 'triceps', 'Extiende el codo. Queda debajo de las otras dos'),
  flexores: p('Flexores', 'antebrazo', 'Cierran la mano y doblan la muñeca'),
  extensores: p('Extensores', 'antebrazo', 'Abren la mano y extienden la muñeca'),
  recto_abdominal: p('Recto abdominal', 'abdomen', 'Dobla el tronco y mete la pelvis'),
  oblicuo: p('Oblicuo externo', 'oblicuos', 'Gira e inclina el tronco'),
  serrato: p('Serrato anterior', 'serrato', 'Pega la escápula a las costillas y la adelanta'),
  gluteo_mayor: p('Glúteo mayor', 'gluteo_mayor', 'Extiende la cadera'),
  gluteo_medio: p('Glúteo medio', 'gluteo_medio', 'Separa la pierna y mantiene la pelvis nivelada'),
  tensor: p('Tensor de la fascia lata', 'gluteo_medio', 'Ayuda a separar la pierna y a doblar la cadera'),
  recto_femoral: p('Recto femoral', 'cuadriceps', 'Extiende la rodilla y dobla la cadera'),
  vasto_externo: p('Vasto externo', 'cuadriceps', 'Extiende la rodilla. Es el de fuera'),
  vasto_interno: p('Vasto interno', 'cuadriceps', 'Extiende la rodilla. Es el de dentro'),
  vasto_intermedio: p('Vasto intermedio', 'cuadriceps', 'Extiende la rodilla, por debajo del recto femoral'),
  biceps_femoral: p('Bíceps femoral', 'isquios', 'Dobla la rodilla y extiende la cadera. Es el de fuera'),
  semitendinoso: p('Semitendinoso', 'isquios', 'Dobla la rodilla y extiende la cadera. Es el de dentro'),
  semimembranoso: p('Semimembranoso', 'isquios', 'Dobla la rodilla y extiende la cadera, por debajo del semitendinoso'),
  aductor_largo: p('Aductor largo', 'aductores', 'Junta las piernas'),
  aductor_mayor: p('Aductor mayor', 'aductores', 'Junta las piernas y ayuda a extender la cadera'),
  gracil: p('Grácil', 'aductores', 'Junta las piernas y ayuda a doblar la rodilla'),
  pectineo: p('Pectíneo', 'aductores', 'Junta las piernas y dobla la cadera'),
  gemelo_interno: p('Gemelo interno', 'gemelos', 'Extiende el tobillo con la rodilla estirada'),
  gemelo_externo: p('Gemelo externo', 'gemelos', 'Extiende el tobillo con la rodilla estirada'),
  soleo: p('Sóleo', 'soleo', 'Extiende el tobillo, también con la rodilla doblada'),
  tibial: p('Tibial anterior', 'tibial', 'Sube la punta del pie'),
} as const satisfies Record<string, Porcion>
export type Parte = keyof typeof PARTES
/** músculos profundos o bajo el pantalón: no se ven, así que la estatua enseña el vecino que sí */
export const CUBIERTA: Partial<Record<Parte, Parte>> = { romboides: 'trap_transverso', vasto_intermedio: 'recto_femoral', pectineo: 'aductor_largo' }
export const IDS_PARTE = Object.keys(PARTES) as Parte[]
export const partesDe = (m: Musculo) => IDS_PARTE.filter((q) => PARTES[q].de === m)
