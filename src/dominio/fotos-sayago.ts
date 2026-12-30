/* Biblioteca fotográfica propia de SAYAGO. Cómo se hizo cada una y con qué condiciones: docs/BIBLIOTECA_VISUAL.md */
export type Tema = 'pecho' | 'espalda' | 'hombro' | 'brazos' | 'core' | 'cuadriceps' | 'femoral' | 'gluteo' | 'pierna' | 'torso' | 'completo' | 'fuerza' | 'cardio' | 'carrera' | 'natacion' | 'cuerda' | 'descanso' | 'calma' | 'noche' | 'hecho' | 'logro' | 'oposicion' | 'gimnasio'
export interface Foto { id: string; temas: Tema[]; quien: 'hombre' | 'mujer' | 'material'; /** ejercicios que de verdad enseña */ ejs?: string[]; /** qué se ve, para quien no la ve */ alt: string; /** qué parte manda al recortar, en % desde arriba */ y?: number }
const f = (id: string, quien: Foto['quien'], temas: Tema[], alt: string, ejs: string[] = [], y = 40): Foto => ({ id, quien, temas, alt, y, ...(ejs.length && { ejs }) })
const H = 'hombre', M = 'mujer', Q = 'material'
const PRESS_BANCA = ['press-banca', 'press-banca-pausa', 'press-cerrado', 'press-plano-manc'], INCLINADO = ['press-inclinado-manc', 'press-inclinado-barra', 'press-inclinado-multipower', 'press-inclinado-maquina', 'aperturas-inclinadas'], DOMINADAS = ['dominadas', 'dominadas-asistidas', 'dominadas-neutras', 'dominadas-supinas'], JALON = ['jalon', 'jalon-neutro', 'jalon-supino', 'jalon-estrecho', 'jalon-maquina', 'jalon-una'], REMO = ['remo-barra', 'remo-pendlay', 'remo-t', 'remo-multipower', 'remo-supino', 'remo-mancuernas'], POLEA = ['remo-polea', 'remo-polea-una', 'remo-polea-ancho', 'remo-maquina'], LATERAL = ['elevacion-lateral', 'lateral-polea', 'elevacion-lateral-sentado', 'elevacion-lateral-maquina'], PRESS_H = ['press-hombro-manc', 'press-arnold', 'press-militar', 'press-militar-sentado', 'press-hombro-maquina'], CURL = ['curl-ez', 'curl-barra', 'curl-predicador', 'curl-scott-ez'], CURL_M = ['curl-mancuernas', 'curl-martillo', 'curl-inclinado', 'curl-concentrado'], TRICEPS = ['triceps-cuerda', 'extension-polea', 'triceps-una', 'extension-cabeza'], HACK = ['hack', 'hack-inversa', 'sentadilla-v', 'pendulo'], SENTADILLA = ['sentadilla', 'sentadilla-frontal', 'sentadilla-multipower', 'sentadilla-libre'], RUMANO = ['rumano', 'rumano-multipower', 'buenos-dias'], RUMANO_M = ['rumano-mancuernas', 'rumano-una', 'peso-muerto-mancuernas'], HIP = ['hip-thrust', 'hip-thrust-maquina', 'hip-thrust-multipower', 'puente-gluteo'], BULGARA = ['bulgara', 'bulgara-multipower'], ZANCADA = ['zancadas', 'zancada-inversa', 'zancada-multipower'], MUERTO = ['peso-muerto', 'peso-muerto-sumo', 'peso-muerto-hexagonal', 'peso-muerto-parcial'], FONDOS = ['fondos', 'fondos-asistidos', 'fondos-maquina']

