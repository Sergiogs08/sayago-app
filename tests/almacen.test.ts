/* El almacén del dispositivo con una base IndexedDB de verdad (en memoria) y un servidor de mentira que se porta como el real. */
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Usuario } from '../src/dominio/tipos.ts'

type Fila = { id: string; atleta_id: string; autor_id: string; texto: string; creado: string; leido: string | null; editado?: string | null }
const s = vi.hoisted(() => ({ mensajes: [] as Fila[], sincronizar: (_: { desde: number; operaciones: { id: string; opId: string }[] }): unknown => null, pedidos: [] as { desde: number }[], paginas: 0, enviar: (_: { texto: string }): void => {} }))
vi.mock('../src/datos/servidor.ts', async (real) => {
  const { esCorte } = await real<typeof import('../src/datos/servidor.ts')>()
  const tabla = () => { let d = '', a = 0, b = 0; const q = { select: () => q, order: () => q, or: (f: string) => { d = f.match(/creado\.gt\.([^,]+)/)![1]!; return q }, range: (x: number, y: number) => { a = x; b = y; return q }, limit: () => q,
    then: (ok: (r: unknown) => void) => { s.paginas++; const t = Date.parse(d), v = (f?: string | null) => !!f && Date.parse(f) > t; ok({ data: s.mensajes.filter((m) => v(m.creado) || v(m.leido) || v(m.editado)).sort((p, r) => p.creado.localeCompare(r.creado) || p.id.localeCompare(r.id)).slice(a, b + 1), error: null }) } }; return q }
  const canal = { on: () => canal, subscribe: () => canal }
  return { esCorte, servidor: async () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) }, realtime: { setAuth: async () => {} }, channel: () => canal, removeChannel: () => {}, from: tabla }),
    llamar: async (f: string, p: { desde: number; operaciones: { id: string; opId: string }[] }) => { if (f === 'enviar_mensaje') s.enviar(p as unknown as { texto: string }); if (f !== 'sincronizar') return null; s.pedidos.push({ desde: p.desde }); return s.sincronizar(p) }, quitarEnvios: async () => {}, subirEnvio: async () => {}, urlEnvio: async () => '' }
})
const { Almacen } = await import('../src/datos/almacen.ts')
type Al = Awaited<ReturnType<typeof Almacen.abrir>>
const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'aaaaaaaa-0000-4000-8000-000000000002', yo: Usuario = { id: 'p', rol: 'preparador', nombre: 'Prepa Ficticio', atletaId: null }
const ficha = (id: string, seq: number) => ({ clase: 'atleta', id, atletaId: id, datos: { nombre: 'Persona Ficticia', nivel: 'intermedio', fase: 'volumen', objetivo: '', alta: '2026-01-01', ritmo: [0, 0.3], volumen: {}, activo: true }, borrado: false, at: 1, autor: 'p', seq })
const cliente = (id: string, consiente = true) => ({ id, nombre: 'Persona Ficticia', consiente, permiso: 5 })
const listo = async (a: Al) => { for (let i = 0; i < 400 && a.conexion !== 'al-dia'; i++) await new Promise((r) => setTimeout(r, 5)); expect(a.conexion).toBe('al-dia') }
let n = 0, abiertos: Al[] = []
const abrir = async (u = { ...yo, id: 'p' + ++n }) => { const a = await Almacen.abrir('servidor', u); abiertos.push(a); return a }

beforeEach(() => {
  const nada = () => {}; vi.stubGlobal('window', globalThis); vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: nada, removeEventListener: nada }); vi.stubGlobal('addEventListener', nada); vi.stubGlobal('removeEventListener', nada); vi.stubGlobal('navigator', { onLine: true })
  Object.assign(s, { mensajes: [], pedidos: [], paginas: 0, enviar: () => {} })
  s.sincronizar = ({ desde }) => ({ cambios: desde ? [] : [ficha(A, 1), ficha(B, 2)], seq: 2, mas: false, rechazadas: [], atletas: [cliente(A), cliente(B)] })
})
afterEach(() => { abiertos.forEach((a) => a.cerrar()); abiertos = []; vi.unstubAllGlobals() })

