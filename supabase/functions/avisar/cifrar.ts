/* Web Push sin dependencias: cifrado aes128gcm (RFC 8291 y 8188) y firma VAPID (RFC 8292) con WebCrypto. */
type B = Uint8Array<ArrayBuffer>
const T = new TextEncoder(), EC = { name: 'ECDH', namedCurve: 'P-256' } as const, FIRMA = { name: 'ECDSA', namedCurve: 'P-256' } as const
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const de64 = (s: string): B => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const une = (...xs: Uint8Array[]): B => { const r = new Uint8Array(xs.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of xs) { r.set(x, o); o += x.length } return r }
async function hkdf(sal: B, ikm: B, info: B, n: number): Promise<B> { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8)) }

export async function cifrar(texto: string, p256dh: string, auth: string): Promise<B> {
  const suya = de64(p256dh), par = await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair, mia: B = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16))
  const ecdh: B = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, EC, false, []) }, par.privateKey, 256))
  const ikm = await hkdf(de64(auth), ecdh, une(T.encode('WebPush: info\0'), suya, mia), 32), clave = await hkdf(sal, ikm, T.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(sal, ikm, T.encode('Content-Encoding: nonce\0'), 12)
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', clave, 'AES-GCM', false, ['encrypt']), une(T.encode(texto), new Uint8Array([2]))))
  return une(sal, new Uint8Array([0, 0, 16, 0, mia.length]), mia, c)
}
export async function nuevasClaves() { const p = await crypto.subtle.generateKey(FIRMA, true, ['sign', 'verify']) as CryptoKeyPair; return { publica: b64(await crypto.subtle.exportKey('raw', p.publicKey)), privada: JSON.stringify(await crypto.subtle.exportKey('jwk', p.privateKey)) } }
/** Cabecera de autorización para un servicio de avisos concreto. `contacto` es una dirección pública de la app, nunca un correo personal. */
export async function vapid(endpoint: string, k: { publica: string; privada: string }, contacto: string, ahora = Date.now()) {
  const cab = b64(T.encode('{"typ":"JWT","alg":"ES256"}')), cuerpo = b64(T.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 43200, sub: contacto })))
  const f = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', JSON.parse(k.privada) as JsonWebKey, FIRMA, false, ['sign']), T.encode(`${cab}.${cuerpo}`))
  return `vapid t=${cab}.${cuerpo}.${b64(f)}, k=${k.publica}`
}
/** Solo los servicios de avisos de los navegadores: nadie puede usar esto para llamar a otra dirección */
export const servicioValido = (e: string) => { try { const u = new URL(e); return u.protocol === 'https:' && !u.port && /^(fcm\.googleapis\.com|jmt\d+\.google\.com|([\w-]+\.)*(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com))$/.test(u.hostname) } catch { return false } }
