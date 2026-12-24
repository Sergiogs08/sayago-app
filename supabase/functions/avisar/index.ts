/* Envía los avisos que la base de datos ha dejado en cola. No recibe nada de quien la llama: solo vacía la cola, así que no necesita sesión. */
import { cifrar, nuevasClaves, servicioValido, vapid } from './cifrar.ts'
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void }
const DIR = Deno.env.get('SUPABASE_URL')!, CLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, CONTACTO = 'https://sayago-app.vercel.app'
async function llama<T>(f: string, datos: object = {}): Promise<T> { const r = await fetch(`${DIR}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: CLAVE, authorization: `Bearer ${CLAVE}`, 'content-type': 'application/json' }, body: JSON.stringify(datos) }); if (!r.ok) throw new Error(`${f} ${r.status}`); const t = await r.text(); return (t ? JSON.parse(t) : null) as T }
type Claves = { publica: string; privada: string }

Deno.serve(async () => {
  try {
    const k = await llama<Claves | null>('avisos_claves') ?? await llama<Claves>('avisos_claves', await nuevasClaves())
    const xs = await llama<{ endpoint: string; p256dh: string; auth: string; datos: { tema: string } }[]>('avisos_tomar'), fuera: string[] = []; let van = 0
    await Promise.all(xs.map(async (x) => {
      if (!servicioValido(x.endpoint)) return void fuera.push(x.endpoint)
      try {
        const r = await fetch(x.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { authorization: await vapid(x.endpoint, k, CONTACTO), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'normal' }, body: await cifrar(JSON.stringify(x.datos), x.p256dh, x.auth) })
        await r.body?.cancel(); if (r.ok) van++; else if (r.status === 404 || r.status === 410) fuera.push(x.endpoint)
      } catch { /* sin red hacia ese servicio: se pierde este aviso, no el dato */ }
    }))
    if (fuera.length) await llama('avisos_caducados', { endpoints: fuera })
    return Response.json({ van })
  } catch (e) { console.error(e); return Response.json({ error: 'No se ha podido avisar' }, { status: 500 }) }
})
