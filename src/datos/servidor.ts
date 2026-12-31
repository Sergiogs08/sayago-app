import type { SupabaseClient } from '@supabase/supabase-js'
import { huellaConsentimiento, VERSION_CONSENTIMIENTO, type Responsable } from '../dominio/consentimiento.ts'
import type { Usuario } from '../dominio/tipos.ts'

const DIR = import.meta.env.VITE_SUPABASE_URL?.trim(), CLAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const rolDe = (k: string) => { try { return (JSON.parse(atob(k.split('.')[1]!)) as { role?: string }).role } catch { return '' } }
/** La clave secreta no debe llegar nunca al navegador: si alguien la pone por error, la app se niega a usarla */
export const claveSecreta = !!CLAVE && (CLAVE.startsWith('sb_secret_') || rolDe(CLAVE) === 'service_role')
export const configurado = !!DIR && !!CLAVE && !claveSecreta

let cliente: Promise<SupabaseClient> | null = null
/** Una petición que no contesta dejaría parada la sincronización: a los 20 s se da por perdida y se repite. Las fotos y los vídeos pueden tardar más y no llevan límite. */
const conLimite: typeof fetch = (q, o) => {
  if ((typeof q === 'string' ? q : q instanceof URL ? q.href : q.url).includes('/storage/')) return fetch(q, o)
  const c = new AbortController(), h = setTimeout(() => c.abort(new Error('timeout')), 20_000); o?.signal?.addEventListener('abort', () => c.abort(o.signal!.reason))
  return fetch(q, { ...o, signal: c.signal }).finally(() => clearTimeout(h))
}
/** El corte está en el camino, no en lo que se pide */
export const esCorte = (e: unknown) => { const q = e as { name?: string; message?: string; code?: string }; return !q?.code && /fetch|network|load failed|timed? ?out|abort/i.test(`${q?.name ?? ''} ${q?.message ?? e}`) }
export const servidor = () => cliente ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(DIR!, CLAVE!, { auth: { storageKey: 'sayago-sesion', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, global: { fetch: conLimite } }))

const TRADUCE: [RegExp, string][] = [
  [/invalid login/i, 'El usuario o la contraseña no coinciden.'],
  [/CLAVE_PROVISIONAL/, 'Pon una contraseña tuya para seguir.'],
  [/already registered|already been registered/i, 'Ese correo ya tiene una cuenta. Entra con ella.'],
  [/database error|INVITACION_NO_VALIDA/i, 'La invitación no es válida o ya se ha usado. Pide otra a tu preparador.'],
  [/DEMASIADOS_INTENTOS/, 'Demasiados intentos seguidos. Espera un cuarto de hora.'],
  [/not confirmed/i, 'Falta desactivar «Confirm email» en Supabase. Avisa a tu preparador.'],
  [/rate limit|too many/i, 'Demasiados intentos seguidos. Espera unos minutos.'],
  [/fetch|network|load failed|timed? ?out|abort/i, 'No hay conexión con el servidor. Comprueba internet e inténtalo de nuevo.'],
  [/password should|weak/i, 'La contraseña es demasiado débil. Usa al menos 10 caracteres.'],
  [/validate email|invalid format|email address/i, 'Ese correo no parece válido.'],
]
export const explicar = (e: unknown) => { const m = (e as { message?: string })?.message ?? String(e); return TRADUCE.find(([r]) => r.test(m))?.[1] ?? m }

