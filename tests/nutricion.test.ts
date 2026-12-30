import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ALIMENTOS } from '../src/dominio/biblioteca.ts'
import { ALIMENTOS_MAS } from '../src/dominio/alimentos-mas.ts'
import { ajusteDieta, aplicaAjuste } from '../src/dominio/copiloto.ts'
import { validar } from '../src/dominio/validar.ts'
import { adherenciaDieta, comido, dietaEn, diferencias, expediente, modoDia, previsto } from '../src/dominio/analisis.ts'
import { apunte, balance, coccion, corriente, deAhora, deAlimento, deDespensa, deExtra, deParts, deReceta, diario, enGramos, habituales, medidasDe, objetivo, porcion, total } from '../src/dominio/nutricion.ts'
import { busca, codigoValido, deOFF, distancia, formas, indexa, lee, porCodigo } from '../src/dominio/catalogo.ts'
import { aplicar, puedeVer, unirDia } from '../src/dominio/operaciones.ts'
import type { Dia, Dieta, Extra, Meta, Plan, Registro, Usuario } from '../src/dominio/tipos.ts'

const al = new Map(ALIMENTOS.map((a) => [a.id, a])), A = 'atleta-1', meta = (kcal: number): Meta => ({ kcal, p: 160, h: 200, g: 70 })
const reg = (clase: string, id: string, datos: unknown) => ({ clase, id, atletaId: A, datos, at: 1, autor: 'x' }) as Registro
const ficha = reg('atleta', A, { nombre: 'Prueba', nivel: 'intermedio', fase: 'definición', objetivo: '', alta: '2026-01-01', ritmo: [-1, 0], volumen: {}, activo: true })
const plan = (id: string, estado: string, aprobado: string, contenido: Dieta) => reg('plan', id, { tipo: 'dieta', estado, version: 1, motivo: 'x', contenido, basadoEn: null, creado: aprobado, aprobado } satisfies Omit<Plan, 'estado'> & { estado: string })
const dia = (fecha: string, extras: Partial<Extra>[] = [], mas: Partial<Dia> = {}) => reg('dia', `${A}:${fecha}`, { fecha, comidas: {}, m: {}, extras: Object.fromEntries(extras.map((e, i) => [e.id ?? 'e' + i, { id: e.id ?? 'e' + i, nombre: 'x', kcal: 0, p: 0, h: 0, g: 0, at: i + 1, ...e }])), ...mas })
const flexible: Dieta = { nombre: 'F', modo: 'flexible', dias: [{ id: 'e', nombre: 'Entreno', cuando: 'entreno', meta: meta(2600), comidas: [] }, { id: 'd', nombre: 'Descanso', cuando: 'descanso', meta: meta(2200), comidas: [] }, { id: 'r', nombre: 'Recarga', cuando: 'siempre', fechas: ['2026-03-07'], meta: meta(3100), comidas: [] }] }
const rutina = reg('plan', 'rut', { tipo: 'rutina', estado: 'activo', version: 1, motivo: 'x', basadoEn: null, creado: '2026-01-01T10:00:00Z', aprobado: '2026-01-01T10:00:00Z', contenido: { nombre: 'R', dias: [{ id: 'l', nombre: 'Lunes', dia: 1, items: [] }] } })

