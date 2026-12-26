import { expect, test } from 'vitest'
import { limpiar, pantalla, resumir } from '../src/datos/fallos.ts'

test('lo que se apunta de un fallo no lleva datos de nadie', () => {
  const t = limpiar('No está 0f8fad5b-d9cb-469f-a165-70867728950e de ana@correo.test con "una nota larga que escribió una persona" 612345678')
  expect(t).toBe('No está <id> de <correo> con "…" <n>')
  expect(pantalla('/equipo/0f8fad5b-d9cb-469f-a165-70867728950e/chat?x=1')).toBe('/equipo/…/chat')
})
test('ni ruido de red ni avisos del navegador', () => {
  for (const m of ['Failed to fetch', 'ResizeObserver loop limit exceeded', 'Script error.', 'Failed to fetch dynamically imported module: x']) expect(resumir(new Error(m))).toBeNull()
  expect(resumir(undefined)).toBeNull(); expect(resumir({ a: 1 })).toBeNull()
  expect(resumir(new TypeError('x is undefined'))).toMatch(/^TypeError: x is undefined/)
})

test('un corte se reconoce y no se confunde con un rechazo del servidor', async () => {
  const { esCorte } = await import('../src/datos/servidor.ts')
  for (const e of [new TypeError('Failed to fetch'), new TypeError('Load failed'), new Error('timeout'), { name: 'AuthRetryableFetchError', message: '{}' }, { message: 'TypeError: NetworkError when attempting to fetch resource.', code: '' }]) expect(esCorte(e)).toBe(true)
  for (const e of [{ code: '42501', message: 'network rules' }, { code: '57014', message: 'canceling statement due to statement timeout' }, { name: 'AuthApiError', message: 'Invalid Refresh Token' }]) expect(esCorte(e)).toBe(false)
})
