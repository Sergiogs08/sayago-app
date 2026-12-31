/* El motor de sincronización con el almacén de verdad (IndexedDB en memoria) y un móvil de mentira que se porta como iOS o como Android. */
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { DiaLeido, PluginSalud } from 'sayago-salud'
import { hoy, sumar } from '../src/dominio/fechas.ts'
import type { Registro, Usuario } from '../src/dominio/tipos.ts'
const { Almacen } = await import('../src/datos/almacen.ts'), { Motor, duerme } = await import('../src/salud/motor.ts')
type Al = Awaited<ReturnType<typeof Almacen.abrir>>; type M = InstanceType<typeof Motor>
const REF = hoy(), hace = (n: number) => sumar(REF, -n), A = 'a01', BASICO = ['pasos', 'peso', 'sueno', 'entrenos']
let n = 0, vivos: { a: Al; m: M }[] = [], tienda: Map<string, string>
/** Lo que hay en el móvil. `niega`: lo que la persona no deja leer. iOS no lo dice; Android sí. */
class Movil implements PluginSalud {
  dias = new Map<string, DiaLeido>(); niega: string[] = []; falla = 0; codigo = 'LECTURA'; lecturas: { desde: string; hasta: string; metricas: string[] }[] = []; pedidos: string[][] = []; apagados = 0; enFondo: { llave: string; metricas: string[] } | null = null; dispo: 'si' | 'no' | 'actualizar' = 'si'
  constructor(private de: 'apple' | 'android' = 'apple', private aparato = 'iPhone') {}
  pon(i: number, v: Record<string, number>, x: Partial<DiaLeido> = {}) { this.dias.set(hace(i), { fecha: hace(i), v, completo: i > 0, ...x }); return this }
  estado = async () => ({ de: this.de, disponible: this.dispo, fondo: true, aparato: this.aparato })
  private c = (m: string[]) => this.de === 'apple' ? null : m.filter((q) => !this.niega.includes(q))
  permisos = async ({ metricas }: { metricas: string[] }) => ({ concedidas: this.c(metricas), falta: false, fondo: true })
  pedir = async ({ metricas }: { metricas: string[] }) => { this.pedidos.push(metricas); return { concedidas: this.c(metricas), fondo: true } }
  leer = async (o: { desde: string; hasta: string; metricas: string[] }) => {
    this.lecturas.push(o); if (this.falla > 0) { this.falla--; throw Object.assign(new Error('x'), { code: this.codigo }) }
    const D: Record<string, string[]> = { sueno: ['sueno', 'profundo', 'rem', 'ligero'] }, vale = o.metricas.filter((q) => !this.niega.includes(q)).flatMap((q) => D[q] ?? [q])
    return { zona: 'Europe/Madrid', dias: [...this.dias.values()].filter((d) => d.fecha >= o.desde && d.fecha <= o.hasta).flatMap((d) => { const v = Object.fromEntries(Object.entries(d.v).filter(([k]) => vale.includes(k))), { entrenos, ...r } = d, e = vale.includes('entrenos') ? entrenos : undefined; return Object.keys(v).length || e ? [{ ...r, v, ...(e && { entrenos: e }) }] : [] }) }
  }
  fondo = async (o: { llave: string; metricas: string[] }) => { this.enFondo = o; return { activo: true } }
  apagar = async () => { this.apagados++; this.enFondo = null }
  abrirAjustes = async () => {}
}
const semilla = () => ({ registros: [{ clase: 'atleta', id: A, atletaId: A, at: 1, autor: 'p', datos: { nombre: 'Ana Ficticia', nivel: 'intermedio', fase: 'volumen', objetivo: '', alta: '2026-01-01', ritmo: [0, 0.3], volumen: {}, activo: true } }] as unknown as Registro[], mensajes: [] })
const abre = async (movil: Movil | null, a?: Al) => { (globalThis as { __movilPrueba?: unknown }).__movilPrueba = movil ?? undefined; const d = a ?? await Almacen.abrir('demo', { id: A, rol: 'atleta', nombre: 'Ana', atletaId: A, x: ++n } as unknown as Usuario, semilla), m = new Motor(d, [0, 0]); vivos.push({ a: d, m }); await m.arranca(); return { d, m } }
const x = (d: Al) => d.expediente(A)!, dia = (d: Al, i: number) => x(d).dias.find((q) => q.fecha === hace(i)), sal = (d: Al, i: number) => x(d).salud.find((q) => q.fecha === hace(i))
beforeEach(() => { tienda = new Map(); const nada = () => {}; vi.stubGlobal('window', globalThis); vi.stubGlobal('document', { hidden: false, visibilityState: 'visible', addEventListener: nada, removeEventListener: nada }); vi.stubGlobal('addEventListener', nada); vi.stubGlobal('removeEventListener', nada); vi.stubGlobal('navigator', { onLine: true }); vi.stubGlobal('localStorage', { getItem: (k: string) => tienda.get(k) ?? null, setItem: (k: string, v: string) => void tienda.set(k, v), removeItem: (k: string) => void tienda.delete(k) }); indexedDB = new IDBFactory() })
afterEach(() => { for (const { a, m } of vivos) { m.para(); a.cerrar() } vivos = []; delete (globalThis as { __movilPrueba?: unknown }).__movilPrueba; vi.useRealTimers(); vi.unstubAllGlobals() })

