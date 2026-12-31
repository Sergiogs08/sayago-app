/* Lo que alguien pide o pregunta, aunque no ponga interrogaciones. Reglas fijas, en el dispositivo: nada de lo que escribe un cliente sale a ningún servicio.
   Ante la duda se enseña: leer una frase de más cuesta un segundo; dejar una pregunta sin contestar, no. */
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const PIDE: RegExp[] = [
  /^(?:y |pero |oye,? |por cierto,? |ademas,? |tambien )*(?:como|cuando|cuanto|cuanta|cuantos|cuantas|donde|cual|cuales|quien|por que|que (?:hago|puedo|pasa|tal|te parece|opinas|prefieres|recomiendas|como|ceno|desayuno|tomo|peso|hora|marca|ejercicio|alternativa))\b/,
  /\b(?:puedo|podria|podemos|podriamos|podrias|puedes|se puede|se podria)\b(?! con todo)(?=\s+(?:no |hacer|cambiar|quitar|poner|comer|cenar|tomar|meter|anadir|sustituir|entrenar|mover|saltar|subir|bajar|usar|seguir|dejar|decirme|mirar|ajustar|pasar|explicar|enviar|mandar|revisar|ayudar|sumar|repetir|descansar|correr|nadar|beber|reducir|aumentar|adaptar|ver|dar))/,
  /\bme (?:gustaria|encantaria|vendria bien|interesaria|convendria)\b/, /\b(?:querria|quisiera|quiero|preferiria|prefiero)\s+(?:que|cambiar|saber|quitar|probar|entrenar|poder|hacer|comer|bajar|subir|empezar|dejar|preguntar\w*|comentar\w*|pedir\w*|ver|mover|anadir|meter)\b/,
  /\bnecesit(?:o|aria)\s+(?:que|saber|cambiar|ayuda|una|un|otra|otro|algo|ajustar|mover|menos|mas)\b/, /\bno (?:se|tengo claro|entiendo|me queda claro|me aclaro)\b(?=.*\b(?:si|como|que|cual|cuando|cuanto|donde|por que|lo|la|el)\b)/,
  /\b(?:tengo|me (?:surge|queda)|otra|una) (?:una |alguna |unas )?(?:duda|pregunta|consulta)s?\b/, /\b(?:dime|dimelo|avisame|cuentame|confirmame|explicame|pasame|mandame|enviame|recomiendame|aconsejame)\b/, /\bhay (?:algun|alguna|otra|otro)\b.*\b(?:forma|manera|opcion|alternativa|ejercicio|alimento)/,
  /\b(?:que (?:me|te) parece|como lo ves|que opinas|es normal|esta bien (?:si|que)|vale (?:si|que)|pasa algo si|importa si)\b/, /\bseria (?:posible|mejor|buena idea)\b/,
]
export const frases = (t: string) => t.replace(/([.!?…])\s+(?=[¿¡A-ZÁÉÍÓÚÑ])/g, '$1\n').split(/\n+/).map((q) => q.trim()).filter(Boolean)
/** Las frases en las que pide o pregunta algo, tal como las escribió */
export function preguntas(texto: string | null | undefined): string[] { return frases(texto ?? '').filter((f) => /[?¿]/.test(f) || PIDE.some((r) => r.test(llano(f)))) }

/** Lo que obliga a leer despacio, además de una molestia. No diagnostica: señala la frase para que la lea una persona. */
const SERIO: [RegExp, string][] = [
  [/\b(?:mare(?:o|os|ado|ada|e)|desmay\w*|perdi el conocimiento|sincope)\b/, 'Habla de mareos o desmayos'], [/\b(?:dolor|presion|opresion|pinchazo)\w* (?:en|de) (?:el )?pecho\b|\bpalpitaciones\b|\bme (?:falta|cuesta) (?:el aire|respirar)\b/, 'Habla del pecho, del corazón o de falta de aire'],
  [/\bsangr\w+\b|\bvomit\w*\b|\bfiebre\b/, 'Cuenta un síntoma'], [/\batracon\w*|\bme (?:he )?provoc\w* el vomito|\bpurg\w+|\blaxante\w*|\bno (?:he comido|como) nada\b|\b(?:culpa|culpable)\b.*\bcom/, 'Lo que cuenta de la comida pide hablarlo'],
  [/\b(?:ansiedad|depres\w+|no puedo mas|hundid[oa]|llor\w+|ataque de panico|quitarme)\b/, 'Cuenta que lo está pasando mal'], [/\bembaraz\w*|\b(?:amenorrea|sin (?:la )?regla|no me baja la regla|perdido la regla)\b/, 'Habla de embarazo o de su regla'],
  [/\b(?:operacion|operar\w*|cirugia|medico|doctora?|urgencias|hospital|resonancia|diagnostic\w*|medicacion|antibiotic\w*|pastillas|fisio\w*)\b/, 'Nombra un médico, un tratamiento o una prueba'], [/\b(?:lesion\w*|rotura|esguince|contractura|tendinitis|hernia|fractura)\b/, 'Nombra una lesión'],
]
export function serio(texto: string | null | undefined): { que: string; frase: string }[] {
  const out: { que: string; frase: string }[] = []
  for (const f of frases(texto ?? '')) { const q = llano(f); if (/^(?:no|sin|ningun)\b.{0,25}\b(?:lesion|fiebre|mareo|ansiedad)/.test(q)) continue; for (const [r, que] of SERIO) if (r.test(q)) { if (!out.some((o) => o.que === que)) out.push({ que, frase: f }); break } }
  return out
}
