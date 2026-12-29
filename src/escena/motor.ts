import { SOLTURA_FIGURA, TACTIL } from '../ui/soltura.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { FIGURA, IDS_PARTE, PARTES, type Parte } from './partes.ts'

/* La estatua es una sola y vive detrás de toda la app. Cada pantalla dice cómo quiere verla (giro, encuadre y qué va en oro) y ella se mueve hasta ahí.
   Los fotogramas salen de Cycles (tools/render): 32 ángulos en bronce negro, los mismos con solo la luz del músculo al rojo y una máscara con porción (45), carne o tendón, y profundidad.
   Con la profundidad se calculan los ángulos intermedios, así gira sin saltos; al parar se carga la versión de alta resolución. */
export interface Pose {
  /** publica dónde queda el cuerpo en pantalla (--ex, --ey, --e, --ver), para colgar rótulos de él */ anclas?: boolean
  /** grados: 0 de frente, 180 de espaldas */ giro: number
  /** altura del centro del encuadre, en metros sobre el pedestal */ y: number
  /** metros de estatua que caben en el alto del hueco */ alto: number
  /** desplazamiento lateral del encuadre, en metros */ x?: number
  /** lo que importa está en `y`: se centra ahí aunque no quepa la cabeza */ bajo?: boolean
  oro?: Partial<Record<Musculo, number>>
  /** 0 a 1: el oro sube desde los pies */ lleno?: number
  /** músculo, o grupo, que se queda con la luz */ foco?: Musculo | readonly Musculo[] | null
  /** y, dentro de él, una sola de sus porciones */ parte?: Parte | null
  fuerza?: number
  /** grados por segundo: gira sola hasta que la tocan */ ronda?: number
}
/** Abdomen y oblicuos acaban en la cinturilla: el oro no mancha el pantalón */
const CINTO = 0.99, TRONCO = ['recto_abdominal', 'oblicuo'].map((q) => `id == ${IDS_PARTE.indexOf(q as never) + 1}`).join(' || ')
const N = 32, PASO = 360 / N, AN = 0.84, AL = 1.92, ZC = 0.865, TALLA = 1.785, NP = IDS_PARTE.length + 1
const VS = `#version 300 es
in vec2 a; uniform vec4 marco; uniform vec2 pant; uniform float y0; out vec2 p; out float alt; void main(){ /* solo el rectángulo de la figura: el resto de la pantalla no se calcula */ vec2 m = vec2(${(AN * 0.53).toFixed(4)}, ${(AL * 0.51).toFixed(4)}), o = vec2(marco.x - marco.w * marco.z, marco.y + (y0 - ${ZC.toFixed(3)}) * 0.9986295 * marco.z); vec2 c = clamp(o + (a * 2. - 1.) * m * marco.z, vec2(0.), pant); alt = c.y; p = vec2((c.x - marco.x) / marco.z + marco.w, (marco.y - c.y) / marco.z); gl_Position = vec4(c.x / pant.x * 2. - 1., 1. - c.y / pant.y * 2., 0., 1.); }`
const FS = `#version 300 es
precision highp float; in vec2 p; in float alt; out vec4 sale; uniform float techo;
uniform sampler2D ma, oa, xa, mb, ob, xb; uniform float da, db, mez, dos, giro, y0, oro[${NP}], foco[${NP}], lleno, focoF, opac, barre, luz, brasa, fino;
const float AN = ${AN.toFixed(4)}, AL = ${AL.toFixed(4)}, S = 0.0523360, C = 0.9986295;
vec2 uv(vec2 q) { return vec2(q.x / AN + .5, .5 - q.y / AL); }
vec4 cruda(sampler2D t, vec2 q) { vec2 u = uv(q); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec4(0.); ivec2 z = textureSize(t, 0); return texelFetch(t, min(ivec2(u * vec2(z)), z - 1), 0); }
vec4 suave(sampler2D t, vec2 q) { vec2 u = uv(q); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec4(0.); return texture(t, u); }
/* de dónde viene este punto en el fotograma, si la estatua ha girado d desde entonces */
vec2 salto(vec2 s, float b, float c, float n) { float w = .5 - b, y = s.y * S + w * C; return vec2(s.x * c - y * n - s.x, (s.x * n + y * c - y) * S); }
/* profundidad entre las cuatro casillas, sin mezclar la figura con lo que tiene detrás: en el contorno cambia tan deprisa que, de casilla en casilla, haría escalones */
float hondo(sampler2D t, vec2 q, float b) { vec2 z = vec2(textureSize(t, 0)), u = uv(q) * z - .5; ivec2 i0 = ivec2(floor(u)), fin = ivec2(z) - 1; vec2 f = u - floor(u); float s = 0., w = 0.;
  for (int j = 0; j < 4; j++) { ivec2 d = ivec2(j & 1, j >> 1); float v = texelFetch(t, clamp(i0 + d, ivec2(0), fin), 0).b, pe = (d.x == 1 ? f.x : 1. - f.x) * (d.y == 1 ? f.y : 1. - f.y) * step(.0001, v) * step(abs(v - b), .07); s += v * pe; w += pe; } return w > .001 ? s / w : b; }
vec2 origen(sampler2D t, vec2 q, float d) {
  float c = cos(d), n = sin(d), cerca = -1.; vec2 mejor = vec2(9.);
  for (int k = 0; k < 5; k++) { // se prueba desde el propio punto y a los lados; gana lo que quede delante
    vec2 s = q + vec2(k == 0 ? 0. : k == 1 ? .014 : k == 2 ? -.014 : k == 3 ? .032 : -.032, 0.); float b = 0.;
    for (int i = 0; i < 4; i++) { b = cruda(t, s).b; if (b == 0.) break; s = q - salto(s, b, c, n); }
    vec4 f = cruda(t, s); b = f.b; if (b == 0.) continue; vec2 e = s + salto(s, b, c, n) - q; /* el margen de alrededor solo vale si no hay figura */ float z = abs(f.g - .5) < .4 ? b * .001 : b; if (dot(e, e) < 1.6e-5 && z > cerca + (cerca < .002 ? 0. : .004)) { cerca = z; mejor = s; } if (k == 0 && cerca > .002 && abs(q.x) < .1) break;
  }
  if (cerca > -1.) { vec2 s = mejor; if (fino > .5) for (int i = 0; i < 3; i++) { float b = cruda(t, s).b; if (b == 0.) break; vec2 o = q - salto(s, hondo(t, s, b), c, n); if (dot(o - s, o - s) > 4e-5) break; s = mix(s, o, .75); } mejor = s; }
  return mejor; }
float az(vec3 q) { q = fract(q * .3183099 + .1); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float ru(vec3 q) { vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(az(i), az(i + vec3(1,0,0)), f.x), mix(az(i + vec3(0,1,0)), az(i + vec3(1,1,0)), f.x), f.y), mix(mix(az(i + vec3(0,0,1)), az(i + vec3(1,0,1)), f.x), mix(az(i + vec3(0,1,1)), az(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec4 capa(sampler2D m, sampler2D o, sampler2D x, vec2 q) {
  vec4 a = suave(m, q), k = cruda(x, q); if (a.a < .004) return vec4(0.); vec3 c = a.rgb / a.a;
  if (k.b > 0.) {
    float w = .5 - k.b, y = q.y * S + w * C, zr = q.y * C - w * S; vec3 P = vec3(q.x * cos(giro) + y * sin(giro), -q.x * sin(giro) + y * cos(giro), zr);
    float n = lleno > 0. && lleno < .995 ? smoothstep(.2, .78, ru(P * 30.) * .62 + ru(P * 80.) * .27 + ru(P * 210.) * .11) : .5, e = 0., luzF = 0.;
    // cada punto mezcla las nueve casillas que lo rodean con pesos de B-spline: el borde entre dos músculos es una curva, sin escalones
    float cinto = smoothstep(-.003, .003, zr + ${(ZC - CINTO).toFixed(3)});
    vec2 tam = vec2(textureSize(x, 0)), t = uv(q) * tam - .5; ivec2 i0 = ivec2(floor(t + .5)), fin = ivec2(tam) - 1; vec2 fr = t - floor(t + .5); vec3 bx = vec3(.5 * (.5 - fr.x) * (.5 - fr.x), .75 - fr.x * fr.x, .5 * (.5 + fr.x) * (.5 + fr.x)), by = vec3(.5 * (.5 - fr.y) * (.5 - fr.y), .75 - fr.y * fr.y, .5 * (.5 + fr.y) * (.5 + fr.y));
    for (int j = 0; j < 9; j++) { ivec2 d = ivec2(j % 3, j / 3); vec4 v = texelFetch(x, clamp(i0 + d - 1, ivec2(0), fin), 0); float pe = bx[d.x] * by[d.y]; int id = int(v.r * 63.75 + .5); float o1 = oro[id] * (${TRONCO} ? cinto : 1.); e += pe * step(.5, v.g) * clamp(o1, 0., 1.); luzF += pe * foco[id] * (${TRONCO} ? cinto : 1.); }
    float h = (zr + ${ZC.toFixed(3)}) / ${TALLA}, l = lleno <= 0. ? 0. : smoothstep(-.006, .006, lleno * 1.03 + (n - .5) * .035 - h), r = lleno <= 0. || lleno >= .995 ? 0. : exp(-abs(lleno * 1.03 + (n - .5) * .035 - h) * 60.) * .8; e = max(e, l);
    // el músculo que trabaja llega ya iluminado: ocupa el sitio de la arcilla y conserva su sombra y sus haces. A medio encender queda en rojo oscuro, como el músculo que ayuda en los ejercicios
    vec3 au = suave(o, q).rgb / a.a; float b = q.x * .5 + q.y - barre, hl = smoothstep(.03, .14, max(au.r, au.g)), pone = smoothstep(0., .45, e) * hl;
    if (brasa > .5) return vec4((au * au * smoothstep(.45, .95, au.r) * e * .5 * luz + vec3(1., .42, .08) * (r * .8 + exp(-b * b * 90.) * .35 * e * hl)) * step(.001, e + r), 1.) * a.a * mix(1., mix(.3, 1., luzF), focoF);
    c = mix(c, au * mix(vec3(.60, .40, .34), vec3(.95), smoothstep(.3, .9, e)), pone); c += vec3(1., .72, .42) * exp(-b * b * 90.) * .22 * e * hl + vec3(1., .60, .22) * r * step(.001, lleno) * .7;
    c *= mix(1., mix(.42, 1.06, luzF), focoF);
  } else { if (brasa > .5) return vec4(0., 0., 0., a.a); c *= mix(1., .5, focoF); }
  return vec4(c, 1.) * a.a; }
vec4 toma(vec2 P) {
  vec2 q = vec2(P.x, P.y + (y0 - ${ZC.toFixed(3)}) * C); vec4 c = capa(ma, oa, xa, dos > 0. ? origen(xa, q, da) : q); if (dos > 1.) { vec4 e = capa(mb, ob, xb, origen(xb, q, db)); float w = c.a * (1. - mez) + e.a * mez; if (w > 0.) c = vec4((c.rgb * (1. - mez) + e.rgb * mez) / w, 1.) * max(c.a * (1. - smoothstep(.85, 1., mez)), e.a * smoothstep(0., .15, mez)); }
  return c; }
void main() {
  // al girar, el contorno se busca punto a punto y sale mordido: ahí, y solo ahí, cada punto se mira cuatro veces. En marcha no hace falta
  vec4 c = toma(p); float bo = fwidth(c.a), u = length(vec2(dFdx(p.x), dFdy(p.y))) * .7071; if (fino > .5 && bo > .05) c = (c + toma(p + u * vec2(.38, .16)) + toma(p + u * vec2(-.16, .38)) + toma(p + u * vec2(-.3, -.36))) * .25;
  vec2 q = vec2(p.x, p.y + (y0 - ${ZC.toFixed(3)}) * C);
  float pie = smoothstep(-${(AL / 2).toFixed(3)}, -${(AL / 2 - 0.05).toFixed(3)}, q.y); sale = c * opac * pie * (techo > 0. ? smoothstep(techo - 12., techo + 30., alt) : 1.); }`
