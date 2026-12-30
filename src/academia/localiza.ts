import type { Paso, Sitio } from './tipos.ts'

const DE: Record<string, string> = { boton: 'button, [role=button], summary', enlace: 'a[href]', campo: 'input, textarea, select', titulo: 'h1, h2, h3, h4', seccion: 'h1, h2, h3, h4', toca: 'button, [role=button], summary, a[href]' }
export const llano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
/** El nombre con el que lo anuncia un lector de pantalla */
export const nombre = (e: Element) => e.getAttribute('aria-label') || (e as HTMLInputElement).labels?.[0]?.textContent || e.textContent || e.getAttribute('placeholder') || ''
export const seVe = (e: Element) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[data-academia], [data-sale], .velo-sale') }
/** La ventana que está encima. Las que se están cerrando ya no son modales. */
export const encima = (): HTMLElement | null => { const d = [...document.querySelectorAll<HTMLElement>('dialog:modal')]; return d.at(-1) ?? null }

function uno(s: Sitio): HTMLElement | null {
  const raiz: ParentNode = encima() ?? document
  if (s.startsWith('#')) return [...raiz.querySelectorAll<HTMLElement>(`[data-tour-id="${s.slice(1)}"]`)].find(seVe) ?? null
  const i = s.indexOf(':'), tipo = s.slice(0, i), q = s.slice(i + 1)
  if (tipo === 'css') return [...raiz.querySelectorAll<HTMLElement>(q)].find(seVe) ?? null
  const k = llano(q), xs = [...raiz.querySelectorAll<HTMLElement>(DE[tipo]!)].filter(seVe).map((e) => [e, llano(nombre(e))] as const)
  const e = (xs.find(([, n]) => n === k) ?? xs.find(([, n]) => n.startsWith(k)) ?? xs.find(([, n]) => n.includes(k)))?.[0] ?? null
  if (!e || tipo !== 'seccion') return e
  // el bloque entero que encabeza ese título, si no ocupa toda la hoja
  const c = e.closest<HTMLElement>('section, article, li, details'); return c && c.querySelector('h1') === null ? c : e.parentElement && e.parentElement.childElementCount < 9 && !e.parentElement.matches('.entra, .pila.ancha') ? e.parentElement : e
}
export function busca(s: Sitio | Sitio[] | undefined): HTMLElement | null {
  for (const q of typeof s === 'string' ? [s] : s ?? []) { const e = uno(q); if (e) return e }
  return null
}
export const espera = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
export async function aguarda(s: Sitio | Sitio[], ms: number, vivo: () => boolean = () => true): Promise<HTMLElement | null> {
  for (const t0 = performance.now(); vivo();) { const e = busca(s); if (e) return e; if (performance.now() - t0 > ms) return null; await espera(60) }
  return null
}
/** Mientras es el propio recorrido quien pulsa, la guardia de toques lo deja pasar */
export const mano = { sola: false }
const igual = (a: string, b: string) => { const n = (t: string) => t.trim().replace(',', '.'); return n(a) === n(b) || (n(a) !== '' && !isNaN(+n(a)) && +n(a) === +n(b)) || llano(a) === llano(b) }
export function cumple(p: Paso, e: HTMLElement): boolean {
  const h = p.haz; if (!h || h === 'pulsa') return false
  if ('elige' in h) { const s = e as HTMLSelectElement; return llano(s.selectedOptions?.[0]?.textContent ?? '').startsWith(llano(h.elige)) }
  const v = (e as HTMLInputElement).value; return h.libre ? v.trim().length > 1 : igual(v, h.escribe)
}
function pon(e: HTMLElement, v: string) {
  const P = e instanceof HTMLSelectElement ? HTMLSelectElement : e instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(P.prototype, 'value')!.set!.call(e, v)
  e.dispatchEvent(new Event(P === HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}
/** Hace el paso igual que lo haría un dedo: sobre los mismos botones y campos */
export function actua(p: Paso, e: HTMLElement) {
  mano.sola = true
  try {
    if (p.haz === 'pulsa') { if (e.click) e.click(); else e.dispatchEvent(new MouseEvent('click', { bubbles: true })) } // los trazos de un dibujo no tienen click()
    else if (p.haz && 'elige' in p.haz) { const q = p.haz.elige, o = [...(e as HTMLSelectElement).options].find((x) => llano(x.textContent ?? '').startsWith(llano(q))); if (o) pon(e, o.value) }
    else if (p.haz) { e.focus({ preventScroll: true }); pon(e, p.haz.escribe) }
  } finally { mano.sola = false }
}
