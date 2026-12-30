import type { Curso } from '../tipos.ts'

const EN = ['/arena']
export const ARENA: Curso = { id: 'arena', t: 'Arena', s: 'Metas personales a partir de tu plan, sin comparaciones con nadie.', rol: 'atleta', lecciones: [
  { id: 'arena-que-es', t: 'Qué es Arena', s: 'Cómo se avanza y qué no puntúa.', desde: '/arena', sale: EN, claves: 'arena juego nivel puntos que es', pasos: [
    { t: 'Arena convierte el cumplimiento de tu plan en metas. Es privada: solo la ven tú y tu preparador.', en: 'css:main a[href*="legacy"], main a[href*="carrera"]' },
    { t: 'Tu reto sale de lo que ya está en tu plan. No añade trabajo.', en: 'titulo:Tu reto' },
    { t: 'Lo próximo que puedes conseguir, y cuánto te falta.', en: 'titulo:Tu próxima medalla' },
    { t: 'El resto está en Explorar. Entra cuando te apetezca.', en: ['enlace:Explorar Arena', 'titulo:Tus retos'] },
    { t: '¿Qué hace avanzar más?', pregunta: { op: ['Entrenar todos los días', 'Cumplir la semana prevista, descansos incluidos'], bien: 1, porque: 'Entrenar más de lo pautado no suma. Los descansos y las pausas justificadas no restan.' } },
  ], criterio: 'Si una meta entra en conflicto con el plan o con una molestia, manda el plan.' },
  { id: 'arena-forge', t: 'Medallas', s: 'Requisitos, fecha y estado de cada una.', desde: '/arena/forge', sale: EN, claves: 'forge medallas logros', pasos: [
    { t: 'Muestra solo las conseguidas.', en: 'boton:Conseguidas', haz: 'pulsa' },
    { t: 'Vuelve a verlas todas.', en: 'boton:Todas', haz: 'pulsa' },
    { t: 'Abre una para ver su requisito y su fecha.', en: 'boton:Cuatro semanas', haz: 'pulsa' },
  ], criterio: 'Cuentan constancia, conocimiento y recuperación, no solo kilos.' },
  { id: 'arena-expediciones', t: 'Temporadas', s: 'Capítulos que avanzan con semanas cumplidas.', desde: '/arena/expeditions', sale: EN, claves: 'expeditions expedicion temporada capitulo', pasos: [
    { t: 'Consulta un capítulo completado.', en: 'boton:Capítulo 1', haz: 'pulsa' },
    { t: 'Y el que está en marcha.', en: 'boton:Capítulo 3', haz: 'pulsa' },
    { t: 'Las temporadas no caducan. Puedes detenerte y continuar después.', en: 'titulo:Todas las temporadas' },
  ] },
  { id: 'arena-boss', t: 'Desafío personal', s: 'Un reto ligado a tu ciclo de entrenamiento.', desde: '/arena/boss', sale: EN, claves: 'boss jefe bloque reto', pasos: [
    { t: 'Cada placa corresponde a una semana cumplida del bloque.', en: 'titulo:Placas' },
    { t: 'Se resuelve completando el bloque, no con una sesión excepcional.', en: 'titulo:Tus desafíos' },
  ] },
  { id: 'arena-contratos', t: 'Retos semanales', s: 'Tres acciones de la semana.', desde: '/arena/contracts', sale: EN, claves: 'contracts contratos semana retos', pasos: [
    { t: 'Los retos se eligen a partir de tu plan y de tus registros.', en: 'titulo:Esta semana' },
    { t: 'Un reto pide registrar cinco noches y has dormido mal dos. ¿Cuenta?', pregunta: { op: ['No', 'Sí: se valora el registro, no el resultado'], bien: 1, porque: 'Ningún reto premia dormir, comer o pesar una cifra concreta.' } },
  ] },
  { id: 'arena-mastery', t: 'Habilidades', s: 'Siete áreas de competencia.', desde: '/arena/mastery', sale: EN, claves: 'mastery habilidades dominio areas', pasos: [
    { t: 'Consulta Control del esfuerzo.', en: 'boton:Control del esfuerzo', haz: 'pulsa' },
    { t: 'Y Recuperación.', en: 'boton:Recuperación', haz: 'pulsa' },
    { t: 'La validación técnica la concede tu preparador después de ver tus vídeos. Ninguna lección ni registro la sustituye.', en: 'boton:Técnica' },
  ] },
  { id: 'arena-signature', t: 'Medallas de tu preparador', s: 'Reconocimientos con dedicatoria.', desde: '/arena/signature', sale: EN, claves: 'signature medalla firmada dedicatoria preparador', pasos: [
    { t: 'Estas medallas las crea tu preparador para ti, con un texto propio.', en: 'css:main h1' },
    { t: 'Abre una para leer la dedicatoria.', en: 'boton:Preguntar a tiempo', haz: 'pulsa' },
  ] },
  { id: 'arena-hall', t: 'Museo y Tu relato', s: 'Tus hitos ordenados por fecha.', desde: '/arena/hall', sale: EN, claves: 'hall of fame museo story historia hitos', pasos: [
    { t: 'Recorre las piezas.', en: 'boton:Pieza anterior', haz: 'pulsa' },
    { t: 'Vuelve a Arena.', en: 'enlace:Arena', haz: 'pulsa', hasta: ['enlace:Explorar Arena', 'enlace:Tu relato'] },
    { t: 'Abre todas las salas.', en: 'enlace:Explorar Arena', haz: 'pulsa', opcional: true },
    { t: 'Tu relato reúne los mismos hitos, contados mes a mes.', en: 'enlace:Tu relato', haz: 'pulsa', hasta: 'titulo:Tu relato' },
  ] },
  { id: 'arena-evolution', t: 'Tu gimnasio', s: 'El entorno que cambia con tu recorrido.', desde: '/arena/evolution', sale: EN, claves: 'evolution sala gimnasio decorar nivel', pasos: [
    { t: 'Elige una zona de la sala para cambiar su pieza.', en: 'boton:Rincón', haz: 'pulsa' },
    { t: 'Las piezas bloqueadas indican su requisito. Es solo decorativo: no afecta a tu plan.', en: 'titulo:Decorar' },
  ] },
  { id: 'arena-ghost', t: 'Supera tu marca', s: 'Comparar una sesión con otra tuya.', desde: '/arena/ghost', sale: EN, nivel: 2, claves: 'ghost comparar sesion pasada fantasma', pasos: [
    { t: 'Compara con hace un mes.', en: 'boton:Hace un mes', haz: 'pulsa' },
    { t: 'Y con tu primer día.', en: 'boton:Tu primer día', haz: 'pulsa' },
    { t: 'La app indica si las dos sesiones son comparables.', en: 'titulo:¿Se pueden comparar?' },
  ], criterio: 'Con pautas distintas, la diferencia de kilos no expresa progreso.' },
  { id: 'arena-legacy', t: 'Tu carrera: título y marco', s: 'Personalizar tu perfil de Arena.', desde: '/arena/legacy', sale: EN, claves: 'legacy titulo marco fondo personalizar perfil', pasos: [
    { t: 'Elige un título de los conseguidos.', en: 'boton:Mano firme', haz: 'pulsa' },
    { t: 'Y un marco.', en: 'boton:Laurel', haz: 'pulsa' },
    { t: 'Los demás muestran cómo se obtienen.', en: 'titulo:Fondo' },
  ] },
] }
