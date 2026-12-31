import { useSyncExternalStore } from 'react'
import { ALIMENTOS_MAS } from '../dominio/alimentos-mas.ts'
import { ALIMENTOS, EJERCICIOS, ESPECIFICOS } from '../dominio/biblioteca.ts'
import { expediente, type Alimentos, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import { aplicar, puedeVer, Rechazo, type Lector } from '../dominio/operaciones.ts'
import { validar } from '../dominio/validar.ts'
import { DESDE, VERSION_SALUD, huellaSalud } from '../dominio/consentimiento.ts'
import { bajar, esCorte, guardarDelChat, llamar, quitarEnvios, servidor, subirEnvio, subirPorPartes, urlEnvio } from './servidor.ts'
import { pendientes, separar, type Aparte, type Pendiente } from '../dominio/pendientes.ts'
import { hoy, iso } from '../dominio/fechas.ts'
import type { Adjunto, Alimento, Clase, Contenidos, Ejercicio, EnLote, Flujo, Lote, Mensaje, Operacion, PermisoSalud, Plan, Plantilla, Registro, Regla, Usuario, VideoPropio } from '../dominio/tipos.ts'

export type Modo = 'demo' | 'servidor'
/** Clientes del preparador (o uno mismo) según el servidor, hayan dado ya su consentimiento o no */
export interface Cliente { id: string; nombre: string; consiente: boolean; /** versión del permiso que ha aceptado */ permiso?: number; /** lo que ha aceptado compartir de su móvil. A su preparador solo le llega si lo comparte con él. */ salud?: PermisoSalud | null }
export type Conexion = 'local' | 'al-dia' | 'enviando' | 'sin-conexion' | 'error'

const abrirBase = (nombre: string) => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open(nombre, 3)
  r.onupgradeneeded = () => {
    const d = r.result, crear = (n: string, o?: IDBObjectStoreParameters) => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, o) }
    crear('registros', { keyPath: 'id' }); crear('cola', { keyPath: 'n', autoIncrement: true }); crear('meta'); crear('mensajes', { keyPath: 'id' }); crear('adjuntos')
  }
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
const pedir = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const hecho = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error) })
export const nuevoId = () => crypto.randomUUID()
/** El contenido sin lo que cambia en cada intento: identificadores e instantes */
export const huella = (d: unknown) => JSON.stringify(d).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '#').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, '@').replace(/\b\d{13}\b/g, '@')

type EnCola = Operacion & { n: number; /** de una decisión, para devolverla si el servidor no la acepta: su borrador y lo que se dio por leído. No se envía. */ local?: { borrador?: [string, string] | undefined; leidos: string[] } }
type FilaMensaje = { id: string; atleta_id: string; autor_id: string; texto: string; creado: string; leido: string | null; adjunto?: Adjunto | null; editado?: string | null }
type Respuesta = { cambios: Registro[]; seq: number; mas: boolean; rechazadas: { opId: string; id: string; motivo: string; /** lo que hay de verdad en el servidor; sin definir si aún no sabe decirlo */ hay?: Registro | null | /** de una decisión, lo de cada cosa que llevaba */ { id: string; hay: Registro | null }[] }[]; atletas: Cliente[] }

/** El servidor ha entendido la petición y no la acepta: repetirla daría lo mismo. Un corte, una sesión caducada o una base saturada no son esto. */
const noAdmitido = (e: unknown) => /^(22|23|42501|P0001)/.test((e as { code?: string }).code ?? '')

/**
 * Datos del dispositivo. Cada escritura entra en memoria y en IndexedDB (junto con su operación pendiente)
 * en una sola transacción, y después se envía. Sin conexión todo sigue igual: la cola espera.
 */
export class Almacen {
  registros = new Map<string, Registro>()
  mensajes = new Map<string, Mensaje>()
  clientes: Cliente[] = []
  /** null: aún no se sabe */
  consiente: boolean | null = null
  version = 0
  conexion: Conexion = 'local'
  pendientes = 0
  /** Avance de las subidas en curso, de 0 a 1 */
  subidas = new Map<string, number>()
  private subiendo = false
  private limpio = false
  private cache = new Map<string, unknown>()
  /** Lo de cada atleta aparte ('' es lo común): un cambio en uno no obliga a rehacer la ficha de los demás */
  private de = new Map<string, Map<string, Registro>>()
  private fichas = new Map<string, { dia: string; x: Expediente | null }>()
  private oyentes = new Set<() => void>()
  private turno: Promise<unknown> = Promise.resolve()
  private reloj = 0
  private enviando = false
  private repetir = false
  private seq = 0
  private canal: (() => void) | null = null
  private cerrado = false
  private muestras: Record<string, string> = {}
  avisar: (texto: string) => void = () => {}
  alCaducar: () => void = () => {}

  private constructor(readonly modo: Modo, readonly usuario: Usuario, private db: IDBDatabase, readonly nombre: string) {}

