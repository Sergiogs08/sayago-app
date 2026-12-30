import { describe, expect, it } from 'vitest'
import { buscaLeccion, parecidas } from '../src/academia/busca.ts'
import { descubre, hechasDe, logros, ultimas } from '../src/academia/aprende.ts'
import { fallos } from '../src/academia/cobertura.ts'
import { CURSOS, deRol, leccion } from '../src/academia/cursos/indice.ts'
import { novedades } from '../src/academia/novedades.ts'
import { guardaAvance } from '../src/academia/progreso.ts'
import { NOVEDADES, ultima, VERSIONES } from '../src/academia/punto.ts'
import { validar } from '../src/dominio/validar.ts'
const da = (q: string, rol: 'atleta' | 'preparador' = 'atleta') => buscaLeccion(q, rol).slice(0, 4).map((x) => x.l.id)
describe('Buscador de Academy', () => {
  it('entiende las preguntas del encargo', () => {
    for (const [q, id] of [['¿Cómo cambio un ejercicio?', 'cambiar-ejercicio'], ['¿Cómo registro un rest-pause?', 'rest-pause'], ['¿Cómo envío un vídeo?', 'video-en-sesion'], ['¿Cómo modifico mi peso?', 'peso'], ['¿Cómo veo mi progreso?', 'resumen-progreso'], ['¿Cómo consulto mis medallas?', 'arena-forge'], ['¿Cómo recupero una sesión?', 'retomar'], ['¿Cómo registro una comida?', 'marcar-comida'], ['¿Cómo cambio de gimnasio?', 'gimnasio'], ['¿Cómo veo lo que me respondió Sergio?', 'leer-respuesta']] as const) expect(da(q), q).toContain(id)
  })
  it('perdona faltas y palabras a medias', () => { expect(da('respause')).toContain('rest-pause'); expect(da('cambiar ejersicio')).toContain('cambiar-ejercicio'); expect(da('codigo de baras')).toContain('codigo-barras'); expect(da('molest')).toContain('molestia-entreno'); expect(da('me duele el hombro').some((q) => q.startsWith('molestia'))).toBe(true) })
  it('el preparador busca en lo suyo', () => { expect(da('invitar cliente', 'preparador')).toContain('invitar'); expect(da('cobrar cuota vencida', 'preparador')).toContain('cobrar-vencida'); expect(da('excel', 'preparador')).toContain('importar-excel') })
  it('sin nada que ver, no inventa', () => { expect(da('xqzwv')).toEqual([]); expect(da('')).toEqual([]) })
  it('parecidas', () => { expect(parecidas('comida', 'comdia')).toBe(true); expect(parecidas('peso', 'pasos')).toBe(false); expect(parecidas('rir', 'rpe')).toBe(false) })
})

