import { useLayoutEffect, useRef, type RefObject } from 'react'
import { motor } from '../escena/motor.ts'

/* Cómo se mueve SAYAGO. La estatua es el decorado y no se va nunca; lo que cambia es la hoja que tiene delante.
   Las pantallas se empujan en el sentido en que se camina, lo que se abre sale de donde se ha tocado y vuelve ahí al cerrarse.
   El texto no se funde al entrar: llega entero y se puede leer desde el primer fotograma. Con «menos movimiento», nada de esto ocurre. */
const CURVA = 'cubic-bezier(0.32, 0.72, 0, 1)', SALE = 'cubic-bezier(0.5, 0, 0.9, 0.6)'
const quieto = () => motor.quieto || document.hidden
/** Lo que se despide se va cuando acaba su animación o, si el navegador la tiene parada (pestaña tapada, segundo plano), cuando debería haber acabado. Sin esto la pantalla vieja se quedaba encima de la nueva y parecía que el enlace no respondía */
const alAcabar = (an: Animation, dur: number, fin: () => void) => {
  let ya = false, h = 0, t = an.currentTime
  const f = () => { if (ya) return; ya = true; clearTimeout(h); fin() }, mira = () => { const a = an.currentTime; if (a === t || an.playState !== 'running') return f(); t = a; h = window.setTimeout(mira, 400) } // en un móvil lento sigue avanzando: se espera
  h = window.setTimeout(mira, dur + 350); an.onfinish = f
}
/** Cómo desplazarse hasta algo: a quien pide calma, de golpe */
export const desliza = (): ScrollBehavior => motor.quieto ? 'auto' : 'smooth'
const ancho = () => innerWidth >= 900
type Lado = 1 | -1

/* ——— Hacia dónde se camina ——— */
const ZONAS: Record<string, number> = { hoy: 0, dia: 0, cuestionario: 0, permiso: 0, equipo: 0, entreno: 1, dieta: 2, cuerpo: 3, medidas: 3.5, progreso: 4, revision: 5, mensajes: 6, biblioteca: 7, ajustes: 8 }
const PESTANAS = ['', 'rutina', 'dieta', 'seguimiento', 'progreso', 'cuerpo', 'revision', 'tareas', 'mensajes', 'ficha']
export function sentido(de: string, a: string): { d: Lado; zona: boolean } {
  const p = de.split('/').filter(Boolean), q = a.split('/').filter(Boolean), z = (ZONAS[q[0] ?? ''] ?? 0) - (ZONAS[p[0] ?? ''] ?? 0)
  if (z) return { d: z > 0 ? 1 : -1, zona: true }
  if (q[0] === 'equipo' && p[1] && p[1] === q[1] && p[2] !== q[2]) return { d: PESTANAS.indexOf(q[2] ?? '') > PESTANAS.indexOf(p[2] ?? '') ? 1 : -1, zona: false }
  const h = (x: string[]) => x.length + (/^(dia|cuestionario|permiso)$/.test(x[0] ?? '') ? 1 : 0)
  return { d: h(q) < h(p) ? -1 : 1, zona: false }
}

/* ——— Lo que se recuerda de la pantalla antes de que cambie ——— */
interface Caja { x: number; y: number; w: number; h: number }
const cajaDe = (e: HTMLElement): Caja => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight })
let antes: { ruta: string; hoja: HTMLElement | null; caja: Caja | null; sujeto: Caja | null } = { ruta: location.pathname, hoja: null, caja: null, sujeto: null }
let camino: { d: Lado; zona: boolean } = { d: 1, zona: false }
const alturas = new WeakMap<Element, number>()
let toque: { el: HTMLElement; caja: DOMRect; t: number } | null = null
const HOJA = 'main.hoja, main.marcha'
/** wouter avisa de cada cambio de dirección antes de que React toque la pantalla: ahí se toma la medida de lo que se va */
const recuerda = () => {
  const h = document.querySelector<HTMLElement>(`.app > :is(${HOJA}):not([data-sale])`), s = document.querySelector<HTMLElement>('.app > .sujeto:not([data-sale])')
  if (location.pathname !== antes.ruta) camino = sentido(antes.ruta, location.pathname)
  antes = { ruta: location.pathname, hoja: h, caja: h && cajaDe(h), sujeto: s && cajaDe(s) }
}