describe('mensajes en un móvil nuevo', () => {
  const muchos = (k: number, leidoTarde = true) => Array.from({ length: k }, (_, i): Fila => ({ id: String(i).padStart(5, '0'), atleta_id: A, autor_id: i % 2 ? A : 'p', texto: 'm' + i, creado: new Date(Date.UTC(2026, 0, 1) + i * 36e5).toISOString(), leido: leidoTarde && i < 10 ? new Date(Date.UTC(2026, 11, 1)).toISOString() : null }))
  test('llegan todos, aunque sean más de una página y alguno antiguo se leyera hace poco', async () => {
    s.mensajes = muchos(1240); const a = await abrir(); await listo(a)
    expect(a.charla(A)).toHaveLength(1240); expect(s.paginas).toBe(3)
  })
  test('después solo pide lo nuevo, y un cambio en uno antiguo también llega', async () => {
    s.mensajes = muchos(20, false); const a = await abrir(); await listo(a); s.paginas = 0
    s.mensajes[3]!.leido = '2026-12-20T10:00:00Z'; await a.sincronizar(); expect(s.paginas).toBe(1); expect(a.charla(A)[3]!.leido).toBe('2026-12-20T10:00:00Z')
  })
  test('quien vuelve a dar su permiso recupera su conversación en el móvil del preparador', async () => {
    s.mensajes = muchos(8); const a = await abrir(); await listo(a); const base = s.sincronizar
    s.sincronizar = () => ({ cambios: [], seq: 3, mas: false, rechazadas: [], atletas: [cliente(A, false), cliente(B)] }); const guardados = s.mensajes; s.mensajes = []; await a.sincronizar(); expect(a.charla(A)).toHaveLength(0); expect(a.expediente(A)).toBeNull()
    s.sincronizar = base; s.mensajes = guardados; await a.sincronizar(); expect(a.charla(A)).toHaveLength(8)
  })
})
describe('lo que el servidor rechaza', () => {
  const nota = (texto: string) => ({ texto, at: '2026-12-01T10:00:00.000Z' })
  test('vuelve lo que había allí sin descargarlo todo otra vez', async () => {
    const a = await abrir(), dicho: string[] = []; a.avisar = (t) => dicho.push(t); await listo(a); s.pedidos = []
    s.sincronizar = ({ operaciones: o }) => ({ cambios: [], seq: 2, mas: false, rechazadas: o.map((q) => ({ opId: q.opId, id: q.id, motivo: 'No se puede', hay: { ...ficha(A, 1), clase: 'nota', id: q.id, datos: nota('la buena') } })), atletas: [cliente(A), cliente(B)] })
    await a.guardar('nota', 'n1', A, nota('la mía') as never); await vi.waitFor(() => expect(dicho).toContain('No se puede')); await listo(a)
    expect(a.expediente(A)!.notas.map((q) => (q as unknown as { texto: string }).texto)).toEqual(['la buena']); expect(s.pedidos.every((q) => q.desde === 2)).toBe(true); expect(a.pendientes).toBe(0)
  })
  test('con un servidor que aún no lo dice, se vuelve a pedir todo', async () => {
    const a = await abrir(); await listo(a); s.pedidos = []; const base = s.sincronizar
    s.sincronizar = (p) => ({ ...(base(p) as object), rechazadas: p.operaciones.map((q) => ({ opId: q.opId, id: q.id, motivo: 'No' })) })
    await a.guardar('nota', 'n1', A, nota('la mía') as never); await vi.waitFor(() => expect(s.pedidos.some((q) => q.desde === 0)).toBe(true)); await listo(a); expect(a.expediente(A)!.notas).toEqual([]); expect(a.expediente(B)).not.toBeNull()
  })
})
test('un cambio en un atleta no rehace la ficha de los demás', async () => {
  const a = await abrir(); await listo(a); const antes = [a.expediente(A), a.expediente(B)], ej = a.ejercicios
  await a.guardar('nota', 'n1', A, { texto: 'x', at: '2026-12-01T10:00:00.000Z' } as never); expect(a.expediente(A)).not.toBe(antes[0]); expect(a.expediente(B)).toBe(antes[1]); expect(a.ejercicios).toBe(ej); expect(a.atletas).toHaveLength(2)
})
test('lo guardado sigue al volver a abrir', async () => {
  const u = { ...yo, id: 'px' }, a = await abrir(u); await listo(a); await a.guardar('nota', 'n1', A, { texto: 'sigue', at: '2026-12-01T10:00:00.000Z' } as never); a.cerrar()
  s.sincronizar = () => { throw new Error('network') }; const b = await abrir(u); expect(b.expediente(A)!.notas).toHaveLength(1); expect(b.pendientes).toBeGreaterThanOrEqual(0)
})
describe('mensajes que no salen', () => {
  const sale = (a: Al, t: string) => a.charla(A).find((m) => m.texto === t)!
  test('uno que el servidor no admite se marca y no frena a los siguientes', async () => {
    const a = await abrir(); await listo(a); const dicho = vi.fn(); a.alCaducar = dicho
    s.enviar = ({ texto }) => { if (texto === 'malo') throw Object.assign(new Error('Sin permiso en esta conversación'), { code: '42501' }) }
    await a.enviarMensaje(A, 'malo'); await a.enviarMensaje(A, 'bueno'); await vi.waitFor(() => expect(sale(a, 'bueno').pendiente).toBeFalsy()); await listo(a)
    expect(sale(a, 'malo')).toMatchObject({ pendiente: true, fallo: 'No se ha podido enviar.' }); expect(dicho).not.toHaveBeenCalled()
    s.enviar = () => {}; await a.reintentar(sale(a, 'malo').id); await vi.waitFor(() => expect(sale(a, 'malo').pendiente).toBeFalsy()); expect(sale(a, 'malo').fallo).toBeUndefined()
  })
  test('con el servidor saturado o la sesión caducada se queda esperando, sin perderse', async () => {
    const a = await abrir(); await listo(a); const dicho = vi.fn(); a.alCaducar = dicho; let code = '57014'
    s.enviar = () => { throw Object.assign(new Error('x'), { code }) }
    await a.enviarMensaje(A, 'hola'); await vi.waitFor(() => expect(a.conexion).toBe('error')); expect(sale(a, 'hola')).toMatchObject({ pendiente: true }); expect(sale(a, 'hola').fallo).toBeUndefined(); expect(dicho).not.toHaveBeenCalled()
    code = 'PGRST301'; await a.sincronizar(); expect(dicho).toHaveBeenCalled(); expect(sale(a, 'hola').fallo).toBeUndefined()
  })
})

describe('dobles toques', () => {
  test('crear dos veces lo mismo seguido guarda uno solo; cambiarlo o repetirlo más tarde, no', async () => {
    const a = await abrir(); await listo(a); const nota = () => ({ texto: 'Trabaja a turnos', at: new Date().toISOString() }), n = () => [...a.registros.values()].filter((r) => r.clase === 'nota').length
    const [x, y] = await Promise.all([a.guardar('nota', 'n1', A, nota()), a.guardar('nota', 'n2', A, nota())]); expect([x, y]).toEqual([true, false]); expect(n()).toBe(1)
    expect(await a.guardar('nota', 'n3', B, nota())).toBe(true) // otra persona
    expect(await a.guardar('nota', 'n1', A, nota())).toBe(true); expect(n()).toBe(2) // la misma, corregida
    await new Promise((r) => setTimeout(r, 1050)); expect(await a.guardar('nota', 'n4', A, nota())).toBe(true); expect(n()).toBe(3)
  })
})
