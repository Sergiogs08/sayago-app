import type { DiaLeido, PluginSalud } from 'sayago-salud'
import type { Almacen } from '../datos/almacen.ts'
import { nuevoId } from '../datos/almacen.ts'
import { llamar } from '../datos/servidor.ts'
import { hoy, sumar } from '../dominio/fechas.ts'
import { METRICAS, VENTANA, idSalud, igual, limpia, nada, une } from '../dominio/salud.ts'
import type { Conexion, Fuente, Salud } from '../dominio/tipos.ts'
import { puente } from './puente.ts'

/* Trae los resúmenes del móvil y los guarda como cualquier otro registro: así funcionan sin conexión, se reintentan solos y llegan a los demás dispositivos.
   No usa los «cambios desde la última vez» de cada sistema: vuelve a leer los días recientes, que son sumas ya hechas y cuestan milésimas, y solo guarda los que han cambiado.
   Con eso, lo que se edita o se borra en origen se corrige sin depender de una marca que caduca. */
const CADA = 15 * 60e3, ENTERA = 20 * 3600e3, MIO = 'sayago-salud', RENUEVA = 30 * 60e3
export type Fase = 'mira' | 'web' | 'no' | 'actualizar' | 'libre' | 'otro' | 'lista'
export interface EstadoMotor { /** qué se puede hacer en este dispositivo */ fase: Fase; de: Fuente | null; aparato: string; fondo: boolean; leyendo: boolean; /** lo último que ha pasado, para decirlo */ fallo: string; /** días nuevos o corregidos en la última lectura */ dias: number | null }
interface Mio { id: string; entera: number; vista: number; /** se cerró sesión con las lecturas de fondo puestas */ dormido?: boolean }
const lee = (): Mio | null => { try { return JSON.parse(localStorage.getItem(MIO) ?? 'null') as Mio | null } catch { return null } }
const pon = (m: Mio | null) => { try { if (m) localStorage.setItem(MIO, JSON.stringify(m)); else localStorage.removeItem(MIO) } catch { /* sin sitio: se vuelve a leer entera */ } }
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))
const FALLOS: Record<string, string> = { PERMISO: 'Falta el permiso en los ajustes del móvil.', NO_HAY: 'Este dispositivo no puede compartir estos datos.', LECTURA: 'El móvil no ha respondido. Se volverá a intentar al abrir la app.' }

export class Motor {
  e: EstadoMotor = { fase: 'mira', de: null, aparato: '', fondo: false, leyendo: false, fallo: '', dias: null }
  private oyen = new Set<() => void>(); private p: PluginSalud | null = null; private va: Promise<void> | null = null; private parado = false
  constructor(private d: Almacen, /** para no esperar en las pruebas */ private esperas = [2000, 8000]) {}
  private get yo() { return this.d.usuario.id }
  private pinta(c: Partial<EstadoMotor>) { this.e = { ...this.e, ...c }; for (const f of this.oyen) f() }
  oye = (f: () => void) => { this.oyen.add(f); return () => { this.oyen.delete(f) } }
  ve = () => this.e

  async arranca() {
    this.p = await puente(); if (this.parado) return
    if (!this.p) return this.pinta({ fase: 'web' })
    document.addEventListener('visibilitychange', this.alVolver)
    // si se conecta otro móvil o se desconecta desde otro sitio, este se entera en cuanto llega, sin esperar a que se vuelva a abrir
    this.suelta = this.d.suscribir(() => { const id = this.activa()?.id ?? ''; if (id !== this.cual) { this.cual = id; if (!this.e.leyendo) void this.mira() } })
    await this.mira(); const mio = lee(), a = this.activa(); if (this.e.fase === 'lista' && mio?.dormido && a) { const { dormido: _, ...m } = mio; pon(m); await this.trasElFondo(a.metricas, true) }
    await this.sincroniza()
  }
  private cual = ''; private suelta: (() => void) | null = null
  para() { this.parado = true; this.suelta?.(); document.removeEventListener('visibilitychange', this.alVolver) }
  private alVolver = () => { if (!document.hidden) void this.mira().then(() => this.sincroniza()) }
  private activa() { return this.d.expediente(this.yo)?.conexiones.findLast((c) => c.estado === 'activa') ?? null }
  /** Qué puede hacer este móvil y si es el conectado */
  async mira() {
    if (!this.p) return
    try {
      const s = await this.p.estado(), a = this.activa(), mio = lee(), fase: Fase = s.disponible !== 'si' ? s.disponible : !a ? 'libre' : a.id === mio?.id ? 'lista' : 'otro'
      // se desconectó desde otro sitio, o se conectó otro móvil: aquí se deja de leer
      const suya = mio && this.d.expediente(this.yo)?.conexiones.find((c) => c.id === mio.id)
      if (fase !== 'lista' && mio && ((a && a.id !== mio.id) || (suya && suya.estado !== 'activa'))) { pon(null); await this.p.apagar() }
      this.pinta({ fase, de: s.de, aparato: s.aparato, fondo: s.fondo })
    } catch { this.pinta({ fase: 'no' }) }
  }

