import { describe, expect, test } from 'vitest'
import { b64, cifrar, de64, nuevasClaves, servicioValido, vapid } from '../supabase/functions/avisar/cifrar.ts'

const T = new TextEncoder(), junta = (...x: Uint8Array[]) => new Uint8Array(x.flatMap((q) => [...q]))
const hkdf = async (salt: Uint8Array<ArrayBuffer>, k: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', k, 'HKDF', false, ['deriveBits']), n * 8))
/** Lo que hace el navegador al recibirlo */
async function abrir(b: Uint8Array<ArrayBuffer>, par: CryptoKeyPair, auth: string) {
  const sal = b.slice(0, 16), n = b[20]!, suya = b.slice(21, 21 + n), mia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)), EC = { name: 'ECDH', namedCurve: 'P-256' }
  const z = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, EC, false, []) }, par.privateKey, 256)), ikm = await hkdf(de64(auth), z, junta(T.encode('WebPush: info\0'), mia, suya), 32)
  const k = await crypto.subtle.importKey('raw', await hkdf(sal, ikm, T.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt']), c = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hkdf(sal, ikm, T.encode('Content-Encoding: nonce\0'), 12) }, k, b.slice(21 + n)))
  expect(c.at(-1)).toBe(2); return new TextDecoder().decode(c.slice(0, -1))
}
describe('avisos en el móvil', () => {
  test('lo cifrado solo lo abre el móvil al que va', async () => {
    const nuevo = () => crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as Promise<CryptoKeyPair>, par = await nuevo(), auth = b64(crypto.getRandomValues(new Uint8Array(16))), pub = b64(await crypto.subtle.exportKey('raw', par.publicKey))
    const c = await cifrar('{"titulo":"Tu revisión"}', pub, auth); expect(await abrir(c, par, auth)).toBe('{"titulo":"Tu revisión"}'); expect(new TextDecoder().decode(c)).not.toContain('revisi'); await expect(abrir(c, await nuevo(), auth)).rejects.toThrow()
  })
  test('ejemplo oficial del RFC 8291: la receta de claves es la del estándar', async () => {
    const jwk = { kty: 'EC', crv: 'P-256', d: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94', x: 'JXGyvs3942BVGq8e0PTNNmwRzr5VX4m8t7GGpTM5FzM', y: 'yq7Wx9RyMyaAN0FrvIXIoqmQCJlUdcsYLmDlnzU2n-Q' }
    const pub = de64('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'); expect(pub.length).toBe(65)
    const priv = { ...jwk, x: b64(pub.slice(1, 33)), y: b64(pub.slice(33)) }, EC = { name: 'ECDH', namedCurve: 'P-256' }, par = { publicKey: await crypto.subtle.importKey('raw', pub, EC, true, []), privateKey: await crypto.subtle.importKey('jwk', priv, EC, false, ['deriveBits']) } as CryptoKeyPair
    const c = de64('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')
    expect(await abrir(c, par, 'BTBZMqHH6r4Tts7J_aSIgg')).toBe('When I grow up, I want to be a watermelon')
  })
  test('la firma es válida y caduca', async () => {
    const k = await nuevasClaves(), h = await vapid('https://fcm.googleapis.com/fcm/send/x', k, 'https://ejemplo.test', 1_800_000_000_000), [cab, cuerpo, f] = h.match(/t=([^,]+)/)![1]!.split('.'), v = await crypto.subtle.importKey('raw', de64(k.publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, v, de64(f!), T.encode(`${cab}.${cuerpo}`))).toBe(true); expect(JSON.parse(new TextDecoder().decode(de64(cuerpo!)))).toEqual({ aud: 'https://fcm.googleapis.com', exp: 1_800_043_200, sub: 'https://ejemplo.test' })
  })
  test('no llama a direcciones que no sean de un navegador', () => { expect(['https://fcm.googleapis.com/a', 'https://web.push.apple.com/a', 'https://updates.push.services.mozilla.com/a', 'https://db5p.notify.windows.com/a'].every(servicioValido)).toBe(true); expect(['http://fcm.googleapis.com/a', 'https://malo.test/a', 'https://googleapis.com.malo.test/', 'https://169.254.169.254/', 'https://fcm.googleapis.com:8443/', 'x'].some(servicioValido)).toBe(false) })
})
