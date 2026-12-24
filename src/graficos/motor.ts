/** Columnas en relieve: mármol, oro y azul sobre una peana. Un único contexto WebGL dibuja todos los gráficos y cada uno copia su imagen. */
export interface Trozo { v: number; /** 0 mármol, 1 oro, 2 azul */ mat: 0 | 1 | 2 }
export interface Tabla { filas: number; cols: number; /** trozos apilados, por fila y columna */ celdas: Trozo[][][]; max: number; /** altura señalada con una varilla de oro */ meta?: number; /** ancho de columna respecto a su hueco */ grosor?: number }
export interface Vista { /** parte del ancho que se deja libre para los nombres de las filas: positivo a la izquierda, negativo a la derecha */ margen?: number; giro: number; alza: number; /** 0 a 1: cuánto han crecido */ t: number; sel: number; ancho: number; alto: number; oscuro: boolean }
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 iC; layout(location=3) in vec3 iS; layout(location=4) in vec2 iM;
uniform mat4 uV; out vec3 vP, vN, vQ; flat out vec3 vS; flat out vec2 vM;
void main(){ vQ=p*iS; vP=iC+vQ; vN=n; vS=iS; vM=iM; gl_Position=uV*vec4(vP,1.); }`
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 vP, vN, vQ; flat in vec3 vS; flat in vec2 vM; out vec4 o;
uniform sampler2D uH; uniform vec2 uG; uniform vec3 uOjo; uniform float uW, uTop, uOsc;
const vec3 L=normalize(vec3(-.52,1.,.46));
float alto(vec2 c){ vec2 q=c+uG*.5; vec2 k=floor(q); if(k.x<0.||k.y<0.||k.x>=uG.x||k.y>=uG.y) return 0.; vec2 f=abs(fract(q)-.5); if(max(f.x,f.y)>uW*.5) return 0.; return texelFetch(uH,ivec2(k),0).r; }
float sombra(vec3 p){ float s=1.; for(int i=1;i<34;i++){ float t=float(i)*.085; vec3 q=p+L*t; if(q.y>uTop) break; float d=alto(q.xz)-q.y; s=min(s,1.-smoothstep(-.03-.05*t,.04+.06*t,d)); if(s<.02) break; } return s; }
float hueco(vec3 p, vec3 n){ float a=0.; for(int i=0;i<8;i++){ float w=float(i)*.7854+.3; vec2 d=vec2(cos(w),sin(w)); for(int j=1;j<3;j++){ float r=.24*float(j); vec3 q=p+n*.05+vec3(d.x,0.,d.y)*r; a+=clamp((alto(q.xz)-q.y)/(r*1.6),0.,1.)*max(0.,.55+.45*dot(n.xz,d)); } } return 1.-a/16.*.95; }
vec3 estudio(vec3 d){ float y=d.y; vec3 c=mix(vec3(.2,.17,.15),vec3(.66,.64,.62),smoothstep(-.2,1.,y)); c+=vec3(1.,.95,.86)*2.1*smoothstep(.62,.9,dot(d,normalize(vec3(-.6,.7,.45)))); c+=vec3(.75,.83,1.)*1.1*smoothstep(.8,.95,dot(d,normalize(vec3(.9,.28,.35)))); c+=vec3(1.,.93,.8)*.8*smoothstep(.9,.98,dot(d,normalize(vec3(.1,.25,1.)))); return c; }
// Lo que se ve reflejado en la peana: se avanza por el rayo hasta dar con una columna
vec4 espejo(vec3 p, vec3 d){ for(int i=1;i<40;i++){ vec3 q=p+d*float(i)*.13; if(q.y>uTop) break; vec2 k=q.xz+uG*.5; if(alto(q.xz)>q.y){ float m=texelFetch(uH,ivec2(floor(k)),0).g; return vec4(m>1.5?vec3(.1,.2,.5):m>.5?vec3(.95,.62,.24):vec3(.74,.7,.64),1.-float(i)/52.); } } return vec4(0.); }
float r3(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  if(vM.x>3.5){ vec2 q=max(abs(vQ.xz)-(vS.xz-1.),0.); float d=length(q); o=vec4(0.,0.,0.,(uOsc>.5?.5:.26)*pow(max(0.,1.-d),2.)); return; }
  float r=min(.07,min(vS.x,min(vS.y,vS.z))*.7); vec3 e=max(abs(vQ)-(vS-r),0.)/r; vec3 N=normalize(sign(vQ)*e+vN*.02);
  vec3 V=normalize(uOjo-vP), R=reflect(-V,N); float s=sombra(vP+N*.03), a=hueco(vP,N), nl=max(0.,dot(N,L)), fr=pow(1.-max(0.,dot(N,V)),5.);
  vec3 c; float w=vM.x;
  if(w>.5&&w<1.5){ vec3 f0=vec3(1.,.69,.29); float cep=(ruido(vec3(vP.x*70.,vP.y*1.5,vP.z*70.))-.5)*.16; vec3 q=normalize(R+vec3(cep,cep*.6,cep)); vec3 g=estudio(q); float bajo=smoothstep(.12,-.45,q.y); float banda=.5+.5*sin(q.x*5.+q.z*3.+vP.y*.55); g=mix(g*.8,vec3(.8,.66,.5)*(.1+.42*smoothstep(0.,uTop*.9,vP.y))*(.55+.95*banda),bajo); c=mix(f0*vec3(.98,.9,.8),vec3(1.,.93,.8),fr*.6)*g*(.5+.5*s)*mix(.35,1.,a)*.92+f0*nl*s*.1; }
  else if(w>1.5){ vec3 b=vM.y<-.5?(uOsc>.5?vec3(.008,.018,.062):vec3(.003,.008,.032)):vec3(.012,.04,.17); vec4 z=vM.y<-.5&&N.y>.9?espejo(vP+N*.02,R):vec4(0.); c=b*(.8+2.4*nl*s)*a+mix(estudio(R)*(.022+.5*fr),z.rgb*.13,z.a)*(.5+.5*a); }
  else { float v=ruido(vP*2.3+ruido(vP*5.)*1.6); v=smoothstep(.0,.09,abs(v-.5)); vec3 b=mix(vec3(.6,.56,.52),vec3(.78,.73,.66),v*.75+.25)*(uOsc>.5?.86:1.); float sub=.5+.5*dot(N,L); c=b*(vec3(1.,.95,.87)*1.02*nl*mix(.12,1.,s)+vec3(.42,.45,.52)*(.55+.45*N.y)*a+vec3(.1,.075,.05)*sub)+estudio(R)*(.025+.25*fr)*a; }
  if(vM.y>.5) c=c*1.1+vec3(.2,.13,.04)*(.35+fr*2.);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`
