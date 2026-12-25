import { expect, test } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { buscarEjercicios, equivalencia } from '../src/dominio/buscar.ts'
import { parecidos } from '../src/dominio/importarRutina.ts'
const ids = (q: string) => buscarEjercicios(q, EJERCICIOS).map((e) => e.id)
test('se encuentra por como se llama en el gimnasio', () => {
  for (const [q, id] of [['swing', 'swing'], ['kettlebell', 'swing'], ['landmine', 'remo-landmine'], ['skull crusher', 'press-frances'], ['hammer press', 'press-convergente'], ['smith', 'sentadilla-multipower'], ['rdl', 'rumano'], ['unilateral jalon', 'jalon-una'], ['SQUAT', 'sentadilla'], ['belt squat', 'sentadilla-cinturon'], ['trap bar', 'peso-muerto-hexagonal'], ['contractora', 'contractora'], ['zancada multipower', 'zancada-multipower'], ['Búlgara', 'bulgara'], ['bulgaras', 'bulgara'], ['maquina de gemelo', 'gemelo-burro']] as const) expect(ids(q), q).toContain(id)
})
test('lo exacto y lo más simple van delante', () => {
  expect(ids('press militar')[0]).toBe('press-militar'); expect(ids('prensa')[0]).toBe('prensa'); expect(ids('dominadas')[0]).toBe('dominadas'); expect(ids('press banca')[0]).toBe('press-banca'); expect(ids('hip thrust')[0]).toBe('hip-thrust'); expect(ids('peso muerto')[0]).toBe('peso-muerto'); expect(ids('hack')[0]).toMatch(/hack/)
})
test('sin texto salen todos y lo que no existe no sale', () => { expect(ids(' ')).toHaveLength(EJERCICIOS.length); expect(ids('xilofono')).toEqual([]) })
test('al cambiar un ejercicio, primero los que hacen lo mismo', () => {
  const por = (id: string) => { const a = EJERCICIOS.find((e) => e.id === id)!; return EJERCICIOS.filter((e) => e !== a).sort((x, y) => equivalencia(a, y) - equivalencia(a, x)) }
  for (const id of ['press-banca', 'sentadilla', 'jalon', 'curl-femoral-tumbado', 'elevacion-lateral', 'gemelo-pie']) { const a = EJERCICIOS.find((e) => e.id === id)!; const si = por(id).map((b) => b.primarios.includes(a.primarios[0]!)); expect(si.lastIndexOf(true), id).toBe(si.filter(Boolean).length - 1) }
  expect(por('curl-femoral-tumbado').slice(0, 4).every((e) => /femoral/i.test(e.nombre))).toBe(true)
})
test('los nombres de las hojas de Excel siguen yendo a su ejercicio aunque crezca la biblioteca', () => {
  for (const [n, id] of [['Fondos', 'fondos'], ['Fondos máquina', 'fondos-maquina'], ['Fondos en banco', 'fondos-banco'], ['Rumano en multipower', 'rumano-multipower'], ['Peso muerto rumano', 'rumano'], ['Búlgaras', 'bulgara'], ['Búlgara en Smith', 'bulgara-multipower'], ['Zancadas', 'zancadas'], ['Extensiones de cuádriceps', 'extension-cuad'], ['Elevaciones laterales', 'elevacion-lateral'], ['Hiperextensiones', 'extension-lumbar'], ['Remo gironda', 'remo-polea'], ['Curl scott', 'curl-scott-ez'], ['Curl predicador', 'curl-predicador'], ['Overhead con mancuerna', 'extension-manc-cabeza'], ['Extensión overhead polea', 'extension-cabeza'], ['Prensa inclinada', 'prensa'], ['Abductor', 'abduccion'], ['Swing', 'swing'], ['Press convergente', 'press-convergente'], ['Encogimientos', 'encogimientos'], ['Remo con mancuerna', 'remo-manc'], ['Hack squat', 'hack'], ['Remo en máquina', 'remo-maquina']] as const) { const [a, b] = parecidos(n, EJERCICIOS); expect(a!.id, n).toBe(id); expect(a!.nota, n).toBeGreaterThan(0.78); expect(a!.nota).toBeGreaterThanOrEqual(b?.nota ?? 0) }
})