export async function llamar<T = unknown>(funcion: string, datos: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (await servidor()).rpc(funcion, datos)
  if (error) throw error
  return data as T
}
export async function quienSoy(): Promise<Usuario> {
  const c = await servidor(), { data: { session } } = await c.auth.getSession()
  if (!session) throw new Error('No hay sesión abierta.')
  const { data, error } = await c.from('perfiles').select('id,rol,nombre').eq('id', session.user.id).single()
  if (error) throw error
  const p = data as { id: string; rol: Usuario['rol']; nombre: string }
  return { ...p, atletaId: p.rol === 'atleta' ? p.id : null }
}
/** Entró con una contraseña provisional o de menos de 10 caracteres: hay que cambiarla antes de seguir (`ClaveObligada`) */
const CORTA = 'sayago-clave-corta'
export const claveCorta = () => localStorage.getItem(CORTA) === '1'
/** Quien ya tenía la sesión abierta también se entera: lo dice el servidor */
export async function miraClave() { if (!claveCorta() && await llamar<boolean>('clave_provisional')) localStorage.setItem(CORTA, '1'); return claveCorta() }
/** Quien entra con un usuario en vez de un correo tiene por dentro una dirección que no existe fuera de aquí */
export const aCorreo = (x: string) => { const t = x.trim().toLowerCase(); return t.includes('@') ? t : `${t}@sayago.invalid` }
export async function entrar(correo: string, clave: string) {
  const { error } = await (await servidor()).auth.signInWithPassword({ email: aCorreo(correo), password: clave })
  if (error) throw error
  if (clave.length < 10) localStorage.setItem(CORTA, '1'); else localStorage.removeItem(CORTA)
  return quienSoy()
}
export const verInvitacion = (codigo: string) => llamar<{ nombre: string; preparador: string | null; responsable: Responsable | null } | null>('ver_invitacion', { codigo })
export async function registrar(codigo: string, correo: string, clave: string) { return entrar(await llamar<string>('crear_cuenta', { codigo, correo, clave }), clave) }
export async function recuperar(codigo: string, clave: string) { return entrar(await llamar<string>('usar_recuperacion', { codigo, clave }), clave) }
/** Pide la actual: un móvil desbloqueado no basta para quedarse con la cuenta */
export async function cambiarClave(actual: string, nueva: string) {
  const c = await servidor(), { data: { session } } = await c.auth.getSession()
  if (!session?.user.email) throw new Error('No hay sesión abierta.')
  const { error: mal } = await c.auth.signInWithPassword({ email: session.user.email, password: actual })
  if (mal) throw /invalid login/i.test(mal.message) ? new Error('La contraseña actual no es esa.') : mal
  const { error } = await c.auth.updateUser({ password: nueva })
  if (error) throw error
  localStorage.removeItem(CORTA)
  await c.auth.signOut({ scope: 'others' })
}
/** Un móvil perdido o prestado: se cierra desde cualquier otro, sin cambiar la contraseña */
export async function cerrarOtras() { const { error } = await (await servidor()).auth.signOut({ scope: 'others' }); if (error) throw error }
export async function cerrarSesion() { await (await servidor()).auth.signOut({ scope: 'local' }) }
/** Tras borrar la cuenta, o sin conexión, no hay sesión que cerrar en el servidor: basta con olvidarla aquí */
export const olvidarSesion = () => localStorage.removeItem('sayago-sesion')
export const consentir = async () => llamar('aceptar_consentimiento', { version: VERSION_CONSENTIMIENTO, texto_sha256: await huellaConsentimiento() })

// ——— Vídeos propios: almacén privado, se ven con un enlace firmado que caduca ———
export async function subirVideo(yo: string, ejercicioId: string, f: File) {
  const ext = f.type === 'video/quicktime' ? 'mov' : f.type === 'video/webm' ? 'webm' : 'mp4', ruta = `${yo}/${ejercicioId}/${crypto.randomUUID()}.${ext}`
  const { error } = await (await servidor()).storage.from('videos').upload(ruta, f, { contentType: f.type || 'video/mp4' })
  if (error) throw error
  return ruta
}
export async function urlVideo(ruta: string) { const { data, error } = await (await servidor()).storage.from('videos').createSignedUrl(ruta, 3600); if (error) throw error; return data.signedUrl }