type M4 = number[]
const por = (a: M4, b: M4): M4 => { const r = new Array<number>(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i]! * b[j * 4]! + a[4 + i]! * b[j * 4 + 1]! + a[8 + i]! * b[j * 4 + 2]! + a[12 + i]! * b[j * 4 + 3]!; return r }
/** Las columnas crecen con el tamaño de la peana, para llenar el encuadre */
const techo = (t: { cols: number; filas: number }) => Math.max(3, 0.44 * Math.max(t.cols, t.filas * 1.1))
export interface Camara { m: M4; ojo: [number, number, number]; /** a píxeles del lienzo */ pinta: (x: number, y: number, z: number) => [number, number] }
/** Encuadra la peana entera desde el ángulo dado */
export function camara(t: Pick<Tabla, 'cols' | 'filas'>, v: Pick<Vista, 'giro' | 'alza' | 'ancho' | 'alto' | 'margen'>): Camara {
  const cg = Math.cos(v.giro), sg = Math.sin(v.giro), ca = Math.cos(v.alza), sa = Math.sin(v.alza), H = techo(t), hx = t.cols / 2 + 0.35, hz = t.filas / 2 + 0.35, f = 1 / Math.tan(0.3), asp = v.ancho / v.alto, mg = v.margen ?? 0
  const rota = ([x, y, z]: number[]) => { const a = x! * cg - z! * sg, b = x! * sg + z! * cg; return [a, y! * ca - b * sa, y! * sa + b * ca] as const }
  const p: number[][] = []; for (const x of [-hx, hx]) for (const z of [-hz, hz]) for (const y of [-0.3, H * 0.86]) p.push([x, y - H * 0.4, z])
  // Distancia mínima a la que caben todas las esquinas, y centrado
  let d = 0; for (const q of p) { const [a, b, c] = rota(q); d = Math.max(d, c + (Math.abs(a) * f) / asp / (0.95 - Math.abs(mg)), c + (Math.abs(b) * f) / 0.93) }
  const V: M4 = [cg, -sa * sg, ca * sg, 0, 0, ca, sa, 0, -sg, -sa * cg, ca * cg, 0, 0, 0, 0, 1], T: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -H * 0.4, 0, 1], D: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -d, 1], n = 0.5, l = d * 3 + 20, P: M4 = [f / asp, 0, 0, 0, 0, f, 0, 0, -mg, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]
  const m = por(P, por(D, por(V, T)))
  return { m, ojo: [ca * sg * d, sa * d + H * 0.4, ca * cg * d], pinta: (x, y, z) => { const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!; return [((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w * 0.5 + 0.5) * v.ancho, (0.5 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w * 0.5) * v.alto] } }
}
export const altura = (t: Tabla, v: number) => Math.max(0, (v / (t.max || 1)) * techo(t))
export const sitio = (t: Tabla, f: number, c: number) => [c + 0.5 - t.cols / 2, f + 0.5 - t.filas / 2] as const
const sube = (t: Tabla, v: Vista, f: number, c: number) => { const k = Math.max(0, Math.min(1, v.t * 1.9 - ((c / Math.max(1, t.cols) + (t.filas - f) / Math.max(1, t.filas) * 0.4) / 1.4) * 0.9)); return k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 5) }