describe('sincronizar con el móvil', () => {
  test('en la web no hay de dónde leer, y se dice', async () => { const { m, d } = await abre(null); expect(m.e.fase).toBe('web'); expect(await m.conectar(BASICO, true, false)).toBe(false); expect(x(d).conexiones).toEqual([]) })
  test('un móvil que no puede, o al que le falta Health Connect', async () => { const a = new Movil('android'); a.dispo = 'actualizar'; expect((await abre(a)).m.e.fase).toBe('actualizar'); const b = new Movil(); b.dispo = 'no'; expect((await abre(b)).m.e.fase).toBe('no') })
  test('la primera vez trae hasta 28 días de lo marcado, y nada más', async () => {
    const p = new Movil(); for (let i = 0; i < 60; i++) p.pon(i, { pasos: 5000 + i, fcr: 55 }); const { d, m } = await abre(p); expect(m.e.fase).toBe('libre'); expect(p.lecturas).toEqual([]); expect(await m.conectar(['pasos'], true, false)).toBe(true)
    expect(p.pedidos).toEqual([['pasos']]); expect(p.lecturas).toEqual([{ desde: hace(27), hasta: REF, metricas: ['pasos'] }]); expect(x(d).salud).toHaveLength(28); expect(sal(d, 3)!.v).toEqual({ pasos: 5003 }); expect(dia(d, 3)).toMatchObject({ pasos: 5003, de: { pasos: 'apple' } }); expect(dia(d, 0)?.pasos).toBeUndefined(); expect(m.e).toMatchObject({ fase: 'lista', dias: 28, leyendo: false })
  })
  test('sin reloj, con reloj y con báscula: cada dato llega si está, y lo que falta no es un cero', async () => {
    const p = new Movil().pon(1, { pasos: 6000 }).pon(2, { pasos: 9000, sueno: 7.4, profundo: 1.2 }).pon(3, { peso: 71.3 }), { d, m } = await abre(p); await m.conectar(BASICO, true, false)
    expect(dia(d, 1)).not.toHaveProperty('sueno'); expect(dia(d, 1)).not.toHaveProperty('peso'); expect(dia(d, 2)).toMatchObject({ pasos: 9000, sueno: 7.4 }); expect(dia(d, 3)).toMatchObject({ peso: 71.3 }); expect(dia(d, 4)).toBeUndefined(); expect(x(d).conexiones[0]!.vacias).toEqual(['entrenos'])
  })
  test('lo corregido a mano manda, aunque después cambie en el móvil', async () => {
    const p = new Movil().pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, false); await d.guardar('dia', `${A}:${hace(1)}`, A, { fecha: hace(1), comidas: {}, m: { pasos: 1 }, pasos: 4000 }); p.pon(1, { pasos: 7000 }); await m.sincroniza(true); expect(dia(d, 1)!.pasos).toBe(4000); expect(sal(d, 1)!.v.pasos).toBe(7000)
  })
  test('lo editado y lo borrado en origen se corrige; leer dos veces lo mismo no guarda nada', async () => {
    const p = new Movil().pon(1, { pasos: 6000, peso: 70 }).pon(2, { pasos: 8000, peso: 71 }), { d, m } = await abre(p); await m.conectar(['pasos', 'peso'], true, false); await m.sincroniza(true); expect(m.e.dias).toBe(0)
    p.pon(1, { pasos: 6500 }); await m.sincroniza(true); expect(m.e.dias).toBe(1); expect(sal(d, 1)!.v).toEqual({ pasos: 6500 }); p.dias.delete(hace(2)); p.pon(5, { peso: 72 }); await m.sincroniza(true); expect(sal(d, 2)).toBeUndefined()
  })
  test('iOS no dice si se ha quitado un permiso: lo recogido se conserva y se avisa', async () => {
    const p = new Movil().pon(1, { pasos: 6000, peso: 70 }), { d, m } = await abre(p); await m.conectar(['pasos', 'peso'], true, false); p.niega = ['peso']; await m.sincroniza(true); expect(sal(d, 1)!.v).toEqual({ pasos: 6000, peso: 70 }); expect(x(d).conexiones[0]!.vacias).toEqual(['peso']); p.niega = []; await m.sincroniza(true); expect(x(d).conexiones[0]!.vacias).toBeUndefined()
  })
  test('Android: con permiso para una parte se lee esa parte', async () => {
    const p = new Movil('android', 'Google Pixel').pon(1, { pasos: 6000, peso: 70 }); p.niega = ['peso']; const { d, m } = await abre(p); await m.conectar(['pasos', 'peso'], true, false); expect(sal(d, 1)!.v).toEqual({ pasos: 6000 }); expect(x(d).conexiones[0]!).toMatchObject({ de: 'android', aparato: 'Google Pixel', vacias: ['peso'] })
  })
  test('Android: sin ningún permiso no se conecta', async () => {
    const q = new Movil('android'); q.niega = ['pasos']; const o = await abre(q); expect(await o.m.conectar(['pasos'], true, false)).toBe(false); expect(o.m.e.fallo).toMatch(/permiso/); expect(x(o.d).conexiones).toEqual([])
  })
  test('si todos los permisos se quitan después, no se borra nada', async () => { const p = new Movil('android').pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, false); p.niega = ['pasos']; await m.sincroniza(true); expect(sal(d, 1)!.v.pasos).toBe(6000); expect(x(d).conexiones[0]!.vacias).toEqual(['pasos']) })
  test('un fallo suelto se reintenta; si sigue, se apunta sin perder nada y se cura solo', async () => {
    const p = new Movil().pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, false); p.falla = 2; await m.sincroniza(true); expect(m.e.fallo).toBe(''); p.falla = 9; await m.sincroniza(true); expect(m.e.fallo).toMatch(/no ha respondido/); expect(x(d).conexiones[0]!.fallo).toMatch(/no ha respondido/); expect(sal(d, 1)!.v.pasos).toBe(6000); p.falla = 0; await m.sincroniza(true); expect(x(d).conexiones[0]!.fallo).toBeUndefined()
  })
  test('volver a la app no lee sin parar, y dos a la vez son una', async () => {
    const p = new Movil().pon(1, { pasos: 6000 }), { m } = await abre(p); await m.conectar(['pasos'], true, false); await m.sincroniza(); expect(p.lecturas).toHaveLength(1); await Promise.all([m.sincroniza(true), m.sincroniza(true)]); expect(p.lecturas).toHaveLength(2)
    const k = JSON.parse(tienda.get('sayago-salud')!); tienda.set('sayago-salud', JSON.stringify({ ...k, vista: Date.now() - 16 * 60e3 })); await m.sincroniza(); expect(p.lecturas.at(-1)).toMatchObject({ desde: hace(2), hasta: REF })
    tienda.set('sayago-salud', JSON.stringify({ ...k, vista: 0, entera: Date.now() - 21 * 36e5 })); await m.sincroniza(); expect(p.lecturas.at(-1)).toMatchObject({ desde: hace(27) })
  })
  test('sin conexión se guarda en el móvil igual', async () => { const p = new Movil().pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, false); vi.stubGlobal('navigator', { onLine: false }); p.pon(1, { pasos: 6100 }); await m.sincroniza(true); expect(dia(d, 1)!.pasos).toBe(6100) })
  test('cambio de móvil: el anterior deja de leer y lo que mandó no se pierde', async () => {
    const viejo = new Movil('apple', 'iPhone').pon(1, { pasos: 6000, peso: 70 }).pon(5, { pasos: 9000 }), a = await abre(viejo); await a.m.conectar(['pasos', 'peso'], true, true); expect(viejo.enFondo).not.toBeNull(); const suyo = tienda.get('sayago-salud')!; tienda.clear()
    const otro = new Movil('android', 'Google Pixel').pon(1, { pasos: 6200 }), b = await abre(otro, a.d); expect(b.m.e.fase).toBe('otro'); await b.m.conectar(['pasos', 'peso'], true, false); for (const c of x(a.d).conexiones.slice(0, -1)) { const { id, ...r } = c; await a.d.guardar('conexion', id, A, { ...r, estado: 'sustituida' }) /* en la app real lo hace el servidor */ }
    expect(sal(a.d, 1)).toMatchObject({ v: { pasos: 6200, peso: 70 }, de: 'android' }); expect(sal(a.d, 5)!.v.pasos).toBe(9000); tienda.set('sayago-salud', suyo); await a.m.mira(); expect(a.m.e.fase).toBe('otro'); expect(viejo.enFondo).toBeNull(); const l = viejo.lecturas.length; await a.m.sincroniza(true); expect(viejo.lecturas).toHaveLength(l)
  })
  test('desconectar deja lo recogido; borrar lo quita todo, también del diario', async () => {
    const p = new Movil().pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, true); expect(x(d).conexiones[0]!.fondo).toBe(true); await m.desconectar(false); expect(m.e.fase).toBe('libre'); expect(p.enFondo).toBeNull(); expect(dia(d, 1)!.pasos).toBe(6000); const l = p.lecturas.length; await m.sincroniza(true); expect(p.lecturas).toHaveLength(l)
    await m.conectar(['pasos'], true, false); await m.desconectar(true); expect(x(d).salud).toEqual([]); expect(dia(d, 1)).toBeUndefined(); expect(d.permisoSalud(A)).toBeNull()
  })
  test('añadir un dato lo pide y lo trae; quitarlo deja de leerlo', async () => { const p = new Movil().pon(1, { pasos: 6000, peso: 70 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, false); expect(sal(d, 1)!.v).toEqual({ pasos: 6000 }); await m.cambia(['pasos', 'peso'], false); expect(p.pedidos).toHaveLength(2); expect(sal(d, 1)!.v).toEqual({ pasos: 6000, peso: 70 }); expect(d.permisoSalud(A)!.compartir).toBe(false); await m.cambia(['peso'], true); await m.sincroniza(true); expect(p.lecturas.at(-1)!.metricas).toEqual(['peso']) })
  test('al cerrar sesión se para lo de fondo, y al volver a entrar se retoma', async () => { const p = new Movil().pon(1, { pasos: 6000 }), { d, m } = await abre(p); await m.conectar(['pasos'], true, true); await duerme(); expect(p.enFondo).toBeNull(); m.para(); const b = await abre(p, d); expect(b.m.e.fase).toBe('lista'); expect(p.enFondo).not.toBeNull() })
  test('el mismo entreno en el reloj y en otra app entra una vez', async () => { const t = Date.now() - 864e5, p = new Movil().pon(1, {}, { entrenos: [{ tipo: 'correr', ini: t, fin: t + 36e5, min: 60, app: 'Otra' }, { tipo: 'correr', ini: t + 6e4, fin: t + 36e5, min: 59, km: 10, fc: 150, kcal: 600, app: 'Reloj' }] }), { d, m } = await abre(p); await m.conectar(['entrenos'], true, false); expect(sal(d, 1)!.entrenos).toHaveLength(1); expect(dia(d, 1)).toMatchObject({ cardio: 600, de: { cardio: 'apple' } }) })
})
