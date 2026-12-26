import { useEffect, useRef, useState } from 'react'
/** La sala de la entrada. No es un vídeo: son 13 vistas trazadas a lo largo de un travelín (tools/plato/portada.py) y se pasa de una a otra
 * con el dedo, el ratón o sola. Entre dos vistas no se funden: cada punto se lleva por su camino, medido al empaquetar (empaqueta-portada.py). */
const N = 13, MED = 6, COL = 4, MAXF = 32
const FORMA = { v: { w: 960, h: 1200, fw: 160, fh: 200 }, a: { w: 1920, h: 1200, fw: 256, fh: 160 } } as const, RUTA = '/sala/0', ANCHA = '(min-width: 900px)'
const VS = `#version 300 es
in vec2 p; out vec2 u; void main(){ u=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`
const FS = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a, b, f; uniform float t, k; uniform vec4 m;
vec2 paso(vec2 q){ vec2 c=vec2(mod(k,${COL}.),floor(k/${COL}.)), z=.5/m.zw; return (texture(f,(c+clamp(q,z,1.-z))/${COL}.).rg*255.-128.)/127.*${MAXF}./m.xy; }
void main(){ vec2 d=paso(u); d=paso(u-d*t); o=vec4(mix(texture(a,u-d*t).rgb,texture(b,u+d*(1.-t)).rgb,t),1.); }`
const monta = (l: HTMLCanvasElement, forma: 'v' | 'a', todas: boolean, primera: () => void) => {
  const g = l.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }), F = FORMA[forma]; if (!g) return null
  const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(pr, h) }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const ap = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0); 'abf'.split('').forEach((n, i) => g.uniform1i(g.getUniformLocation(pr, n), i)); g.uniform4f(g.getUniformLocation(pr, 'm'), F.w, F.h, F.fw, F.fh)
  const ut = g.getUniformLocation(pr, 't'), uk = g.getUniformLocation(pr, 'k'), corta = new AbortController(), blobs = new Map<number, Blob>(), tx = new Map<number, WebGLTexture>(), pide = new Set<number>()
  const sube = (im: ImageBitmap) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, v); im.close(); return t }
  let flujo: WebGLTexture | null = null, viva = true, x = MED, listo = false
  const trae = async (r: string) => { const q = await fetch(r, { signal: corta.signal }); if (!q.ok) throw new Error('Sin sala'); return q.blob() }
  const orden = [...Array(N).keys()].sort((a, b) => Math.abs(a - MED) - Math.abs(b - MED))
  if (todas) void (async () => { try { flujo = sube(await createImageBitmap(await trae(`${RUTA}/${forma}-camino.png`), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); for (let i = 0; i < N && viva; i += 3) await Promise.all(orden.slice(i, i + 3).map(async (k) => { blobs.set(k, await trae(`${RUTA}/${forma}${String(k).padStart(2, '0')}.webp`)) })) } catch { /* se queda la imagen fija */ } })()
  // en memoria de vídeo solo viven las vistas cercanas
  const ten = (k: number) => { const t = tx.get(k); if (t || k < 0 || k >= N || pide.has(k)) return t; const b = blobs.get(k); if (!b) return; pide.add(k); createImageBitmap(b).then((im) => { pide.delete(k); if (!viva) return im.close(); tx.set(k, sube(im)); for (const q of tx.keys()) if (tx.size > 6 && Math.abs(q - x) > 3) { g.deleteTexture(tx.get(q)!); tx.delete(q) } }).catch(() => {}); return undefined }
  let ultimo = NaN
  return {
    /** hasta dónde se puede ir con lo que ya ha llegado */ alcance: () => { let r = 0; while (r < MED && blobs.has(MED - r - 1) && blobs.has(MED + r + 1)) r++; return r },
    pinta(p: number) {
      x = MED + p; const i = Math.max(0, Math.min(N - 2, Math.floor(x))), t = Math.max(0, Math.min(1, x - i)), a = ten(i), b = ten(i + 1); ten(i - 1); ten(i + 2); if (!a || !b || !flujo) return
      const e = Math.min(devicePixelRatio || 1, 2), h = Math.min(F.h, Math.round(l.clientHeight * e)), w = Math.round(h * F.w / F.h); if (l.width !== w || l.height !== h) { l.width = w; l.height = h; ultimo = NaN } if (Math.abs(x - ultimo) < 1e-4) return; ultimo = x; g.viewport(0, 0, w, h)
      for (const [n, q] of [[g.TEXTURE0, a], [g.TEXTURE1, b], [g.TEXTURE2, flujo]] as const) { g.activeTexture(n); g.bindTexture(g.TEXTURE_2D, q) }
      g.uniform1f(ut, t); g.uniform1f(uk, i); g.drawArrays(g.TRIANGLES, 0, 3); if (!listo) { listo = true; primera() }
    },
    cierra() { viva = false; corta.abort(); g.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
export function Sala() {
  const caja = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), [forma, ponF] = useState<'v' | 'a'>(() => matchMedia(ANCHA).matches ? 'a' : 'v'), [viva, ponV] = useState(false)
  useEffect(() => { const q = matchMedia(ANCHA), f = () => { ponV(false); ponF(q.matches ? 'a' : 'v') }; q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  useEffect(() => {
    const c = caja.current!, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, ahorra = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData; if (quieto || ahorra) return
    const m = monta(lienzo.current!, forma, true, () => ponV(true)); if (!m) return
    let p = 0, v = 0, meta = 0, espera = 0, fase = 0, x0: number | null = null, p0 = 0, antes = performance.now(), raf = 0
    const da = (t: number) => {
      raf = requestAnimationFrame(da); if (document.hidden) { antes = t; return } const dt = Math.min(.05, (t - antes) / 1000), top = Math.min(MED, m.alcance()); antes = t
      if (x0 === null) { espera -= dt; if (espera <= 0) { fase += dt * .32; meta = Math.sin(fase) * 3.4 } const q = Math.max(-top, Math.min(top, meta)); v += ((q - p) * 9 - v * 6) * dt; p += v * dt }
      p = Math.max(-top, Math.min(top, p)); m.pinta(p)
    }
    const suelta = () => { if (x0 === null) return; x0 = null; v = 0; meta = p; espera = 1.2; fase = Math.asin(Math.max(-1, Math.min(1, p / 3.4))) }
    const baja = (e: PointerEvent) => { if (e.pointerType === 'mouse') return; x0 = e.clientX; p0 = p }, mueve = (e: PointerEvent) => { if (x0 !== null) p = p0 - (e.clientX - x0) * .035; else if (e.pointerType === 'mouse') { meta = (e.clientX / innerWidth - .5) * 2 * MED * .9; espera = 4; fase = Math.asin(Math.max(-1, Math.min(1, meta / 3.4))) } }
    c.addEventListener('pointerdown', baja); addEventListener('pointermove', mueve); addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta); raf = requestAnimationFrame(da)
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', baja); removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); m.cierra() }
  }, [forma])
  return <div className={'sala-entrada' + (viva ? ' viva' : '')} ref={caja}><picture><source media={ANCHA} srcSet={`${RUTA}/a06.webp`} /><img src={`${RUTA}/v06.webp`} width="960" height="1200" alt="Gimnasio de noche con el nombre SAYAGO iluminado en la pared y un rack con la barra cargada" fetchPriority="high" draggable={false} /></picture><canvas key={forma} ref={lienzo} aria-hidden="true" /></div>
}