describe('Academy, al día con la app', () => {
  it('ninguna lección apunta a algo que no existe y ninguna pantalla se queda sin explicar', () => expect(fallos()).toEqual([]))
  it('hay lecciones de sobra para los dos', () => { const n = (r: 'atleta' | 'preparador') => deRol(r).reduce((a, c) => a + c.lecciones.length, 0); expect(n('atleta')).toBeGreaterThanOrEqual(158); expect(n('preparador')).toBeGreaterThanOrEqual(80) })
  it('las frases van limpias', () => { for (const c of CURSOS) for (const l of c.lecciones) for (const t of [l.t, l.s, l.criterio ?? '', l.error ?? '', ...l.pasos.flatMap((p) => [p.t, p.pq ?? ''])]) { expect(t, l.id).not.toMatch(/—|\bpaso \d+ de|  /); expect(t.trim(), l.id).toBe(t) } })
})
describe('Lo aprendido', () => {
  const v = (leccion: string) => ({ id: leccion, tipo: 'leccion' as const, leccion, fecha: '2026-12-30' })
  it('viaja en la ficha con su versión, y lo de Arena no se mezcla', () => expect(hechasDe({ vitrina: [v('app:rir'), v('app:rir:3'), v('fuerza-1')] })).toEqual({ rir: { v: 3, el: '2026-12-30', veces: 1 } }))
  it('repetir no suma; acabar un curso, sí', () => { const h = Object.fromEntries(CURSOS[0]!.lecciones.map((l) => [l.id, { v: 1, el: '2026-12-30', veces: 9 }])), l = logros(h, 'atleta'); expect(l.find((q) => q.id === 'pasos')).toMatchObject({ van: CURSOS[0]!.lecciones.length, de: CURSOS[0]!.lecciones.length }); expect(l.find((q) => q.id === 'dominio')!.van).toBe(CURSOS[0]!.lecciones.length); expect(l).toHaveLength(12) })
  it('una novedad desaparece al aprenderla o apartarla, y vuelve si la lección cambia', () => { const a = { hechas: {}, aMedias: {}, guardadas: [] }, n = NOVEDADES.filter((q) => q.rol === 'atleta'); expect(novedades(a, 'atleta')).toHaveLength(n.length); expect(novedades({ ...a, vistas: [n[0]!.id] }, 'atleta')).toHaveLength(n.length - 1); expect(novedades({ ...a, hechas: { [n[0]!.leccion]: { v: 1, el: '', veces: 1 } } }, 'atleta')).toHaveLength(n.length - 1); expect(novedades({ ...a, vistas: n.map((q) => q.id), hechas: { rir: { v: 0, el: '2026-01-01', veces: 1 } } }, 'atleta').map((q) => q.leccion)).toEqual(['rir']) })
  it('el punto del «?» y la lista de novedades dicen lo mismo, y callar los calla', () => {
    for (const id of Object.keys(VERSIONES)) expect(leccion(id), id).toBeDefined()
    const n = NOVEDADES.filter((q) => q.rol === 'atleta'); expect(ultima('u1', 'atleta')).toBe(n.map((q) => q.f).sort().at(-1)); guardaAvance('u1', (a) => ({ ...a, vistas: n.map((q) => q.id) })); expect(ultima('u1', 'atleta')).toBeUndefined()
    guardaAvance('u1', (a) => ({ ...a, hechas: { rir: { v: 1, el: '2026-12-31', veces: 1 } } })); VERSIONES['rir'] = 2; try { expect(ultima('u1', 'atleta')).toBe('2026-12-31') } finally { delete VERSIONES['rir'] }
    guardaAvance('u1', (a) => ({ ...a, vistas: [], callar: true })); expect(ultima('u1', 'atleta')).toBeUndefined(); expect(novedades({ hechas: {}, aMedias: {}, guardadas: [], callar: true }, 'atleta')).toEqual([])
  })
  it('sugiere tres de lo suyo, sin repetir y sin lo ya hecho, y «Ver otras» cambia', () => {
    const a = { hechas: {} as Record<string, { v: number; el: string; veces: number }>, aMedias: {}, guardadas: [] }
    for (const rol of ['atleta', 'preparador'] as const) for (let d = 1; d < 29; d++) { const q = descubre(a, rol, `2027-01-${String(d).padStart(2, '0')}`); expect(new Set(q.map((l) => l.id)).size).toBe(3); expect(q.every((l) => deRol(rol).some((c) => c.lecciones.includes(l)))).toBe(true) }
    const uno = descubre(a, 'atleta', '2027-01-05'); expect(descubre(a, 'atleta', '2027-01-05', 1)).not.toEqual(uno); for (const l of uno) a.hechas[l.id] = { v: 1, el: '2027-01-05', veces: 1 }; expect(descubre(a, 'atleta', '2027-01-05').some((l) => uno.includes(l))).toBe(false); expect(ultimas(a, 'atleta')).toHaveLength(3); expect(ultimas(a, 'preparador')).toEqual([])
    for (const c of CURSOS) for (const l of c.lecciones) a.hechas[l.id] = { v: 1, el: '2027-01-05', veces: 1 }; expect(descubre(a, 'atleta', '2027-01-06')).toEqual([])
  })
})
describe('Guías del preparador', () => {
  const guia = { titulo: 'Agua', ruta: '/hoy', v: 1, pasos: [{ t: 'Toca aquí', en: 'boton:Beber', haz: 'pulsa' }] }, plantilla = (g: object) => validar('plantilla', { tipo: 'guia', nombre: 'Agua', creada: '2026-12-30', guia: g })
  it('se guarda lo que se puede elegir', () => { expect(plantilla(guia)).toMatchObject({ guia }); expect(validar('tarea', { titulo: 'Aprende', repetir: 'una', creada: '2026-12-30', activa: true, guia: { propia: guia } })).toMatchObject({ guia: { propia: guia } }); expect(validar('tarea', { titulo: 'Aprende', repetir: 'una', creada: '2026-12-30', activa: true, guia: { leccion: 'rir' } })).toMatchObject({ guia: { leccion: 'rir' } }) })
  it('la voz que cabe en el servidor, y ni una letra más', () => { const voz = (n: number) => 'data:audio/webm;base64,' + 'A'.repeat(n), con = (...n: number[]) => plantilla({ ...guia, pasos: n.map((q) => ({ t: 'x', voz: voz(q) })) }); expect(() => con(120_000)).not.toThrow(); expect(() => con(90_000, 90_000)).not.toThrow(); expect(() => con(120_000, 90_000)).toThrow(/voz/); expect(() => con(200_000)).toThrow() })
  it('nada de código ni direcciones de fuera', () => { for (const mal of [{ ...guia, ruta: 'https://otra.com' }, { ...guia, ruta: '//otra.com' }, { ...guia, pasos: [{ t: 'x', en: 'javascript:alert(1)' }] }, { ...guia, pasos: [{ t: 'x', en: 'boton:<img src=x>' }] }, { ...guia, pasos: [{ t: '' }] }, { ...guia, titulo: ' ' }]) expect(() => plantilla(mal)).toThrow() })
})