describe('cuentas', () => {
  it('no arrastra decimales y redondea siempre igual', () => {
    expect(porcion({ kcal: 0.1, p: 0.7, h: 33.33, g: 1.005 }, 300)).toEqual({ kcal: 0.3, p: 2.1, h: 99.99, g: 3.03 })
    let v = total([]).v; for (let i = 0; i < 1000; i++) v = total([v, { kcal: 0.1, p: 0.1, h: 0.1, g: 0.1 }]).v; expect(v).toEqual({ kcal: 100, p: 100, h: 100, g: 100 })
    expect(porcion({ kcal: 100, p: 1, h: 1, g: 1 }, 0).kcal).toBe(0)
  })
  it('lo que no se sabe no vale cero: se dice que la suma se queda corta', () => {
    const t = total([{ kcal: 10, p: 1, h: 1, g: 1, fib: 2 }, { kcal: 10, p: 1, h: 0, g: 1, sin: ['h'] }]); expect(t.v.fib).toBe(2); expect(t.v.az).toBeUndefined(); expect(t.cortos).toEqual(['h', 'fib', 'az', 'sat', 'sal'])
  })
  it('las calorías son las de la etiqueta, aunque no salgan con 4/4/9', () => { expect(porcion({ kcal: 240, p: 0, h: 0, g: 0 }, 50).kcal).toBe(120) })
  it('mide en unidades, gramos o mililitros', () => { const m = medidasDe({ unidad: { nombre: 'huevo', gramos: 60 } }); expect(enGramos(2.5, m[0]!)).toBe(150); expect(medidasDe({ ml: true })[0]!.nombre).toBe('ml') })
  it('solo propone pasar de crudo a cocido donde tiene sentido', () => { expect(coccion({ nombre: 'Arroz blanco' })).toBe(2.8); for (const n of ['Arroz cocido', 'Tortitas de arroz', 'Fiambre de pavo', 'Yogur']) expect(coccion({ nombre: n }), n).toBeNull(); expect(coccion({ nombre: 'Arroz', codigo: '8480000109972' })).toBeNull() })
})

describe('recetas y comidas guardadas', () => {
  const partes = [{ nombre: 'Arroz', gramos: 200, kcal: 350, p: 7, h: 78, g: 1 }, { nombre: 'Pollo', gramos: 300, kcal: 110, p: 23, h: 0, g: 2 }]
  it('reparte por el peso ya cocinado', () => {
    const r = deReceta({ tipo: 'receta', nombre: 'R', partes, raciones: 4, peso: 800, version: 1, creado: '' }); expect(r.total.kcal).toBe(1030); expect(r.por100.kcal).toBe(128.75); expect(r.racion).toMatchObject({ gramos: 200, v: { kcal: 257.5 } })
    const c = deDespensa('x', { tipo: 'receta', nombre: 'R', partes, raciones: 4, peso: 800, version: 1, creado: '' })!; expect(porcion(c, 200).kcal).toBe(257.5); expect(porcion(c, 800).kcal).toBe(1030)
  })
  it('sin peso final usa el de los ingredientes', () => { expect(deReceta({ tipo: 'receta', nombre: 'R', partes, raciones: 2, version: 1, creado: '' }).peso).toBe(500) })
  it('una comida guardada suma sus partes', () => { expect(deParts(partes).gramos).toBe(500); const c = deDespensa('x', { tipo: 'comida', nombre: 'C', partes, creado: '' })!; expect(porcion(c, 500).kcal).toBe(1030) })
})