let gl: WebGL2RenderingContext | null | undefined, lienzo: HTMLCanvasElement, u: Record<string, WebGLUniformLocation | null>, inst: WebGLBuffer, tex: WebGLTexture
function iniciar() {
  if (gl !== undefined) return gl
  lienzo = document.createElement('canvas'); gl = lienzo.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  if (!gl) return null
  const g = gl, pr = g.createProgram()!, sh = (k: number, s: string) => { const q = g.createShader(k)!; g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(q)); g.attachShader(pr, q) }
  sh(g.VERTEX_SHADER, VS); sh(g.FRAGMENT_SHADER, FS); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return gl = null
  g.useProgram(pr); u = Object.fromEntries(['uV', 'uH', 'uG', 'uOjo', 'uW', 'uTop', 'uOsc'].map((n) => [n, g.getUniformLocation(pr, n)]))
  const v: number[] = []; for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[e] = s; const a = (e + 1) % 3, b = (e + 2) % 3; for (const [i, j] of (s > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) as [number, number][]) { const p = [0, 0, 0]; p[e] = s; p[a] = i; p[b] = j; v.push(...p, ...n) } }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12)
  inst = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, inst); for (const [i, n, o] of [[2, 3, 0], [3, 3, 12], [4, 2, 24]] as const) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 32, o); g.vertexAttribDivisor(i, 1) }
  tex = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, tex); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST)
  g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0)
  lienzo.addEventListener('webglcontextlost', () => { gl = undefined })
  return gl
}
export const hayRelieve = () => !!iniciar()
/** Dibuja en el lienzo del gráfico. Devuelve la cámara para colocar los rótulos. */
export function dibujar(destino: HTMLCanvasElement, t: Tabla, v: Vista): Camara | null {
  const g = iniciar(), c = camara(t, v); if (!g) return null
  const w = v.ancho, h = v.alto, gr = t.grosor ?? 0.72, hs = new Float32Array(t.filas * t.cols * 2), xs: number[] = []
  const hx = t.cols / 2 + 0.3, hz = t.filas / 2 + 0.3
  xs.push(0, -0.42, 0, hx + 1, 0.001, hz + 1, 4, 0, 0, -0.16, 0, hx, 0.16, hz, 2, -1)
  t.celdas.forEach((f, i) => f.forEach((tr, j) => {
    const [x, z] = sitio(t, i, j), k = sube(t, v, i, j); let y = 0; const n = i * t.cols + j
    for (const q of tr) { const a = altura(t, q.v) * k; if (a < 0.004) continue; xs.push(x, y + a / 2, z, gr / 2, a / 2, gr / 2, q.mat, v.sel === n ? 1 : 0); y += a }
    hs[n * 2] = y; hs[n * 2 + 1] = tr.at(-1)?.mat ?? 0
  }))
  if (t.meta) { const y = altura(t, t.meta), a = Math.min(1, v.t * 1.4), e = 0.012 * techo(t); xs.push(0, y, -hz, hx * a, e, e, 1, 0, 0, y, hz, hx * a, e, e, 1, 0, -hx, y, 0, e, e, hz * a, 1, 0, hx, y, 0, e, e, hz * a, 1, 0); for (const x of [-hx, hx]) for (const z of [-hz, hz]) xs.push(x, y / 2, z, e, (y / 2) * a, e, 1, 0) }
  if (lienzo.width < w || lienzo.height < h) { lienzo.width = Math.max(lienzo.width, w); lienzo.height = Math.max(lienzo.height, h) }
  g.viewport(0, 0, w, h); g.enable(g.SCISSOR_TEST); g.scissor(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
  g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RG32F, t.cols, t.filas, 0, g.RG, g.FLOAT, hs)
  g.uniformMatrix4fv(u.uV!, false, c.m); g.uniform2f(u.uG!, t.cols, t.filas); g.uniform3fv(u.uOjo!, c.ojo); g.uniform1f(u.uW!, gr); g.uniform1f(u.uTop!, hs.reduce((a, b, i) => i % 2 ? a : Math.max(a, b), 0.2)); g.uniform1f(u.uOsc!, v.oscuro ? 1 : 0)
  g.bindBuffer(g.ARRAY_BUFFER, inst); g.bufferData(g.ARRAY_BUFFER, new Float32Array(xs), g.DYNAMIC_DRAW); g.drawArraysInstanced(g.TRIANGLES, 0, 36, xs.length / 8)
  const x = destino.getContext('2d')!; x.clearRect(0, 0, w, h); x.drawImage(lienzo, 0, lienzo.height - h, w, h, 0, 0, w, h)
  return c
}
/** Columna bajo un punto del lienzo, o la casilla de la peana si no toca ninguna */
export function tocar(t: Tabla, c: Camara, px: number, py: number): number {
  const gr = (t.grosor ?? 0.72) / 2; let mejor = -1, cerca = 1e9
  t.celdas.forEach((f, i) => f.forEach((tr, j) => {
    const [x, z] = sitio(t, i, j), a = Math.max(0.12, altura(t, tr.reduce((s, q) => s + q.v, 0))), d = Math.hypot(c.ojo[0] - x, c.ojo[2] - z)
    const ps = [-gr, gr].flatMap((dx) => [-gr, gr].flatMap((dz) => [0, a].map((y) => c.pinta(x + dx, y, z + dz)))), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), m = 5
    if (px >= Math.min(...xs) - m && px <= Math.max(...xs) + m && py >= Math.min(...ys) - m && py <= Math.max(...ys) + m && d < cerca) { cerca = d; mejor = i * t.cols + j }
  }))
  return mejor
}
