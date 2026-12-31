import { MARCA } from '../ui/identidad.ts'
import { EJERCICIOS } from '../dominio/biblioteca.ts'
/** Todo ejercicio de la biblioteca tiene su demostración en 3D; las pruebas lo exigen (tests/maniqui.test.ts) */
const ids = new Set(EJERCICIOS.map((e) => e.id))
/** Número de la figura y de sus fotos: cambia cada vez que se rehace, para que el móvil no mezcle lo nuevo con lo guardado */
export const VER = '27'
/** Las fotos llevan el suyo: cambian también con el gimnasio de detrás, y rehacer solo las fotos no obliga a volver a bajar el atleta */
export const VER_FOTO = '29', SALA = MARCA === 'encaje' ? '/maniqui/gimnasio1.webp' : '/maniqui/gimnasio2.webp'
export const tieneDemo = (id: string) => ids.has(id)
/** Texturas del atleta, sin número de versión */
export const CAPAS = ['piel-u', 'piel-v', 'piel-f', 'piel-t', 'piel-m', 'zapato']
export const conDemo = () => [...ids]
/** Su error depende de colocar el banco, de la carga o de un matiz que no se ve: se explica con palabras. Los demás los comete la figura (`fallos.ts`) */
const SIN_FALLO = new Set('press-inclinado-manc pajaros bulgara aduccion extension-lumbar curl-muneca tibial-maquina press-banca-pausa dominadas-asistidas prensa-horizontal press-inclinado-multipower press-inclinado-maquina press-militar-multipower extension-cuad-una curl-femoral-pie gemelo-prensa sentadilla-cinturon triceps-maquina crunch-maquina lumbar-maquina rotacion-tronco jalon-supino remo-polea-una press-cerrado curl-concentrado press-arnold subida-cajon buenos-dias press-inclinado-barra press-multipower remo-multipower superman remo-menton pajaros-apoyado flexiones-pica curl-arana curl-scott-manc curl-inverso patada-triceps extension-tumbado-manc triceps-cruzado curl-muneca-inverso colgado hack-inversa zancada-inversa zancada-multipower bulgara-multipower sentadilla-pared crunch-inverso giro-ruso crunch-declinado elevacion-rodillas inclinacion-lateral press-hombro-discos jalon-frontal-discos gemelo-burro swing subida-lateral press-cerrado-multipower prensa-estrecha'.split(' '))
export const tieneFallo = (id: string) => ids.has(id) && !SIN_FALLO.has(id)