describe('diario', () => {
  const al1 = al.get('arroz') ?? ALIMENTOS[0]!
  it('lo apuntado es una foto: no cambia si cambia el alimento, y se puede volver a medir', () => {
    const e = { ...apunte(deAlimento(al1), 80), id: 'a', at: 1 } as Extra, otro = new Map([[al1.id, { ...al1, kcal: 1 }]]), x = expediente(A, [ficha, dia('2026-03-02', [e])], '2026-03-02')!
    expect(comido(x, '2026-03-02', otro).total.kcal).toBe(porcion(al1, 80).kcal); expect(deExtra(e, al)!.clave).toBe('a:' + al1.id)
    const p = { ...apunte({ clave: 'c:1', codigo: '8480000109972', nombre: 'Yogur', origen: 'catalogo', kcal: 60, p: 10, h: 4, g: 0 }, 125, '1 ración'), id: 'b', at: 1 } as Extra; expect(deExtra(p, al)).toMatchObject({ kcal: 60, p: 10, unidad: { gramos: 125 }, codigo: '8480000109972' })
  })
  it('una comida del plan vale lo que valía al marcarla', () => {
    const c: Dieta = { nombre: 'C', dias: [{ id: 't', nombre: 'Todos', cuando: 'siempre', comidas: [{ id: 'c1', nombre: 'Comida', hora: '14:00', items: [{ id: 'i', alimentoId: al1.id, gramos: 100 }] }] }] }
    const con = expediente(A, [ficha, plan('p', 'activo', '2026-01-01T10:00:00Z', c), dia('2026-03-02', [], { comidas: { c1: true }, valores: { c1: { kcal: 500, p: 1, h: 2, g: 3 } } })])!, sin = expediente(A, [ficha, plan('p', 'activo', '2026-01-01T10:00:00Z', c), dia('2026-03-02', [], { comidas: { c1: true } })])!
    expect(comido(con, '2026-03-02', al).total.kcal).toBe(500); expect(comido(sin, '2026-03-02', al).total.kcal).toBeCloseTo(al1.kcal)
  })
  it('aprobar una dieta nueva no cambia los días que ya pasaron', () => {
    const b: Dieta = { ...flexible, dias: [{ ...flexible.dias[0]!, meta: meta(1800) }, { ...flexible.dias[1]!, meta: meta(1500) }] }, x = expediente(A, [ficha, rutina, plan('v1', 'anterior', '2026-02-01T10:00:00Z', flexible), plan('v2', 'activo', '2026-03-05T10:00:00Z', b)], '2026-03-10')!
    expect(objetivo(x, '2026-03-02', al)!.meta.kcal).toBe(2600); expect(objetivo(x, '2026-03-09', al)!.meta.kcal).toBe(1800); expect(dietaEn(x, '2026-01-10')!.id).toBe('v1')
  })
  it('objetivo del día: excepción, fecha suelta, entreno o descanso, en ese orden', () => {
    const base = [ficha, rutina, plan('v1', 'activo', '2026-02-01T10:00:00Z', flexible)], x = expediente(A, base, '2026-03-02')!, o = (f: string, q = x) => { const r = objetivo(q, f, al)!; return [r.meta.kcal, r.de] }
    expect(o('2026-03-02')).toEqual([2600, 'entreno']); expect(o('2026-03-03')).toEqual([2200, 'descanso']); expect(o('2026-03-07')).toEqual([3100, 'fecha'])
    expect(o('2026-03-07', expediente(A, [...base, reg('excepcion', 'q', { fecha: '2026-03-07', meta: meta(2000), motivo: 'Viaje', creada: '2026-03-01T10:00:00Z' })], '2026-03-02')!)).toEqual([2000, 'excepcion'])
  })
  it('lo previsto no suma hasta que se come, y lo suelto no se pierde', () => {
    const x = expediente(A, [ficha, rutina, plan('v1', 'activo', '2026-02-01T10:00:00Z', flexible), dia('2026-03-02', [{ kcal: 300, comidaId: 'cena' }, { kcal: 900, previsto: true, comidaId: 'cena' }, { kcal: 50, comidaId: 'ya-no-existe' }, { kcal: 70, borrada: true }])])!, d = diario(x, '2026-03-02', al)
    expect(d.v.kcal).toBe(350); expect(d.huecos.map((h) => [h.nombre, h.v.kcal, h.previstos.length])).toEqual([['Desayuno', 0, 0], ['Comida', 0, 0], ['Merienda', 0, 0], ['Cena', 300, 1], ['Otras cosas', 50, 0]])
  })
  it('los días sin apuntar no cuentan como cero', () => {
    const x = expediente(A, [ficha, rutina, plan('v1', 'activo', '2026-02-01T10:00:00Z', flexible), dia('2026-03-03', [{ kcal: 2200, p: 160 }]), dia('2026-03-04', [{ kcal: 3000, p: 90 }])])!, b = balance(x, '2026-03-09', al)
    expect(b).toMatchObject({ con: 2, de: 7, kcalBien: 1, protBien: 1 }); expect(b.media!.kcal).toBe(2600); expect(balance(expediente(A, [ficha])!, '2026-03-09', al).media).toBeNull()
  })
  it('lo de siempre sale primero, con su última cantidad', () => {
    const y = { alimentoId: al1.id, nombre: al1.nombre, comidaId: 'desayuno' }, x = expediente(A, [ficha, dia('2026-03-01', [{ ...y, gramos: 80, kcal: 1 }]), dia('2026-03-02', [{ ...y, gramos: 90, kcal: 1 }, { id: 'z', nombre: 'Café', gramos: 100, kcal: 2, codigo: '5449000214799', comidaId: 'cena' }])])!, h = habituales(x, '2026-03-03', al, 'desayuno')
    expect(h[0]).toMatchObject({ gramos: 90, veces: 2 }); expect(h).toHaveLength(2)
  })
})

