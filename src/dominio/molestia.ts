const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}/]+/gu, ' ').trim()
/** Formas completas de decir «no me duele nada». Tienen que ocupar toda la frase: «no puedo levantar el brazo» no es una de ellas. */
const NADA = new RegExp('^(?:' + [
  'no', 'na', 'n/a', 'nop', 'ok', 'okey', 'cero', '0', 'nada(?: de nada)?', 'nada (?:que (?:destacar|comentar|contar|resenar|decir)|nuevo|raro)', 'ningun[ao]?', 'ninguna? (?:molestia|dolor|lesion|problema)', 'ningunas? molestias?',
  'sin (?:molestias?|dolor(?:es)?|lesion(?:es)?|problemas?|novedad(?:es)?|nada)(?: (?:ninguna?|esta semana))?', 'no (?:tengo|he tenido|hay|ha habido|he notado|noto|siento)(?: (?:nada|ninguna?|molestias?|dolor(?:es)?|lesion(?:es)?|ninguna molestia|ningun dolor))?(?: esta semana)?', 'no me (?:duele|molesta) nada', 'no nada', 'no ninguna?',
  'todo (?:bien|ok|perfecto|genial|correcto|en orden)', 'bien', 'muy bien', 'perfecto', 'perfecta', 'genial', 'esta semana', 'por ahora', 'de momento', 'gracias',
].join('|') + ')$')

/** Lo que cuenta de una molestia, o '' si dice que no tiene. Ante la duda se enseña: mejor leer una frase de más que perder un dolor. */
export function molestia(texto: string | null | undefined): string {
  const t = (texto ?? '').trim(), partes = t.split(/[.,;:!\n]+|\s+y\s+|\s-\s/).map(plano).filter(Boolean)
  return partes.every((p) => NADA.test(p)) ? '' : t
}
