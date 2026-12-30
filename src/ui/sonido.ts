import { leerPref } from './contexto.tsx'

/* Sonidos hechos en el momento, sin archivos: piedra, metal y campana, con la reverberación de una sala grande.
   Todo sale de la misma escala para que cualquier combinación suene bien. */
let ctx: AudioContext | null = null, sala: GainNode, seco: GainNode, muerto = false
const vivo = () => ctx?.state === 'running' && !muerto
function abre() {
  if (ctx && (muerto || ctx.state === 'closed')) { void ctx.close().catch(() => {}); ctx = null }
  if (!ctx) {
    muerto = false; ctx = new AudioContext(); const c = ctx, n = c.sampleRate * 1.9, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.4 }
    const r = c.createConvolver(), lim = c.createDynamicsCompressor(); r.buffer = b; sala = c.createGain(); sala.gain.value = 0.55; seco = c.createGain(); seco.gain.value = 1.6; sala.connect(r).connect(lim); seco.connect(lim); lim.connect(c.destination)
  }
  // al volver de otra app, o tras una llamada, el iPhone lo deja en «interrupted», que no es «suspended»: cualquier cosa que no sea «running» hay que despertarla
  if (ctx.state !== 'running') void ctx.resume().catch(() => {}); return ctx
}
/** En una app instalada el audio sobrevive a los ratos en segundo plano, y a veces vuelve diciendo que suena con el reloj parado. Se comprueba, y si está así el siguiente toque hace uno nuevo */
function vuelve() {
  const c = ctx; if (!c || document.hidden || !leerPref().sonido) return
  if (c.state !== 'running') void c.resume().catch(() => {})
  setTimeout(() => { if (c !== ctx || document.hidden) return; const t = c.currentTime; setTimeout(() => { if (c === ctx && !document.hidden && c.currentTime === t) muerto = true }, 250) }, 350)
}
const sale = (g: GainNode, eco: number) => { g.connect(seco); const e = ctx!.createGain(); e.gain.value = eco; g.connect(e).connect(sala) }
/** Campana: parciales inarmónicos que se apagan antes cuanto más agudos */
function campana(f: number, vol: number, dura: number, en = 0, eco = 1) {
  const c = ctx!, t = c.currentTime + en, g = c.createGain(); g.gain.value = vol; sale(g, eco)
  for (const [m, a, d] of [[1, 1, 1], [2.002, 0.55, 0.7], [2.76, 0.32, 0.45], [4.07, 0.16, 0.28], [5.43, 0.12, 0.16], [8.2, 0.06, 0.08]] as const) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + 0.003); e.gain.exponentialRampToValueAtTime(0.0001, t + dura * d); o.connect(e).connect(g); o.start(t); o.stop(t + dura * d + 0.02) }
}
/** Golpe seco de piedra o de metal, según el filtro */
function golpe(f: number, vol: number, dura: number, q = 6, en = 0, eco = 0.25) {
  const c = ctx!, t = c.currentTime + en, n = Math.ceil(c.sampleRate * dura), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 5
  const s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; h.type = 'bandpass'; h.frequency.value = f; h.Q.value = q; g.gain.value = vol * 3.4 * Math.sqrt(q) /* el filtro se come casi toda la energía */; s.connect(h).connect(g); sale(g, eco); s.start(t)
}
const RE = 293.66, ESC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4], nota = (i: number) => RE * ESC[Math.max(0, Math.min(ESC.length - 1, i))]!
/** Segundo en que cae el golpe de un ascenso: la imagen usa el mismo */
export const GOLPE = 1.3
let ultimo = 0, grande = 0
const SONES = {
  toque: () => { golpe(1900, 0.5, 0.035); golpe(420, 0.35, 0.05, 3) },
  ir: () => { golpe(900, 0.5, 0.05, 4); campana(nota(5), 0.03, 0.5, 0.01) },
  rueda: () => golpe(3200, 0.26, 0.014, 9, 0, 0.1),
  muesca: () => golpe(1250, 0.1, 0.022, 8, 0, 0.4),
  marca: () => { campana(nota(5), 0.05, 0.5); golpe(2400, 0.4, 0.03) },
  desmarca: () => { campana(nota(2), 0.03, 0.3); golpe(700, 0.4, 0.04) },
  /** cada serie, una nota más arriba */ serie: (k = 0) => { golpe(180, 0.9, 0.12, 1.4); golpe(5200, 0.35, 0.05, 5); campana(nota(k), 0.13, 2.1); campana(nota(k) * 2, 0.04, 1.3, 0.05) },
  ejercicio: () => { [0, 3, 5].forEach((k, i) => campana(nota(k), 0.1, 2.2, i * 0.09)); golpe(160, 0.9, 0.16, 1.2) },
  record: () => { [0, 2, 3, 5, 7, 8].forEach((k, i) => campana(nota(k), 0.1, 2.6, i * 0.075)); golpe(6000, 0.16, 0.3, 2, 0.4, 1) },
  final: () => { campana(RE / 2, 0.2, 5); campana(RE / 4, 0.2, 6); [0, 3, 5, 8, 10].forEach((k, i) => campana(nota(k), 0.08, 3.4, 0.35 + i * 0.13)) },
  /** el disco se calienta (trueno que crece), cae el golpe a los 1,3 s y suena el acorde entero */
  ascenso: () => { for (let i = 0; i < 9; i++) golpe(58 + i * 6, 0.16 + i * 0.07, 0.3, 1.1, i * 0.14, 0.5); golpe(4200, 0.12, 0.5, 1.2, 0.8, 1); golpe(74, 1.6, 0.5, 0.9, GOLPE, 0.7); golpe(2100, 0.9, 0.09, 3, GOLPE, 1); campana(RE / 4, 0.26, 7, GOLPE); campana(RE / 2, 0.2, 6, GOLPE); [0, 3, 5, 7, 8, 10].forEach((k, i) => campana(nota(k), 0.085, 3.8, GOLPE + 0.12 + i * 0.1)); golpe(7000, 0.2, 0.7, 1.6, GOLPE + 0.02, 1) },
  descanso: () => { campana(nota(3), 0.2, 2.4); campana(nota(5), 0.2, 2.8, 0.22); campana(nota(3), 0.14, 2.4, 0.9); campana(nota(5), 0.14, 2.8, 1.12) },
  cuenta: () => golpe(2200, 0.7, 0.03, 10),
  mensaje: () => { campana(nota(3), 0.06, 0.8); campana(nota(6), 0.06, 1, 0.08) },
  aviso: () => { campana(nota(1), 0.06, 0.7); campana(nota(0), 0.06, 0.9, 0.12) },
  abre: () => { campana(RE / 2, 0.1, 3.6); campana(nota(3), 0.05, 2.8, 0.12); campana(nota(5), 0.05, 3, 0.24) },
} as const
export type Son = keyof typeof SONES
const VIBRA: Partial<Record<Son, number | number[]>> = { rueda: 5, serie: 18, ejercicio: [20, 50, 30], record: [20, 40, 20, 40, 60], final: [30, 60, 90], ascenso: [12, 180, 14, 150, 18, 120, 24, 90, 30, 60, 40, 330, 220], descanso: [180, 90, 180], marca: 10 }
export function sonar(q: Son, k?: number) {
  const t = performance.now(); if ((q === 'rueda' || q === 'muesca') && t - ultimo < 28) return; if (q === 'rueda' || q === 'muesca') ultimo = t
  if (q === 'aviso' && t - grande < 900) return; if (q === 'ascenso' || q === 'record' || q === 'final' || q === 'ejercicio' || q === 'serie') grande = t // un aviso no pisa una celebración
  const v = VIBRA[q], pr = leerPref(); if (v && pr.vibra) navigator.vibrate?.(v); if (!pr.sonido) return
  try {
    const c = abre(), toca = () => (SONES[q] as (k?: number) => void)(k)
    if (vivo()) toca(); else void c.resume().then(() => { if (c === ctx && performance.now() - t < 700) toca() }).catch(() => {}) // dormido no se encola: al despertar sonaría todo de golpe
  } catch { /* sin audio */ }
}
/** El navegador solo deja sonar tras un toque: el primero abre el audio, y de paso cada control tiene su sonido */
export function escuchar() {
  const pulsa = () => { if (leerPref().sonido) try { abre() } catch { /* sin audio */ } }
  const f = (e: MouseEvent) => { const b = (e.target as Element).closest?.<HTMLElement>('button, a[href], select, summary'); if (!b || (b as HTMLButtonElement).disabled) return; const s = b.dataset.son; if (s === 'no') return; sonar((s as Son) ?? (b.getAttribute('role') === 'checkbox' ? (b.getAttribute('aria-checked') === 'true' ? 'desmarca' : 'marca') : b.closest('.nav, .pestanas') ? 'ir' : 'toque')) }
  // con el dedo, el permiso para sonar lo da levantarlo, no apoyarlo
  const T = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const, V = ['pageshow', 'focus'] as const
  T.forEach((e) => addEventListener(e, pulsa, { passive: true, capture: true })); V.forEach((e) => addEventListener(e, vuelve)); document.addEventListener('visibilitychange', vuelve); addEventListener('click', f, true)
  return () => { T.forEach((e) => removeEventListener(e, pulsa, true)); V.forEach((e) => removeEventListener(e, vuelve)); document.removeEventListener('visibilitychange', vuelve); removeEventListener('click', f, true) }
}
