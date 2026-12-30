import type { Tema } from '../fotos-sayago.ts'

/** Un dato que se apunta. Añadir uno aquí basta para que salga en el registro, en el historial y en la validación. */
export interface Campo { id: string; t: string; tipo: 'tiempo' | 'numero' | 'texto' | 'opcion' | 'escala' | 'si'; u?: string; min?: number; max?: number; dec?: number; op?: readonly string[]; /** hacia dónde se mejora */ mejor?: 'menos' | 'mas'; ayuda?: string; /** hace falta para que el intento cuente */ pide?: boolean }
const c = (id: string, t: string, tipo: Campo['tipo'], mas: Partial<Campo> = {}): Campo => ({ id, t, tipo, ...mas })
export const CAMPOS = {
  metros: c('metros', 'Distancia', 'numero', { u: 'm', min: 1, max: 300000, dec: 0 }),
  segundos: c('segundos', 'Tiempo en marcha', 'tiempo', { min: 1, max: 86400 }),
  minutos: c('minutos', 'Duración total', 'numero', { u: 'min', min: 1, max: 1440, dec: 0, ayuda: 'Con calentamiento y pausas' }),
  rpe: c('rpe', 'Esfuerzo de la sesión', 'escala', { min: 0, max: 10, ayuda: '0 es reposo; 10, lo máximo' }),
  piernas: c('piernas', 'Cómo van las piernas', 'escala', { min: 0, max: 10, ayuda: '0, muy pesadas; 10, frescas', mejor: 'mas' }),
  fatiga: c('fatiga', 'Fatiga al acabar', 'escala', { min: 0, max: 10, ayuda: '0, ninguna; 10, agotado', mejor: 'menos' }),
  fcm: c('fcm', 'Pulso medio', 'numero', { u: 'ppm', min: 30, max: 240, dec: 0 }), fcx: c('fcx', 'Pulso máximo', 'numero', { u: 'ppm', min: 30, max: 250, dec: 0 }),
  desnivel: c('desnivel', 'Desnivel positivo', 'numero', { u: 'm', min: 0, max: 9000, dec: 0 }), superficie: c('superficie', 'Superficie', 'opcion', { op: ['Pista', 'Asfalto', 'Tierra', 'Césped', 'Cinta'] }),
  piscina: c('piscina', 'Piscina', 'numero', { u: 'm', min: 10, max: 100, dec: 2 }), estilo: c('estilo', 'Estilo', 'opcion', { op: ['Crol', 'Braza', 'Espalda', 'Mariposa', 'Variado'] }), salida: c('salida', 'Salida', 'opcion', { op: ['Desde el agua', 'Desde el poyete'] }), brazadas: c('brazadas', 'Brazadas por largo', 'numero', { min: 1, max: 200, dec: 0, mejor: 'menos' }),
  potencia: c('potencia', 'Potencia media', 'numero', { u: 'W', min: 1, max: 2500, dec: 0, mejor: 'mas' }), cadencia: c('cadencia', 'Cadencia', 'numero', { u: 'ppm', min: 1, max: 250, dec: 0 }), rondas: c('rondas', 'Rondas', 'numero', { min: 1, max: 200, dec: 0, mejor: 'mas' }),
  kg: c('kg', 'Carga', 'numero', { u: 'kg', min: 0, max: 600, dec: 2, mejor: 'mas' }), reps: c('reps', 'Repeticiones', 'numero', { min: 0, max: 1000, dec: 0, mejor: 'mas' }), altura: c('altura', 'Altura', 'numero', { u: 'm', min: 0, max: 60, dec: 2 }), intentos: c('intentos', 'Intentos', 'numero', { min: 0, max: 60, dec: 0 }),
  lugar: c('lugar', 'Lugar', 'texto', { max: 80 }), nota: c('nota', 'Observaciones', 'texto', { max: 1000 }), sensaciones: c('sensaciones', 'Sensaciones', 'texto', { max: 400 }),
} as const satisfies Record<string, Campo>
export type IdCampo = keyof typeof CAMPOS

