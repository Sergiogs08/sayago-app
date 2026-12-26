import { useEffect, useRef, useState } from 'react'
/** El entrenador que recibe: brazos cruzados, gira un poco sola y con el dedo. Aquí no se lee ningún músculo, solo se saluda.
 * 25 vistas renderizadas cada 2° (tools/render/entrenador/retrato.py). Entre dos vistas no se funden: cada punto se lleva por su camino, medido al empaquetar (empaqueta-retrato.py). */
const RUTA = '/entrenador/2', N = 25, PASO = 2, TOPE = (N - 1) / 2 * PASO, COL = 5, FW = 96, FH = 120, MAXF = 24
export const RETRATO = `${RUTA}/12.webp`
const VS = `#version 300 es
in vec2 p; out vec2 u; void main(){ u=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`
const FS = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a, b, f; uniform float t, k;
vec2 paso(vec2 q){ vec2 c=vec2(mod(k,${COL}.),floor(k/${COL}.)), m=vec2(.5/${FW}.,.5/${FH}.); return (texture(f,(c+clamp(q,m,1.-m))/${COL}.).rg*255.-128.)/127.*${MAXF}./vec2(960.,1200.); }
void main(){ vec2 d=paso(u); d=paso(u-d*t); vec4 A=texture(a,u-d*t), B=texture(b,u+d*(1.-t)); o=mix(A,B,t); }`
const monta = (l: HTMLCanvasElement, primera: () => void) => {
  const g = l.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return null
  const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(pr, h) }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const ap = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0); 'abf'.split('').forEach((n, i) => g.uniform1i(g.getUniformLocation(pr, n), i))
  const ut = g.getUniformLocation(pr, 't'), uk = g.getUniformLocation(pr, 'k'), corta = new AbortController(), blobs = new Map<number, Blob>(), tx = new Map<number, WebGLTexture>(), pide = new Set<number>()
  const sube = (im: ImageBitmap, pre: boolean) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, v); im.close(); return t }
  let flujo: WebGLTexture | null = null, viva = true, x = 0, listo = false
  const trae = async (r: string) => { const q = await fetch(r, { signal: corta.signal }); if (!q.ok) throw new Error('Sin retrato'); return q.blob() }
  const orden = [...Array(N).keys()].sort((a, b) => Math.abs(a - 12) - Math.abs(b - 12))
  void (async () => { try { flujo = sube(await createImageBitmap(await trae(`${RUTA}/camino.png`), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), false); for (let i = 0; i < N && viva; i += 4) await Promise.all(orden.slice(i, i + 4).map(async (k) => { blobs.set(k, await trae(`${RUTA}/${String(k).padStart(2, '0')}.webp`)) })) } catch { /* se queda la foto fija */ } })()
  // En memoria de vídeo solo viven las vistas cercanas: enteras pesarían 115 MB
  const ten = (k: number) => { const t = tx.get(k); if (t || k < 0 || k >= N || pide.has(k)) return t; const b = blobs.get(k); if (!b) return; pide.add(k); createImageBitmap(b, { premultiplyAlpha: 'premultiply' }).then((im) => { pide.delete(k); if (!viva) return im.close(); tx.set(k, sube(im, false)); for (const q of tx.keys()) if (tx.size > 9 && Math.abs(q - x) > 4) { g.deleteTexture(tx.get(q)!); tx.delete(q) } }).catch(() => {}); return undefined }
  return {
    /** hasta dónde se puede girar con lo que ya ha llegado */ alcance: () => { let r = 0; while (r < 12 && blobs.has(12 - r - 1) && blobs.has(12 + r + 1)) r++; return r * PASO },
    pinta(ang: number) {
      x = 12 + ang / PASO; const i = Math.max(0, Math.min(N - 2, Math.floor(x))), t = Math.max(0, Math.min(1, x - i)), a = ten(i), b = ten(i + 1); ten(i - 1); ten(i + 2); if (!a || !b || !flujo) return
      const e = Math.min(devicePixelRatio || 1, 2.5), h = Math.min(1200, Math.round(l.clientHeight * e)), w = Math.round(h * .8); if (l.width !== w || l.height !== h) { l.width = w; l.height = h } g.viewport(0, 0, w, h)
      for (const [n, q] of [[g.TEXTURE0, a], [g.TEXTURE1, b], [g.TEXTURE2, flujo]] as const) { g.activeTexture(n); g.bindTexture(g.TEXTURE_2D, q) }
      g.uniform1f(ut, t); g.uniform1f(uk, i); g.drawArrays(g.TRIANGLES, 0, 3); if (!listo) { listo = true; primera() }
    },
    cierra() { viva = false; corta.abort(); g.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
export function Entrenador({ children }: { children?: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), [vivo, ponV] = useState(false)
  useEffect(() => {
    const c = caja.current!, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, m = monta(lienzo.current!, () => ponV(true)); if (!m) return
    let ang = 0, v = 0, fase = 0, suelto = quieto ? -1 : 0, x0: number | null = null, a0 = 0, antes = performance.now(), raf = 0
    const da = (t: number) => {
      raf = requestAnimationFrame(da); if (document.hidden) { antes = t; return } const dt = Math.min(.05, (t - antes) / 1000); antes = t; const top = Math.min(TOPE, m.alcance())
      if (x0 === null) { if (suelto >= 0) { suelto += dt; const ga = Math.min(1, Math.max(0, suelto - .4) / 2.5); fase += dt * .42 * ga; const meta = Math.sin(fase) * Math.min(15, top); v += ((meta - ang) * 14 - v * 7.5) * dt } else v += (-ang * 14 - v * 7.5) * dt * (quieto ? 0 : 1); ang += v * dt }
      ang = Math.max(-top, Math.min(top, ang)); m.pinta(ang)
    }
    const baja = (e: PointerEvent) => { if (e.button) return; x0 = e.clientX; a0 = ang; v = 0 }, mueve = (e: PointerEvent) => { if (x0 !== null) ang = a0 + (e.clientX - x0) * .16 }, sube = () => { if (x0 === null) return; x0 = null; fase = Math.asin(Math.max(-1, Math.min(1, ang / 15))); if (suelto >= 0) suelto = 0 }
    c.addEventListener('pointerdown', baja); addEventListener('pointermove', mueve); addEventListener('pointerup', sube); addEventListener('pointercancel', sube); raf = requestAnimationFrame(da)
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', baja); removeEventListener('pointermove', mueve); removeEventListener('pointerup', sube); removeEventListener('pointercancel', sube); m.cierra() }
  }, [])
  return <div className={'entrenador' + (vivo ? ' gira' : '')} ref={caja}>{children}<img src={RETRATO} width="960" height="1200" alt="Escultura de bronce de un atleta de brazos cruzados" fetchPriority="high" draggable={false} /><canvas ref={lienzo} aria-hidden="true" /></div>
}