const VP = `#version 300 es
in vec4 s; uniform float t, brote, dpr, cuanto; uniform vec2 pant, origenP; out float al; void main(){ float v = fract(s.w + t * (.012 + s.z * .02)); vec2 q = vec2(s.x + sin(t * .3 + s.w * 40.) * .02, 1. - v); float r = brote * (.35 + s.z * .9); vec2 b = origenP + vec2(cos(s.w * 6.283) * r * .42 * pant.y / pant.x, sin(s.w * 6.283) * r * .42 + brote * brote * .12); float eb = step(.5, s.y) * step(.001, brote); q = mix(q, b, eb); al = eb > .5 ? (1. - brote) * 1.4 : cuanto * sin(v * 3.1416) * (.25 + .6 * s.z); gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); gl_PointSize = dpr * (1. + s.z * 2.6) * (eb > .5 ? 1.5 : 1.); }`
const FP = `#version 300 es
precision highp float; in float al; out vec4 c; void main(){ float r = length(gl_PointCoord - .5) * 2., a = smoothstep(1., .1, r) * al; c = vec4(vec3(1., .88, .74) * a, a * .5); }`

/* El resplandor: lo que arde se dibuja pequeño, se desenfoca y se suma encima; baña el cuerpo y el aire de alrededor */
const VB = `#version 300 es
in vec2 a; out vec2 u; void main(){ u = a; gl_Position = vec4(a * 2. - 1., 0., 1.); }`
const FB = `#version 300 es
precision highp float; in vec2 u; out vec4 c; uniform sampler2D t; uniform vec2 d; uniform float k, fin; float az(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 s = texture(t, u).rgb * .1964; for (int i = 1; i < 5; i++) { float w = i == 1 ? .1748 : i == 2 ? .1210 : i == 3 ? .0652 : .0408; s += (texture(t, u + d * float(i)).rgb + texture(t, u - d * float(i)).rgb) * w; } c = vec4(s * k + fin * (az(gl_FragCoord.xy) - .5) / 255., 0.); }`