export type Familia = 'fuerza' | 'carrera' | 'agua' | 'rueda' | 'especifica' | 'juego' | 'suave' | 'descanso'
export interface Modalidad {
  t: string; familia: Familia; /** foto que la representa */ tema: Tema; /** cómo se programa: por tramos con distancia o tiempo, o solo duración */ por: 'tramos' | 'duracion'
  /** lo primero que se apunta y lo que queda a un toque */ campos: IdCampo[]; mas: IdCampo[]
  /** metros sobre los que se dice el ritmo; sin él, no hay ritmo */ ritmo?: number
}
const m = (t: string, familia: Familia, tema: Tema, por: Modalidad['por'], campos: IdCampo[], mas: IdCampo[] = [], ritmo?: number): Modalidad => ({ t, familia, tema, por, campos, mas, ...(ritmo && { ritmo }) })
const CORRE: IdCampo[] = ['metros', 'segundos', 'rpe'], CORRE2: IdCampo[] = ['minutos', 'piernas', 'fatiga', 'superficie', 'fcm', 'fcx', 'desnivel', 'nota'], CORTO: IdCampo[] = ['minutos', 'rpe'], CORTO2: IdCampo[] = ['fatiga', 'fcm', 'lugar', 'nota']
/** Modalidades de la app. Para añadir otra basta una línea: el editor, el registro, el cronómetro, la carga y el historial la recogen solos. */
export const MODALIDADES = {
  musculacion: m('Musculación', 'fuerza', 'gimnasio', 'duracion', CORTO, CORTO2), fuerza: m('Fuerza máxima', 'fuerza', 'fuerza', 'duracion', CORTO, CORTO2), hipertrofia: m('Hipertrofia', 'fuerza', 'torso', 'duracion', CORTO, CORTO2), potencia: m('Potencia', 'fuerza', 'fuerza', 'duracion', CORTO, CORTO2), pliometria: m('Pliometría', 'fuerza', 'cuadriceps', 'tramos', CORTO, ['fatiga', 'piernas', 'nota']),
  carrera: m('Carrera continua', 'carrera', 'carrera', 'tramos', CORRE, CORRE2, 1000), intervalos: m('Carrera por intervalos', 'carrera', 'carrera', 'tramos', CORRE, CORRE2, 1000), pista: m('Series de pista', 'carrera', 'carrera', 'tramos', CORRE, CORRE2, 1000), velocidad: m('Velocidad', 'carrera', 'carrera', 'tramos', CORRE, CORRE2, 1000), tecnica_carrera: m('Técnica de carrera', 'carrera', 'carrera', 'tramos', CORTO, ['metros', 'piernas', 'superficie', 'nota']),
  natacion: m('Natación', 'agua', 'natacion', 'tramos', ['metros', 'segundos', 'rpe'], ['piscina', 'minutos', 'estilo', 'salida', 'brazadas', 'fatiga', 'nota'], 100),
  ciclismo: m('Ciclismo', 'rueda', 'cardio', 'tramos', CORRE, ['minutos', 'potencia', 'cadencia', 'desnivel', 'fcm', 'fcx', 'nota'], 1000), remo: m('Remo', 'rueda', 'cardio', 'tramos', CORRE, ['minutos', 'potencia', 'cadencia', 'fcm', 'nota'], 500),
  cuerda: m('Cuerda', 'especifica', 'cuerda', 'tramos', CORTO, ['intentos', 'altura', 'fatiga', 'nota']), dominadas: m('Dominadas', 'especifica', 'espalda', 'tramos', CORTO, ['reps', 'kg', 'nota']), arrastres: m('Arrastres', 'especifica', 'oposicion', 'tramos', CORTO, ['kg', 'metros', 'nota']), cargas: m('Transporte de cargas', 'especifica', 'oposicion', 'tramos', CORTO, ['kg', 'metros', 'nota']), paleado: m('Paleado', 'especifica', 'oposicion', 'tramos', CORTO, ['fatiga', 'nota']),
  circuito: m('Circuito', 'especifica', 'oposicion', 'tramos', CORTO, ['rondas', 'segundos', 'fatiga', 'nota']), agilidad: m('Agilidad', 'especifica', 'oposicion', 'tramos', CORTO, ['segundos', 'intentos', 'nota']), equilibrio: m('Equilibrio', 'especifica', 'oposicion', 'tramos', CORTO, ['segundos', 'intentos', 'nota']), escaleras: m('Escaleras', 'especifica', 'oposicion', 'tramos', CORTO, ['altura', 'kg', 'segundos', 'nota']), pruebas: m('Pruebas de oposición', 'especifica', 'oposicion', 'tramos', CORTO, ['fatiga', 'lugar', 'nota']),
  padel: m('Pádel', 'juego', 'cardio', 'duracion', CORTO, CORTO2), complementario: m('Otro deporte', 'juego', 'cardio', 'duracion', CORTO, CORTO2),
  movilidad: m('Movilidad', 'suave', 'calma', 'duracion', CORTO, ['nota']), recuperacion: m('Recuperación activa', 'suave', 'calma', 'duracion', CORTO, ['metros', 'nota']), descanso: m('Descanso', 'descanso', 'descanso', 'duracion', [], []), propia: m('Modalidad propia', 'juego', 'gimnasio', 'tramos', CORTO, ['metros', 'segundos', 'fatiga', 'nota']),
} as const satisfies Record<string, Modalidad>
export type IdModalidad = keyof typeof MODALIDADES
export const IDS_MODALIDAD = Object.keys(MODALIDADES) as IdModalidad[]
export const mod = (id: string): Modalidad => (MODALIDADES as Record<string, Modalidad>)[id] ?? MODALIDADES.propia
/** Un rasgo por familia, no un color por deporte: la brasa sigue siendo la acción */
export const FAMILIAS: Record<Familia, { t: string; glifo: string }> = { fuerza: { t: 'Fuerza', glifo: 'fuerza' }, carrera: { t: 'Carrera', glifo: 'carrera' }, agua: { t: 'Agua', glifo: 'agua' }, rueda: { t: 'Bici y remo', glifo: 'rueda' }, especifica: { t: 'Específico', glifo: 'especifica' }, juego: { t: 'Otros deportes', glifo: 'juego' }, suave: { t: 'Suave', glifo: 'suave' }, descanso: { t: 'Descanso', glifo: 'descanso' } }