describe('permisos y unión', () => {
  const prep: Usuario = { id: 'p', rol: 'preparador', nombre: 'P', atletaId: null }, yo: Usuario = { id: A, rol: 'atleta', nombre: 'A', atletaId: A }, otro: Usuario = { id: 'b', rol: 'atleta', nombre: 'B', atletaId: 'b' }
  const bd = (rs: Registro[] = []) => ({ get: async (id: string) => rs.find((r) => r.id === id) ?? null, planes: async () => rs.filter((r) => r.clase === 'plan') as Registro<'plan'>[] })
  const op = (clase: string, id: string, datos: unknown) => ({ opId: 'o', tipo: 'guardar', clase, id, atletaId: A, datos, at: 5 }) as never
  const fav = { tipo: 'favorito', clave: 'a:arroz', si: true, creado: '2026-03-01T10:00:00Z' }, exc = { fecha: '2026-03-07', meta: meta(2000), motivo: 'Viaje', creada: '2026-03-01T10:00:00Z' }
  it('la despensa es del atleta y de su preparador; las excepciones solo las pone el preparador', async () => {
    expect(await aplicar(op('despensa', 'f', fav), yo, bd())).toHaveLength(1); await expect(aplicar(op('despensa', 'f', fav), otro, bd())).rejects.toThrow(/permiso/); await expect(aplicar(op('excepcion', 'e', exc), yo, bd())).rejects.toThrow(/preparador/); expect(await aplicar(op('excepcion', 'e', exc), prep, bd())).toHaveLength(1)
    expect(puedeVer(otro, reg('despensa', 'f', fav))).toBe(false); expect(puedeVer(yo, reg('excepcion', 'e', exc))).toBe(true)
    await expect(aplicar(op('despensa', 'f', { tipo: 'alimento', nombre: 'X', kcal: 5000, p: 0, h: 0, g: 0, creado: '2026-03-01T10:00:00Z' }), yo, bd())).rejects.toThrow()
  })
  it('una dieta flexible con objetivos se puede aprobar; una vacía no', async () => {
    const p = (c: Dieta) => ({ ...reg('plan', 'p', { tipo: 'dieta', estado: 'borrador', version: 0, motivo: 'Empieza en flexible', contenido: c, basadoEn: null, creado: '2026-03-01T10:00:00Z' }) }), ap = { opId: 'o', tipo: 'aprobar', id: 'p', atletaId: A, at: 5 } as never
    expect((await aplicar(ap, prep, bd([p(flexible)]))).at(-1)!.datos).toMatchObject({ estado: 'activo' }); await expect(aplicar(ap, prep, bd([p({ nombre: 'V', dias: [{ id: 'd', nombre: 'D', cuando: 'siempre', comidas: [] }] })]))).rejects.toThrow(/vacío/)
  })
  it('dos móviles a la vez: no se pierde ni se duplica nada', () => {
    const e = (id: string, at: number, mas = {}) => ({ id, nombre: id, kcal: 1, p: 0, h: 0, g: 0, at, ...mas }), a: Dia = { fecha: 'x', comidas: { c: true }, valores: { c: { kcal: 5, p: 0, h: 0, g: 0 } }, m: { 'c:c': 2 }, extras: { a: e('a', 1), z: e('z', 9, { borrada: true }) } }, b: Dia = { fecha: 'x', comidas: { c: false }, m: { 'c:c': 3 }, extras: { a: e('a', 4, { gramos: 7 }), b: e('b', 2), z: e('z', 3) } }
    for (const r of [unirDia(a, b), unirDia(b, a), unirDia(unirDia(a, b), b)]) { expect(Object.keys(r.extras!).sort()).toEqual(['a', 'b', 'z']); expect(r.extras!.a!.gramos).toBe(7); expect(r.extras!.z!.borrada).toBe(true); expect(r.comidas.c).toBe(false); expect(r.valores?.c).toBeUndefined() }
  })
  it('cualquier cambio cuenta como cambio, también un nombre, una nota o cuándo toca', () => {
    const base = (): Dieta => ({ nombre: 'C', dias: [{ id: 'e', nombre: 'Entreno', cuando: 'entreno', comidas: [{ id: 'k', nombre: 'Cena', hora: '21:00', items: [] }] }] }), con = (f: (d: Dieta) => void) => { const d = base(); f(d); return diferencias(base(), d, 'dieta', new Map(), new Map()) }
    expect(diferencias(base(), base(), 'dieta', new Map(), new Map())).toEqual([])
    expect(con((d) => { d.nombre = 'Otra' })).toEqual(['Pasa a llamarse «Otra».']); expect(con((d) => { d.dias[0]!.nombre = 'Gimnasio' })[0]).toContain('pasa a llamarse Gimnasio'); expect(con((d) => { d.dias[0]!.cuando = 'siempre' })[0]).toContain('cuándo toca')
    expect(con((d) => { d.dias[0]!.comidas[0]!.nombre = 'Última comida' })[0]).toContain('Última comida'); expect(con((d) => { d.dias[0]!.comidas[0]!.nota = 'Sin prisa' })[0]).toContain('nueva indicación'); expect(con((d) => { d.dias[0]!.comidas[0]!.foto = 'x' })).toEqual(['Cambian otros detalles del plan.'])
  })
  it('el cambio de modalidad y de objetivo se explica antes de aprobar', () => { const c: Dieta = { nombre: 'C', dias: [{ id: 'e', nombre: 'Entreno', cuando: 'entreno', comidas: [] }] }; expect(diferencias(c as never, flexible as never, 'dieta', al as never, al as never)).toEqual(expect.arrayContaining(['La dieta pasa de cerrada a flexible.', 'Entreno: objetivo de 2.600 kcal, 160 P, 200 H, 70 G.'])) })
})

