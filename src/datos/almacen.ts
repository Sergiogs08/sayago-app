import { useSyncExternalStore } from 'react'
import { ALIMENTOS, EJERCICIOS } from '../dominio/biblioteca.ts'
import { expediente, type Alimentos, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import { aplicar, puedeVer, Rechazo, type Lector } from '../dominio/operaciones.ts'
import type { Alimento, Clase, Contenidos, Ejercicio, Operacion, Plan, Registro, Usuario } from '../dominio/tipos.ts'

export type Modo = 'demo' | 'servidor'
export interface Sesion { modo: Modo; usuario: Usuario; consentimiento: boolean; versionConsentimiento: string }
export type Conexion = 'local' | 'al-dia' | 'enviando' | 'sin-conexion' | 'error'

const abrirBase = (nombre: string) => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open(nombre, 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('registros', { keyPath: 'id' }); r.result.createObjectStore('cola', { keyPath: 'n', autoIncrement: true }); r.result.createObjectStore('meta') }
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
const pedir = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const hecho = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error) })
export const nuevoId = () => crypto.randomUUID()

type EnCola = Operacion & { n: number }

/**
 * Datos del dispositivo. Cada escritura entra en memoria y en IndexedDB (junto con su operación pendiente)
 * en una sola transacción, y después se envía. Sin conexión todo sigue igual: la cola espera.
 */
export class Almacen {
  registros = new Map<string, Registro>()
  version = 0
  conexion: Conexion = 'local'
  pendientes = 0
  private cache = new Map<string, unknown>()
  private oyentes = new Set<() => void>()
  private turno: Promise<unknown> = Promise.resolve()
  private reloj = 0
  private enviando = false
  private cerrado = false
  avisar: (texto: string) => void = () => {}
  alCaducar: () => void = () => {}

  private constructor(readonly modo: Modo, readonly usuario: Usuario, private db: IDBDatabase, readonly nombre: string) {}

  static async abrir(modo: Modo, usuario: Usuario, semilla?: () => Registro[]) {
    const nombre = modo === 'demo' ? 'sayago-demo' : `sayago-${usuario.id}`
    const db = await abrirBase(nombre), a = new Almacen(modo, usuario, db, nombre)
    if (semilla && !(await pedir(db.transaction('meta').objectStore('meta').get('sembrado')))) {
      const t = db.transaction(['registros', 'meta'], 'readwrite')
      for (const r of semilla()) t.objectStore('registros').put(r)
      t.objectStore('meta').put(Date.now(), 'sembrado')
      await hecho(t)
    }
    for (const r of await pedir(db.transaction('registros').objectStore('registros').getAll()) as Registro[]) if (puedeVer(usuario, r)) a.registros.set(r.id, r)
    a.pendientes = await pedir(db.transaction('cola').objectStore('cola').count())
    void navigator.storage?.persist?.()
    if (modo === 'servidor') {
      a.conexion = navigator.onLine ? 'enviando' : 'sin-conexion'
      addEventListener('online', a.despertar); addEventListener('offline', a.dormir)
      document.addEventListener('visibilitychange', a.despertar)
      a.reloj = window.setInterval(a.despertar, 60_000)
      void a.sincronizar()
    }
    return a
  }
  private despertar = () => { if (document.visibilityState === 'visible') void this.sincronizar() }
  private dormir = () => { this.conexion = 'sin-conexion'; this.emitir() }
  cerrar() { this.cerrado = true; clearInterval(this.reloj); removeEventListener('online', this.despertar); removeEventListener('offline', this.dormir); document.removeEventListener('visibilitychange', this.despertar); this.db.close() }
  /** Borra lo guardado en este dispositivo */
  async vaciar() { this.cerrar(); await pedir(indexedDB.deleteDatabase(this.nombre)) }

  suscribir = (f: () => void) => { this.oyentes.add(f); return () => { this.oyentes.delete(f) } }
  private emitir() { this.version++; this.cache.clear(); this.oyentes.forEach((f) => f()) }

  private lector: Lector = {
    get: async (id) => this.registros.get(id) ?? null,
    planes: async (at, tipo) => [...this.registros.values()].filter((r): r is Registro<'plan'> => r.clase === 'plan' && !r.borrado && r.atletaId === at && (r.datos as Plan).tipo === tipo),
  }