const FD = `#version 300 es
precision highp float; in vec2 u; out vec4 c; uniform sampler2D t, t2; float az(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ c = vec4(texture(t, u).rgb * .10 + texture(t2, u).rgb * .22 + (az(gl_FragCoord.xy) - .5) / 255., 0.); }`

type Capa = { m: WebGLTexture; o: WebGLTexture; x: WebGLTexture }
/** Quien ha pedido gastar menos datos no descarga los ángulos grandes de paso */
const ahorra = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
type Tex = { m: WebGLTexture; o: WebGLTexture; x: WebGLTexture; bits: ImageBitmap; uso: number }
const mod = (a: number, n: number) => ((a % n) + n) % n
const nn = (k: number) => String(k).padStart(2, '0')
const mapa = async (u: string, datos: boolean) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { premultiplyAlpha: datos ? 'none' : 'premultiply', colorSpaceConversion: 'none' }) }

class Muelle { v: number; m = 0; d: number; constructor(v: number, public k = 60, public c = 14) { this.v = this.d = v } paso(h: number) { const a = (this.d - this.v) * this.k - this.m * this.c; this.m += a * h; this.v += this.m * h; if (Math.abs(this.d - this.v) < 1e-4 && Math.abs(this.m) < 1e-3) { this.v = this.d; this.m = 0; return false } return true } fija(v = this.d) { this.v = this.d = v; this.m = 0 } }

class Motor {
  private gl!: WebGL2RenderingContext; private lienzo: HTMLCanvasElement | null = null; private pr!: WebGLProgram; private pp!: WebGLProgram; private u = new Map<string, WebGLUniformLocation | null>(); private cuad!: WebGLVertexArrayObject; private motas!: WebGLVertexArrayObject
  private tex = new Map<number, Tex>(); private pide = new Set<number>(); private fino = new Map<number, { m: WebGLTexture; o: WebGLTexture; x: WebGLTexture; uso: number }>(); private finoPide = new Set<number>(); private hdF = new Muelle(0, 90, 19)
  private g = new Muelle(-70, 26, 10); private y = new Muelle(0.72, 42, 13); private al = new Muelle(1.7, 42, 13); private x = new Muelle(0, 42, 13); private cx = new Muelle(0, 70, 17); private cy = new Muelle(0, 70, 17); private op = new Muelle(0, 90, 19); private fo = new Muelle(0, 50, 14); private ll = new Muelle(0, 16, 8)
  private oro = IDS_PARTE.map(() => new Muelle(0, 9, 6)); private luces = IDS_PARTE.map(() => new Muelle(0, 60, 15)); private huecos: { el: HTMLElement; pose: Pose }[] = []; private cuadro = 0; private antes = 0; private vela = 0; private brote = 0; private barre = -2; private t = 0; private primera = true
  private tira: { x: number; g: number; v: number; t: number } | null = null; private suelto = 0; private muesca = 0; private caliente = false
  quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; sinGl = false; alMuescar: (() => void) | null = null