describe('catálogo', () => {
  const x = indexa(readFileSync('public/alimentos/1.txt', 'utf8'))
  it('cada producto tiene código, nombre y valores posibles', () => {
    expect(x.lineas.length).toBeGreaterThan(50000)
    for (const l of x.lineas) { const c = lee(l); if (!/^\d{8,14}$/.test(c.codigo!) || !c.nombre || !(c.kcal >= 0 && c.kcal <= 900) || c.p + c.h + c.g > 105.1 || Object.values(c).some((v) => typeof v === 'number' && !Number.isFinite(v))) throw new Error(l) }
  })
  it('un dato que falta sigue faltando', () => { const l = x.lineas.find((q) => q.split('\t')[7] === '' && q.split('\t')[8] === '')!; expect(lee(l)).not.toHaveProperty('fib'); expect(lee(l)).not.toHaveProperty('az') })
  it('encuentra por palabras sueltas, sin tildes, con sinónimos y con erratas, y deprisa', () => {
    const n = (q: string) => busca(x, q).hay.map((c) => `${c.nombre} ${c.marca ?? ''}`.toLowerCase())
    expect(n('yogur griego hacendado')[0]).toMatch(/griego/); expect(n('ATÚN claro').length).toBeGreaterThan(5); expect(n('proteina whey').length).toBeGreaterThan(3); expect(n('coca cola zero')[0]).toMatch(/zero/)
    const e = busca(x, 'galetas maria'); expect(e.hay.length).toBeGreaterThan(3); expect(e.corregido).toBeTruthy(); expect(busca(x, 'xqzwv').total).toBe(0); expect(busca(x, 'a').total).toBe(0)
    const a = busca(x, 'leche', 0, 30), b = busca(x, 'leche', 30, 30); expect(new Set([...a.hay, ...b.hay].map((c) => c.clave)).size).toBe(60)
    const t = performance.now(); for (const q of ['pan', 'pan int', 'pan integral', 'queso fresco batido', 'pechuga de pavo']) busca(x, q); expect((performance.now() - t) / 5).toBeLessThan(200)
  })
  it('lee códigos de 8, 12 y 13 cifras y descarta los mal leídos', () => {
    expect(codigoValido('8480000109973')).toBe(false); expect(codigoValido('5449000214799')).toBe(true); expect(codigoValido('80177173')).toBe(true); expect(codigoValido('036000291452')).toBe(true); expect(codigoValido('5449000214798')).toBe(false)
    expect(porCodigo(x, '05449000214799')?.nombre).toBe(porCodigo(x, '5449000214799')?.nombre); expect(formas('036000291452')).toContain('0036000291452'); expect(porCodigo(x, '1')).toBeNull(); expect(distancia('galetas', 'galletas', 2)).toBe(1); expect(distancia('caro', 'acro', 2)).toBe(1)
  })
  it('una ficha externa sin calorías no se completa por su cuenta', () => {
    expect(deOFF({ product: { code: '8480000109972', product_name: 'X', nutriments: { proteins_100g: 3 } } })).toMatchObject({ incompleto: true }); expect(deOFF({})).toBeNull()
    expect(deOFF({ product: { code: '8480000109972', product_name: 'X', brands: 'Y, Z', nutriments: { 'energy-kcal_100g': 100, proteins_100g: 3, fat_100g: 1 } } })).toMatchObject({ kcal: 100, sin: ['h'], marca: 'Y' })
  })
})