// ——— Campos de cada prueba de oposición ———
const p = (id: string, t: string, tipo: Campo['tipo'], mas: Partial<Campo> = {}) => c(id, t, tipo, mas)
export const CAMPOS_PRUEBA: Record<string, Campo[]> = {
  carrera: [CAMPOS.superficie, CAMPOS.fcm, p('parciales', 'Parciales', 'texto', { max: 300 })],
  natacion: [CAMPOS.piscina, CAMPOS.salida, CAMPOS.estilo, p('virajes', 'Virajes', 'opcion', { op: ['Con volteo', 'Tocando la pared'] })],
  buceo: [CAMPOS.piscina, p('buceo', 'Metros bajo el agua', 'numero', { u: 'm', min: 0, max: 50, dec: 1 }), p('autorizada', 'Con autorización para esta prueba', 'si', { pide: true }), p('supervision', 'Quién supervisa', 'texto', { max: 80, pide: true })],
  cuerda: [CAMPOS.altura, p('tracciones', 'Tracciones', 'numero', { min: 0, max: 60, dec: 0, mejor: 'menos' }), p('salida', 'Salida', 'opcion', { op: ['Sentado', 'De pie'] }), p('piernas', 'Con piernas', 'opcion', { op: ['Permitidas', 'No permitidas'] }), p('descanso', 'Descanso antes', 'tiempo'), p('tecnica', 'Técnica', 'texto', { max: 200 })],
  salto: [p('superficie', 'Superficie', 'texto', { max: 60 }), p('condiciones', 'Condiciones', 'texto', { max: 200 })],
  barra: [CAMPOS.kg, CAMPOS.reps, p('tiempo', 'Tiempo', 'tiempo'), p('tecnica', 'Técnica', 'texto', { max: 200 })],
  paleado: [p('volumen', 'Volumen', 'numero', { u: 'l', min: 0, max: 5000, dec: 0 }), p('arena', 'Arena', 'numero', { u: 'kg', min: 0, max: 5000, dec: 0 }), p('derrame', 'Derrame', 'numero', { u: 'l', min: 0, max: 5000, dec: 1, mejor: 'menos' }), p('resta', 'Material sin mover', 'numero', { u: 'l', min: 0, max: 5000, dec: 1, mejor: 'menos' }), p('distancia', 'Distancia', 'numero', { u: 'm', min: 0, max: 100, dec: 2 }), p('montaje', 'Montaje', 'texto', { max: 300 })],
  torre: [p('peso', 'Peso total', 'numero', { u: 'kg', min: 0, max: 200, dec: 1 }), p('distancia', 'Distancia', 'numero', { u: 'm', min: 0, max: 2000, dec: 0 }), CAMPOS.altura, p('subidas', 'Subidas', 'numero', { min: 0, max: 100, dec: 0 }), p('bajadas', 'Bajadas', 'numero', { min: 0, max: 100, dec: 0 }), p('recuperacion', 'Recuperación', 'tiempo')],
  equilibrio: [p('instalacion', 'Instalación', 'texto', { max: 120 }), p('condiciones', 'Condiciones', 'texto', { max: 200 })],
  vertigo: [CAMPOS.altura, p('instalacion', 'Instalación', 'texto', { max: 120 }), p('supervision', 'Quién supervisa', 'texto', { max: 80 }), p('condiciones', 'Condiciones', 'texto', { max: 200 })],
  dominadas: [CAMPOS.kg, p('agarre', 'Agarre', 'opcion', { op: ['Prono', 'Supino', 'Neutro'] })], arrastre: [p('peso', 'Peso', 'numero', { u: 'kg', min: 0, max: 400, dec: 1 }), p('distancia', 'Distancia', 'numero', { u: 'm', min: 0, max: 500, dec: 1 })], agilidad: [p('condiciones', 'Condiciones', 'texto', { max: 200 }), p('derribos', 'Derribos', 'numero', { min: 0, max: 50, dec: 0, mejor: 'menos' })], otra: [p('condiciones', 'Condiciones', 'texto', { max: 300 })],
}