  static async abrir(modo: Modo, usuario: Usuario, semilla?: () => { registros: Registro[]; mensajes: Mensaje[] }, /** vídeos de muestra de la demostración: ruta → dirección */ muestras: Record<string, string> = {}, /** la práctica: base propia que empieza de cero cada vez */ aparte?: string, /** otro nombre para la base de la demostración */ base?: string) {
    const nombre = aparte ?? (modo === 'demo' ? base ?? 'sayago-demo-3' : `sayago-${usuario.id}`)
    const db = await abrirBase(nombre), a = new Almacen(modo, usuario, db, nombre); a.muestras = muestras
    if (aparte) { const t = db.transaction([...db.objectStoreNames], 'readwrite'), fin = hecho(t); for (const n of db.objectStoreNames) t.objectStore(n).clear(); await fin }
    if (semilla && !(await pedir(db.transaction('meta').objectStore('meta').get('sembrado')))) {
      const t = db.transaction(['registros', 'meta', 'mensajes'], 'readwrite'), s = semilla()
      for (const r of s.registros) t.objectStore('registros').put(r)
      for (const m of s.mensajes) t.objectStore('mensajes').put(m)
      t.objectStore('meta').put(Date.now(), 'sembrado')
      await hecho(t)
    }
    for (const r of await pedir(db.transaction('registros').objectStore('registros').getAll()) as Registro[]) if (puedeVer(usuario, r)) a.poner(r)
    for (const m of await pedir(db.transaction('mensajes').objectStore('mensajes').getAll()) as Mensaje[]) if (usuario.rol === 'preparador' || m.atletaId === usuario.atletaId) a.mensajes.set(m.id, m)
    const meta = <T,>(k: string) => pedir(db.transaction('meta').objectStore('meta').get(k)) as Promise<T | undefined>
    // Sin la marca de haber empezado desde el principio, `seq` no vale: otra pestaña pudo escribirlo en una base recién vaciada
    a.seq = (await meta<boolean>('entera')) ? (await meta<number>('seq')) ?? 0 : 0; a.clientes = (await meta<Cliente[]>('clientes')) ?? []
    a.consiente = modo === 'demo' || usuario.rol === 'preparador' ? true : a.clientes[0]?.consiente ?? null
    a.pendientes = await pedir(db.transaction('cola').objectStore('cola').count())
    if (!aparte) void navigator.storage?.persist?.()
    if (modo === 'servidor') {
      a.conexion = navigator.onLine ? 'enviando' : 'sin-conexion'
      addEventListener('online', a.despertar); addEventListener('offline', a.dormir)
      document.addEventListener('visibilitychange', a.despertar)
      a.reloj = window.setInterval(a.despertar, 60_000)
      void a.escuchar(); void a.sincronizar()
    }
    return a
  }
  private despertar = () => { if (document.visibilityState === 'visible') void this.sincronizar() }
  private poner(r: Registro) {
    const k = r.atletaId ?? ''; this.registros.set(r.id, r)
    let m = this.de.get(k); if (!m) this.de.set(k, m = new Map()); m.set(r.id, r); this.tocar(k)
  }
  private olvidar(id: string) { const r = this.registros.get(id); if (!r) return; const k = r.atletaId ?? ''; this.registros.delete(id); this.de.get(k)?.delete(id); this.tocar(k) }
  private tocar(k: string) { this.fichas.delete(k); if (!k) this.comun.clear() }
  private comun = new Map<string, unknown>()
  /** Tiempo real: el servidor avisa de que hay cambios y entrega los mensajes al momento */
  private async escuchar() {
    const c = await servidor(), yo = this.usuario.id
    if (this.cerrado) return
    const { data } = await c.auth.getSession(); if (data.session) await c.realtime.setAuth(data.session.access_token)
    const mensaje = (e: { new: unknown }) => { const m = e.new as FilaMensaje; if (m?.id) void this.recibir([m]) }
    const k = c.channel('sayago-' + yo)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pulsos', filter: `perfil_id=eq.${yo}` }, () => void this.sincronizar())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, mensaje)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mensajes' }, mensaje)
      // «SUBSCRIBED» llega antes de que la base empiece a retransmitir. Lo escrito en ese hueco no se anuncia: se pide al recibir la confirmación de verdad.
      .on('system', {}, (e: { extension?: string; status?: string }) => { if (e.extension === 'postgres_changes' && e.status === 'ok') void this.sincronizar() })
      .subscribe((e) => { if (e === 'SUBSCRIBED') void this.sincronizar() })
    this.canal = () => { void c.removeChannel(k) }
    if (this.cerrado) this.canal()
  }
  private dormir = () => { this.conexion = 'sin-conexion'; this.emitir() }
  cerrar() { if (this.cerrado) return; this.cerrado = true; this.canal?.(); clearInterval(this.reloj); removeEventListener('online', this.despertar); removeEventListener('offline', this.dormir); document.removeEventListener('visibilitychange', this.despertar); this.db.close() }
  /** Borra lo guardado en este dispositivo. Se vacía, no se elimina la base: eliminarla espera a que se cierren las demás pestañas, y una dormida en el móvil no se cierra nunca. */
  async vaciar() {
    if (this.cerrado) return
    const t = this.db.transaction([...this.db.objectStoreNames], 'readwrite'), fin = hecho(t); for (const n of this.db.objectStoreNames) t.objectStore(n).clear()
    this.cerrar(); await fin
  }

  async maquina(ej:string, valor?:{lugar:string;asiento:string;agarre:string;nota:string;foto?:Blob}|null){
    const key='maquina:'+this.usuario.id+':'+ej
    const t=this.db.transaction('meta',valor===undefined?'readonly':'readwrite'), store=t.objectStore('meta')
    if(valor===undefined)return pedir<{lugar:string;asiento:string;agarre:string;nota:string;foto?:Blob}|undefined>(store.get(key))
    const fin=hecho(t)
    if(valor===null)store.delete(key)
    else store.put(valor,key)
    await fin
  }
  /** Lo que se deja a medio escribir (una revisión, un mensaje, el final de un entreno). Vive con los datos de la cuenta: se va al cerrar sesión. */
  async borradorRevision(semana:string, contenido?:string|null):Promise<string|undefined>{
    const clave='revision:'+this.usuario.id+':'+semana
    const t=this.db.transaction('meta',contenido===undefined?'readonly':'readwrite'), store=t.objectStore('meta')
    if(contenido===undefined)return pedir(store.get(clave))
    const fin=hecho(t)
    if(contenido===null)store.delete(clave)
    else store.put(contenido,clave)
    await fin
  }
  suscribir = (f: () => void) => { this.oyentes.add(f); return () => { this.oyentes.delete(f) } }
  private emitir() { this.version++; this.cache.clear(); this.oyentes.forEach((f) => f()) }

  private lector: Lector = {
    get: async (id) => this.registros.get(id) ?? null,
    planes: async (at, tipo) => [...this.de.get(at)?.values() ?? []].filter((r): r is Registro<'plan'> => r.clase === 'plan' && !r.borrado && (r.datos as Plan).tipo === tipo),
  }

  /** Aplica una operación en el dispositivo. Devuelve false (y avisa) si las reglas no la permiten. */
  ejecutar(op: Operacion): Promise<boolean> {
    const p = this.turno.then(async () => {
      try {
        const rs = await aplicar(op, this.usuario, this.lector)
        const t = this.db.transaction(['registros', 'cola'], 'readwrite')
        const antes = rs.map((r) => [r.id, this.registros.get(r.id)] as const)
        for (const r of rs) { this.poner(r); t.objectStore('registros').put(r) }
        if (this.modo === 'servidor') t.objectStore('cola').add(op)
        // Se enseña cuando ya está escrito: lo que se ve en pantalla no se pierde aunque la app se cierre en ese instante
        const fin = hecho(t); t.commit?.()
        try { await fin } catch (e) { for (const [id, r] of antes) if (r) this.poner(r); else this.olvidar(id); throw e }
        if (this.modo === 'servidor') this.pendientes++
        this.emitir()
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
  /** Una decisión entera en una sola escritura: planes, respuesta, nota, mensaje y leídos. Si algo no vale, no entra nada; y si el servidor no la acepta, vuelve todo a como estaba, con lo escrito a salvo. */
  decidir(atletaId: string, ops: EnLote[], si: Lote['si'], borrador?: [clave: string, valor: string]): Promise<boolean> {
    const id = nuevoId(), at = Date.now(), op: Lote = { opId: id, tipo: 'lote', id, atletaId, at, ops: ops.map((q) => 'opId' in q ? { ...q, at } : q), si, visto: this.seq }, p = this.turno.then(async () => {
      try {
        const rs = await aplicar(op, this.usuario, this.lector), hasta = ops.find((q) => q.tipo === 'leidos'), manda = this.modo === 'servidor', leidos = hasta ? [...this.mensajes.values()].filter((m) => m.atletaId === atletaId && m.autorId !== this.usuario.id && !m.leido && m.creado <= (hasta as { hasta: string }).hasta) : []
        const nuevos: Mensaje[] = [...leidos.map((m) => ({ ...m, leido: new Date(at).toISOString() })), ...ops.flatMap((q): Mensaje[] => q.tipo === 'mensaje' ? [{ id: q.id, atletaId, autorId: this.usuario.id, texto: q.texto.trim(), creado: new Date(at).toISOString(), leido: null, ...(manda && { pendiente: true, lote: id }) }] : [])]
        const t = this.db.transaction(['registros', 'cola', 'mensajes'], 'readwrite'), antes = rs.map((r) => [r.id, this.registros.get(r.id)] as const), charla = nuevos.map((m) => [m.id, this.mensajes.get(m.id)] as const)
        for (const r of rs) { this.poner(r); t.objectStore('registros').put(r) } for (const m of nuevos) { this.mensajes.set(m.id, m); t.objectStore('mensajes').put(m) }
        if (manda) t.objectStore('cola').add({ ...op, local: { borrador, leidos: leidos.map((m) => m.id) } })
        const fin = hecho(t); t.commit?.()
        try { await fin } catch (e) { for (const [k, r] of antes) if (r) this.poner(r); else this.olvidar(k); for (const [k, m] of charla) if (m) this.mensajes.set(k, m); else this.mensajes.delete(k); throw e }
        if (manda) this.pendientes++; this.emitir(); if (manda) void this.sincronizar(); return true
      } catch (e) { this.avisar(e instanceof Rechazo ? e.message : 'No se ha podido guardar en este dispositivo. Comprueba el espacio libre.'); return false }
    })
    this.turno = p; return p
  }
  private recien = new Map<string, { id: string; en: number }>()
  /** Un doble toque crea dos veces lo mismo con otro número: igual clase, persona y contenido en menos de un segundo. La segunda no entra. */
  private repetida(clase: Clase, id: string, atletaId: string | null, datos: unknown) {
    if (this.registros.has(id) || clase === 'sesion') return false // cambiar algo que ya existe no duplica nada, y un entreno que se cierra vacío se puede volver a abrir al momento (`empezar` ya evita abrir dos)
    const t = Date.now(), k = `${clase}|${atletaId}|${huella(datos)}`, a = this.recien.get(k)
    for (const [q, v] of this.recien) if (t - v.en > 1000) this.recien.delete(q)
    if (a && a.id !== id && t - a.en < 800) return true
    this.recien.set(k, { id, en: t }); return false
  }
  guardar = <K extends Clase>(clase: K, id: string, atletaId: string | null, datos: Contenidos[K]) => this.repetida(clase, id, atletaId, datos) ? Promise.resolve(false) : this.ejecutar({ opId: nuevoId(), tipo: 'guardar', clase, id, atletaId, datos, at: Date.now() }).then((ok) => { if (!ok) this.recien.clear() /* no se guardó: se puede volver a intentar al momento */; return ok })
  private duenyo = (id: string) => this.registros.get(id)?.atletaId ?? null
  borrar = (clase: Clase, id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'borrar', clase, id, atletaId: this.duenyo(id), at: Date.now() })
  aprobar = (id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'aprobar', id, atletaId: this.duenyo(id), at: Date.now() })
  private rechazos = 0
  /** Si lo que se acaba de guardar ha llegado al servidor: sí, no (sigue en la cola y saldrá solo) o null si lo ha rechazado, que ya se avisa aparte.
      Sirve para no decir «enviado» de algo que todavía está solo en este dispositivo. */
  llegado(ms = 5000): Promise<boolean | null> {
    const n = this.rechazos, mira = (cae: boolean) => this.rechazos !== n ? null : this.modo !== 'servidor' || !this.pendientes ? true : cae && (this.conexion === 'sin-conexion' || this.conexion === 'error') ? false : undefined
    const ya = mira(false); if (ya !== undefined) return Promise.resolve(ya)
    if (!navigator.onLine) return Promise.resolve(false)
    return new Promise((k) => { const fin = (v: boolean | null) => { clearTimeout(h); quita(); k(v) }, h = setTimeout(() => fin(false), ms), quita = this.suscribir(() => { const v = mira(true); if (v !== undefined) fin(v) }) })
  }
  descartar = (id: string) => this.ejecutar({ opId: nuevoId(), tipo: 'descartar', id, atletaId: this.duenyo(id), at: Date.now() })

  // ——— Chat ———
  private async ponerMensajes(ms: Mensaje[]) {
    if (!ms.length || this.cerrado) return
    const t = this.db.transaction('mensajes', 'readwrite')
    for (const m of ms) { this.mensajes.set(m.id, m); t.objectStore('mensajes').put(m) }
    this.emitir()
    await hecho(t)
  }
  /** Los avisos en tiempo real omiten los campos grandes que no han cambiado (texto largo, adjunto): se conserva lo que ya había */
  private recibir = (fs: FilaMensaje[]) => this.ponerMensajes(fs.filter((f) => f.texto !== undefined || this.mensajes.has(f.id)).map((f) => { const l = this.mensajes.get(f.id); return { id: f.id, atletaId: f.atleta_id, autorId: f.autor_id, texto: f.texto ?? l?.texto ?? '', creado: f.creado, leido: f.leido ?? l?.leido ?? null, ...(f.editado && { editado: f.editado }), ...((f.adjunto ?? l?.adjunto) && { adjunto: f.adjunto ?? l?.adjunto }), ...(l?.leidoPendiente && !f.leido && { leidoPendiente: true }) } }))
  async enviarMensaje(atletaId: string, texto: string) {
    await this.ponerMensajes([{ id: nuevoId(), atletaId, autorId: this.usuario.id, texto: texto.trim(), creado: new Date().toISOString(), leido: null, ...(this.modo === 'servidor' && { pendiente: true }) }])
    void this.sincronizar()
  }
  /** El archivo se guarda en el dispositivo con el mensaje y sale cuando haya conexión */
  async enviarAdjunto(atletaId: string, texto: string, b: Blob, a: Omit<Adjunto, 'ruta'>) {
    const id = nuevoId(), ext = { 'video/quicktime': 'mov', 'video/webm': 'webm', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'audio/mp4': 'm4a', 'audio/webm': 'weba' }[b.type.split(';')[0]!] ?? 'mp4'
    const m: Mensaje = { id, atletaId, autorId: this.usuario.id, texto: texto.trim(), creado: new Date().toISOString(), leido: null, adjunto: { ...a, ruta: `${atletaId}/${id}.${ext}` }, ...(this.modo === 'servidor' && { pendiente: true }) }
    try { const t = this.db.transaction('adjuntos', 'readwrite'); t.objectStore('adjuntos').put(b, id); await hecho(t) } catch { this.avisar('No hay espacio en el móvil para guardar el archivo.'); return false }
    await this.ponerMensajes([m]); void this.subirAdjuntos(); return true
  }
  private archivo = (id: string) => pedir(this.db.transaction('adjuntos').objectStore('adjuntos').get(id)) as Promise<Blob | undefined>
  private async soltar(id: string) { const t = this.db.transaction('adjuntos', 'readwrite'); t.objectStore('adjuntos').delete(id); await hecho(t) }
  private async subirAdjuntos() {
    if (this.subiendo || this.modo !== 'servidor' || !this.consiente || !navigator.onLine) return
    this.subiendo = true
    try {
      for (;;) {
        const m = [...this.mensajes.values()].filter((q) => q.pendiente && q.adjunto && !q.fallo).sort((a, b) => a.creado.localeCompare(b.creado))[0]
        if (!m || this.cerrado) return
        try {
          const b = await this.archivo(m.id); if (!b) throw new Error('El archivo ya no está en este dispositivo.')
          let visto = 0; this.subidas.set(m.id, 0); this.emitir()
          await subirEnvio(m.adjunto!.ruta, b, (k) => { if (k - visto > 0.03 || k === 1) { visto = k; this.subidas.set(m.id, k); this.emitir() } })
          await llamar('enviar_mensaje', { id: m.id, atleta: m.atletaId, texto: m.texto, adjunto: m.adjunto })
          const { pendiente: _p, ...q } = this.mensajes.get(m.id)!; await this.ponerMensajes([q]); await this.soltar(m.id)
        } catch (e) {
          const t = (e as { message?: string }).message ?? ''
          if (!navigator.onLine || esCorte(e) || /jwt/i.test(t)) return // se reintenta en la próxima sincronización
          await this.ponerMensajes([{ ...m, fallo: t || 'No se ha podido enviar.' }])
        } finally { this.subidas.delete(m.id); this.emitir() }
      }
    } finally { this.subiendo = false }
  }
  async reintentar(id: string) { const { fallo: _f, ...m } = this.mensajes.get(id)!; await this.ponerMensajes([m]); void (m.adjunto ? this.subirAdjuntos() : this.sincronizar()) }
  /** Quita un mensaje que aún no ha salido de este dispositivo */
  async quitarSinEnviar(id: string) { const t = this.db.transaction(['mensajes', 'adjuntos'], 'readwrite'); this.mensajes.delete(id); t.objectStore('mensajes').delete(id); t.objectStore('adjuntos').delete(id); this.emitir(); await hecho(t) }
  /** Dirección para verlo: la copia del dispositivo si está; si no, un enlace firmado que caduca */
  async verAdjunto(m: Mensaje) { const b = await this.archivo(m.id); return b ? URL.createObjectURL(b) : urlEnvio(m.adjunto!.ruta) }
  async borrarAdjunto(m: Mensaje) {
    if (this.modo === 'servidor') { await llamar('borrar_adjunto', { mensaje: m.id }); await quitarEnvios([m.adjunto!.ruta]) } else await this.soltar(m.id)
    const { mini: _m, ...a } = m.adjunto!; await this.ponerMensajes([{ ...this.mensajes.get(m.id)!, adjunto: { ...a, borrado: true } }])
  }
  /** El permiso ampliado cubre medidas, fotos de control y diario completo. Sin él, esa parte no se enseña ni se guarda. */
  ampliado = (atletaId: string) => this.permitido(atletaId, 'ampliado')
  /** El de los vídeos de técnica, que se guardan mientras dure la asesoría. Sin él, los vídeos siguen yendo por el chat y caducan. */
  tecnica = (atletaId: string) => this.permitido(atletaId, 'tecnica')
  /** Sincroniza hasta que se cumpla. Pedirlo una vez no basta: si ya había una en marcha, vuelve sin traer lo último. */
  async hasta(listo: () => boolean, ms = 12000) { for (const t = Date.now(); !listo();) { if (Date.now() - t > ms || this.cerrado) throw new Error('El servidor no ha contestado.'); await this.sincronizar(); if (!listo()) await new Promise((r) => setTimeout(r, 150)) } }
  // ——— Apple Salud y Health Connect ———
  permisoSalud = (atletaId: string): PermisoSalud | null => this.clientes.find((c) => c.id === atletaId)?.salud ?? null
  /** Se apunta en el servidor, con la versión y la huella de lo leído: sin conexión no se puede aceptar */
  async consentirSalud(metricas: string[], compartir: boolean) {
    const yo = this.usuario.id
    if (this.modo === 'demo') await this.ponerPermisoSalud(yo, { metricas, compartir, version: VERSION_SALUD, dado: new Date().toISOString() })
    else { await llamar('salud_consentir', { metricas, compartir, version: VERSION_SALUD, texto_sha256: await huellaSalud() }); await this.hasta(() => { const q = this.permisoSalud(yo); return !!q && q.compartir === compartir && [...q.metricas].sort().join() === [...metricas].sort().join() }) }
  }
  /** Deja de leerse; lo recogido sigue como estaba. Con `borrar` se retira el permiso y desaparece todo, aquí, en el servidor y en los dispositivos de su preparador. */
  async retirarSalud(borrar: boolean) {
    const x = this.expediente(this.usuario.id); if (this.modo === 'servidor') await llamar('salud_retirar', { borrar })
    else { /* los datos primero: mientras quede algo, la pantalla no dice que ya está */ if (borrar) for (const s of x?.salud ?? []) await this.borrar('salud', s.id); for (const c of x?.conexiones ?? []) if (borrar) await this.borrar('conexion', c.id); else if (c.estado === 'activa') { const { id, ...q } = c; await this.guardar('conexion', id, this.usuario.id, { ...q, estado: 'quitada' }) } if (borrar) await this.ponerPermisoSalud(this.usuario.id, null) }
    if (this.modo === 'servidor') await this.sincronizar()
  }
  private async ponerPermisoSalud(id: string, salud: PermisoSalud | null) { this.clientes = [...this.clientes.filter((c) => c.id !== id), { ...(this.clientes.find((c) => c.id === id) ?? { id, nombre: this.usuario.nombre, consiente: true }), salud }]; const t = this.db.transaction('meta', 'readwrite'); t.objectStore('meta').put(this.clientes, 'clientes'); await hecho(t); this.emitir() }
  private permitido = (atletaId: string, que: keyof typeof DESDE) => this.modo === 'demo' || (this.clientes.find((c) => c.id === atletaId)?.permiso ?? 0) >= DESDE[que]

  // ——— Fotos de control: se guardan aquí y suben cuando haya conexión ———
  private async anotar(clave: string, v?: Blob | string) { const t = this.db.transaction('adjuntos', 'readwrite'), s = t.objectStore('adjuntos'); if (v === undefined) s.delete(clave); else s.put(v, clave); await hecho(t) }
  async guardarFoto(atletaId: string, b: Blob) {
    const ruta = `${atletaId}/${nuevoId()}.jpg`
    try { await this.anotar('foto:' + ruta, b) } catch { this.avisar('No hay espacio en el móvil para guardar la foto.'); return null }
    void this.subirFotos(); return ruta
  }
  async verFoto(ruta: string) { const b = await this.archivo('foto:' + ruta); return b ? URL.createObjectURL(b) : urlEnvio(ruta, 'fotos') }
  async quitarFoto(ruta: string) { await this.anotar('foto:' + ruta); if (this.modo === 'servidor') { await this.anotar('quitar:' + ruta, ruta); void this.subirFotos() } }
  private subiendoFotos = false
  private async subirFotos() {
    if (this.subiendoFotos || this.modo !== 'servidor' || !this.consiente || !navigator.onLine) return
    this.subiendoFotos = true
    try {
      for (const k of (await pedir(this.db.transaction('adjuntos').objectStore('adjuntos').getAllKeys())) as string[]) {
        if (this.cerrado) return
        if (k.startsWith('quitar:')) { await quitarEnvios([k.slice(7)], 'fotos'); await this.anotar(k) }
        else if (k.startsWith('foto:')) { const b = await this.archivo(k); if (b) { await subirEnvio(k.slice(5), b, () => {}, 'fotos'); await this.anotar(k) } }
      }
    } catch { /* se reintenta en la próxima sincronización */ } finally { this.subiendoFotos = false }
  }
  // ——— Coaching Studio: vídeos de técnica, voces y explicaciones ———
  // 'borr:' voz de un borrador · 'sube:' espera a salir · 'tec:' copia para verlo sin conexión · 'fuera:' por borrar en el servidor. En `meta`: 'tus:' por dónde va cada subida, 'sale:' qué dato se anuncia al terminar.
  /** Guarda un archivo del estudio en el dispositivo y lo deja en cola. La carpeta es la del atleta, o la del preparador si es de su biblioteca. */
  async guardarArchivo(carpeta: string, b: Blob, /** de un borrador: no sale hasta que se envía */ borrador = false): Promise<string | null> {
    const ext = { 'video/quicktime': 'mov', 'video/webm': 'webm', 'audio/mp4': 'm4a', 'audio/webm': 'weba' }[b.type.split(';')[0]!] ?? 'mp4', ruta = `${carpeta}/${nuevoId()}.${ext}`
    try { await this.anotar((this.modo !== 'servidor' ? 'tec:' : borrador ? 'borr:' : 'sube:') + ruta, b); if (!borrador) void this.subirEstudio(); return ruta } catch { this.avisar('No hay espacio en este dispositivo para guardar el archivo.'); return null }
  }
  private leerMeta = <T,>(k: string) => pedir(this.db.transaction('meta').objectStore('meta').get(k)) as Promise<T | undefined>
  private async ponerMeta(k: string, v?: unknown) { const t = this.db.transaction('meta', 'readwrite'), s = t.objectStore('meta'); if (v === undefined) s.delete(k); else s.put(v, k); await hecho(t) }
  /** Guarda un dato con archivos. La otra persona no lo ve, ni recibe aviso, hasta que han llegado todos: `lista` dice cuándo. */
  async publicar<K extends 'toma' | 'correccion' | 'eco' | 'cine'>(clase: K, id: string, atletaId: string, datos: Contenidos[K], rutas: string[]) {
    for (const r of rutas) { const b = await this.archivo('borr:' + r); if (b) { const t = this.db.transaction('adjuntos', 'readwrite'), s = t.objectStore('adjuntos'); s.delete('borr:' + r); s.put(b, 'sube:' + r); await hecho(t) } }
    if (this.modo === 'servidor') { const aqui = new Set(await this.claves()); if (rutas.some((r) => r.startsWith(atletaId + '/') && !aqui.has('sube:' + r) && !aqui.has('tec:' + r))) { this.avisar('La voz de este borrador está en el dispositivo donde la grabaste. Envíalo desde allí o vuelve a grabarla.'); return false } }
    const { lista: _l, ...q } = datos as { lista?: string }, van = this.modo === 'servidor' ? (await this.claves()).filter((k) => k.startsWith('sube:') && rutas.includes(k.slice(5))) : []
    if (!van.length) return this.guardar(clase, id, atletaId, { ...q, lista: new Date().toISOString() } as Contenidos[K])
    await this.ponerMeta('sale:' + id, { clase, rutas }); const ok = await this.guardar(clase, id, atletaId, q as Contenidos[K]); if (!ok) await this.ponerMeta('sale:' + id); void this.subirEstudio(); return ok
  }
  private claves = async () => (await pedir(this.db.transaction('adjuntos').objectStore('adjuntos').getAllKeys())) as string[]
  /** Por qué no ha salido un archivo, si el servidor lo ha rechazado del todo */
  fallos = new Map<string, string>()
  private subiendoEstudio = false
  async subirEstudio() {
    if (this.subiendoEstudio || this.cerrado || this.modo !== 'servidor' || !this.consiente || !navigator.onLine) return
    this.subiendoEstudio = true
    try {
      for (const k of await this.claves()) {
        if (this.cerrado) return
        if (k.startsWith('fuera:')) { await quitarEnvios([k.slice(6)], 'tecnica'); await this.anotar(k) }
        else if (k.startsWith('sube:')) {
          const ruta = k.slice(5), b = this.fallos.has(ruta) ? undefined : await this.archivo(k); if (!b) continue
          let visto = 0; this.subidas.set(ruta, 0); this.emitir()
          try {
            await subirPorPartes(ruta, b, (q) => { if (q - visto > 0.02 || q === 1) { visto = q; this.subidas.set(ruta, q); this.emitir() } }, { url: await this.leerMeta<string>('tus:' + ruta), recordar: (url) => this.ponerMeta('tus:' + ruta, url) })
            // Lo que ha salido se queda como copia: al volver a verlo no gasta datos
            const t = this.db.transaction('adjuntos', 'readwrite'), s = t.objectStore('adjuntos'); s.delete(k); s.put(b, 'tec:' + ruta); await hecho(t); await this.usada(ruta, b.size)
          } catch (e) {
            const m = (e as Error).message ?? ''; if (!navigator.onLine || esCorte(e) || /jwt|network/i.test(m)) return // sigue en la próxima sincronización, desde donde iba
            this.fallos.set(ruta, m || 'No se ha podido enviar.')
          } finally { this.subidas.delete(ruta); this.emitir() }
        }
      }
      await this.anunciar()
    } catch { /* se reintenta en la próxima sincronización */ } finally { this.subiendoEstudio = false }
    if ((await this.claves().catch(() => [])).some((k) => k.startsWith('sube:') && !this.fallos.has(k.slice(5)))) void this.subirEstudio()
  }
  /** Lo que ya tiene todos sus archivos arriba pasa a verse al otro lado */
  private async anunciar() {
    const t = this.db.transaction(['meta', 'adjuntos']), ms = t.objectStore('meta'), esperan = (await pedir(ms.getAllKeys()) as string[]).filter((k) => typeof k === 'string' && k.startsWith('sale:')), quedan = new Set(await this.claves())
    for (const k of esperan) {
      const id = k.slice(5), m = await this.leerMeta<{ clase: 'toma' | 'correccion' | 'eco' | 'cine'; rutas: string[] }>(k), r = this.registros.get(id); if (!m) continue
      if (!r || r.borrado) { await this.ponerMeta(k); continue }
      if (m.rutas.some((q) => quedan.has('sube:' + q))) continue
      if (await this.guardar(m.clase, id, r.atletaId, { ...(r.datos as object), lista: new Date().toISOString() } as Contenidos[typeof m.clase])) await this.ponerMeta(k)
    }
  }
  async reintentarArchivo(ruta: string) { this.fallos.delete(ruta); this.emitir(); await this.subirEstudio() }
  /** Dónde se usa cada copia y cuándo se vio: al pasar del tope se van las que hace más que no se abren */
  private async usada(ruta: string, bytes: number) {
    const m = (await this.leerMeta<Record<string, [number, number]>>('copias')) ?? {}; m[ruta] = [Date.now(), bytes]
    const TOPE = (this.usuario.rol === 'preparador' ? 300 : 150) * 1024 * 1024; let suma = Object.values(m).reduce((a, [, q]) => a + q, 0)
    for (const [k, [, q]] of Object.entries(m).sort((a, b) => a[1][0] - b[1][0])) { if (suma <= TOPE || k === ruta) break; suma -= q; delete m[k]; await this.anotar('tec:' + k) }
    await this.ponerMeta('copias', m)
  }
  /** El archivo entero: de aquí si está; si no, se descarga una vez y se queda */
  async traerArchivo(ruta: string, avance: (k: number) => void = () => {}): Promise<Blob> {
    const b = (await this.archivo('borr:' + ruta)) ?? (await this.archivo('sube:' + ruta)) ?? (await this.archivo('tec:' + ruta)); if (b) { if (this.modo === 'servidor') void this.usada(ruta, b.size).catch(() => {}); return b }
    if (this.muestras[ruta]) return (await fetch(this.muestras[ruta]!)).blob()
    if (this.modo !== 'servidor') throw new Error('Este vídeo ya no está en la demostración.')
    const q = await bajar(ruta, avance); try { await this.anotar('tec:' + ruta, q); await this.usada(ruta, q.size) } catch { /* sin sitio para la copia: se ve igual */ } return q
  }
  /** Borra un archivo del estudio aquí y en el servidor, ahora o cuando haya conexión */
  async quitarArchivos(rutas: string[]) {
    for (const r of rutas) { if (await this.archivo('borr:' + r)) { await this.anotar('borr:' + r); continue } await this.anotar('sube:' + r); await this.anotar('tec:' + r); await this.ponerMeta('tus:' + r); this.fallos.delete(r); if (this.modo === 'servidor') await this.anotar('fuera:' + r, r) }
    void this.subirEstudio()
  }
  /** Un vídeo del chat pasa a ser una toma: se copia en el servidor sin gastar datos y ya no caduca */
  async tomaDelChat(m: Mensaje, ejercicioId: string): Promise<string | null> {
    const a = m.adjunto!, id = 'chat-' + m.id; if (this.registros.get(id) && !this.registros.get(id)!.borrado) return id
    const ruta = `${m.atletaId}/${nuevoId()}.${a.ruta.split('.').pop()}`
    if (this.modo === 'servidor') await guardarDelChat(a.ruta, ruta); else { const b = await this.archivo(m.id); if (!b) return null; await this.anotar('tec:' + ruta, b) }
    const s = a.detalle?.match(/([\d.,]+)(?:\s*kg(?: de ayuda)?)?\s*×\s*(\d+)/)
    const ok = await this.guardar('toma', id, m.atletaId, { ejercicioId, archivo: { ruta, ...(a.dur && { dur: a.dur }), ...(a.ancho && { ancho: a.ancho }), ...(a.alto && { alto: a.alto }) }, ...(a.mini && { mini: a.mini }), fecha: iso(new Date(m.creado)), creada: m.creado, lista: new Date().toISOString(), ...(s && { serie: { kg: +s[1]!.replace(/\./g, '').replace(',', '.'), reps: +s[2]! } }), ...(m.texto && { nota: m.texto.slice(0, 500) }), ...(a.itemId && { itemId: a.itemId }) })
    return ok ? id : null
  }
  /** Los archivos caducan a los 60 días: caben en el plan gratuito y no se guardan imágenes de nadie más de lo necesario */
  private async caducarAdjuntos() {
    if (this.limpio) return
    this.limpio = true
    const tope = new Date(Date.now() - 60 * 864e5).toISOString()
    for (const m of [...this.mensajes.values()].filter((q) => q.adjunto && !q.adjunto.borrado && !q.pendiente && q.creado < tope)) await this.borrarAdjunto(m).catch(() => {})
  }
  async marcarLeidos(atletaId: string) {
    const ms = [...this.mensajes.values()].filter((m) => m.atletaId === atletaId && m.autorId !== this.usuario.id && !m.leido)
    if (!ms.length) return
    await this.ponerMensajes(ms.map((m) => ({ ...m, leido: new Date().toISOString(), ...(this.modo === 'servidor' && { leidoPendiente: true }) })))
    void this.sincronizar()
  }
  private async sincronizarMensajes() {
    if (!this.consiente) return
    for (const m of [...this.mensajes.values()].filter((q) => q.pendiente && !q.adjunto && !q.fallo && !q.lote).sort((a, b) => a.creado.localeCompare(b.creado))) {
      // Uno que el servidor no admite se queda marcado, con su motivo: no puede frenar a los demás ni a la conversación
      try { await llamar('enviar_mensaje', { id: m.id, atleta: m.atletaId, texto: m.texto }) } catch (e) { if (!noAdmitido(e)) throw e; await this.ponerMensajes([{ ...m, fallo: 'No se ha podido enviar.' }]); continue }
      const { pendiente: _p, ...q } = this.mensajes.get(m.id)!; await this.ponerMensajes([q])
    }
    for (const a of new Set([...this.mensajes.values()].filter((q) => q.leidoPendiente).map((q) => q.atletaId))) {
      await llamar('marcar_leidos', { atleta: a })
      await this.ponerMensajes([...this.mensajes.values()].filter((q) => q.leidoPendiente && q.atletaId === a).map(({ leidoPendiente: _l, ...q }) => q))
    }
    const c = await servidor()
    // Marca de la última vez que se terminó, con margen: dos mensajes simultáneos pueden confirmarse en otro orden.
    // Solo avanza al acabar todas las páginas: deducirla de los ya recibidos se saltaba mensajes en una conversación larga abierta en un móvil nuevo.
    const antes = (await pedir(this.db.transaction('meta').objectStore('meta').get('mensajes'))) as string | undefined, d = antes ? new Date(Date.parse(antes) - 15_000).toISOString() : '1970-01-01T00:00:00Z'
    let ult = antes ?? d
    for (let van = 0; ; van += 500) {
      const { data, error } = await c.from('mensajes').select('*').or(`creado.gt.${d},leido.gt.${d},editado.gt.${d}`).order('creado').order('id').range(van, van + 499)
      if (error) throw error
      for (const m of data as FilaMensaje[]) for (const f of [m.creado, m.leido, m.editado]) if (f && Date.parse(f) > Date.parse(ult)) ult = f
      await this.recibir((data as FilaMensaje[]).filter((f) => { const l = this.mensajes.get(f.id); return !l || (f.leido && l.leido !== f.leido) || (f.editado && l.editado !== f.editado) }))
      if (data.length < 500 || this.cerrado) break
    }
    if (this.cerrado) return
    if (ult !== antes) { const t = this.db.transaction('meta', 'readwrite'); t.objectStore('meta').put(ult, 'mensajes'); await hecho(t) }
    void this.subirAdjuntos(); void this.subirFotos(); void this.subirEstudio(); void this.caducarAdjuntos()
  }

  async sincronizar() {
    if (this.cerrado || this.modo !== 'servidor') return
    if (this.enviando) { this.repetir = true; return }
    if (!navigator.onLine) return this.dormir()
    this.enviando = true
    try {
      const { data: { session }, error } = await (await servidor()).auth.getSession()
      if (error && esCorte(error)) throw error // no se ha podido renovar ahora: el acceso sigue siendo bueno
      if (!session) { this.conexion = 'error'; this.emitir(); this.alCaducar(); return }
      for (let mas = true; mas && !this.cerrado;) {
        const cola = (await pedir(this.db.transaction('cola').objectStore('cola').getAll(null, 100))) as EnCola[]
        const d = await llamar<Respuesta>('sincronizar', { desde: this.seq, operaciones: cola.map(({ n: _n, local: _l, ...o }) => o) })
        if (this.cerrado) return
        this.rechazos += d.rechazadas.length // antes de vaciar la cola: quien espera la confirmación tiene que verlo
        await (this.turno = this.turno.then(() => this.incorporar(d, cola)))
        d.rechazadas.forEach((x) => this.avisar(x.motivo))
        mas = d.mas || this.pendientes > 0 || d.rechazadas.length > 0
      }
      await this.sincronizarMensajes()
      this.conexion = 'al-dia'; this.emitir()
    } catch (e) {
      if (this.cerrado) return
      const q = e as { code?: string; message?: string }
      this.conexion = !navigator.onLine || esCorte(e) ? 'sin-conexion' : 'error'; this.emitir()
      if (q.code === '42501' || q.code === 'PGRST301' || q.code === 'PGRST303') this.alCaducar()
    } finally { this.enviando = false; if (this.repetir) { this.repetir = false; void this.sincronizar() } }
  }
  private async incorporar(d: Respuesta, cola: EnCola[]) {
    const t = this.db.transaction(['registros', 'cola', 'meta', 'mensajes'], 'readwrite'), cs = t.objectStore('cola'), rs = t.objectStore('registros')
    const quitar = (id: string) => { this.olvidar(id); rs.delete(id) }
    for (const o of cola) cs.delete(o.n)
    // Lo rechazado se deshace: vuelve lo que hay en el servidor. Si no lo dice, se olvida aquí y se vuelve a pedir todo.
    for (const x of d.rechazadas) if (Array.isArray(x.hay)) x.hay.forEach((q) => quitar(q.id)); else quitar(x.id)
    // Las decisiones que han entrado sueltan su mensaje; las que no, se deshacen enteras y lo escrito vuelve a su borrador
    const mal = new Set(d.rechazadas.map((x) => x.opId)), ms = t.objectStore('mensajes')
    for (const o of cola) if (o.tipo === 'lote') {
      const no = mal.has(o.opId)
      for (const q of o.ops) if (q.tipo === 'mensaje') { const { pendiente: _p, lote: _t, ...m } = this.mensajes.get(q.id) ?? {} as Mensaje; if (no) { this.mensajes.delete(q.id); ms.delete(q.id) } else if (m.id) { this.mensajes.set(q.id, m as Mensaje); ms.put(m) } }
      if (no) { for (const k of o.local?.leidos ?? []) { const m = this.mensajes.get(k); if (m) { const v = { ...m, leido: null }; this.mensajes.set(k, v); ms.put(v) } } if (o.local?.borrador) t.objectStore('meta').put(o.local.borrador[1], 'revision:' + this.usuario.id + ':' + o.local.borrador[0]) }
    }
    const desdeCero = this.seq === 0; /* aprobar cambia también el plan de antes, y de ese no dicen nada */ this.seq = d.rechazadas.some((x) => x.hay === undefined || cola.some((o) => o.opId === x.opId && o.tipo === 'aprobar')) ? 0 : d.seq
    for (const c of [...d.rechazadas.flatMap((x) => Array.isArray(x.hay) ? x.hay.flatMap((q) => q.hay ? [q.hay] : []) : x.hay ? [x.hay] : []), ...d.cambios]) {
      const r: Registro = { ...c, at: Number(c.at), seq: Number(c.seq) }
      try { if (!r.borrado) validar(r.clase, r.datos); this.poner(r); rs.put(r) } catch { console.warn('Registro ignorado', r.clase) }
    }
    // Quien ya no es cliente, o ha retirado el consentimiento, desaparece también de este dispositivo
    const antes = new Set(this.clientes.filter((a) => a.consiente).map((a) => a.id)), con = new Set(d.atletas.filter((a) => a.consiente).map((a) => a.id))
    this.clientes = d.atletas
    if ([...con].some((id) => !antes.has(id))) t.objectStore('meta').delete('mensajes') // su conversación vuelve a pedirse entera
    for (const r of [...this.registros.values()]) if (r.atletaId && !con.has(r.atletaId)) quitar(r.id)
    for (const m of [...this.mensajes.values()]) if (!con.has(m.atletaId)) { this.mensajes.delete(m.id); t.objectStore('mensajes').delete(m.id) }
    if (this.usuario.rol === 'atleta') this.consiente = d.atletas[0]?.consiente ?? false
    if ([...antes].some((id) => !con.has(id))) void this.soltarDe(con)
    if (desdeCero) t.objectStore('meta').put(true, 'entera')
    t.objectStore('meta').put(this.seq, 'seq'); t.objectStore('meta').put(d.atletas, 'clientes')
    const resto = (await pedir(cs.getAll())) as EnCola[]
    await hecho(t)
    // Lo escrito mientras se enviaba se vuelve a aplicar encima de lo recibido
    for (const { n: _n, ...o } of resto) {
      const rr = await aplicar(o, this.usuario, this.lector).catch(() => []), t2 = this.db.transaction('registros', 'readwrite')
      for (const r of rr) { this.poner(r); t2.objectStore('registros').put(r) }
      await hecho(t2)
    }
    this.pendientes = resto.length
    this.conexion = d.mas || resto.length ? 'enviando' : this.conexion
    this.emitir()
  }

  /** Los vídeos de quien ya no comparte sus datos tampoco se quedan aquí */
  private async soltarDe(con: Set<string>) {
    try { for (const k of await this.claves()) { const [, ruta] = /^(?:tec|sube|borr|foto):(.+)$/.exec(k) ?? [], de = ruta?.split('/')[0]; if (de && !con.has(de) && de !== this.usuario.id && this.usuario.rol === 'preparador') await this.anotar(k) } } catch { /* la próxima vez */ }
  }

  // ——— Lecturas (se calculan una vez por cambio) ———
  private memo<T>(k: string, f: () => T): T { if (!this.cache.has(k)) this.cache.set(k, f()); return this.cache.get(k) as T }
  /** Lo común (ejercicios, alimentos, vídeos y plantillas) solo se rehace cuando cambia algo de ello */
  private memoComun<T>(k: string, f: () => T): T { if (!this.comun.has(k)) this.comun.set(k, f()); return this.comun.get(k) as T }
  private comunes = (c: Clase) => [...this.de.get('')?.values() ?? []].filter((r) => r.clase === c && !r.borrado)
  private deClase = <K extends Clase>(c: K) => this.comunes(c).map((r) => r.datos as Contenidos[K])
  get ejercicios(): Ejercicios { return this.memoComun('ej', () => new Map([...EJERCICIOS, ...ESPECIFICOS, ...(this.deClase('ejercicio') as Ejercicio[])].map((e) => [e.id, e]))) }
  get alimentos(): Alimentos { return this.memoComun('al', () => new Map([...ALIMENTOS, ...ALIMENTOS_MAS, ...(this.deClase('alimento') as Alimento[])].map((e) => [e.id, e]))) }
  videoPropio(id: string): VideoPropio | undefined { return this.memoComun('vp', () => new Map((this.deClase('video') as VideoPropio[]).map((v) => [v.ejercicioId, v]))).get(id) }
  /** Lo que el preparador ha fijado para que se tenga en cuenta al proponer */
  get reglas(): (Regla & { id: string })[] { return this.memoComun('rg', () => this.comunes('regla').map((r) => ({ ...(r.datos as Regla), id: r.id })).sort((a, b) => a.creada.localeCompare(b.creada))) }
  get flujos(): (Flujo & { id: string })[] { return this.memoComun('fl', () => this.comunes('flujo').map((r) => ({ ...(r.datos as Flujo), id: r.id }))) }
  get plantillas(): (Plantilla & { id: string })[] { return this.memoComun('pl', () => this.comunes('plantilla').map((r) => ({ ...(r.datos as Plantilla), id: r.id })).sort((a, b) => a.nombre.localeCompare(b.nombre))) }
  expediente(id: string): Expediente | null {
    const dia = hoy(), f = this.fichas.get(id); if (f?.dia === dia) return f.x
    const x = expediente(id, [...this.de.get(id)?.values() ?? []], dia); this.fichas.set(id, { dia, x }); return x
  }
  /** Conversación de un atleta, de antiguo a reciente */
  charla(id: string): Mensaje[] { return this.memo('m:' + id, () => [...this.mensajes.values()].filter((m) => m.atletaId === id).sort((a, b) => a.creado.localeCompare(b.creado))) }
  noLeidos(id?: string): number { return this.memo('nl:' + id, () => [...this.mensajes.values()].filter((m) => (!id || m.atletaId === id) && m.autorId !== this.usuario.id && !m.leido).length) }
  /** Lo que espera al preparador. Se recalcula con cada cambio. */
  private get repartidos() { return this.memo('pm', () => this.usuario.rol === 'preparador' ? separar(pendientes(this.atletas, (id) => this.charla(id), this.usuario.id, new Date(), this.ejercicios), this.atletas, hoy()) : { vivos: [], aparte: [] }) }
  get pendientesMios(): Pendiente[] { return this.repartidos.vivos }
  /** Lo pospuesto y lo descartado que seguiría esperando */
  get apartados(): Aparte[] { return this.repartidos.aparte }
  get atletas(): Expediente[] { return this.memo('at', () => [...this.de.keys()].flatMap((id) => { const x = id ? this.expediente(id) : null; return x?.ficha.activo ? [x] : [] })) }
}

let actual: Almacen | null = null
export const fijarAlmacen = (a: Almacen | null) => { actual = a }
/** Almacén activo; el componente se repinta con cada cambio */
export function useDatos(): Almacen {
  const a = actual!
  useSyncExternalStore(a.suscribir, () => a.version)
  return a
}
