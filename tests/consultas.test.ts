import { describe, expect, it } from 'vitest'
import { datosDemo } from '../src/datos/demo'
import { expediente, type Expediente } from '../src/dominio/analisis'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca'
import { nombrados, preguntar, TEMAS, type Contexto } from '../src/dominio/consultas'
import { redactar } from '../src/dominio/decisiones'
import { sumar } from '../src/dominio/fechas'
import { informe } from '../src/dominio/informe'

const REF = '2026-12-29', ej = new Map(EJERCICIOS.map((e) => [e.id, e])), al = new Map(ALIMENTOS.map((a) => [a.id, a])), { registros } = datosDemo(REF)
const xs = Array.from({ length: 12 }, (_, i) => expediente('a' + String(i + 1).padStart(2, '0'), registros, REF)!)
const ctx = (o: Partial<Contexto> = {}): Contexto => ({ xs, ej, al, ref: REF, videos: () => [], debe: () => 0, ...o })
const pide = (q: string, o?: Partial<Contexto>) => { const r = preguntar(q, ctx(o)); if (!r.ok) throw Error(r.texto); return r.r }, gente = (q: string, o?: Partial<Contexto>) => pide(q, o).filas.map((f) => f.cliente)

describe('consultas en lenguaje natural', () => {
  it.each([
    ['¿Quién lleva tres semanas sin progresar en pecho?', 'Sin progresar en 3 semanas: pectoral superior y pectoral medio e inferior'],
    ['Clientes con adherencia inferior al 80 %', 'Adherencia por debajo del 80 %'],
    ['¿Quién termina mesociclo esta semana?', 'Bloques que terminan esta semana'],
    ['¿A quién debería revisar el volumen?', 'Volumen fuera de lo previsto'],
    ['¿Qué ocurrió cuando redujimos calorías?', 'Después de bajar las calorías'],
    ['Vídeos pendientes de corregir', 'Vídeos por corregir'],
    ['¿Qué decisiones tengo que reevaluar?', 'Decisiones por reevaluar'],
    ['¿Quién lleva más tiempo sin registrar peso?', 'Días sin registrar el peso'],
    ['¿Qué ejercicios generan más incidencias?', 'Ejercicios con más incidencias'],
    ['¿Quién necesita una planificación nueva?', 'Necesitan planificación'],
  ])('%s', (q, titulo) => { const r = pide(q); expect(r.titulo).toBe(titulo); expect(r.criterio.length).toBeGreaterThan(20); for (const f of r.filas) expect(f.ir).toMatch(/^\/(equipo|biblioteca|negocio)/) })
  it('cada pregunta de ejemplo lleva a su propia respuesta', () => { for (const t of TEMAS) expect(pide(t.ej).titulo, t.ej).toBe(t.hacer(t.ej.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ctx()).titulo) })
  it('acierta con quien está mal en la demostración', () => {
    expect(gente('adherencia entrenos por debajo del 70 %')).toEqual(expect.arrayContaining(['Daniel Ortega', 'Nerea Campos'])); expect(gente('adherencia entrenos por debajo del 70 %')).toHaveLength(2)
    expect(gente('¿a quién se le va el peso del ritmo?')).toEqual(['Héctor Gil'])
    expect(gente('¿quién ha contado molestias?')).toEqual(['Carmen Soto'])
    expect(gente('¿quién termina el bloque esta semana?')).toEqual(['Héctor Gil', 'Nerea Campos'])
    expect(gente('¿quién lleva 3 semanas sin progresar?')).toContain('Iván Romero')
  })
  it('entiende el porcentaje, las semanas y el nombre', () => {
    expect(pide('adherencia menor del 95%').titulo).toContain('95 %'); expect(pide('sin mejorar en cinco semanas').titulo).toContain('5 semanas')
    expect(new Set(gente('adherencia de Nerea por debajo del 90 %'))).toEqual(new Set(['Nerea Campos'])); expect(nombrados('cómo va lucía', xs).map((x) => x.id)).toEqual(['a02'])
    expect(pide('¿Cómo va Lucía Ferrer?').filas[0]!.detalle).toMatch(/−\d/)
  })
  it('lo que no entiende lo dice y no inventa', () => { for (const q of ['', 'hola', '¿lloverá mañana?', '¿cuál es la capital de Francia?']) expect(preguntar(q, ctx()).ok).toBe(false) })
  it('usa vídeos y pagos solo si los hay', () => {
    expect(gente('vídeos pendientes')).toEqual([]); expect(gente('vídeos pendientes', { videos: (id) => id === 'a01' ? [{ titulo: 'Press', fecha: sumar(REF, -2), ir: '/equipo/a01/mensajes/1' }] : [] })).toEqual(['Marcos Vidal'])
    expect(pide('¿quién debe dinero? pagos', { debe: (id) => id === 'a03' ? 12050 : 0 }).filas[0]!.texto).toBe('120,5 €')
  })
})

describe('informe de un cliente', () => {
  const de = (id: string) => informe(xs.find((x) => x.id === id)!, ej, al, REF)
  it('distingue quién va bien, quién hay que mirar y quién necesita algo', () => { expect(de('a01').estado).toBe('bien'); expect(de('a05').estado).toBe('revisar'); expect(de('a02').estado).toBe('alerta') })
  it('a quien va bien le propone no tocar nada', () => expect(de('a01').propuestas.map((p) => p.area)).toEqual(['mantener']))
  it('con cansancio propone descargar, nunca subir', () => { const p = de('a02').propuestas; expect(p[0]!.area).toBe('recuperacion'); expect(p.some((q) => q.area === 'entreno')).toBe(false) })
  it('a quien está parado no le propone mantener', () => expect(de('a05').propuestas[0]!.area).toBe('entreno'))
  it('toda señal dice con qué datos y de cuándo, y toda propuesta su límite', () => { for (const x of xs) { const f = informe(x, ej, al, REF); for (const s of f.senales) { expect(s.detalle).not.toMatch(/undefined|NaN|null/); expect(s.periodo).toBeTruthy() } for (const p of f.propuestas) { expect(p.porque.length).toBeGreaterThan(0); expect(p.limite.length).toBeGreaterThan(20) } expect(f.semanas).toHaveLength(12) } })
  it('sin datos no concluye', () => { const r = registros.filter((q) => q.atletaId === 'a01' && q.clase === 'atleta'), x = expediente('a01', r, REF)!, f = informe(x, ej, al, REF); expect(f.estado).toBe('sin-datos'); expect(f.propuestas.some((p) => p.area === 'mantener')).toBe(false) })
  it('una decisión vencida vuelve a salir', () => { const x: Expediente = { ...xs[0]!, notas: [{ id: 'decision-v1-1', at: '', texto: redactar({ semana: '2026-12-14', fecha: '2026-12-28', accion: 'Mantener', motivo: 'Ver el peso', planes: 'dieta v2', resultado: '' }) }] }; expect(informe(x, ej, al, REF).senales.some((s) => s.id === 'reevaluar')).toBe(true) })
})
