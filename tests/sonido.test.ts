import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
vi.mock('../src/ui/contexto.tsx', () => ({ leerPref: () => ({ sonido: true }) }))

/* El iPhone, en pequeño: solo despierta el audio dentro de un toque, y al irse a otra app lo deja en «interrupted» o con el reloj parado */
let toque = false, contextos: Falso[] = [], notas = 0
const param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? (o as never)[k] : () => {}, set: () => true })
const nodo = (suena = false): unknown => new Proxy({} as Record<string, unknown>, { get: (o, k: string) => k === 'connect' ? (q: unknown) => q : k === 'start' ? () => { if (suena) notas++ } : k === 'stop' ? () => {} : (o[k] ??= param()), set: () => true })
class Falso {
  state = 'suspended'; sampleRate = 100; destination = nodo(); parado = false; base = 0; desde = Date.now(); constructor() { contextos.push(this) }
  get currentTime() { return this.state === 'running' && !this.parado ? this.base + (Date.now() - this.desde) / 1000 : this.base }
  createBuffer = (_: number, n: number) => ({ getChannelData: () => new Float32Array(Math.ceil(n)) }); createConvolver = () => nodo(); createDynamicsCompressor = () => nodo(); createGain = () => nodo(); createBiquadFilter = () => nodo(); createOscillator = () => nodo(true); createBufferSource = () => nodo(true)
  resume = () => { if (toque) { this.state = 'running'; this.desde = Date.now(); return Promise.resolve() } return this.state === 'running' ? Promise.resolve() : new Promise<void>(() => {}) }
  close = () => { this.state = 'closed'; return Promise.resolve() }
}
const doc = new EventTarget() as EventTarget & { hidden: boolean }, ventana = new EventTarget()
let S: typeof import('../src/ui/sonido.ts'), quita: () => void
beforeEach(async () => {
  vi.useFakeTimers(); vi.resetModules(); contextos = []; notas = 0; toque = false; doc.hidden = false
  vi.stubGlobal('AudioContext', Falso); vi.stubGlobal('document', doc); vi.stubGlobal('navigator', {}); vi.stubGlobal('addEventListener', ventana.addEventListener.bind(ventana)); vi.stubGlobal('removeEventListener', ventana.removeEventListener.bind(ventana))
  S = await import('../src/ui/sonido.ts'); quita = S.escuchar()
})
afterEach(() => { quita(); vi.useRealTimers(); vi.unstubAllGlobals() })
const toca = async () => { toque = true; ventana.dispatchEvent(new Event('pointerup')); S.sonar('toque'); toque = false; await vi.advanceTimersByTimeAsync(50) }
const sale = async (deja: (c: Falso) => void) => { doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); deja(contextos.at(-1)!); await vi.advanceTimersByTimeAsync(60000); doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(1000) }

describe('sonido en la app instalada', () => {
  test('suena desde el primer toque', async () => { await toca(); expect(notas).toBeGreaterThan(0) })
  test('vuelve a sonar tras ir a otra app, con el audio interrumpido', async () => {
    await toca(); await sale((c) => { c.state = 'interrupted' }); notas = 0; await toca(); expect(notas).toBeGreaterThan(0)
  })
  test('si vuelve con el reloj parado, el siguiente toque hace uno nuevo', async () => {
    await toca(); await sale((c) => { c.base = c.currentTime; c.parado = true }); notas = 0; await toca(); expect(contextos).toHaveLength(2); expect(notas).toBeGreaterThan(0)
  })
  test('lo que no pudo sonar dormido no suena luego de golpe', async () => {
    await toca(); await sale((c) => { c.state = 'interrupted' }); notas = 0; for (let i = 0; i < 5; i++) S.sonar('mensaje'); await vi.advanceTimersByTimeAsync(5000); expect(notas).toBe(0); await toca(); expect(notas).toBe(2)
  })
})