  /** Primero acepta aquí, después pregunta el sistema, y solo entonces se conecta */
  async conectar(metricas: string[], compartir: boolean, fondo: boolean): Promise<boolean> {
    if (!this.p) return false; this.pinta({ fallo: '', leyendo: true })
    try {
      await this.d.consentirSalud(metricas, compartir)
      const r = await this.p.pedir({ metricas, fondo: fondo && this.e.fondo })
      if (r.concedidas && !r.concedidas.length) { this.pinta({ leyendo: false, fallo: FALLOS.PERMISO! }); return false }
      const id = nuevoId(), c: Conexion = { de: this.e.de!, aparato: this.e.aparato || 'Móvil', metricas, estado: 'activa', alta: new Date().toISOString() }
      if (!await this.d.guardar('conexion', id, this.yo, c)) throw new Error()
      pon({ id, entera: 0, vista: 0 }); this.pinta({ fase: 'lista', leyendo: false }); await this.trasElFondo(metricas, fondo && r.fondo); await this.sincroniza(true); return true
    } catch (e) { this.pinta({ leyendo: false, fallo: this.dice(e) }); return false }
  }
  /** Cambia lo que se comparte sin volver a conectar */
  async cambia(metricas: string[], compartir: boolean): Promise<boolean> {
    const a = this.activa(); this.pinta({ fallo: '' })
    try {
      const antes = this.d.permisoSalud(this.yo)?.metricas ?? []; await this.d.consentirSalud(metricas, compartir)
      if (this.p && this.e.fase === 'lista' && a) {
        const nuevas = metricas.some((m) => !antes.includes(m)); if (nuevas) await this.p.pedir({ metricas, fondo: !!a.fondo })
        const { id, ...c } = a; await this.d.guardar('conexion', id, this.yo, { ...c, metricas, vacias: c.vacias?.filter((m) => metricas.includes(m)) }); await this.trasElFondo(metricas, !!a.fondo); if (nuevas) await this.sincroniza(true)
      }
      return true
    } catch (e) { this.pinta({ fallo: this.dice(e) }); return false }
  }
  async desconectar(borrar: boolean): Promise<boolean> {
    try { await this.d.retirarSalud(borrar); await this.p?.apagar(); pon(null); this.pinta({ fallo: '', dias: null }); await this.mira(); return true } catch (e) { this.pinta({ fallo: this.dice(e) }); return false }
  }
  /** Con la app cerrada solo manda si la persona lo ha aceptado y el sistema lo permite. La llave se crea aquí y al servidor solo va su huella. */
  async trasElFondo(metricas: string[], si: boolean) {
    const a = this.activa(); if (!this.p || !a) return
    let activo = false
    try {
      if (si && this.d.modo === 'servidor') {
        const llave = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join(''), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(llave)))].map((b) => b.toString(16).padStart(2, '0')).join('')
        await this.d.hasta(() => !this.d.pendientes); await llamar('salud_llave', { conexion: a.id, huella: h })
        activo = (await this.p.fondo({ url: import.meta.env.VITE_SUPABASE_URL!.trim(), clave: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY!.trim(), llave, metricas })).activo
      } else if (si) activo = (await this.p.fondo({ url: 'https://demo.invalid', clave: '', llave: '', metricas })).activo
      else await this.p.apagar()
    } catch { /* se queda sin segundo plano: al abrir la app se lee igual */ }
    const { id, ...c } = this.activa() ?? a; if (!!c.fondo !== activo) await this.d.guardar('conexion', id, this.yo, { ...c, fondo: activo })
  }
  private dice(e: unknown) { const c = (e as { code?: string })?.code; return FALLOS[c ?? ''] ?? (navigator.onLine ? 'No se ha podido hacer. Vuelve a intentarlo en un momento.' : 'Necesitas conexión para cambiar este permiso.') }

  /** A la vez solo una: volver a la app dos veces seguidas no lee dos veces */
  sincroniza(aMano = false): Promise<void> { return this.va ??= this.hazlo(aMano).finally(() => { this.va = null }) }
  private async hazlo(aMano: boolean) {
    const p = this.p, a = this.activa(), mio = lee(), t = Date.now(); if (!p || !a || !mio || a.id !== mio.id || this.e.fase !== 'lista' || this.parado) return
    if (!aMano && t - mio.vista < CADA) return
    const permiso = this.d.permisoSalud(this.yo); if (!permiso) return
    this.pinta({ leyendo: true, fallo: '' })
    const entera = aMano || t - mio.entera > ENTERA, hasta = hoy(), desde = sumar(hasta, -(entera ? VENTANA : 3) + 1), metricas = a.metricas.filter((m) => permiso.metricas.includes(m))
    let leido: { dias: DiaLeido[]; zona: string } | null = null, negadas: string[] = [], error: unknown
    for (let i = 0; !leido; i++) {
      try { const q = await p.permisos({ metricas }); negadas = q.concedidas ? metricas.filter((m) => !q.concedidas!.includes(m)) : []; leido = negadas.length === metricas.length ? { dias: [], zona: '' } : await p.leer({ desde, hasta, metricas }) } catch (e) { error = e; if (i >= this.esperas.length || (e as { code?: string }).code === 'NO_HAY') break; await pausa(this.esperas[i]!) }
    }
    const { id: idc, ...c } = a, ahora = new Date().toISOString()
    if (!leido) { const f = this.dice(error); if (c.fallo !== f) await this.d.guardar('conexion', idc, this.yo, { ...c, fallo: f }); return this.pinta({ leyendo: false, fallo: f }) }

    const x = this.d.expediente(this.yo)!, antes = new Map(x.salud.map((q) => [q.fecha, q])), por = new Map(leido.dias.map((q) => [q.fecha, q]))
    const limpios = new Map([...por].map(([f, q]) => [f, limpia({ ...q, de: a.de, conexion: idc, zona: leido!.zona, leido: ahora }, metricas)]))
    // de lo que no llega nada en toda la ventana no se puede saber si se ha borrado o si falta el permiso: lo que había se conserva y se dice
    const vacias = metricas.filter((m) => { const k = METRICAS.find((q) => q.id === m)!.trae; return ![...limpios.values()].some((q) => (m === 'entrenos' ? q.entrenos?.length : k.some((z) => q.v[z] !== undefined))) })
    let n = 0
    for (let f = desde; f <= hasta; f = sumar(f, 1)) {
      const h = antes.get(f), q = limpios.get(f); if (!h && !q) continue
      const { id: _i, ...viejo } = h ?? ({} as Salud & { id: string }), deOtro = !!h && h.conexion !== idc
      if (deOtro && !q) continue // lo mandó el móvil anterior y este no sabe nada de ese día
      const nuevo = une(h ? (viejo as Salud) : undefined, q ?? { fecha: f, de: a.de, conexion: idc, v: {}, completo: f < hasta, zona: leido.zona, leido: ahora }, deOtro ? METRICAS.map((z) => z.id) : vacias)
      if (nada(nuevo)) { if (h && await this.d.borrar('salud', h.id)) n++ } else if (!igual(h, nuevo) && await this.d.guardar('salud', idSalud(this.yo, f), this.yo, nuevo)) n++
    }
    const huecos = entera ? vacias : c.vacias?.filter((m) => vacias.includes(m)) ?? negadas, cambia = !!c.fallo || (c.vacias ?? []).join() !== huecos.join() || !c.ultima || t - Date.parse(c.ultima) > RENUEVA || n > 0
    const { fallo: _f, vacias: _v, ...r } = this.activa() ?? c; if (cambia) { const { id: _z, ...s } = r as Conexion & { id?: string }; await this.d.guardar('conexion', idc, this.yo, { ...s, ultima: ahora, ...(huecos.length && { vacias: huecos }) }) }
    pon({ id: idc, entera: entera ? t : mio.entera, vista: t }); this.pinta({ leyendo: false, dias: n })
  }
  abrirAjustes() { return this.p?.abrirAjustes().catch(() => {}) }
}
/** Al cerrar sesión no se manda nada más desde este móvil. La conexión sigue siendo suya: al volver a entrar se retoma. */
export async function duerme() { try { const p = await puente(); if (!p) return; await p.apagar(); const m = lee(); if (m) pon({ ...m, dormido: true }) } catch { /* sin complemento no hay nada que apagar */ } }