  /** Aplica una operación en el dispositivo. Devuelve false (y avisa) si las reglas no la permiten. */
  ejecutar(op: Operacion): Promise<boolean> {
    const p = this.turno.then(async () => {
      try {
        const rs = await aplicar(op, this.usuario, this.lector)
        const t = this.db.transaction(['registros', 'cola'], 'readwrite')
        for (const r of rs) { this.registros.set(r.id, r); t.objectStore('registros').put(r) }
        if (this.modo === 'servidor') { t.objectStore('cola').add(op); this.pendientes++ }
        this.emitir()
        await hecho(t)
        if (this.modo === 'servidor') void this.sincronizar()
        return true
      } catch (e) {
        this.avisar(e instanceof Rechazo ? e.message : 'No se ha podido guardar en este dispositivo. Comprueba el espacio libre.')
        return false
      }
    })
    this.turno = p
    return p
  }
  guardar = <K extends Clase>(clase: K, id: string, atletaId: string | null, datos: Contenidos[K]) => this.ejecutar({ opId: nuevoId(), tipo: 'guardar', clase, id, atletaId, datos, at: Date.now() })
  borrar = (clase: Clase, id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'borrar', clase, id, at: Date.now() })
  aprobar = (id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'aprobar', id, at: Date.now() })
  descartar = (id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'descartar', id, at: Date.now() })

  async sincronizar() {
    if (this.enviando || this.cerrado || this.modo !== 'servidor') return
    if (!navigator.onLine) return this.dormir()
    this.enviando = true
    try {
      for (let mas = true; mas && !this.cerrado;) {
        const desde = ((await pedir(this.db.transaction('meta').objectStore('meta').get('seq'))) as number) ?? 0
        const cola = (await pedir(this.db.transaction('cola').objectStore('cola').getAll(null, 100))) as EnCola[]
        const res = await fetch('/api/sincronizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ desde, operaciones: cola.map(({ n: _n, ...o }) => o) }) })
        if (res.status === 401 || res.status === 403) { this.conexion = 'error'; this.emitir(); this.alCaducar(); return }
        if (!res.ok) throw new Error(String(res.status))
        const d = (await res.json()) as { seq: number; mas: boolean; cambios: Registro[]; retirados: string[]; rechazadas: { opId: string; motivo: string }[] }
        await (this.turno = this.turno.then(async () => {
          const t = this.db.transaction(['registros', 'cola', 'meta'], 'readwrite')
          const cs = t.objectStore('cola'), rs = t.objectStore('registros')
          for (const o of cola) cs.delete(o.n)
          for (const r of d.cambios) { this.registros.set(r.id, r); rs.put(r) }
          for (const id of d.retirados) { this.registros.delete(id); rs.delete(id) }
          t.objectStore('meta').put(d.seq, 'seq')
          const resto = (await pedir(cs.getAll())) as EnCola[]
          await hecho(t)
          // Lo escrito mientras se enviaba se vuelve a aplicar encima de lo recibido
          for (const { n: _n, ...o } of resto) {
            const rr = await aplicar(o, this.usuario, this.lector).catch(() => [])
            const t2 = this.db.transaction('registros', 'readwrite')
            for (const r of rr) { this.registros.set(r.id, r); t2.objectStore('registros').put(r) }
            await hecho(t2)
          }
          this.pendientes = resto.length
        }))
        d.rechazadas.forEach((x) => this.avisar(x.motivo))
        mas = d.mas || this.pendientes > 0
        this.conexion = mas ? 'enviando' : 'al-dia'
        this.emitir()
      }
    } catch { this.conexion = navigator.onLine ? 'error' : 'sin-conexion'; this.emitir() } finally { this.enviando = false }
  }

  // ——— Lecturas (se calculan una vez por cambio) ———
  private memo<T>(k: string, f: () => T): T { if (!this.cache.has(k)) this.cache.set(k, f()); return this.cache.get(k) as T }
  private deClase = <K extends Clase>(c: K) => [...this.registros.values()].filter((r) => r.clase === c && !r.borrado).map((r) => r.datos as Contenidos[K])
  get ejercicios(): Ejercicios { return this.memo('ej', () => new Map([...EJERCICIOS, ...(this.deClase('ejercicio') as Ejercicio[])].map((e) => [e.id, e]))) }
  get alimentos(): Alimentos { return this.memo('al', () => new Map([...ALIMENTOS, ...(this.deClase('alimento') as Alimento[])].map((e) => [e.id, e]))) }
  expediente(id: string): Expediente | null {
    return this.memo('x:' + id, () => expediente(id, this.memo('por', () => { const m = new Map<string, Registro[]>(); for (const r of this.registros.values()) if (r.atletaId) (m.get(r.atletaId) ?? m.set(r.atletaId, []).get(r.atletaId)!).push(r); return m }).get(id) ?? []))
  }
  get atletas(): Expediente[] { return this.memo('at', () => [...this.registros.values()].filter((r) => r.clase === 'atleta' && !r.borrado).map((r) => this.expediente(r.id)!).filter((x) => x?.ficha.activo)) }
}

let actual: Almacen | null = null
export const fijarAlmacen = (a: Almacen | null) => { actual = a }
/** Almacén activo; el componente se repinta con cada cambio */
export function useDatos(): Almacen {
  const a = actual!
  useSyncExternalStore(a.suscribir, () => a.version)
  return a
}