export const FOTOS: Foto[] = [
  f('pecho-1', H, ['pecho', 'torso'], 'Press inclinado con mancuernas en un gimnasio a oscuras', INCLINADO),
  f('pecho-2', H, ['pecho', 'fuerza', 'torso'], 'Press banca con la barra cerca del pecho', PRESS_BANCA),
  f('pecho-3', M, ['pecho', 'torso'], 'Una atleta en press con mancuernas, tumbada en el banco', INCLINADO),
  f('pecho-4', Q, ['pecho', 'torso'], 'Banco inclinado y una mancuerna en el suelo', INCLINADO),
  f('espalda-1', H, ['espalda', 'torso'], 'Una espalda ancha a mitad de una dominada', DOMINADAS, 32),
  f('espalda-2', H, ['espalda', 'torso'], 'Remo con barra, torso inclinado y espalda recta', REMO),
  f('espalda-3', M, ['espalda', 'torso'], 'Una atleta en jalón al pecho, de espaldas', JALON, 32),
  f('espalda-4', Q, ['espalda', 'torso', 'gimnasio'], 'Barra de jalón colgada de su cable', JALON),
  f('espalda-5', H, ['espalda', 'torso'], 'Remo en polea con el agarre en la cintura', POLEA),
  f('espalda-6', H, ['espalda', 'torso'], 'Jalón al pecho con la espalda contraída', JALON, 34),
  f('hombro-1', H, ['hombro', 'torso'], 'Elevaciones laterales con mancuernas', LATERAL, 34),
  f('hombro-2', M, ['hombro', 'torso'], 'Una atleta en press de hombro con mancuernas', PRESS_H, 34),
  f('hombro-3', Q, ['hombro', 'brazos', 'torso', 'gimnasio'], 'Un mancuernero en penumbra', [...LATERAL, ...PRESS_H, ...CURL_M]),
  f('brazos-1', H, ['brazos', 'torso'], 'Curl con barra y el bíceps contraído', CURL),
  f('brazos-2', H, ['brazos', 'torso'], 'Extensión de tríceps con cuerda en polea', TRICEPS),
  f('brazos-3', M, ['brazos', 'torso'], 'Una atleta en curl con mancuernas', CURL_M),
  f('cuadriceps-1', H, ['cuadriceps', 'pierna'], 'Las piernas de un atleta en la hack squat', HACK),
  f('cuadriceps-2', H, ['cuadriceps', 'pierna', 'fuerza'], 'Sentadilla profunda dentro del rack', SENTADILLA),
  f('femoral-1', H, ['femoral', 'pierna'], 'Peso muerto rumano con la barra bajo la rodilla', RUMANO),
  f('femoral-2', M, ['femoral', 'gluteo', 'pierna'], 'Una atleta en peso muerto rumano con mancuernas', RUMANO_M),
  f('gluteo-1', M, ['gluteo', 'pierna'], 'Una atleta con la barra en la cadera, lista para el hip thrust', HIP),
  f('gluteo-2', H, ['gluteo', 'cuadriceps', 'pierna'], 'Sentadilla búlgara con mancuernas', BULGARA),
  f('pierna-1', H, ['pierna', 'cuadriceps', 'gluteo'], 'Zancadas con dos mancuernas', ZANCADA, 14),
  f('pierna-2', Q, ['pierna', 'cuadriceps', 'fuerza', 'completo'], 'Una barra cargada en el rack', SENTADILLA),
  f('torso-1', H, ['torso', 'espalda', 'fuerza'], 'Un atleta de espaldas se ajusta el cinturón', [], 30),
  f('torso-2', H, ['torso', 'pecho'], 'Fondos en paralelas', FONDOS, 32),
  f('torso-3', M, ['torso', 'fuerza'], 'Una atleta se venda las muñecas', [], 30),
  f('completo-1', H, ['completo', 'fuerza', 'femoral'], 'La salida de un peso muerto', MUERTO),
  f('completo-2', M, ['completo', 'gluteo', 'femoral'], 'Una atleta con una pesa rusa en la mano', ['swing']),
  f('core-1', Q, ['core'], 'Dos anillas colgadas delante de un muro de hormigón', [], 30),
  f('cardio-1', H, ['cardio'], 'Un atleta pedalea, visto de espaldas'),
  f('cardio-2', Q, ['cardio', 'gimnasio'], 'Cintas de correr frente a la ciudad, de noche'),
  f('carrera-1', H, ['carrera', 'cardio'], 'Un atleta corre al amanecer'),
  f('carrera-2', M, ['carrera', 'cardio'], 'Una atleta corre en la pista, bajo los focos'),
  f('natacion-1', H, ['natacion'], 'Un nadador sale del agua en una piscina oscura'),
  f('cuerda-1', H, ['cuerda'], 'Un atleta trepa por la cuerda'),
  f('fuerza-1', H, ['fuerza', 'completo'], 'Peso muerto con los pies muy abiertos, visto de espaldas', MUERTO),
  f('descanso-1', Q, ['descanso', 'calma'], 'El gimnasio en calma con la primera luz'),
  f('descanso-2', H, ['descanso', 'calma'], 'Un atleta descansa en el vestuario'),
  f('descanso-3', M, ['descanso', 'calma'], 'Una atleta estira sentada en el suelo'),
  f('descanso-4', Q, ['descanso', 'calma'], 'Toalla, botella y rodillo sobre un banco'),
  f('noche-1', Q, ['noche'], 'El gimnasio de noche, con una sola luz'),
  f('noche-2', Q, ['noche', 'calma'], 'Un vaso de agua y un reloj en la mesilla'),
  f('hecho-1', H, ['hecho'], 'Un atleta sentado después de entrenar', [], 32),
  f('hecho-2', Q, ['hecho'], 'El banco después de entrenar, con la toalla encima', [], 6),
  f('hecho-3', M, ['hecho'], 'Una atleta sujeta su botella después de entrenar', [], 32),
  f('hecho-4', Q, ['logro', 'hecho'], 'Dos discos de SAYAGO en el suelo, con la luz encima', [], 24),
  f('logro-1', Q, ['logro'], 'Un trofeo con el símbolo de SAYAGO junto a un disco', [], 40),
  f('barra-1', Q, ['logro', 'fuerza', 'completo'], 'Una barra cargada con discos de SAYAGO, a ras de suelo', MUERTO, 34),
  f('oposicion-1', Q, ['oposicion'], 'Un cronómetro sobre la pista de atletismo, con los conos detrás', [], 46),
  f('natacion-2', Q, ['natacion'], 'Las calles de una piscina, de noche', [], 56),
  f('gimnasio-1', Q, ['gimnasio', 'completo', 'calma'], 'Un gimnasio privado, en penumbra'),
]
/** Cambia al rehacer las fotos: los móviles guardan las anteriores */
export const VER_TOMA = 2
export const rutaToma = (id: string, ancho: 480 | 832, tipo: 'avif' | 'webp' = 'avif') => `/foto/${VER_TOMA}/${id}-${ancho}.${tipo}`
/** Lo mismo, para la de la entrada */
export const VER_PORTADA = 1