describe('comer sin menú', () => {
  const menu = (id: string) => [{ id, nombre: 'Comida', hora: '14:00', items: [{ id: 'i' + id, alimentoId: 'arroz', gramos: 100 }, { id: 'j' + id, alimentoId: 'pollo', gramos: 200 }] }]
  const conLibre = (m?: Meta): Dieta => ({ nombre: 'C', dias: [{ id: 't', nombre: 'Todos', cuando: 'siempre', comidas: menu('c') }, { id: 's', nombre: 'Día libre', cuando: 'siempre', dias: [6], libre: true, comidas: [], ...(m && { meta: m }) }] })
  const ex = (d: Dieta | null, ...rs: Registro[]) => expediente(A, [ficha, ...(d ? [plan('p', 'activo', '2026-01-01T10:00:00Z', d)] : []), ...rs], '2026-03-09')! // 7 de marzo de 2026, sábado
  it('un día libre se apunta entero aunque la dieta sea cerrada; los demás siguen con su menú', () => {
    const x = ex(conLibre(), dia('2026-03-07', [{ kcal: 700, p: 30, comidaId: 'comida' }])), s = diario(x, '2026-03-07', al), v = diario(x, '2026-03-06', al)
    expect(s.modo).toBe('flexible'); expect(s.huecos.map((h) => [h.id, h.puesta])).toEqual([['desayuno', false], ['comida', false], ['merienda', false], ['cena', false]]); expect(s.v.kcal).toBe(700)
    expect(v.modo).toBe('cerrada'); expect(v.huecos[0]).toMatchObject({ id: 'c', puesta: true }); expect(objetivo(x, '2026-03-07', al)).toBeNull(); expect(objetivo(x, '2026-03-06', al)!.de).toBe('dieta')
  })
  it('con objetivo dice lo que queda, y sin él no se inventa ninguno', () => { const d = conLibre(meta(2500)); expect(objetivo(ex(d), '2026-03-07', al)!.meta.kcal).toBe(2500); expect(previsto(d, d.dias[1]!, al).kcal).toBe(2500); const l = conLibre(); expect(previsto(l, l.dias[1]!, al).kcal).toBe(0); expect(modoDia(l, l.dias[0])).toBe('cerrada') })
  it('no cuenta como dieta incumplida ni baja la media del plan', () => {
    const fs = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 1, 16 + i)).toISOString().slice(0, 10)), ds = fs.map((f, i) => new Date(f).getUTCDay() === 6 ? dia(f, [{ kcal: 3000 }], { peso: 80 - i * 0.02 } as Partial<Dia>) : dia(f, [], { comidas: { c: true }, peso: 80 - i * 0.02 } as Partial<Dia>))
    const x = ex(conLibre(), ...ds); expect(adherenciaDieta(x, '2026-03-09')!.pct).toBe(100); expect(Math.round(ajusteDieta(x, al, '2026-03-09')!.plan!)).toBe(572)
  })
  it('ajustar calorías no toca un día libre sin objetivo', () => { const d = conLibre(), n = aplicaAjuste(d, 200, al).dieta; expect(n.dias[1]).toEqual(d.dias[1]); expect(n.dias[0]).not.toEqual(d.dias[0]) })
  it('la revisión lo explica y el almacén lo admite', () => { const d = conLibre(), a = structuredClone(d); delete a.dias[1]!.libre; expect(diferencias(a, d, 'dieta', new Map(), al).join()).toContain('pasa a ser día libre'); expect(() => validar('plan', plan('p', 'activo', '2026-01-01T10:00:00Z', d).datos)).not.toThrow() })
  it('sin dieta hay cuatro comidas donde apuntar, y a la una y media toca la comida', () => { const x = ex(null, dia('2026-03-07', [{ kcal: 300, comidaId: 'desayuno' }])), h = diario(x, '2026-03-07', al); expect(h.v.kcal).toBe(300); expect(deAhora(h.huecos, '13:30')).toBe('comida'); expect(deAhora(h.huecos, '09:00')).toBe('desayuno'); expect(deAhora(h.huecos, '23:40')).toBe('cena'); expect(deAhora(h.huecos, '00:10')).toBe('desayuno') })
})

