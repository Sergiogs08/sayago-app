/** Escribe en el proyecto de Android el texto de privacidad que enseña Health Connect, a partir del mismo de la app. Uso: node nativo/salud/textos.ts */
import { writeFileSync } from 'node:fs'
import { CONSENTIMIENTO_SALUD } from '../../src/dominio/consentimiento.ts'
export const RUTA = new URL('./android/src/main/res/values/privacidad.xml', import.meta.url)
const xml = (t: string) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll("'", "\\'").replaceAll('"', '\\"')
export const PRIVACIDAD_XML = `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generado por nativo/salud/textos.ts. No se edita a mano. -->\n<resources>\n    <string-array name="sayago_salud_privacidad" translatable="false">\n${CONSENTIMIENTO_SALUD.puntos.flat().map((t) => `        <item>${xml(t)}</item>`).join('\n')}\n    </string-array>\n</resources>\n`
if (process.argv[1]?.endsWith('textos.ts')) writeFileSync(RUTA, PRIVACIDAD_XML)