// ——— Vídeos, fotos y notas de voz del chat ———
export type Cajon = 'envios' | 'fotos' | 'tecnica'
/** Sube con aviso de avance. Repetirlo tras un corte no duplica: si ya estaba, vale. */
export async function subirEnvio(ruta: string, b: Blob, avance: (k: number) => void, almacen: Cajon = 'envios') {
  const { data: { session } } = await (await servidor()).auth.getSession()
  await new Promise<void>((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', `${DIR}/storage/v1/object/${almacen}/${ruta}`)
    x.setRequestHeader('authorization', `Bearer ${session?.access_token}`); x.setRequestHeader('apikey', CLAVE!); x.setRequestHeader('content-type', b.type.split(';')[0]!)
    x.upload.onprogress = (e) => { if (e.lengthComputable) avance(e.loaded / e.total) }
    x.onload = () => { if (x.status < 300 || /Duplicate|already exists/i.test(x.responseText)) ok(); else no(new Error(x.status >= 500 ? 'network' : x.status === 413 ? 'El archivo pesa demasiado.' : 'El servidor no ha aceptado el archivo.')) }
    x.onerror = x.ontimeout = () => no(new Error('network')); x.send(b)
  })
}
export async function urlEnvio(ruta: string, almacen: Cajon = 'envios') { const { data, error } = await (await servidor()).storage.from(almacen).createSignedUrl(ruta, 3600); if (error) throw error; return data.signedUrl }
export async function quitarEnvios(rutas: string[], almacen: Cajon = 'envios') { const { error } = await (await servidor()).storage.from(almacen).remove(rutas); if (error) throw error }
/** Todos los archivos de un cliente: antes de borrar su cuenta o al retirar el permiso */
export async function vaciarEnvios(atletaId: string) {
  for (const almacen of ['envios', 'fotos', 'tecnica'] as const) await vaciarCarpeta(almacen, atletaId)
}
async function vaciarCarpeta(almacen: string, atletaId: string) {
  const s = (await servidor()).storage.from(almacen)
  for (;;) { const { data, error } = await s.list(atletaId, { limit: 100 }); if (error) throw error; if (!data.length) return; const q = await s.remove(data.map((f) => `${atletaId}/${f.name}`)); if (q.error) throw q.error; if (!q.data.length) throw new Error('No se han podido borrar las fotos y los vídeos. Inténtalo de nuevo.') }
}
// ——— Coaching Studio: subidas que se retoman donde se cortaron ———
/** Lo que admite el servidor en cada trozo (protocolo TUS): todos iguales menos el último */
export const TROZO = 6 * 1024 * 1024
class Definitivo extends Error {}
const b64 = (t: string) => btoa(unescape(encodeURIComponent(t)))
/** Manda un trozo con aviso de avance. Devuelve hasta dónde ha llegado el servidor. */
const mandar = (url: string, cab: Record<string, string>, b: Blob, desde: number, total: number, avance: (k: number) => void, corta?: AbortSignal) => new Promise<number>((ok, no) => {
  const x = new XMLHttpRequest(); x.open('PATCH', url); for (const [k, v] of Object.entries(cab)) x.setRequestHeader(k, v)
  x.setRequestHeader('upload-offset', String(desde)); x.setRequestHeader('content-type', 'application/offset+octet-stream')
  x.upload.onprogress = (e) => avance((desde + e.loaded) / total)
  x.onload = () => { if (x.status === 204 || x.status === 200) ok(Number(x.getResponseHeader('upload-offset'))); else no(x.status === 404 || x.status === 410 ? new Error('caducada') : x.status === 409 || x.status >= 500 ? new Error('network') : new Definitivo('El servidor no ha aceptado el archivo.')) }
  x.onerror = x.ontimeout = () => no(new Error('network')); x.onabort = () => no(new DOMException('', 'AbortError')); corta?.addEventListener('abort', () => x.abort()); x.send(b)
})
/**
 * Sube un archivo grande por trozos. `recordar` guarda en el dispositivo por dónde va: tras un corte, o al volver a abrir la app, sigue desde ahí
 * y no desde el principio. Lo pequeño va de una vez, que es más rápido.
 */