  montar(c: HTMLCanvasElement) {
    this.lienzo = c; const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) { this.sinGl = true; c.dataset.gl = 'no'; return () => {} }
    this.gl = gl; this.preparar()
    const des = (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.cuadro); this.cuadro = 0; this.tex.clear(); this.pide.clear(); this.fino.clear(); this.finoPide.clear() }, res = () => { this.preparar(); this.sucio = true; this.despierta() }, mide = () => this.despierta(400), talla = () => { this.mideTecho(); this.sucio = true; this.despierta(400) }, ve = () => { if (!document.hidden) { this.sucio = true; this.despierta(600) } }
    c.addEventListener('webglcontextlost', des); c.addEventListener('webglcontextrestored', res); addEventListener('resize', talla); document.addEventListener('visibilitychange', ve); document.addEventListener('scroll', mide, { capture: true, passive: true })
    this.despierta()
    return () => { cancelAnimationFrame(this.cuadro); this.cuadro = 0; c.removeEventListener('webglcontextlost', des); c.removeEventListener('webglcontextrestored', res); removeEventListener('resize', talla); document.removeEventListener('visibilitychange', ve); document.removeEventListener('scroll', mide, { capture: true }); this.tex.forEach((t) => { t.bits.close(); [t.m, t.o, t.x].forEach((q) => gl.deleteTexture(q)) }); this.fino.forEach((t) => [t.m, t.o, t.x].forEach((q) => gl.deleteTexture(q))); this.tex.clear(); this.pide.clear(); this.fino.clear(); this.finoPide.clear(); this.lienzo = null; this.primera = true }
  }
  private preparar() {
    const gl = this.gl, hace = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); if (import.meta.env.DEV && !gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(q)); gl.attachShader(p, q) } gl.linkProgram(p); return p }
    this.pr = hace(VS, FS); this.pp = hace(VP, FP); this.pb = hace(VB, FB); this.pd = hace(VB, FD); this.lonas = []; this.u.clear()
    const va = (p: WebGLProgram, n: string, d: Float32Array, k: number) => { const a = gl.createVertexArray()!; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 0, 0); return a }
    this.placa = va(this.pb, 'a', new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2); this.cuad = va(this.pr, 'a', new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2); this.motas = va(this.pp, 's', Float32Array.from({ length: 4 * 150 }, () => Math.random()), 4)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  private pb!: WebGLProgram; private pd!: WebGLProgram; private placa!: WebGLVertexArrayObject; private lonas: { f: WebGLFramebuffer; t: WebGLTexture; w: number; h: number }[] = []
  private lona(i: number, w: number, h: number) { const gl = this.gl; let q = this.lonas[i]; if (q && q.w === w && q.h === h) return q; if (q) { gl.deleteFramebuffer(q.f); gl.deleteTexture(q.t) } const t = gl.createTexture()!, f = gl.createFramebuffer()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return this.lonas[i] = q = { f, t, w, h } }
  /** Dibuja lo que arde en pequeño, lo desenfoca a dos tamaños y lo suma a la pantalla */
  private resplandor(w: number, a: number, arde: () => void) {
    const gl = this.gl, k = 300 / Math.max(w, a), lw = Math.max(8, Math.round(w * k)), lh = Math.max(8, Math.round(a * k)), A = this.lona(0, lw, lh), B = this.lona(1, lw, lh); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, lw, lh); gl.clear(gl.COLOR_BUFFER_BIT); arde()
    const p = this.pb, pasa = (de: WebGLTexture, a_: WebGLFramebuffer | null, dx: number, dy: number, f: number, fin = 0) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a_); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, de); gl.uniform1i(this.uni(p, 't'), 0); gl.uniform2f(this.uni(p, 'd'), dx / lw, dy / lh); gl.uniform1f(this.uni(p, 'k'), f); gl.uniform1f(this.uni(p, 'fin'), fin); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    gl.useProgram(p); gl.bindVertexArray(this.placa); gl.disable(gl.BLEND); pasa(A.t, B.f, 1.2, 0, 1); pasa(B.t, A.f, 0, 1.2, 1)
    const C = this.lona(2, lw, lh); gl.useProgram(p); gl.disable(gl.BLEND); gl.viewport(0, 0, lw, lh); pasa(A.t, C.f, 0, 0, 1); pasa(A.t, B.f, 3.4, 0, 1); pasa(B.t, A.f, 0, 3.4, 1); pasa(A.t, B.f, 5, 0, 1); pasa(B.t, A.f, 0, 5, 1)
    // los dos tamaños se suman a la pantalla en una sola pasada
    const d = this.pd; gl.useProgram(d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, a); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, C.t); gl.uniform1i(this.uni(d, 't'), 0); gl.uniform1i(this.uni(d, 't2'), 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  private uni(p: WebGLProgram, n: string) { const k = (p === this.pr ? 'e' : p === this.pb ? 'b' : p === this.pd ? 'd' : 'p') + n; if (!this.u.has(k)) this.u.set(k, this.gl.getUniformLocation(p, n)); return this.u.get(k)! }
  private textura(b: ImageBitmap) { const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, a, v); return t }

  private trae(k: number) {
    if (this.tex.has(k) || this.pide.has(k) || this.pide.size > 3 || (this.falla.get(k) ?? 0) > performance.now()) return; this.pide.add(k)
    Promise.all(['m', 'o', 'x'].map((q) => mapa(`${FIGURA}/${q}${nn(k)}.webp`, q === 'x'))).then(([m, o, x]) => {
      if (!this.lienzo || !this.pide.has(k)) return; this.tex.set(k, { m: this.textura(m!), o: this.textura(o!), x: this.textura(x!), bits: x!, uso: performance.now() }); m!.close(); o!.close()
      if (this.tex.size > 9) { const v = [...this.tex].filter(([q]) => q !== k).sort((a, b) => a[1].uso - b[1].uso)[0]!; [v[1].m, v[1].o, v[1].x].forEach((q) => this.gl.deleteTexture(q)); v[1].bits.close(); this.tex.delete(v[0]) }
      this.falla.delete(k); this.sucio = true; this.despierta()
    }).catch(() => { this.falla.set(k, performance.now() + 8000) /* sin red: se queda el ángulo más parecido y se reintenta */ }).finally(() => { this.pide.delete(k) })
  }
  private falla = new Map<number, number>()
  /** La versión grande de un ángulo. Sube a la gráfica una textura por cuadro, para que no se note el tirón */
  private afina(k: number) {
    if (this.fino.has(k) || this.finoPide.has(k) || this.finoPide.size > 1 || (this.falla.get(k + N) ?? 0) > performance.now()) return; const c = this.lienzo!; if (c.height / this.al.v * AL < 1050) return; this.finoPide.add(k)
    void (async () => {
      const bs = await Promise.all(['m', 'o', 'x'].map((q) => mapa(`${FIGURA}/hd/${q}${nn(k)}.webp`, q === 'x'))), ts: WebGLTexture[] = []
      for (const b of bs) { if (!this.lienzo || !this.finoPide.has(k)) { ts.forEach((q) => this.gl.deleteTexture(q)); return } ts.push(this.textura(b)); b.close(); await new Promise((r) => setTimeout(r, 18)) }
      if (!this.lienzo || !this.finoPide.has(k)) return; this.fino.set(k, { m: ts[0]!, o: ts[1]!, x: ts[2]!, uso: performance.now() })
      if (this.fino.size > 4) { const v = [...this.fino].filter(([q]) => q !== k).sort((a, b) => a[1].uso - b[1].uso)[0]!; [v[1].m, v[1].o, v[1].x].forEach((q) => this.gl.deleteTexture(q)); this.fino.delete(v[0]) }
      this.sucio = true; this.despierta()
    })().catch(() => { this.falla.set(k + N, performance.now() + 8000) }).finally(() => { this.finoPide.delete(k) })
  }

  /** La última pantalla que lo pide manda; al quitarla, la estatua se retira */
  /** Avisa de que hay quien quiere verla, o de que ya nadie: el lienzo se monta y se suelta con eso */ alPedir: ((si: boolean) => void) | null = null
  poner(el: HTMLElement, pose: Pose) {
    this.alPedir?.(true)
    const h = this.huecos.find((q) => q.el === el), nuevo = !h; if (h) h.pose = pose; else this.huecos.push({ el, pose })
    if (this.huecos.at(-1)!.el === el) this.apunta(pose, nuevo); this.despierta()
  }
  get pedida() { return this.huecos.length > 0 }
  quitar(el: HTMLElement) { this.huecos = this.huecos.filter((q) => q.el !== el); if (!this.huecos.length) this.alPedir?.(false); const u = this.huecos.at(-1); if (u) this.apunta(u.pose, true); this.despierta() }
  /** La estatua se funde antes de llegar a la cabecera, para que se lea */
  private techoY = 0; private mideTecho() { const s = document.querySelector('.sujeto, .app > .vistas'), c = innerWidth < 900 && !document.querySelector('.marcha') ? document.querySelector('.cabecera-app') : null; this.techoY = (s?.getBoundingClientRect().height ? s : c)?.getBoundingClientRect().bottom ?? 0 }
  private apunta(p: Pose, nuevo: boolean) {
    this.mideTecho(); this.sucio = true
    if (nuevo && !this.primera) this.viaja = true
    // por el camino corto, y siempre a un ángulo con fotograma propio: así, en reposo, se ve en alta resolución
    if (nuevo || this.metaGiro !== p.giro) { const d = Math.round(p.giro / PASO) * PASO; this.g.d = this.g.v + mod(d - this.g.v + 180, 360) - 180; this.metaGiro = p.giro; this.suelto = 0 }
    this.encaja(); this.x.d = p.x ?? 0; this.ll.d = p.lleno ?? 0; this.fo.d = p.foco ? p.fuerza ?? 1 : 0
    const luz = typeof p.foco === 'string' ? [p.foco] : p.foco ?? []; IDS_PARTE.forEach((q, i) => { this.oro[i]!.d = p.oro?.[PARTES[q].de] ?? 0; if (p.foco) this.luces[i]!.d = p.parte ? (q === p.parte ? 1 : luz.includes(PARTES[q].de) ? 0.35 : 0) : luz.includes(PARTES[q].de) ? 1 : 0 })
  }
  /** Coloca la estatua en lo que de verdad se ve: entre la cabecera y el texto. Entera o de medio cuerpo, con la cabeza dentro; de cerca, el músculo en el centro. */
  private medido = 0; private encaja() {
    const u = this.huecos.at(-1); if (!u) return; this.medido = performance.now(); const p = u.pose, r = this.sitio(u.el), H = r.height; if (!H) { this.y.d = p.y; this.al.d = p.alto; return }
    const baja = u.el.closest('.cuerpo-hoja')?.scrollTop ?? 0, pt = u.el.parentElement?.querySelector<HTMLElement>('.portada-texto'), t = pt && this.sitio(pt), tapa = t && t.left < r.left + r.width / 2, a = Math.max(tapa ? 0 : H * 0.03, tapa ? this.techoY - r.top - baja : 0) + 14, b = tapa ? Math.max(a + H * 0.3, t.top - r.top) : H - 8, bb = r.width < 600 ? b - 40 : b
    if (p.foco || (p.bajo && p.alto < 2)) { /* en escritorio, sin que los brazos pisen la columna del texto */ const busto = !tapa && p.y > 1.12; /* si la cabeza asoma, entra entera y el músculo queda debajo */ this.al.d = tapa ? p.alto : Math.max(busto ? (H * (1.79 - p.y + p.alto * 0.34)) / (bb - a) : p.alto, (0.68 * H) / r.width); this.y.d = busto ? 1.79 - ((H / 2 - a) * this.al.d) / H : p.y - ((H / 2 - (a + b) / 2) * this.al.d) / H }
    else { this.al.d = p.alto >= 2 ? (H * 1.84) / (b + (tapa ? 22 : 0) - a) : p.alto; this.y.d = 1.765 - ((H / 2 - a) * this.al.d) / H }
  }
  private metaGiro = NaN
  /** La hoja que está llegando: su hueco se mide donde va a quedar, no donde va por el camino */
  hoja: HTMLElement | null = null
  private sitio(e: HTMLElement) { const r = e.getBoundingClientRect(), h = this.hoja; if (!h?.contains(e)) return r; const q = h.getBoundingClientRect(); return new DOMRect(r.left - q.left + h.offsetLeft, r.top - q.top + h.offsetTop, r.width, r.height) }
  /** Destello que recorre el oro; con `polvo`, además, saltan motas */
  destello(polvo = false) { if (this.quieto) return; this.barre = -1.4; if (polvo) this.brote = 0.001; this.despierta() }
  /** Con una demostración abierta encima no se dibuja: serían dos escenas a la vez, batería y tirones para algo que no se ve */
  private dormida = 0; duerme(si: boolean) { this.dormida = Math.max(0, this.dormida + (si ? 1 : -1)); if (this.dormida) { cancelAnimationFrame(this.cuadro); this.cuadro = 0 } else this.despierta() }
  despierta(ms = 300) { this.vela = Math.max(this.vela, performance.now() + ms); if (!this.cuadro && this.lienzo && !this.sinGl && !this.dormida) { this.antes = performance.now(); this.cuadro = requestAnimationFrame(this.pinta) } }

  coge(x: number) { this.tira = { x, g: this.g.v, v: 0, t: performance.now() }; this.suelto = 0 }
  arrastra(x: number, ancho: number) { const q = this.tira; if (!q) return; const g = q.g + ((x - q.x) / ancho) * 200, t = performance.now(), h = Math.max(8, t - q.t) / 1000; q.v = q.v * 0.6 + ((g - this.g.v) / h) * 0.4; q.t = t; this.g.fija(g); this.suena(); this.despierta() }
  suelta() { const q = this.tira; if (!q) return; this.tira = null; const v = performance.now() - q.t > 90 ? 0 : Math.max(-420, Math.min(420, q.v)); this.g.d = Math.round((this.g.v + v * 0.42) / PASO) * PASO; this.g.m = v; this.suelto = 1; this.despierta() }
  gira(grados: number) { this.g.d = Math.round((this.g.d + grados) / PASO) * PASO; this.suelto = 1; this.despierta() }
  private suena() { const m = Math.round(this.g.v / PASO); if (m !== this.muesca) { this.muesca = m; this.alMuescar?.() } }
  /** Porción de músculo que hay bajo un punto de la pantalla */
  toca(px: number, py: number): Parte | null {
    const t = this.tex.get(mod(Math.round(this.g.v / PASO), N)); if (!t || !this.lienzo) return null
    const e = this.escala, q = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, c = this.marco(), u = (px - c.left - this.cx.v) / e + this.x.v, v = (this.cy.v - (py - c.top)) / e + (this.y.v - ZC), W = t.bits.width, H = t.bits.height, r = 9; q.canvas.width = q.canvas.height = r * 2 + 1
    q.drawImage(t.bits, -Math.round((u / AN + 0.5) * W) + r, -Math.round((0.5 - v / AL) * H) + r); const d = q.getImageData(0, 0, r * 2 + 1, r * 2 + 1).data, votos = new Map<number, number>()
    for (let i = 0; i < d.length; i += 4) { const k = Math.round(d[i]! / 4); if (k && d[i + 2]) { const o = (i / 4) % (r * 2 + 1) - r, w = Math.floor(i / 4 / (r * 2 + 1)) - r; votos.set(k, (votos.get(k) ?? 0) + 1 / (1 + o * o + w * w)) } }
    const g = [...votos].sort((a, b) => b[1] - a[1])[0]; return g ? IDS_PARTE[g[0] - 1] ?? null : null
  }
  private escala = 300
  /** Dónde está el lienzo sin contar lo que se ha corrido al desplazar */
  private marco() { const r = this.lienzo!.getBoundingClientRect(); return { left: r.left - this.corre[0], top: r.top - this.corre[1] } }
  /** Lo último pintado. Mientras solo se desplaza la página, ese dibujo se mueve entero: no se vuelve a calcular */
  private hecho: { cx: number; cy: number; W: number; H: number; techo: number; fino: boolean } | null = null; private corre: [number, number] = [0, 0]; private sucio = true
  private pon(dx: number, dy: number) { if (dx !== this.corre[0] || dy !== this.corre[1]) { this.corre = [dx, dy]; this.lienzo!.style.transform = dx || dy ? `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)` : '' } this.lienzo!.style.opacity = this.op.v > 0.995 ? '' : this.op.v.toFixed(3) }

  private pinta = (ahora: number) => {
    this.cuadro = 0; const c = this.lienzo; if (!c || document.hidden) return; const real = Math.min(1, (ahora - this.antes) / 1000), h = Math.min(0.034, Math.max(0.001, real)); this.antes = ahora; this.t += h
    const gl = this.gl, W = c.clientWidth, H = c.clientHeight
    const u = this.huecos.at(-1); let vivo = ahora < this.vela, mueve = false; if (ahora - this.medido > 350) this.encaja()
    if (u) { const r = this.sitio(u.el), o = this.marco(), par = 0.45, top = r.top - o.top, base = r.height; this.cx.d = r.left - o.left + r.width / 2; this.cy.d = (top < 0 ? top * par : top) + base / 2; this.escala = base / this.al.v; if (u.pose.anclas) { const s = u.el.style, gi = Math.abs(mod(this.g.v - u.pose.giro + 180, 360) - 180); s.setProperty('--ex', (this.cx.v - r.left + o.left).toFixed(1) + 'px'); s.setProperty('--ey', (this.cy.v - r.top + o.top + this.y.v * this.escala).toFixed(1) + 'px'); s.setProperty('--e', this.escala.toFixed(2) + 'px'); u.el.dataset.anclado = ''; s.setProperty('--ver', String(Math.max(0, Math.min(1, 1.5 - gi / 14)))) } if (r.bottom < 0) this.op.d = 0; else this.op.d = Math.max(0.0, Math.min(1, 1 + (top / base) * 0.9)) } else this.op.d = 0
    const todos = [this.g, this.y, this.al, this.x, this.op, this.fo, this.ll, this.hdF, ...this.oro, ...this.luces]
    if (this.primera && u) { this.cx.fija(); this.cy.fija(); this.y.fija(); this.al.fija(); this.x.fija(); if (!this.quieto) this.g.v = this.g.d - 45; this.primera = false }
    // al desplazar la página la estatua acompaña sin retraso; entre pantallas, viaja
    if (this.viaja && Math.abs(this.cy.d - this.cy.v) + Math.abs(this.cx.d - this.cx.v) < 0.8) this.viaja = false
    if (this.viaja) todos.push(this.cx, this.cy); else { this.cx.fija(); this.cy.fija() }
    if (u?.pose.ronda && !this.tira && !this.suelto && !this.quieto && this.tex.size) { this.g.d += u.pose.ronda * h; vivo = mueve = true }
    for (const m of todos) { if (this.quieto) m.fija(); else if (!(m === this.g && this.tira)) { let v = false; for (let i = 0; i < 2; i++) v = m.paso(h / 2); if (v) { vivo = true; if (m !== this.op) mueve = true } } } if (this.tira) vivo = mueve = true; if (this.suelto) this.suena()
    if (this.barre > -2) { this.barre += h * 1.9; if (this.barre > 1.6) this.barre = -2; vivo = mueve = true } if (this.brote > 0) { this.brote += h * 0.8; if (this.brote >= 1) this.brote = 0; vivo = mueve = true }
    // sin hueco donde posarse se va con el reloj, no con los fotogramas: en un móvil lento no queda su sombra detrás del número
    if (!u && this.op.v > 0) { this.op.v *= Math.exp(-real * 7); if (this.op.v < 0.02) this.op.fija(); vivo = true }
    if (this.polvo > 0 && !this.quieto) mueve = true
    const q = this.hecho; if (q && !mueve && !this.sucio && q.W === W && q.H === H) {
      const dx = this.cx.v - q.cx, dy = this.cy.v - q.cy, sitio = Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 && q.techo === this.techoY
      // si estaba cortada por un borde y ahora asomaría lo que falta, sí hay que pintarla
      const pie = q.cy + (this.y.v + AL * 0.51) * this.escala, alto = pie - AL * 1.02 * this.escala, falta = pie > H && dy < -1 || alto < 0 && dy > 1
      if (!falta && (vivo || (q.fino && (sitio || this.op.v < 0.003)))) { this.pon(dx, dy); if (vivo) this.cuadro = requestAnimationFrame(this.pinta); return }
    }
    // en marcha, con los puntos que este móvil puede; quieta, siempre con todos
    if (mueve) { if (this.seguido) SOLTURA_FIGURA.cuadro(real * 1000); else SOLTURA_FIGURA.arranca() } this.seguido = mueve
    const fino = !mueve, dpr = Math.min(devicePixelRatio || 1, fino ? 2 : SOLTURA_FIGURA.v), w = Math.round(W * dpr), a = Math.round(H * dpr); if (c.width !== w || c.height !== a) { c.width = w; c.height = a }
    this.hecho = { cx: this.cx.v, cy: this.cy.v, W, H, techo: this.techoY, fino }; this.sucio = false; this.pon(0, 0)
    gl.viewport(0, 0, w, a); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    const giro = this.g.v, f = mod(giro / PASO, N), k0 = Math.floor(f) % N, k1 = (k0 + 1) % N, r = f - Math.floor(f), cerca = r < 0.5 ? k0 : k1, justo = r < 0.012 || r > 0.988
    if (u) { this.trae(cerca); if (!justo) { this.trae(k0); this.trae(k1) } const s = this.g.d > this.g.v ? 1 : -1; if (Math.abs(this.g.d - this.g.v) > PASO) for (let i = 1; i < 4; i++) this.trae(mod(cerca + s * i, N)) }
    // los dos fotogramas vecinos; si alguno no ha llegado, el más cercano que haya
    const hay = [...this.tex.keys()], dist = (k: number) => { const d = mod(f - k + N / 2, N) - N / 2; return d }, busca = (k: number) => this.tex.has(k) ? k : hay.sort((p, q) => Math.abs(dist(p)) - Math.abs(dist(q)))[0]
    const A = busca(cerca), B = justo ? undefined : (this.tex.has(k0) && this.tex.has(k1) ? (cerca === k0 ? k1 : k0) : undefined)
    if (A !== undefined && this.op.v > 0.003) {
      const p = this.pr; gl.useProgram(p); gl.bindVertexArray(this.cuad); const ta = this.tex.get(A)!; ta.uso = ahora; const tb = B !== undefined ? this.tex.get(B)! : ta; tb.uso = ahora
      const ha = this.fino.get(A), hb = B === undefined ? ha : this.fino.get(B), enHd = ha && hb, U = (n: string, ...v: number[]) => { const l = this.uni(p, n); if (v.length === 1) gl.uniform1f(l, v[0]!); else if (v.length === 2) gl.uniform2f(l, v[0]!, v[1]!); else gl.uniform4f(l, v[0]!, v[1]!, v[2]!, v[3]!) }
      const pon = (n: string, i: number, t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.uni(p, n), i) }
      U('marco', this.cx.v, this.cy.v, this.escala, this.x.v); U('pant', W, H); U('y0', this.y.v); U('techo', this.techoY); U('lleno', this.ll.v); U('focoF', this.fo.v); U('barre', this.barre); U('luz', 1.06); U('fino', fino ? 1 : 0); U('brasa', 0); U('giro', ((B === undefined ? A * PASO : giro) * Math.PI) / 180)
      gl.uniform1fv(this.uni(p, 'oro[0]'), new Float32Array([0, ...this.oro.map((q) => Math.max(0, Math.min(1, q.v)))]))
      gl.uniform1fv(this.uni(p, 'foco[0]'), new Float32Array([0, ...this.luces.map((q) => q.v)]))
      const rad = (k: number) => (dist(k) * PASO * Math.PI) / 180, dibuja = (a: Capa, b: Capa, op: number, vecinos = 2) => { pon('ma', 0, a.m); pon('oa', 1, a.o); pon('xa', 2, a.x); pon('mb', 3, b.m); pon('ob', 4, b.o); pon('xb', 5, b.x); U('da', rad(A!)); U('db', B !== undefined ? rad(B) : 0); U('mez', Math.min(1, Math.abs(dist(A!)))); U('dos', B === undefined ? 0 : vecinos); /* sin los dos vecinos no se deforma: mejor un ángulo parecido que uno roto */ U('opac', op); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      // la grande entra fundiéndose sobre la pequeña; mientras gira despacio se van pidiendo las siguientes, así no se pierde nitidez en movimiento
      if (enHd) { ha.uso = hb.uso = ahora; if (!this.hdF.d) { this.hdF.d = 1; if (this.quieto) this.hdF.fija(); this.despierta() } } else { this.hdF.d = 0; this.hdF.fija() }
      if (!enHd || this.hdF.v < 0.995) dibuja(ta, tb, 1); if (enHd && this.hdF.v > 0) dibuja(ha, hb, Math.min(1, this.hdF.v))
      if (this.ll.v > 0.01 || this.oro.some((q) => q.v > 0.05)) this.resplandor(w, a, () => { gl.useProgram(p); gl.bindVertexArray(this.cuad); U('brasa', 1); dibuja(ta, tb, 1, 1) })
      if (!this.tira && A === cerca && Math.abs(this.g.m) < (TACTIL ? 2 : 40)) { this.afina(A); if (!justo && !TACTIL && !ahorra()) { this.afina(cerca === k0 ? k1 : k0); this.afina(mod(cerca + (this.g.m < 0 ? -2 : 2), N)) } }
      if (!this.caliente && !this.pide.size && A === cerca) { this.caliente = true; this.templa() }
    } else if (u && A === undefined) vivo = vivo || this.pide.size > 0
    if (!this.quieto && (this.brote > 0 || vivo) && u) { const p = this.pp; gl.useProgram(p); gl.bindVertexArray(this.motas); const s = (n: string, v: number) => gl.uniform1f(this.uni(p, n), v); s('t', this.t); s('brote', this.brote); s('dpr', dpr); s('cuanto', this.polvo); gl.uniform2f(this.uni(p, 'pant'), W, H); gl.uniform2f(this.uni(p, 'origenP'), this.cx.v / W, this.cy.v / H); gl.drawArrays(gl.POINTS, 0, 150) }
    if (vivo || !fino) this.cuadro = requestAnimationFrame(this.pinta)
  }
  private viaja = false; private seguido = false; polvo = 0
  /** Deja el resto de ángulos en la caché, sin prisa, para que el primer giro ya vaya fino */
  private templa() { const sig = [...Array(N).keys()].flatMap((k) => ['x', 'm', 'o'].map((q) => `${FIGURA}/${q}${nn(k)}.webp`)), va = () => { const u = sig.shift(); if (u && this.lienzo) fetch(u).then((r) => r.blob()).catch(() => {}).finally(va) }; if (!ahorra()) setTimeout(() => { va() }, 4000) }
}
export const motor = new Motor()
if (import.meta.env.DEV) Object.assign(globalThis, { motor })

