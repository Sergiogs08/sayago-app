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
  [/already registered|already been registered/i, 'Ese correo ya tiene una cuenta. Entra con ella.'],
  [/database error|INVITACION_NO_VALIDA/i, 'La invitación no es válida o ya se ha usado. Pide otra a tu preparador.'],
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
/** Entró con una contraseña provisional o de menos de 10 caracteres: Ajustes le propone cambiarla, sin obligar */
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
/** Sube con aviso de avance. Repetirlo tras un corte no duplica: si ya estaba, vale. */
export async function subirEnvio(ruta: string, b: Blob, avance: (k: number) => void, almacen: 'envios' | 'fotos' = 'envios') {
  const { data: { session } } = await (await servidor()).auth.getSession()
  await new Promise<void>((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', `${DIR}/storage/v1/object/${almacen}/${ruta}`)
    x.setRequestHeader('authorization', `Bearer ${session?.access_token}`); x.setRequestHeader('apikey', CLAVE!); x.setRequestHeader('content-type', b.type.split(';')[0]!)
    x.upload.onprogress = (e) => { if (e.lengthComputable) avance(e.loaded / e.total) }
    x.onload = () => { if (x.status < 300 || /Duplicate|already exists/i.test(x.responseText)) ok(); else no(new Error(x.status >= 500 ? 'network' : x.status === 413 ? 'El archivo pesa demasiado.' : 'El servidor no ha aceptado el archivo.')) }
    x.onerror = x.ontimeout = () => no(new Error('network')); x.send(b)
  })
}
export async function urlEnvio(ruta: string, almacen: 'envios' | 'fotos' = 'envios') { const { data, error } = await (await servidor()).storage.from(almacen).createSignedUrl(ruta, 3600); if (error) throw error; return data.signedUrl }
export async function quitarEnvios(rutas: string[], almacen: 'envios' | 'fotos' = 'envios') { const { error } = await (await servidor()).storage.from(almacen).remove(rutas); if (error) throw error }
/** Todos los archivos de un cliente: antes de borrar su cuenta o al retirar el permiso */
export async function vaciarEnvios(atletaId: string) {
  for (const almacen of ['envios', 'fotos'] as const) await vaciarCarpeta(almacen, atletaId)
}
async function vaciarCarpeta(almacen: string, atletaId: string) {
  const s = (await servidor()).storage.from(almacen)
  for (;;) { const { data, error } = await s.list(atletaId, { limit: 100 }); if (error) throw error; if (!data.length) return; const q = await s.remove(data.map((f) => `${atletaId}/${f.name}`)); if (q.error) throw q.error; if (!q.data.length) throw new Error('No se han podido borrar las fotos y los vídeos. Inténtalo de nuevo.') }
}
export async function borrarVideo(ruta: string) { await (await servidor()).storage.from('videos').remove([ruta]) }