export async function subirPorPartes(ruta: string, b: Blob, avance: (k: number) => void, seguir: { url?: string; recordar: (url?: string) => Promise<void> }, trozo = TROZO) {
  if (b.size <= trozo) return subirEnvio(ruta, b, avance, 'tecnica')
  const { data: { session } } = await (await servidor()).auth.getSession(), cab = { authorization: `Bearer ${session?.access_token}`, apikey: CLAVE!, 'tus-resumable': '1.0.0' }
  let url = seguir.url, van = 0
  if (url) { const r = await fetch(url, { method: 'HEAD', headers: cab }); if (r.ok) van = Number(r.headers.get('upload-offset') ?? 0); else if (r.status >= 500) throw new Error('network'); else { url = undefined; await seguir.recordar() } }
  if (!url) {
    const r = await fetch(`${DIR}/storage/v1/upload/resumable`, { method: 'POST', headers: { ...cab, 'upload-length': String(b.size), 'x-upsert': 'false', 'upload-metadata': `bucketName ${b64('tecnica')},objectName ${b64(ruta)},contentType ${b64(b.type.split(';')[0]!)},cacheControl ${b64('31536000')}` } })
    if (r.status === 409 || (r.status === 400 && /exists|duplicate/i.test(await r.clone().text()))) return // ya estaba entero
    if (!r.ok) throw r.status >= 500 ? new Error('network') : new Error(r.status === 413 ? 'El archivo pesa demasiado.' : 'El servidor no ha aceptado el archivo.')
    url = new URL(r.headers.get('location')!, DIR).href; await seguir.recordar(url)
  }
  while (van < b.size) {
    try { van = await mandar(url, cab, b.slice(van, van + trozo), van, b.size, avance) }
    catch (e) { if ((e as Error).message === 'caducada') { await seguir.recordar(); throw new Error('network') } if (e instanceof Definitivo) await seguir.recordar(); throw e }
  }
  avance(1); await seguir.recordar()
}
/** Trae el archivo entero, con aviso de avance: una vez aquí se ve sin conexión y se recorre fotograma a fotograma sin esperas */
export async function bajar(ruta: string, avance: (k: number) => void, almacen: Cajon = 'tecnica'): Promise<Blob> {
  // Si en medio minuto no llega nada, se da por cortada: con cobertura mala la descarga puede quedarse abierta para siempre
  const corta = new AbortController(), aviso = () => setTimeout(() => corta.abort(), 30_000); let h = aviso()
  try {
    const r = await fetch(await urlEnvio(ruta, almacen), { signal: corta.signal }); if (!r.ok || !r.body) throw new Error('No se ha podido descargar el archivo.')
    const total = Number(r.headers.get('content-length')) || 0, l = r.body.getReader(), t: BlobPart[] = []; let van = 0
    for (;;) { const { done, value } = await l.read(); clearTimeout(h); if (done) break; h = aviso(); t.push(value); van += value.length; if (total) avance(Math.min(1, van / total)) }
    return new Blob(t, { type: r.headers.get('content-type')?.split(';')[0] || 'video/mp4' })
  } catch (e) { if (corta.signal.aborted) throw new Error('La descarga se ha quedado parada. Inténtalo con mejor cobertura.'); throw e } finally { clearTimeout(h) }
}
/** Pasa un vídeo del chat, que caduca, a la carpeta de técnica. Lo copia el propio servidor: no se descarga ni se vuelve a subir. */
export async function guardarDelChat(de: string, a: string) { const { error } = await (await servidor()).storage.from('envios').copy(de, a, { destinationBucket: 'tecnica' }); if (error) throw error }
export async function borrarVideo(ruta: string) { await (await servidor()).storage.from('videos').remove([ruta]) }