/* ——— Cascada: lo que llega se va posando pieza a pieza ——— */
const enVista = (e: Element) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0 }
const abre1 = (es: Element[]): Element[] => es.length === 1 && es[0]!.children.length > 1 && !es[0]!.matches('ul, ol, dl, form') ? [...es[0]!.children] : es
function posa(es: Element[], eje: 'x' | 'y', d: Lado, base = 22, mas = 15, dur = 620) {
  es.filter((e) => e instanceof HTMLElement && !e.matches('.hueco, dialog, [data-sale]') && enVista(e)).slice(0, 10).forEach((e, i) => { const q = d * (base + i * mas) + 'px'; e.animate({ translate: [eje === 'x' ? `${q} 0` : `0 ${q}`, '0 0'] }, { duration: dur + i * 25, easing: CURVA }) })
}
const piezas = (h: HTMLElement) => [...abre1([...h.querySelectorAll(':scope .portada-texto > *')]), ...h.querySelectorAll(':scope .heroe > div > *'), ...abre1([...h.querySelectorAll(':scope .losa-hoja > .entra > *, :scope > .cuerpo-hoja > .entra > *')]), ...h.querySelectorAll(':scope > .pie-hoja > *')]
let ultimoCambio = 0
/** Cambia el contenido sin cambiar de pantalla (una pestaña, un día): solo se mueve lo que hay debajo de lo tocado */
export function cambia(desde: HTMLElement, d: Lado) {
  if (quieto()) return; ultimoCambio = performance.now(); const es: Element[] = []; let e: HTMLElement | null = desde
  while (e && !e.matches('main, dialog, .app')) { let s = e.nextElementSibling; while (s) { es.push(...abre1([s])); s = s.nextElementSibling } e = e.parentElement }
  posa(es, 'x', d, 26, 10, 480)
}