/** Encuadre de cada músculo: ángulo, altura y metros que caben. Medido sobre el modelo (tools/render/encuadra.py): el ángulo desde el que enseña más superficie y el centro de su altura. */
export const VISTA: Record<Musculo, [giro: number, y: number, alto: number, x?: number]> = {
  pecho_superior: [11, 1.4, 0.62], pecho_medio: [22, 1.32, 0.62], dorsal: [202, 1.17, 0.7], trapecio_medio: [191, 1.34, 0.66], trapecio_superior: [191, 1.49, 0.58], lumbar: [191, 1.06, 0.6], manguito: [191, 1.33, 0.56],
  deltoides_anterior: [22, 1.4, 0.58], deltoides_lateral: [56, 1.38, 0.58], deltoides_posterior: [202, 1.36, 0.58], biceps: [22, 1.23, 0.62], braquial: [22, 1.1, 0.62], triceps: [202, 1.22, 0.62], antebrazo: [34, 1.02, 0.6],
  abdomen: [11, 1.12, 0.64], oblicuos: [34, 1.1, 0.62], serrato: [68, 1.25, 0.6], gluteo_mayor: [202, 0.86, 0.66], gluteo_medio: [68, 0.9, 0.62], cuadriceps: [22, 0.65, 0.74], isquios: [191, 0.62, 0.74], aductores: [0, 0.7, 0.7], gemelos: [191, 0.35, 0.66], soleo: [22, 0.27, 0.62], tibial: [22, 0.31, 0.66],
}
