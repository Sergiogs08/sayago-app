import { useLayoutEffect, useRef } from 'react'

/** Cómo se parte un nombre para un cartel: hasta tres líneas, sin dejar sueltas las palabras cortas. Una letra o un número al final («Torso A») va en la última línea, en el color de acento. */
export function parte(t: string): { ls: string[]; letra: string } {
  const w = t.trim().split(/\s+/), fin = w.length > 1 && /^[A-Z0-9]$/.test(w.at(-1)!) ? w.pop()! : '', ls: string[] = []; let cuelga = ''
  for (const q of w) { if (/^[A-Z0-9],?$/.test(q) && ls.length && !cuelga) { ls[ls.length - 1] += ' ' + q; continue } if (q.length <= 2 && q !== w.at(-1)) { cuelga += q + ' '; continue } const l = cuelga + q; cuelga = ''; if (ls.length && (ls.at(-1) + ' ' + l).length <= 9) ls[ls.length - 1] += ' ' + l; else ls.push(l) }
  while (ls.length > 3) { let k = 0; for (let i = 1; i < ls.length - 1; i++) if ((ls[i]! + ls[i + 1]!).length < (ls[k]! + ls[k + 1]!).length) k = i; ls.splice(k, 2, ls[k] + ' ' + ls[k + 1]) }
  return { ls, letra: fin }
}
/** Titular de cartel: cada línea ocupa el ancho que hay. Es lo que hace reconocible una pantalla de SAYAGO sin ver el logotipo */
export function Cartelon({ t, tope = 178, minimo = 44, clase }: { t: string; /** altura máxima de la letra, en px */ tope?: number; minimo?: number; clase?: string }) {
  const r = useRef<HTMLHeadingElement>(null), { ls, letra } = parte(t)
  useLayoutEffect(() => {
    const h = r.current!; let vivo = true
    const mide = () => { const W = h.clientWidth; if (!W || !vivo) return; const es = [...h.querySelectorAll<HTMLElement>('.linea')], k = es.map((e) => { e.style.fontSize = '100px'; const b = document.createRange(); b.selectNodeContents(e); return b.getBoundingClientRect().width / (h.getBoundingClientRect().width / W || 1) }); es.forEach((e, i) => { e.style.fontSize = Math.max(minimo, Math.min(innerWidth < 900 ? tope : tope * 1.5, (W * 99) / Math.max(1, k[i]!))) + 'px' }) }
    mide(); void document.fonts.ready.then(mide); const o = new ResizeObserver(mide); o.observe(h); return () => { vivo = false; o.disconnect() }
  }, [t, tope, minimo])
  return <h1 ref={r} className={'cartelon' + (clase ? ' ' + clase : '')}>{ls.map((l, i) => <span key={i} className="linea">{l}{(i < ls.length - 1 || letra) && ' '}{letra && i === ls.length - 1 && <span className="segunda">{letra}</span>}</span>)}</h1>
}