/* ——— De una pantalla a otra ——— */
let curso: { hoja: HTMLElement; eje: string; desde: number; an: Animation; fin: () => void } | null = null
const velo = (e: HTMLElement) => { e.inert = true; e.setAttribute('aria-hidden', 'true'); e.dataset.sale = '' }
/** El nodo que React acaba de soltar vuelve a la pantalla solo para despedirse: es él, con sus fotos y su desplazamiento, no una copia */
function espectro(app: HTMLElement, e: HTMLElement, c: Caja | null, delante: boolean) {
  velo(e); if (c) Object.assign(e.style, { position: 'absolute', gridArea: 'auto', margin: '0', left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' })
  if (delante) app.append(e); else app.prepend(e)
  for (const s of [e, ...e.querySelectorAll('.cuerpo-hoja, .pestanas')]) { const v = alturas.get(s); if (v) s.scrollTop = v }
}
const progreso = (a: Animation) => (a.effect as KeyframeEffect | null)?.getComputedTiming().progress ?? 1
function empuja(app: HTMLElement, va: HTMLElement, viene: HTMLElement, sujetoVa?: HTMLElement, sujetoViene?: HTMLElement) {
  const { d, zona } = camino, amplio = ancho(), eje = amplio && zona ? 'Y' : 'X', suya = antes.hoja === va
  // si aún venía de camino, sigue desde donde estaba: se puede cambiar de idea a medio paso
  let base = 0; if (curso) { if (curso.hoja === va && curso.eje === eje) base = curso.desde * (1 - progreso(curso.an)); curso.fin() }
  const c = suya && antes.caja ? antes.caja : cajaDe(viene), habia = !!sujetoVa || !!app.querySelector(':scope > .sujeto:not([data-sale])') && !sujetoViene
  if (sujetoVa) espectro(app, sujetoVa, antes.sujeto, true); espectro(app, va, c, habia)
  const dur = amplio ? 620 : 500, op = { duration: dur, easing: CURVA, fill: 'both' as const }
  // en el ordenador la hoja no puede pasar por encima del menú ni de la cabecera: se recorta en su propio borde
  const pone = (p: number) => ({ transform: `translate${eje}(${p}%)`, ...(amplio && { clipPath: p < 0 ? (eje === 'X' ? `inset(0 0 0 ${-p}%)` : `inset(${-p}% 0 0 0)`) : 'inset(0 0 0 0)' }) }), mueve = (e: HTMLElement, a: number, b: number) => e.animate([pone(a), pone(b)], op)
  const fuera = [mueve(va, base, -d * 100), ...(sujetoVa ? [mueve(sujetoVa, base, -d * 100)] : [])], an = mueve(viene, base + d * 100, 0); if (sujetoViene) mueve(sujetoViene, base + d * 100, 0).onfinish = function () { (this as Animation).cancel() }
  const este = curso = { hoja: viene, eje, desde: base + d * 100, an, fin: () => { fuera.forEach((q) => q.cancel()); an.cancel(); va.remove(); sujetoVa?.remove(); if (curso === este) { curso = null; motor.hoja = null } motor.despierta() } }
  motor.hoja = viene; motor.destello(); motor.despierta(dur + 200); alAcabar(an, dur, () => { if (curso === este) este.fin(); else va.remove() }); posa(piezas(viene), eje === 'X' ? 'x' : 'y', d)
}
/** «Empezar» no abre una pantalla: el propio botón se pone al rojo, crece y al enfriarse es el gimnasio */
function telon(app: HTMLElement, va: HTMLElement, viene: HTMLElement) {
  curso?.fin(); const b = toque && performance.now() - toque.t < 2500 && toque.caja.width ? toque.caja : new DOMRect(20, innerHeight * 0.6, innerWidth - 40, 60), t = document.createElement('div')
  espectro(app, va, antes.hoja === va ? antes.caja : null, true); viene.style.visibility = 'hidden'; t.className = 'telon'; velo(t); app.append(t)
  const borde = `inset(${b.top}px ${innerWidth - b.right}px ${innerHeight - b.bottom}px ${b.left}px round 16px)`
  t.style.setProperty('--x', b.left + b.width / 2 + 'px'); t.style.setProperty('--y', b.top + b.height / 2 + 'px'); t.innerHTML = '<i></i><i></i>'
  const op = { duration: 500, fill: 'both' as const }, an = t.animate({ clipPath: [borde, 'inset(0px 0px 0px 0px round 0px)'] }, { ...op, easing: 'cubic-bezier(0.6, 0, 0.1, 1)' }); t.firstElementChild!.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], op); t.lastElementChild!.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], op)
  let hecho = false; const este = curso = { hoja: viene, eje: 'T', desde: 0, an, fin: () => { hecho = true; viene.style.visibility = ''; va.remove(); t.remove(); if (curso === este) curso = null; motor.despierta() } }
  setTimeout(() => { if (viene.style.visibility) este.fin() }, 1600) // pase lo que pase, el entreno se ve
  an.onfinish = () => { if (hecho) return; viene.style.visibility = ''; va.remove(); if (curso === este) curso = null; t.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease-out', fill: 'both' }).onfinish = () => t.remove(); setTimeout(() => t.remove(), 800); losas(viene).forEach((e, i) => e.animate({ translate: [`0 ${90 + i * 50}px`, '0 0'] }, { duration: 640, easing: CURVA })) }
}
const losas = (m: HTMLElement) => [...m.querySelectorAll<HTMLElement>('.vista > .losa, :scope > .bajo')]
/** De un ejercicio a otro: el plató se queda y cambia la losa de los kilos, hacia arriba o hacia abajo según se avance */
function relevo(app: HTMLElement, va: HTMLElement, viene: HTMLElement) {
  curso?.fin(); const d: Lado = +(viene.dataset.n ?? 0) < +(va.dataset.n ?? 0) ? -1 : 1, l = va.querySelector<HTMLElement>('.vista > .losa'); if (!l) return
  velo(va); va.classList.add('solo-losa'); Object.assign(va.style, { position: 'absolute', inset: '0', gridArea: 'auto' }); app.append(va)
  const op = { duration: 460, easing: CURVA, fill: 'both' as const }, h = l.offsetHeight + 60, an = l.animate({ transform: ['none', `translateY(${h}px)`] }, { ...op, duration: 300, easing: SALE })
  const nueva = losas(viene).map((e) => e.animate({ translate: [`0 ${h}px`, '0 0'] }, { ...op, delay: 170 })), este = curso = { hoja: viene, eje: 'R', desde: 0, an, fin: () => { va.remove(); nueva.forEach((q) => q.cancel()); if (curso === este) curso = null } }
  alAcabar(an, 300, () => va.remove()); nueva[0]?.finished.then(este.fin, () => {}); setTimeout(() => { if (curso === este) este.fin() }, 1000); posa([...viene.querySelectorAll('.losa > *')], 'y', d, 10, 9, 640)
}
/** Salir del entreno: la hoja baja y detrás está todo como se dejó */
function baja(app: HTMLElement, va: HTMLElement, viene: HTMLElement) {
  curso?.fin(); espectro(app, va, { x: 0, y: 0, w: app.clientWidth, h: app.clientHeight }, true); va.classList.add('tapa')
  const an = va.animate({ transform: ['none', 'translateY(100%)'] }, { duration: 460, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' }), este = curso = { hoja: viene, eje: 'B', desde: 0, an, fin: () => { va.remove(); if (curso === este) curso = null; motor.despierta() } }; alAcabar(an, 460, este.fin); posa(piezas(viene), 'y', -1, 16, 10)
}
/** Barras y avisos: entran y salen por su borde */
const BORDES: [string, (e: HTMLElement) => string][] = [['.nav', () => ancho() ? '-100% 0' : '0 100%'], ['.cabecera-app', () => '0 -100%'], ['.siguiente', () => '0 160%'], ['.aviso-flota', () => '-50% -180%']]
const bordeDe = (e: HTMLElement) => BORDES.find(([s]) => e.matches(s))?.[1](e)
const reposo = (e: HTMLElement) => e.matches('.aviso-flota') ? '-50% 0' : '0 0'

function mira(app: HTMLElement) {
  new MutationObserver((ms) => {
    const el = (ns: NodeList) => [...ns].filter((n): n is HTMLElement => n instanceof HTMLElement && n.dataset.sale === undefined), sale = ms.flatMap((m) => el(m.removedNodes)).filter((e) => !e.isConnected), entra = ms.flatMap((m) => el(m.addedNodes)).filter((e) => e.isConnected)
    if (!sale.length && !entra.length) return
    if (quieto()) { curso?.fin(); return }
    const de = (es: HTMLElement[], s: string) => es.find((e) => e.matches(s)), va = de(sale, HOJA), viene = de(entra, HOJA)
    if (viene) {
      const m0 = va?.matches('.marcha'), m1 = viene.matches('.marcha')
      if (!va || va.getAttribute('aria-label') === 'Cargando') posa(piezas(viene), 'y', 1, 24, 16)
      else if (m0 && m1) relevo(app, va, viene); else if (m1) telon(app, va, viene); else if (m0) baja(app, va, viene)
      else empuja(app, va, viene, de(sale, '.sujeto'), de(entra, '.sujeto'))
    }
    for (const e of entra) { const b = bordeDe(e); if (b) e.animate({ translate: [b, reposo(e)] }, { duration: 520, delay: e.matches('.nav, .cabecera-app') ? 120 : 0, easing: e.matches('.aviso-flota') ? 'cubic-bezier(0.3, 1.3, 0.5, 1)' : CURVA, fill: 'backwards' }) }
    for (const e of sale) { const b = bordeDe(e); if (!b) continue; velo(e); app.append(e); alAcabar(e.animate({ translate: [reposo(e), b] }, { duration: 280, easing: SALE, fill: 'both' }), 280, () => e.remove()) }
  }).observe(app, { childList: true })
}
/** Entrar y salir de la cuenta: la puerta baja y detrás está la app */
function puerta(raiz: HTMLElement) {
  const busca = (e: Node) => { if (e instanceof HTMLElement && e.matches('.app') && e.dataset.sale === undefined) mira(e) }
  raiz.childNodes.forEach(busca)
  const o = new MutationObserver((ms) => {
    const sale = ms.flatMap((m) => [...m.removedNodes]).find((e): e is HTMLElement => e instanceof HTMLElement && e.matches('.acceso, .app') && e.dataset.sale === undefined && !e.isConnected), entra = ms.flatMap((m) => [...m.addedNodes]).find((e): e is HTMLElement => e instanceof HTMLElement && e.matches('.acceso, .app') && e.dataset.sale === undefined)
    if (entra) busca(entra); if (!entra || quieto()) return
    if (sale) { velo(sale); sale.style.zIndex = '20'; raiz.append(sale); const v = alturas.get(sale); if (v) sale.scrollTop = v; alAcabar(sale.animate({ transform: ['none', 'translateY(100%)'] }, { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' }), 520, () => sale.remove()) }
    const h = entra.querySelector<HTMLElement>(HOJA); if (h) posa(piezas(h), 'y', 1, 40, 22, 760); const n = entra.querySelector<HTMLElement>('.nav'); n?.animate({ translate: [ancho() ? '-100% 0' : '0 100%', '0 0'] }, { duration: 640, delay: 160, easing: CURVA, fill: 'backwards' })
  })
  o.observe(raiz, { childList: true }); return () => o.disconnect()
}
export function arrancar() {
  const f = recuerda, cl = (e: Event) => { const b = (e.target as Element | null)?.closest?.<HTMLElement>('button, a, [role=button]'); if (b) toque = { el: b, caja: b.getBoundingClientRect(), t: performance.now() } }, sc = (e: Event) => { const t = e.target; if (t instanceof Element) alturas.set(t, t.scrollTop) }
  for (const n of ['pushState', 'replaceState', 'popstate']) addEventListener(n, f, true); document.addEventListener('click', cl, true); document.addEventListener('scroll', sc, { capture: true, passive: true })
  const q = puerta(document.getElementById('raiz')!)
  return () => { for (const n of ['pushState', 'replaceState', 'popstate']) removeEventListener(n, f, true); document.removeEventListener('click', cl, true); document.removeEventListener('scroll', sc, true); q() }
}
/** Misma pantalla con otra dirección (una pestaña de Progreso): cambia el contenido, no la hoja */
export function mismaHoja() {
  const h = antes.hoja; if (quieto() || !h?.isConnected || h.dataset.sale !== undefined || performance.now() - ultimoCambio < 80) return
  posa(piezas(h).filter((e) => !e.matches('.segmento')), 'x', camino.d, 26, 10, 480)
}

/* ——— Diálogos ——— */
const escenaDe = (d: HTMLElement) => d.querySelector<HTMLElement>('.demo-escena, .video')
/** La hoja encogida hasta que su escena coincide con la foto tocada */
function encoge(d: HTMLElement, D: DOMRect, foto: HTMLElement) {
  const s = escenaDe(d), T = foto.getBoundingClientRect(); if (!s || !T.width || T.bottom < 0 || T.top > innerHeight) return null
  const E = s.getBoundingClientRect(), k = Math.max(T.width / E.width, T.height / E.height), cx = E.left - D.left + E.width / 2, cy = E.top - D.top + E.height / 2, w = T.width / k / 2, h = T.height / k / 2
  return { transform: `translate(${T.left + T.width / 2 - D.left - cx * k}px, ${T.top + T.height / 2 - D.top - cy * k}px) scale(${k})`, clipPath: `inset(${cy - h}px ${D.width - cx - w}px ${D.height - cy - h}px ${cx - w}px round ${12 / k}px)` }
}
const LLENO = (r: string) => ({ transform: 'none', clipPath: `inset(0px 0px 0px 0px round ${r})` })
/** Abre: si se ha tocado una foto, la foto crece hasta ser el vídeo; si no, la hoja sube desde el borde */
export function abre(d: HTMLDialogElement): HTMLElement | null {
  if (quieto()) return null
  const foto = d.matches('.cine') && toque && performance.now() - toque.t < 1500 ? toque.el.closest('.ver-foto')?.querySelector<HTMLElement>('img, canvas') ?? null : null, D = d.getBoundingClientRect(), de = foto && encoge(d, D, foto)
  if (foto && de) { d.style.transformOrigin = '0 0'; foto.style.visibility = 'hidden'; d.animate([de, LLENO(ancho() ? '22px' : '22px 22px 0px 0px')], { duration: 520, easing: CURVA }).onfinish = () => { d.style.transformOrigin = '' }; return foto }
  if (ancho()) d.animate([{ transform: 'translateY(26px) scale(0.95)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], { duration: 440, easing: CURVA }); else d.animate({ transform: ['translateY(100%)', 'none'] }, { duration: 500, easing: CURVA })
  return null
}
/** Se llama con el diálogo aún en pantalla; lo devuelto se ejecuta cuando React ya lo ha soltado */
export function cierra(d: HTMLDialogElement, foto: HTMLElement | null) {
  if (quieto() || !d.isConnected) return () => { if (foto) foto.style.visibility = '' }
  const D = d.getBoundingClientRect(), y = d.scrollTop, estilo = d.style.cssText
  return () => {
    if (d.isConnected && d.open) return
    if (!D.width) { if (foto) foto.style.visibility = ''; return }
    const f = document.createElement('div'); f.className = 'velo-sale'; velo(f); velo(d); d.style.cssText = estilo; Object.assign(d.style, { position: 'fixed', zIndex: '41', inset: 'auto', margin: '0', left: D.left + 'px', top: D.top + 'px', width: D.width + 'px', height: D.height + 'px', maxHeight: 'none', translate: 'none', transformOrigin: '0 0' })
    d.querySelector('.demo-escena')?.removeAttribute('data-listo'); d.setAttribute('open', ''); document.body.append(f, d); d.scrollTop = y
    const a = foto?.isConnected ? encoge(d, D, foto) : null, fin = () => { d.remove(); f.remove(); if (foto) foto.style.visibility = '' }
    f.animate({ opacity: [1, 0] }, { duration: a ? 360 : 260, easing: 'ease-out', fill: 'both' })
    const an = a ? d.animate([LLENO('22px'), a], { duration: 400, easing: CURVA, fill: 'both' }) : ancho() ? d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(14px) scale(0.97)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'both' }) : d.animate({ transform: ['none', `translateY(${innerHeight - D.top + 40}px)`] }, { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.8, 0.7)', fill: 'both' })
    alAcabar(an, 400, fin); an.oncancel = fin
  }
}
/** En el móvil la hoja se baja con el dedo: acompaña, y si se suelta lejos o con fuerza se cierra */
export function tira(d: HTMLDialogElement, cerrar: () => void) {
  let y0 = 0, x0 = 0, t0 = 0, va: boolean | null = false, dy = 0
  const ini = (e: TouchEvent) => {
    const t = e.target as HTMLElement, asa = !!t.closest('.asa'); va = false; if (ancho() || e.touches.length > 1) return
    if (!asa) { if (d.scrollTop > 0 || t.closest('input, textarea, select, canvas, .demo-escena, .curva, .relieve, .esfera')) return; for (let q: HTMLElement | null = t; q && q !== d; q = q.parentElement) if (q.scrollTop > 0) return }
    va = null; y0 = e.touches[0]!.clientY; x0 = e.touches[0]!.clientX; t0 = e.timeStamp; dy = 0
  }, mueve = (e: TouchEvent) => {
    if (va === false) return; const p = e.touches[0]!, q = p.clientY - y0; if (va === null) { if (Math.abs(q) < 7 && Math.abs(p.clientX - x0) < 7) return; if (q <= 0 || Math.abs(p.clientX - x0) > q) { va = false; return } va = true; y0 = p.clientY }
    if (e.cancelable) e.preventDefault(); dy = Math.max(0, p.clientY - y0); d.style.translate = `0 ${dy}px`; d.style.setProperty('--ida', String(Math.min(1, dy / 420)))
  }, fin = (e: TouchEvent) => {
    if (va !== true) return; va = false; const v = dy / Math.max(1, e.timeStamp - t0); if (dy > 130 || (dy > 30 && v > 0.55)) return cerrar()
    const de = d.style.translate; d.style.translate = ''; d.style.removeProperty('--ida'); if (!quieto()) d.animate({ translate: [de, '0 0'] }, { duration: 380, easing: CURVA })
  }
  d.addEventListener('touchstart', ini, { passive: true }); d.addEventListener('touchmove', mueve, { passive: false }); d.addEventListener('touchend', fin); d.addEventListener('touchcancel', fin)
  return () => { d.removeEventListener('touchstart', ini); d.removeEventListener('touchmove', mueve); d.removeEventListener('touchend', fin); d.removeEventListener('touchcancel', fin) }
}

/* ——— Lo elegido se desliza ——— */
/** Mueve `.corre` debajo de la opción elegida. Con `cascada`, lo de debajo entra por el lado hacia el que se ha ido */
export function useRiel<T extends HTMLElement>(clave: unknown, cascada = false): RefObject<T | null> {
  const r = useRef<T>(null), prev = useRef(-1)
  useLayoutEffect(() => {
    const el = r.current, c = el?.querySelector<HTMLElement>(':scope > .corre'); if (!el || !c) return
    const os = [...el.children].filter((q) => q !== c), a = os.find((q) => q.matches("[aria-pressed='true'], [aria-current]")) as HTMLElement | undefined, i = a ? os.indexOf(a) : -1, p = prev.current; prev.current = i
    const pon = () => { c.style.opacity = a ? '1' : '0'; if (a) { c.style.left = a.offsetLeft + 'px'; c.style.right = el.clientWidth - a.offsetLeft - a.offsetWidth + 'px'; c.style.top = a.offsetTop + 'px'; c.style.height = a.offsetHeight + 'px' } }
    // el borde que va por delante corre más que el de detrás: la pastilla se estira y se recoge
    c.dataset.va = p < 0 || i < 0 ? 'no' : i > p ? 'fin' : 'ini'; pon(); if (cascada && p >= 0 && i >= 0 && p !== i) cambia(el, i > p ? 1 : -1)
    const o = new ResizeObserver(() => { if (a && Math.abs(parseFloat(c.style.left) - a.offsetLeft) + Math.abs(parseFloat(c.style.top) - a.offsetTop) + Math.abs(c.offsetHeight - a.offsetHeight) > 1) c.dataset.va = 'no'; pon() }); o.observe(el); if (a) o.observe(a); return () => o.disconnect()
  }, [clave]) // eslint-disable-line
  return r
}
