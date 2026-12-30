/** Cómo se llama cada sala. Las direcciones guardan su nombre de siempre para que ningún enlace se rompa. */
export const SALA = { legacy: 'Tu carrera', forge: 'Medallas', expeditions: 'Temporadas', boss: 'Desafío personal', contracts: 'Retos semanales', mastery: 'Habilidades', signature: 'De tu preparador', hall: 'Museo', evolution: 'Tu gimnasio', ghost: 'Supera tu marca', time: 'Tu historia', collections: 'Colecciones secretas', story: 'Tu relato' } as const
export type Sala = keyof typeof SALA
/** Explorar, en tres bloques: qué estás haciendo, qué has ganado y de dónde vienes */
export const GRUPOS: [string, [Sala, string][]][] = [
  ['Tus retos', [['contracts', 'carta'], ['boss', 'yelmo'], ['expeditions', 'mapa']]],
  ['Lo que has ganado', [['forge', 'medalla'], ['signature', 'firma'], ['mastery', 'arbol'], ['collections', 'interroga'], ['evolution', 'gimnasio']]],
  ['Tu camino', [['legacy', 'flecha'], ['ghost', 'fantasma'], ['time', 'tiempo'], ['hall', 'museo'], ['story', 'libro']]],
]