describe('alimentos básicos', () => {
  const todos = [...ALIMENTOS, ...ALIMENTOS_MAS]
  it('ni ids ni nombres repetidos, y valores posibles', () => {
    expect(new Set(todos.map((a) => a.id)).size).toBe(todos.length); expect(new Set(todos.map((a) => a.nombre.toLowerCase())).size).toBe(todos.length); expect(todos.length).toBeGreaterThan(550)
    const mal = ALIMENTOS_MAS.filter((a) => ![a.kcal, a.p, a.h, a.g].every((v) => v >= 0 && Number.isFinite(v)) || a.kcal > 902 || a.p + a.h + a.g > 102 || (a.unidad && !(a.unidad.gramos > 0)) || (a.sat ?? 0) > a.g + 1 || (a.az ?? 0) > a.h + 1); expect(mal.map((a) => a.id)).toEqual([])
  })
  it('lo que se ofrece a cada hora existe', () => { const m = new Map(todos.map((a) => [a.id, a])); for (const [h, n] of [['08:00', 10], ['14:00', 11], ['18:00', 10], ['21:00', 11]] as const) expect(corriente(h, m).length, h).toBe(n) })
  it('un plato hecho no se convierte de crudo a cocido', () => { for (const a of ALIMENTOS_MAS) if (a.grupo === 'otro') expect(deAlimento(a), a.nombre).not.toHaveProperty('coccion') })
})

describe('catálogo con datos que faltan', () => { it('un macro vacío es «sin dato», no cero', () => { const c = lee('84123456\tX\tY\t100\t5\t\t2\t\t\t\t\t\t'); expect(c.sin).toEqual(['h']); expect(lee('84123456\tX\tY\t0\t0\t0\t0\t\t\t\t\t\t')).not.toHaveProperty('sin') }) })
