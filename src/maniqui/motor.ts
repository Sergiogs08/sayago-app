import { CAPAS, SALA, VER } from './indice.ts'
import type { Reposo, Resuelto } from './esqueleto.ts'
import { hacia, largo, mas, menos, por, uni, type Q, type V } from './mates.ts'
import { leerPiel, lleva, Piel, type DatosPiel, type Rig } from './piel.ts'

/** 0 tapizado, 1 herraje, 2 acero pulido, 3 cinta de medir, 4 pintura del bastidor, 5 goma, 6 hierro, 7 hierro con letras en relieve, 8 acero moleteado */
export type Mat = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
/** Pieza modelada: posición, normal y material de cada vértice */
export interface Malla { clave: string; v: Float32Array; lo: V; hi: V; rotulo?: Rotulo }
/** Letras en relieve: se pintan en un lienzo y se proyectan de lado (`x`, los discos) o de frente (`z`, las placas) sobre la zona [x0, y0, x1, y1] */
export interface Rotulo { cara: 'x' | 'z'; zona: [number, number, number, number]; ancho: number; alto: number; pinta: (x: CanvasRenderingContext2D) => void }
export interface Pieza { f: 'caja' | 'cil' | 'disco' | 'malla'; g?: Malla; /** cuánto la levanta el cable con la carga arriba */ sube?: number; /** lo que se mueve con el atleta va pintado de otro color que el bastidor */ movil?: boolean; /** barra y discos: dónde está su centro, para que ceda con el peso */ flexa?: number; c: V; q: Q; /** medios lados; cilindro y disco van a lo largo de X */ s: V; m: Mat }
export interface Cuerpo extends Reposo { v: number; t: number; escala: number; ancho: 2 | 4; pos: Int16Array; peso: Uint8Array; /** sombra propia, tela (128 es el dobladillo), pelo y porción de músculo */ trato: Uint8Array; /** normal y mezcla con la porción vecina */ dato: Int8Array; /** sitio de cada punto en el atlas de la piel */ uv: Uint16Array; /** relieve en u y en v, fibra, tinte y porción de músculo, horneados de la escultura grande; piel a color y zapatilla */ piel?: ImageBitmap[]; tri: Uint16Array | Uint32Array; /** la cara: apretar, cerrar los ojos y sonreír */ gesto?: { n: number; escala: number; ojo: V }; mueca?: Int8Array; rig: Rig; /** huesos finos y correcciones por postura */ carne: DatosPiel; /** qué hueso del esqueleto lleva cada hueso de `peso` */ sigue: string[] }
/** Cuánto aprieta la cara, cuánto cierra los ojos y hacia dónde miran, en radianes */
export interface Gesto { aprieta: number; cierra: number; sonrie?: number; /** de -1, vacío, a 1, lleno */ aire?: number }
export interface Encuadre { giro: number; alza: number; centro: V; radio: number; /** medio ancho y medio fondo de la peana, y su centro */ peana: [number, number, number, number]; /** de 0 a 1: cuánto se vuelve cristal la máquina que tapa al atleta */ cala?: number; /** puntos que hay que ver: el cuerpo en todo el recorrido y lo que tiene cerca */ pts?: V[]; /** de 0 a 1: cuánto se ve el gimnasio de detrás */ sala?: number; /** cuánto se desenfoca */ bruma?: number; /** apertura del objetivo: tangente de medio campo */ lente?: number; /** parte del alto que tapan los mandos, arriba y abajo: la figura se centra en lo que queda */ marco?: [number, number]; gesto?: Gesto; /** flecha de la barra cargada, por decímetro al cuadrado */ comba?: number; /** dónde está el fallo, cuánto ocupa y cuánto se ve */ mal?: { p: V; r: number; w: number } }

let cuerpo: Promise<Cuerpo> | null = null
const trae = async (r: string) => { const x = await fetch(r); if (!x.ok) throw new Error('Sin modelo'); return x }
// Va comprimida; si el servidor ya la abrió, o el móvil es antiguo y no sabe abrirla, se usa tal cual
const malla = async () => { if (typeof DecompressionStream === 'undefined') return (await trae(`/maniqui/atleta${VER}.bin`)).arrayBuffer(); const b = await (await trae(`/maniqui/atleta${VER}.sgz`)).arrayBuffer(), u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b }
const capa = async (n: string) => createImageBitmap(await (await trae(`/maniqui/${n}${VER}.webp`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
/** El gimnasio, visto desde el centro en todas direcciones (tools/plato/gimnasio.py) */
let sala: Promise<ImageBitmap> | null = null
export const LENTE = Math.tan(0.24)
export const cargarSala = () => sala ??= trae(SALA).then((x) => x.blob()).then((b) => createImageBitmap(b)).catch((e) => { sala = null; throw e })
export const cargarCuerpo = () => cuerpo ??= Promise.all([malla(), ...CAPAS.map(capa)]).then(([b, ...piel]) => ({ ...leerCuerpo(b), piel })).catch((e) => { cuerpo = null; throw e })
export function leerCuerpo(b: ArrayBuffer): Cuerpo {
  const n = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Cuerpo; let o = 4 + n
  const pos = new Int16Array(b, o, c.v * 4); o += c.v * 8; const peso = new Uint8Array(b, o, c.v * 8); o += c.v * 8; const trato = new Uint8Array(b, o, c.v * 4); o += c.v * 4; const dato = new Int8Array(b, o, c.v * 4); o += c.v * 4; const uv = new Uint16Array(b, o, c.v * 2); o += c.v * 4
  const tri = c.ancho === 4 ? new Uint32Array(b, o, c.t * 3) : new Uint16Array(b, o, c.t * 3); o += c.t * 3 * c.ancho; let mueca: Int8Array | undefined
  if (c.gesto) { o += -o & 3; const q = c.gesto.n, k = new Uint32Array(b, o, q), d = new Int8Array(b, o + q * 4, q * 15); mueca = new Int8Array(c.v * 16); for (let i = 0; i < q; i++) for (let j = 0; j < 15; j++) mueca[k[i]! * 16 + j] = d[i * 15 + j]!; o += q * 19 }
  o += -o & 3
  return { ...c, pos, peso, trato, dato, uv, tri, mueca, carne: leerPiel(b, o, c.rig), sigue: c.rig.piel.map(lleva) }
}
// ——— piezas ———
export const tubo = (a: V, b: V, r: number, m: Mat): Pieza => { const d = menos(b, a), l = largo(d); return { f: 'cil', c: mas(a, por(d, 0.5)), q: hacia([1, 0, 0], uni(d)), s: [l / 2, r, r], m } }
export const disco = (a: V, b: V, r: number, m: Mat = 0): Pieza => ({ ...tubo(a, b, r, m), f: 'disco' })
export const caja = (c: V, s: V, m: Mat, q: Q = [0, 0, 0, 1]): Pieza => ({ f: 'caja', c, q, s, m })

export const piezaMalla = (g: Malla, c: V = [0, 0, 0], q: Q = [0, 0, 0, 1], sube?: number, movil?: boolean): Pieza => ({ f: 'malla', g, c, q, s: [1, 1, 1], m: 4, sube, movil })

const COMUN = `
vec3 gira(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`
const VS_CUERPO = `#version 300 es
precision highp float; precision highp sampler2D; layout(location=0) in vec4 p; layout(location=1) in vec4 n; layout(location=2) in vec4 h; layout(location=3) in vec4 w; layout(location=4) in vec4 t; layout(location=5) in vec2 u; layout(location=8) in vec3 ge; layout(location=9) in vec3 gc; layout(location=10) in vec3 gs; layout(location=11) in vec3 gn; layout(location=12) in vec3 gm;
uniform mat4 uV, uL; uniform sampler2D uHu; uniform vec4 uMus[46], uGes; uniform float uE, uGe; out vec3 vP, vN, vR; out vec4 vL, vA; out vec2 vF; ${COMUN}
/* uMus: fuego a izquierda y derecha, y cuánto se hincha a izquierda y derecha. uHu: tres filas de matriz por hueso */
void main(){ vec3 r=p.xyz*uE, m=normalize(n.xyz); r+=(ge*uGes.x+gc*uGes.y+gs*uGes.z)*uGe; m=normalize(m+gn*uGes.x+gm*uGes.z);
  /* respira: la caja torácica se abre dos centímetros por delante y uno por los lados, y la barriga acompaña. Los brazos y las manos no se mueven, así que la barra tampoco */ { float al=1.-smoothstep(1.5,2.3,abs(r.x)), de=smoothstep(-.4,.9,r.z), pe=smoothstep(1.8,3.6,r.y)*(1.-smoothstep(5.2,6.3,r.y)), ba=smoothstep(-.5,.7,r.y)*(1.-smoothstep(1.7,3.1,r.y)); r+=uGes.w*al*vec3(sign(r.x)*smoothstep(.5,1.5,abs(r.x))*pe*.10,de*pe*.06,de*(pe*.21+ba*.13)); }
  int k0=int(p.w*32767.+.5), a0=int(t.w*255.+.5), b0=k0&63; vec4 mu=mix(uMus[min(a0,45)],uMus[min(b0,45)],n.w/127.); bool iz=p.x>0.; vec4 q0=vec4(r+m*float(k0>>6)/511.*(iz?mu.z:mu.w),1.);
  vec4 A=vec4(0.),B=vec4(0.),C=vec4(0.); for(int i=0;i<4;i++) if(w[i]>0.){ int k=int(h[i]); A+=texelFetch(uHu,ivec2(0,k),0)*w[i]; B+=texelFetch(uHu,ivec2(1,k),0)*w[i]; C+=texelFetch(uHu,ivec2(2,k),0)*w[i]; }
  vP=vec3(dot(A,q0),dot(B,q0),dot(C,q0)); vN=normalize(vec3(dot(A.xyz,m),dot(B.xyz,m),dot(C.xyz,m))); vA=vec4(t.xyz,0.); vF=u;
  vL=uL*vec4(vP+vN*.06,1.); vR=r; gl_Position=uV*vec4(vP,1.); }`
// Las piezas son sólidos biselados: cada vértice es una esquina más una normal, y el bisel mide lo mismo en todas
const VS_PIEZA = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 iC; layout(location=3) in vec4 iQ; layout(location=4) in vec3 iS; layout(location=5) in float iM;
uniform mat4 uV, uL; uniform float uForma; out vec3 vP, vN, vR; out vec4 vL; flat out vec4 vS; ${COMUN}
void main(){ float t=min(iS.x,min(iS.y,iS.z)); vec3 N=n;
  if(uForma<.5){ float b=min(iM<.5?.26:.075,t*(iM<.5?.8:.42)); vR=p*(iS-b)+n*b; }
  else if(uForma<1.5){ float b=min(.055,t*.4); vR=vec3(p.x*(iS.x-b)+n.x*b,p.yz*(iS.y-b)+n.yz*b); }
  else if(uForma<2.5){ vR=vec3(p.x*iS.x,p.yz*iS.y); N=normalize(vec3(n.x*iS.y,n.yz*iS.x)); }
  else { float b=.12; vR=vec3(p.x*(iS.x-b)+n.x*b,p.yz*(iS.yz-b)+n.yz*b); N=normalize(vec3(n.x,n.yz/iS.yz*iS.y)); }
  vP=iC+gira(iQ,vR); vN=gira(iQ,N); vL=uL*vec4(vP+vN*.06,1.); vS=vec4(iS,iM); gl_Position=uV*vec4(vP,1.); }`
// Piezas de taller: ya traen su forma y sus materiales
const VS_MALLA = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=6) in float t;
uniform mat4 uV, uL; uniform vec3 uC; uniform vec4 uQ; uniform vec2 uCo; out vec3 vP, vN, vR; out vec4 vL; flat out vec4 vS; ${COMUN}
void main(){ vR=p; vP=uC+gira(uQ,p); vN=gira(uQ,n); { float a=vP.x-uCo.x, b=max(abs(a)-2.2,0.); vP.y+=uCo.y*b*b; } vL=uL*vec4(vP+vN*.06,1.); vS=vec4(1.,1.,1.,t); gl_Position=uV*vec4(vP,1.); }`
const LUZ = `
precision highp float; precision highp sampler2DShadow; uniform sampler2DShadow uS; uniform sampler2D uAo; uniform vec3 uOjo, uLz; uniform vec2 uGi, uPx;
const float PI=3.14159;
float r3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float r2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ruido2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y); }
float sombra(vec4 l, float nl){ vec3 q=l.xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; q.z-=.0011+.0012*(1.-nl); float g=r3(vec3(gl_FragCoord.xy,1.))*6.283, s=0.; for(int i=0;i<9;i++){ float a=g+float(i)*2.39996, r=sqrt((float(i)+.5)/9.)*.0042; s+=texture(uS,vec3(q.xy+vec2(cos(a),sin(a))*r,q.z)); } return s/9.; }
float hueco(){ return texture(uAo,gl_FragCoord.xy*uPx).r; }
/* El plató: cuatro cajas de luz y oscuridad alrededor. Están quietas respecto a la cámara; lo que gira es el atleta */
vec3 est(vec3 d){ return vec3(uGi.x*d.x-uGi.y*d.z,d.y,uGi.y*d.x+uGi.x*d.z); }
float caja(vec3 d, vec3 c, vec2 t, float b){ c=normalize(c); float k=dot(d,c); if(k<.02) return 0.; vec3 u=normalize(cross(vec3(0,1,.001),c)), v=cross(c,u); vec2 p=abs(vec2(dot(d,u),dot(d,v))/k); vec2 m=1.-smoothstep(t-b,t+b,p); return m.x*m.y*min(1.,.35+t.x/(t.x+b)*t.y/(t.y+b)); }
const vec3 C0=vec3(-.70,.90,.55), C1=vec3(0.,1.,-.18), C2=vec3(.92,.22,-.62), C3=vec3(-.86,.24,-.70);
const vec3 L0=vec3(1.,.95,.88), L1=vec3(1.,.97,.94), L2=vec3(.80,.89,1.), L3=vec3(1.,.90,.78);
vec3 estudio(vec3 d, float ru){ d=est(d); float b=.05+ru*.75; return mix(vec3(.012,.013,.015),vec3(.050,.053,.058),smoothstep(-.3,.9,d.y))+L0*5.2*caja(d,C0,vec2(.30,.62),b)+L1*3.6*caja(d,C1,vec2(.75,.22),b)+L2*6.4*caja(d,C2,vec2(.13,.95),b)+L3*4.6*caja(d,C3,vec2(.10,.95),b)+vec3(.9,.94,1.)*.10*caja(d,vec3(.35,.1,1.),vec2(.8,.7),.6); }
/* Luz difusa de las mismas cajas: la principal lleva sombra; las demás, el hueco */
vec3 difusa(vec3 N, float s, float ao){ vec3 n=est(N); float k=max(0.,dot(n,normalize(C0))), q=clamp((dot(n,normalize(C0))+.4)/1.4,0.,1.); return L0*1.75*(k*s*.86+q*q*.14*ao)+ao*(L1*.80*max(0.,dot(n,normalize(C1)))+L2*.95*max(0.,dot(n,normalize(C2)))+L3*.62*max(0.,dot(n,normalize(C3)))+vec3(.9,.95,1.)*(.085+.07*max(0.,n.z)+.05*n.y)); }
vec3 tono(vec3 c){ c*=1.12; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2))+(r2(gl_FragCoord.xy)-.5)/255.; }
float fres(vec3 N, vec3 V){ return pow(1.-max(0.,dot(N,V)),5.); }
/* reflejo que un hueco tapa */
float ocl(float nv, float ao, float ru){ return clamp(pow(nv+ao,exp2(-7.*ru-1.))-1.+ao,0.,1.); }
vec3 metal(vec3 f0, vec3 N, vec3 V, float ru, float s, float ao){ float f=fres(N,V); return mix(f0,vec3(1.),f*.8)*estudio(reflect(-V,N),ru)*ocl(max(0.,dot(N,V)),ao,ru)*(.62+.38*s)+f0*difusa(N,s,ao)*.10; }
vec3 barniz(vec3 b, vec3 N, vec3 V, float ru, float k, float s, float ao){ float f=fres(N,V); return b*difusa(N,s,ao)+estudio(reflect(-V,N),ru)*(.04+.96*f)*k*ocl(max(0.,dot(N,V)),ao,ru)*(.6+.4*s); }
`
const FS_CUERPO = (arde: boolean) => `#version 300 es
${arde ? '#define ARDE' : ''}
${LUZ}in vec3 vP, vN, vR; in vec4 vL, vA; in vec2 vF; out vec4 o; uniform float uPulso; uniform sampler2D uPu, uPv, uPf, uPt, uPm, uPz; uniform vec4 uMus[46], uMal; uniform vec3 uGlo; uniform float uMalo;
vec3 marca(vec3 c, vec3 N, vec3 V){ if(uMalo>.001){ float dm=distance(vP,uMal.xyz)/uMal.w, zo=smoothstep(1.,.25,dm), an2=smoothstep(.055,.0,abs(dm-.93)), gr=dot(c,vec3(.30,.55,.15)); c=mix(c,vec3(gr)*vec3(.94,.97,1.05)*.86,.86*uMalo); vec3 ro=vec3(1.,.035,.045)*(gr*1.9+.05+.22*uPulso)+vec3(.55,.0,.02)*pow(1.-max(0.,dot(N,V)),2.5); c=mix(c,ro,zo*.92*uMalo); c+=vec3(1.,.10,.08)*an2*.55*uMalo; } return c; }
void main(){ vec3 V=normalize(uOjo-vP), N=normalize(vN), Ng=N;
#ifndef ARDE
  float ao0=hueco(), s0=sombra(vL,max(0.,dot(Ng,uLz)));
#endif
  if(vA.z>.86&&vA.z<.93){ /* zapatilla y calcetín negros: aquí solo brilla el músculo */ 
#ifdef ARDE
  o=vec4(0.); return; }
#else
  vec4 z=texture(uPz,vF); const float q=1./1024.; float dhx=dFdx(z.a), dhy=dFdy(z.a); vec3 gx=dFdx(vP), gy=dFdy(vP); vec3 g=cross(gy,N)*dhx+cross(N,gx)*dhy; float de=dot(gx,cross(gy,N)); N=normalize(N-g*sign(de)*.03/max(1e-6,abs(de))); if(dot(N,V)<0.) N=-N; float cl=smoothstep(.2,.5,z.g); vec3 c=marca(barniz(mix(z.rgb,vec3(dot(z.rgb,vec3(.3,.55,.15))),cl)*mix(1.,.045,cl),N,V,mix(.55,.62,cl),mix(.7,.6,cl),s0,ao0),N,V); o=vec4(tono(c),1.); return; }
#endif
  /* qué músculo es: nueve puntos con pesos de B-spline, para que la frontera sea una curva lisa a cualquier distancia */
  vec2 e1=abs(dFdx(vF)), e2=abs(dFdy(vF)); float paso=clamp(max(max(e1.x,e1.y),max(e2.x,e2.y))*2048.*.6,1.2,6.), fu=0.; vec2 st=vF*2048.-.5, ce=floor(st+.5), fr=st-ce; vec3 bx=vec3(.5*(.5-fr.x)*(.5-fr.x),.75-fr.x*fr.x,.5*(.5+fr.x)*(.5+fr.x)), by=vec3(.5*(.5-fr.y)*(.5-fr.y),.75-fr.y*fr.y,.5*(.5+fr.y)*(.5+fr.y));
  for(int i=0;i<9;i++){ int cx=i%3, cy=i/3; int k=int(texture(uPm,(ce+.5+vec2(float(cx-1),float(cy-1))*paso)/2048.).r*255.+.5); vec4 mu=uMus[min(k&63,45)]; fu+=(vR.x>0.?mu.x:mu.y)*bx[cx]*by[cy]; }
#ifdef ARDE
  /* el halo solo necesita saber qué arde y cuánto: ni luces, ni sombra, ni relieve */
  float orA=smoothstep(.36,.94,fu), kA=clamp((pow(smoothstep(.0,.95,texture(uPt,vF).g),.6)*.42+smoothstep(.10,.92,texture(uPf,vF).r)*.50+.08*uPulso)*.86,0.,1.), dA=distance(vP,uMal.xyz)/max(uMal.w,.01); o=vec4(vec3(1.,.24,.04)*smoothstep(.55,1.,kA)*orA*(1.-.9*uMalo)*.22*(.4+.6*uPulso)+vec3(1.,.06,.04)*smoothstep(1.,.2,dA)*uMalo*(.45+.55*uPulso)*.7,0.); return; }
#else
  float tela=step(.1,vA.z), cabe=smoothstep(6.5,7.1,vR.y+vR.z*.25), or=smoothstep(.36,.94,fu), tenue=smoothstep(.04,.26,fu)*(1.-or)*(1.-tela), le=length(uOjo-vP);
  vec3 tq=texture(uPt,vF).rgb; float h=texture(uPf,vF).r, ti=tq.r, pelo=tq.b*cabe, cm=(vA.y*255.-20.)/8., piel=1.-tela;
  /* relieve horneado: la misma base de cada triángulo que usó el horno, en la postura de ahora */
  vec2 g=(vec2(texture(uPu,vF).r,texture(uPv,vF).r)-.50196)*2.; /* rodilla: la rótula se horneó con la pierna estirada; el volumen al doblarla ya lo pone la malla. En el resto, los surcos no pasan de aquí */ { float lg=length(g), ro=smoothstep(-5.9,-5.2,vR.y)*(1.-smoothstep(-3.6,-2.9,vR.y)); g*=mix(1.,min(1.,.40/max(lg,.001)),ro); g*=mix(1.,min(1.,.85/max(lg,.001)),1.-cabe); } vec3 d1=dFdx(vP), d2=dFdy(vP); vec2 t1=dFdx(vF), t2=dFdy(vF); vec3 c2=cross(d2,N), c1=cross(N,d1); float de=sign(dot(d1,c2)); vec3 T=c2*t1.x+c1*t2.x, B=c2*t1.y+c1*t2.y; T*=de/max(length(T),1e-12); B*=de/max(length(B),1e-12);
  N=normalize(N+(T*g.x+B*g.y)*mix(1.,.25,tela*(1.-or)));
  { const float q=1./2048.; vec2 dh=vec2(texture(uPf,vF+vec2(q,0.)).r-texture(uPf,vF-vec2(q,0.)).r,texture(uPf,vF+vec2(0.,q)).r-texture(uPf,vF-vec2(0.,q)).r); N=normalize(N-(T*dh.x+B*dh.y)*(or*.85+tenue*.45+piel*(1.-or)*(1.-pelo)*(1.-cabe)*.07)); }
  if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
  /* la cara es pequeña y se mira mucho: la sombra de las cejas y la nariz no puede comérsela */ float cara=cabe*smoothstep(.2,.9,vR.z); float a=mix(mix(.55,1.,vA.x)*ao0,1.,max(.62*cara,.88*pelo)), nl=max(0.,dot(N,uLz)), s=mix(s0,1.,max(max(.78*cara,.80*pelo),.26*piel)), sua=cara*(1.-pelo);
  float su=le<40.?(ruido(vR*26.)-.5)*(1.-smoothstep(40.,90.,le)):0., poro=piel*(1.-or)*(1.-smoothstep(16.,34.,le))*(1.-pelo);
  /* poros: la piel nunca es lisa, y eso rompe el brillo de plástico */ if(poro>.02) N=normalize(N+(vec3(ruido(vR*58.),ruido(vR*58.+9.),ruido(vR*58.+17.))-.5)*.030*poro);
  /* arcilla gris; en la cabeza, el mapa dice cuánto pelo hay y si es claro u oscuro. Los surcos se oscurecen, la cresta recoge la luz y las fibras apenas se insinúan */
  float cres=smoothstep(.25,.95,ti)*smoothstep(.30,.95,vA.x), nv=max(0.,dot(N,V)); vec3 m=mix(mix(vec3(.066,.065,.0655),vec3(.126,.1245,.125),cres),mix(vec3(.004,.004,.0042),vec3(.050,.0503,.0545),cres),pelo)*(1.+.75*cabe*smoothstep(.90,1.,ti)*(1.-pelo));
  float rp=mix(mix(.68,.60,cres)+.04*cabe,.80,pelo)+(1.-smoothstep(12.,40.,le))*su*.08; { vec3 n1=dFdx(N), n2=dFdy(N); rp=sqrt(rp*rp+min(.30,.9*(dot(n1,n1)+dot(n2,n2)))); }
  /* el surco entre dos músculos, dibujado: así se lee cada uno aunque la figura mida tres dedos */ float surco=tq.b*(1.-tela)*(1.-cabe); m*=1.-.50*surco;
  vec3 c=mix(barniz(m,N,V,rp,.50*(1.-.5*pelo)*(1.-.40*cabe),s,a),metal(mix(vec3(.13,.137,.150),vec3(.34,.355,.385),cres),N,V,rp,s,a),.015*(1.-pelo))*(1.-.12*surco)+m*.30*max(0.,.5+.5*dot(Ng,uLz))*a*(1.-s*.6)+vec3(.40,.38,.37)*pow(1.-nv,3.)*.035*a*(1.-.85*pelo)*(1.-.6*cabe)+m*1.05*pelo*mix(.7,1.,vA.x);
  /* la cara lleva además una luz grande y blanda, junto a quien mira: sin ella, cada pliegue acaba en un filo blanco y otro negro y se pierde el parecido */ if(sua>.01){ float w=.5+.5*dot(N,normalize(V+vec3(0.,.62,0.))); c=c*(1.-.64*sua)+m*L0*sua*(1.78*w*w)*mix(.7,1.,vA.x); }
  /* el ojo está mojado: blanco más claro que la piel y el reflejo de una ventana, que es lo que da mirada */ { vec2 e=vF*2048.; if(cabe>.5&&e.x>440.&&e.x<538.&&e.y>4.&&e.y<65.){ vec3 n=normalize(vN); c*=1.+.95*(1.-smoothstep(.15,.6,tq.b)); if(e.x<500.){ /* iris claro, con su borde oscuro, sus hebras y la pupila: se dibuja aquí para que salga limpio a cualquier distancia */ vec2 r2=e-vec2(470.,33.8); float r=length(r2)/11.8, f=max(fwidth(r),.03), an=atan(r2.y,r2.x), w=.5+.5*dot(n,normalize(V+vec3(0.,.62,0.)));
      float he=.80+.20*ruido(vec3(cos(an)*9.,sin(an)*9.,r*1.6)), al=mix(.092,.058,smoothstep(.40,.90,r))*he; al=mix(al,.010,smoothstep(.70,1.,r)*.85); al=mix(.0025,al,smoothstep(.36-f,.46+f,r)); /* el párpado de arriba le hace sombra */ al*=mix(1.,.42,smoothstep(-.1,.75,r2.y/10.4)); vec2 ar=normalize(dFdy(e)+1e-6), la=normalize(dFdx(e)+1e-6);
      c=mix(c,L0*vec3(.93,.985,1.06)*al*1.5*w*w,1.-smoothstep(1.-f,1.+f,r)); c+=vec3(.95,.97,1.)*.46*(1.-smoothstep(.12,.12+max(f,.10),length(r2/10.4-(ar*.17-la*.26)))); } } }
  if(tela>.5){ /* pantalón: punto técnico negro, cinturilla y costura en bronce */
    float cin=smoothstep(1.35,1.45,vR.y), ce2=max(fwidth(cm),.02), banda=cin*(1.-smoothstep(3.2,3.2+ce2,cm)), filo=cin*(1.-smoothstep(.12,.12+ce2,abs(cm-3.3))), dob=(1.-cin)*max(1.-smoothstep(.0,.07+ce2,abs(cm-1.5)),1.-smoothstep(.0,.07+ce2,abs(cm-1.9)))*(1.-smoothstep(.25,.6,ce2)); float lej=1.-smoothstep(18.,42.,le);
    vec3 tej=vec3(.0135,.0142,.0165)*(1.+(.6*abs(sin(vR.y*75.)*sin(vR.x*75.+vR.z*75.))-.2)*lej)*(1.+banda*(.5+.5*sin(vR.y*160.)*lej)); vec3 ct=barniz(tej,N,V,.80,.32,s,a)+vec3(.028,.030,.036)*pow(1.-max(0.,dot(N,V)),3.)*a; ct+=dob*vec3(.022,.023,.026)*a; ct=mix(ct,metal(vec3(.62,.38,.19),N,V,.45,s,a),filo*.9);
    c=ct; }
  /* el músculo que trabaja: carne naranja con sus haces, bajo las mismas luces que el cuerpo. Oscuro en el borde, claro en la cresta del vientre; al apretar gana color, nunca se quema */
  float hf=smoothstep(.10,.92,h), cal=smoothstep(.0,.95,/* 0 en el borde de cada músculo, 1 en el centro del vientre */ texture(uPt,vF).g), kq=clamp((pow(cal,.6)*.42+hf*.50+.08*uPulso)*mix(.30,1.,a)*(1.-.35*surco),0.,1.);
  vec3 al=kq<.30?mix(vec3(.032,.003,.001),vec3(.20,.014,.002),kq/.30):kq<.55?mix(vec3(.20,.014,.002),vec3(.56,.055,.005),(kq-.30)/.25):kq<.78?mix(vec3(.56,.055,.005),vec3(.80,.125,.011),(kq-.55)/.23):mix(vec3(.80,.125,.011),vec3(.88,.20,.026),(kq-.78)/.22);
  vec3 q=barniz(al*.44,N,V,.44,.62,s,a)+al*(.05+.09*uPulso);
  /* el que ayuda, en rojo oscuro: se lee sin competir con el principal ni volverse rosa */ c=mix(c,q*vec3(.62,.36,.27),tenue*.80); c=mix(c,q,or);
  /* el fallo: el cuerpo se queda en gris y arde solo la zona que se equivoca, con un filo que la recorta */ c=marca(c,N,V);
  o=vec4(tono(c),1.); }
#endif`
/* el cristal necesita descartar puntos, y eso impide a la gráfica saltarse lo tapado: va en su propio programa */
const FS_PIEZA = (cala: boolean) => `#version 300 es
${cala ? '#define CALA' : ''}
${LUZ}in vec3 vP, vN, vR; in vec4 vL; flat in vec4 vS; out vec4 o; uniform float uForma, uMovil; uniform sampler2D uRo; uniform vec4 uZona, uCala;
void main(){ vec3 V=normalize(uOjo-vP), N=normalize(vN), c; float ao=hueco(), nl=max(0.,dot(N,uLz)), s=sombra(vL,nl), le=length(uOjo-vP), r=length(vR.yz)/vS.y;
  if(vS.w<.5){ /* tapizado: vinilo negro de grano fino */ vec3 b=le<60.?vec3(ruido(vR*21.),ruido(vR*21.+7.),ruido(vR*21.+13.))-.5:vec3(0.); N=normalize(N+b*.045*(1.-smoothstep(25.,60.,le))); c=barniz(vec3(.0165,.0170,.0190),N,V,.42,.95,s,ao); }
  else if(vS.w<1.5) c=barniz(vec3(.040,.042,.047),N,V,.65,.35,s,ao); /* costura y herraje oscuro */
  else if(vS.w<2.5){ float ce=.94+.12*ruido(vR*vec3(2.,60.,60.)); c=metal(vec3(.62,.64,.67)*ce,N,V,.20,s,ao); if(vS.y<.1) c=c*.6+vec3(.13,.134,.140); /* un cable fino tiene que verse a tamaño de teléfono */ } /* acero pulido */
  else if(vS.w>7.5){ /* moleteado: dos familias de estrías en diamante, que se funden en un satinado cuando ya no caben en el píxel */ float an=atan(vR.z,vR.y)*9.,pa=length(vec2(dFdx(vR.x),dFdy(vR.x)))*52.; vec2 k=vec2(vR.x*52.+an,vR.x*52.-an); float ve=1.-smoothstep(.7,2.2,pa); N=normalize(N+.20*ve*vec3(sin(k.x)+sin(k.y),0.,0.)); c=metal(vec3(.40,.42,.45),N,V,mix(.52,.34,ve),s,ao)*(1.-.16*ve*(1.-max(cos(k.x),cos(k.y)))); }
  else if(vS.w>6.5){ bool la=uZona.w<0.; vec2 q=la?vec2(vR.z*(vR.x>0.?-1.:1.),vR.y):vec2(vR.x*(dFdx(vR.x)*dFdy(vR.y)<dFdx(vR.y)*dFdy(vR.x)?-1.:1.),vR.y) /* leído desde donde se mire, nunca del revés */; vec4 z=vec4(uZona.xyz,la?-uZona.w:uZona.w-50.); vec2 u=(q-z.xy)/(z.zw-z.xy); if(la) u=q/z.z*.5+.5; vec3 cR=normalize(cross(dFdx(vR),dFdy(vR))); float pl=la?1.:smoothstep(.3,.55,abs(cR.z)); vec2 ur=vec2(u.x,1.-u.y), ux=dFdx(ur), uy=dFdy(ur); float h=texture(uRo,ur).r*pl; /* en una bola, el rótulo no se estira por los bordes */ vec2 dh=.5*pl*vec2(texture(uRo,ur+ux).r-texture(uRo,ur-ux).r,texture(uRo,ur+uy).r-texture(uRo,ur-uy).r); vec3 gx=dFdx(vP), gy=dFdy(vP); vec3 g=cross(gy,N)*dh.x+cross(N,gx)*dh.y; float de=dot(gx,cross(gy,N)); N=normalize(N-g*sign(de)*.05/max(1e-6,abs(de))*smoothstep(90.,20.,le));
    vec3 b=le<70.?vec3(ruido(vR*34.),ruido(vR*34.+7.),ruido(vR*34.+13.))-.5:vec3(0.); N=normalize(N+b*.05*(1.-h)*smoothstep(.25,.7,dot(N,V))*(1.-smoothstep(35.,70.,le))); float l=smoothstep(.35,.65,h); c=barniz(mix(vec3(.021,.022,.025),vec3(.56,.56,.55),l),N,V,.55,mix(.95,.5,l)*smoothstep(-.05,.65,dot(N,V)),s,ao); }
  else if(vS.w>5.5){ /* carcasa de plástico texturado */ vec3 b=le<60.?vec3(ruido(vR*24.),ruido(vR*24.+7.),ruido(vR*24.+13.))-.5:vec3(0.); N=normalize(N+b*.07*(1.-smoothstep(25.,60.,le))); c=barniz(vec3(.024,.025,.028),N,V,.66,.72,s,ao); }
  else if(vS.w>4.5) c=barniz(vec3(.0085),N,V,.75,.5,s,ao);
  else if(vS.w>3.5){ /* pintura al horno, con su piel de naranja: clara en el bastidor, grafito en lo que se mueve */ vec3 b=le<100.?vec3(ruido(vR*15.),ruido(vR*15.+7.),ruido(vR*15.+13.))-.5:vec3(0.); N=normalize(N+b*.035*(1.-smoothstep(50.,100.,le))); c=barniz(mix(vec3(.050,.052,.057),vec3(.022,.024,.028),uMovil),N,V,mix(.33,.24,uMovil),mix(1.5,1.6,uMovil),s,ao); }
  else c=barniz(vec3(.78,.27,.030),N,V,.42,.9,s,ao)+vec3(.05,.015,.001); /* cinta */
  o=vec4(tono(c),1.);
#ifdef CALA
  /* una torre entre la cámara y el atleta se vuelve cristal al girar: se ve la máquina y, a través, el músculo */
  if(uCala.w>0.&&uForma>3.5){ vec3 q=vP-uCala.xyz, ax=normalize(uOjo-uCala.xyz); float fr=dot(q,ax); vec3 la=q-ax*fr; o*=1.-uCala.w*smoothstep(1.9,2.7,fr)*(1.-smoothstep(2.6,3.8,length(la*vec3(1.,.55,1.))))*mix(.88,.62,pow(1.-abs(dot(N,V)),2.)); if(o.a<.02) discard; }
#endif
}`
const FS_SUELO = `#version 300 es
${LUZ}in vec3 vP, vN, vR; in vec4 vL; flat in vec4 vS; out vec4 o;
/* Suelo de goma oscura: solo existe donde llega la luz */
void main(){ if(vN.y<.5) discard; vec3 V=normalize(uOjo-vP); vec2 q=vR.yz/vS.yz; float d=length(q), s=sombra(vL,1.), ao=hueco(); float gr=ruido2(vP.xz*38.)*.5+ruido2(vP.xz*11.)*.5; vec3 N=normalize(vec3((ruido2(vP.xz*46.)-.5)*.10,1.,(ruido2(vP.xz*46.+9.)-.5)*.10));
  vec2 mc=vP.xz*13., mi=floor(mc), mf=fract(mc)-.5-(vec2(r2(mi+3.),r2(mi+7.))-.5)*.5; float ma=fwidth(mc.x)+fwidth(mc.y), mr=.10+.16*r2(mi+11.), mota=step(.80,r2(mi))*(1.-smoothstep(mr-ma*.5,mr+ma*.5+.03,length(mf*vec2(1.,.7+.6*r2(mi+5.)))))*.32; vec3 c=barniz(vec3(.026,.026,.028)*(.82+.36*gr)+vec3(.05)*mota,N,V,.55,.55,s,ao); float al=1.-smoothstep(.22,1.,d); al*=al; o=vec4(tono(c),1.)*al; }`
// Estela: el camino de la carga. Hueso donde vuelve y fuego donde se hace fuerza; por detrás del cuerpo solo se intuye
const VS_ESTELA = `#version 300 es
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec3 aQ; uniform mat4 uV; uniform vec2 uTam; uniform float uAncho; out vec2 vQ;
void main(){ vec4 a=uV*vec4(aA,1.), b=uV*vec4(aB,1.); vec2 d=(b.xy/b.w-a.xy/a.w)*uTam; float l=length(d); d=l>1e-4?d/l:vec2(1.,0.); vQ=vec2(aQ.x,aQ.y); a.xy+=(vec2(-d.y,d.x)*aQ.y+d*aQ.z)*uAncho/uTam*2.*a.w; gl_Position=a; }`
const FS_ESTELA = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o; uniform float uK, uDir, uCola, uFuerza, uVer, uPunto;
void main(){ vec3 c=mix(vec3(.93,.91,.86),vec3(1.,.66,.24),uFuerza); if(uPunto>.5){ float r=length(vQ); float a=smoothstep(1.,.72,r)*uVer; o=vec4(mix(c,vec3(1.),smoothstep(.55,.2,r)*.75),1.)*a; return; }
  float e=1.-smoothstep(.45,1.,abs(vQ.y)), q=(uK-vQ.x)*uDir, h=q>0.?exp(-q*1.5)*uCola:0.; o=vec4(mix(vec3(.93,.91,.86),c,step(0.,q)),1.)*e*uVer*smoothstep(0.,.06,vQ.x)*smoothstep(1.,.94,vQ.x)*(.24+.76*h); }`
// Hueco: cuánta luz del plató llega a cada rincón, medida sobre la profundidad de la propia escena
const VS_FONDO = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,1.,1.); }`
const VS_PLENO = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`
/** Halo del músculo que arde: desenfoque en dos pasadas, que luego se suma a la imagen */
const FS_HALO = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPa, uTa; uniform float uK, uGra; out vec4 o; float az(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=gl_FragCoord.xy*uTa; vec3 s=texture(uT,u).rgb*.1964; for(int i=1;i<5;i++){ float w=i==1?.1748:i==2?.1210:i==3?.0652:.0408; s+=(texture(uT,u+uPa*float(i)).rgb+texture(uT,u-uPa*float(i)).rgb)*w; } o=vec4(s*uK+uGra*(az(gl_FragCoord.xy)-.5)/255.,0.); }`
/** Los dos halos, ya desenfocados en pequeño, sumados a la imagen de una vez */
const FS_SUMA = `#version 300 es
precision highp float; uniform sampler2D uT, uT2; uniform vec2 uTa; out vec4 o; float az(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=gl_FragCoord.xy*uTa; o=vec4(texture(uT,u).rgb*.55+texture(uT2,u).rgb*.75+(az(gl_FragCoord.xy)-.5)/255.,0.); }`
const FS_HUECO = `#version 300 es
precision highp float; uniform sampler2D uZ; uniform vec4 uPro; uniform float uRa, uDes; out vec4 o;
float z(ivec2 p){ return -uPro.w/(texelFetch(uZ,clamp(p,ivec2(0),textureSize(uZ,0)-1),0).r*2.-1.+uPro.z); }
vec3 lugar(ivec2 p){ float k=z(p); return vec3(((vec2(p)+.5)/vec2(textureSize(uZ,0))*2.-1.-vec2(0.,uDes))*-k/uPro.xy,k); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); if(texelFetch(uZ,c,0).r>=1.){ o=vec4(1.); return; } vec3 P=lugar(c), a=lugar(c+ivec2(1,0))-P, b=P-lugar(c-ivec2(1,0)), d=lugar(c+ivec2(0,1))-P, e=P-lugar(c-ivec2(0,1)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(d.z)<abs(e.z)?d:e));
  float px=uRa*uPro.y*.5*float(textureSize(uZ,0).y)/-P.z, g=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), s=0.;
  for(int i=0;i<13;i++){ float r=(float(i)+.5)/13., an=g+float(i)*2.39996; vec3 v=lugar(c+ivec2(vec2(cos(an),sin(an))*r*px))-P; float l=dot(v,v); s+=max(0.,dot(v,N)-.035)/(l+.05)*max(0.,1.-l/(uRa*uRa)); }
  o=vec4(vec3(clamp(1.-s*.24*uRa,0.,1.)),1.); }`
const FS_LIMPIA = `#version 300 es
precision highp float; uniform sampler2D uZ, uA; uniform vec4 uPro; out vec4 o;
float z(ivec2 p){ return -uPro.w/(texelFetch(uZ,clamp(p,ivec2(0),textureSize(uZ,0)-1),0).r*2.-1.+uPro.z); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), m=textureSize(uA,0)-1; float k=z(c), s=0., w=0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ ivec2 q=clamp(c+ivec2(i,j),ivec2(0),m); float p=exp(-abs(z(q)-k)*2.5); s+=texelFetch(uA,q,0).r*p; w+=p; } o=vec4(vec3(s/w),1.); }`
// El gimnasio: cada píxel busca en qué pared o en qué punto del suelo cae y lee ahí la vista esférica, así que al girar todo se mueve como debe
const FS_SALA = `#version 300 es
precision highp float; uniform sampler2D uT; uniform mat3 uEje; uniform vec3 uOjo, uDe; uniform vec4 uVe; out vec4 o;
/* lectura cúbica: la vista se amplía mucho y sin esto se verían cuadritos */
vec3 lee(vec2 u){ float L=uDe.y; vec2 z=vec2(textureSize(uT,0))*exp2(-L), p=u*z-.5, f=fract(p); p-=f; vec2 f2=f*f, f3=f2*f, w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3, a=(p-.5+w1/g0)/z, b=(p+1.5+w3/g1)/z; return (textureLod(uT,a,L).rgb*g0.x+textureLod(uT,vec2(b.x,a.y),L).rgb*g1.x)*g0.y+(textureLod(uT,vec2(a.x,b.y),L).rgb*g0.x+textureLod(uT,b,L).rgb*g1.x)*g1.y; }
void main(){ vec2 s=(gl_FragCoord.xy*uVe.xy)*2.-1.; vec3 d=uEje*vec3((s-vec2(0.,uDe.x))*uVe.zw,-1.); vec3 i=1./d, t1=(vec3(-75.,0.,-75.)-uOjo)*i, t2=(vec3(75.,40.,75.)-uOjo)*i, t=max(t1,t2); vec3 h=normalize(uOjo+d*min(t.x,min(t.y,t.z))-vec3(0.,9.,0.));
  vec3 c=lee(vec2(.5+atan(h.x,-h.z)/6.2831853,.5-asin(clamp(h.y,-1.,1.))/1.5707963)); c=c*c*uDe.z; /* estudio: la sala queda en penumbra, casi sin color, y un foco suave recorta al atleta por detrás */ float g=dot(c,vec3(.3,.55,.15)); g=g/(1.+2.6*g); c=mix(vec3(g)*vec3(.92,.97,1.06),c/(1.+2.6*c),.18)*.26; vec2 q=s*vec2(.62,.8)-vec2(0.,.06); c+=vec3(.0285,.0315,.0365)*exp(-dot(q,q)*3.2); float v=1.-.5*dot(s,s)*.5; o=vec4(sqrt(c+vec3(.0012,.0016,.0022))*v+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.); }`
const FS_NADA = `#version 300 es
precision highp float; void main(){}`

type M4 = Float32Array
const mult = (a: M4, b: M4): M4 => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i]! * b[j * 4]! + a[4 + i]! * b[j * 4 + 1]! + a[8 + i]! * b[j * 4 + 2]! + a[12 + i]! * b[j * 4 + 3]!; return r }
const mira = (ojo: V, z: V, arriba: V): M4 => { const x = uni([arriba[1] * z[2] - arriba[2] * z[1], arriba[2] * z[0] - arriba[0] * z[2], arriba[0] * z[1] - arriba[1] * z[0]]), y: V = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], p = (a: V) => -(a[0] * ojo[0] + a[1] * ojo[1] + a[2] * ojo[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, p(x), p(y), p(z), 1]) }
const LS = 2048
const LZ0 = uni([-0.7, 0.9, 0.55])
/** Caja con los cantos redondeados (esquina + normal) */
function cajaBiselada() {
  const o: number[] = [], K = 3
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const a = (e + 1) % 3, b = (e + 2) % 3
    // cada cara: tres franjas por lado (bisel, llano, bisel)
    const t: [number, number][] = []; for (let i = 0; i <= K; i++) t.push([-1, -1 + i / K]); for (let i = 0; i <= K; i++) t.push([1, i / K])
    const v = (i: number, j: number) => { const [pi, ni] = t[i]!, [pj, nj] = t[j]!, p = [0, 0, 0], n = [0, 0, 0]; p[e] = s; p[a] = pi; p[b] = pj; n[e] = s; n[a] = ni; n[b] = nj; const l = Math.hypot(n[0]!, n[1]!, n[2]!); return [...p, n[0]! / l, n[1]! / l, n[2]! / l] }
    for (let i = 0; i < t.length - 1; i++) for (let j = 0; j < t.length - 1; j++) { const A = v(i, j), B = v(i + 1, j), C = v(i + 1, j + 1), D = v(i, j + 1); o.push(...(s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).flat()) } }
  return o
}
/** Perfil [x, radio, nx, nr] girado alrededor de X */
function torno(perfil: [number, number, number, number][], K: number) { const o: number[] = []; for (let i = 0; i < K; i++) { const g = [i, i + 1].map((k) => [Math.cos((k / K) * 2 * Math.PI), Math.sin((k / K) * 2 * Math.PI)] as const); for (let j = 0; j < perfil.length - 1; j++) { const v = (p: [number, number, number, number], [c, s]: readonly [number, number]) => { const l = Math.hypot(p[2], p[3]) || 1; return [p[0], p[1] * c, p[1] * s, p[2] / l, (p[3] / l) * c, (p[3] / l) * s] }, A = v(perfil[j]!, g[0]!), B = v(perfil[j + 1]!, g[0]!), C = v(perfil[j + 1]!, g[1]!), D = v(perfil[j]!, g[1]!); o.push(...[A, C, B, A, D, C].flat()) } } return o }
const CIL: [number, number, number, number][] = [[-1, 0, -1, 0], [-1, 1, -1, 0], [-1, 1, -1, 1], [-1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 1], [1, 1, 1, 0], [1, 0, 1, 0]]
// Disco de pesas: buje, plato hundido y aro grueso
const medio: [number, number][] = [[0.62, 0], [0.62, 0.2], [1, 0.22], [1, 0.3], [0.45, 0.34], [0.45, 0.7], [0.95, 0.77], [1, 0.8], [1, 0.95], [0.85, 0.99], [0.6, 1], [0, 1]]
const DIS = (() => { const p = [...medio.map(([x, r]) => [-x, r] as [number, number]), ...medio.slice(0, -1).reverse()], o: [number, number, number, number][] = []; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i]!, p[i + 1]!], dx = b[0] - a[0], dr = b[1] - a[1], n: [number, number] = [-dr, dx]; o.push([a[0], a[1], ...n], [b[0], b[1], ...n]) } return o })()

/** Los triángulos de una pieza de taller, todos enrollados hacia donde miran sus normales: así la gráfica puede saltarse los de atrás */
function derecha(v: Float32Array) {
  const o = v.slice(); for (let i = 0; i + 21 <= o.length; i += 21) { const ax = o[i + 7]! - o[i]!, ay = o[i + 8]! - o[i + 1]!, az = o[i + 9]! - o[i + 2]!, bx = o[i + 14]! - o[i]!, by = o[i + 15]! - o[i + 1]!, bz = o[i + 16]! - o[i + 2]!, n = (k: number) => o[i + k]! + o[i + 7 + k]! + o[i + 14 + k]!
    if ((ay * bz - az * by) * n(3) + (az * bx - ax * bz) * n(4) + (ax * by - ay * bx) * n(5) < 0) { const q = o.slice(i + 7, i + 14); o.copyWithin(i + 7, i + 14, i + 21); o.set(q, i + 14) } }
  return o
}

export class Escultura {
  private g: WebGL2RenderingContext; private uV: M4 = new Float32Array(16); private vEst?: WebGLVertexArrayObject; private bEst?: WebGLBuffer; private pr: Record<string, { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }> = {}
  private vCuerpo; private formas; private inst; private tex; private fb; private piel: WebGLTexture[]; private ao: { w: number; h: number; z: WebGLTexture; a: WebGLTexture; b: WebGLTexture; fz: WebGLFramebuffer; fa: WebGLFramebuffer; fb: WebGLFramebuffer; c: WebGLTexture; fc: WebGLFramebuffer; w2: number; h2: number; p: WebGLTexture; q: WebGLTexture; fp: WebGLFramebuffer; fq: WebGLFramebuffer; n: WebGLTexture; fn: WebGLFramebuffer } | null = null; private vacio; private carne: Piel; private pos: Int16Array; private dato: Int8Array; private bPos: WebGLBuffer; private bDato: WebGLBuffer; private tHu: WebGLTexture; private mallas = new Map<string, readonly [WebGLVertexArrayObject, number, WebGLTexture | null]>()
  private faltan: (() => void)[] = []
  /** `poco`: las imágenes de la piel se suben de una en una en `lista()`, dejando respirar a la pantalla */
  constructor(public lienzo: HTMLCanvasElement, private c: Cuerpo, poco = false) {
    const g = lienzo.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!g) throw new Error('Sin WebGL')
    this.g = g; this.carne = new Piel(c.carne, c); this.carne.holgura = 0.004 /* cuatro décimas de milímetro: no se ve */; this.pos = c.pos.slice(); this.dato = c.dato.slice()
    const hace = (n: string, v: string, f: string) => { const p = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const q = g.createShader(k)!; g.shaderSource(q, s); g.compileShader(q); g.attachShader(p, q) } g.linkProgram(p); /* sin preguntar aún si ha ido bien: preguntar obliga a esperar a cada uno, y se compilan todos a la vez */ const m = new Map<string, WebGLUniformLocation | null>(); this.pr[n] = { p, u: (k) => { if (!m.has(k)) m.set(k, g.getUniformLocation(p, k)); return m.get(k)! } } }
    hace('cuerpo', VS_CUERPO, FS_CUERPO(false)); hace('arde', VS_CUERPO, FS_CUERPO(true)); hace('pieza', VS_PIEZA, FS_PIEZA(false)); hace('suelo', VS_PIEZA, FS_SUELO); hace('malla', VS_MALLA, FS_PIEZA(false)); hace('cristal', VS_MALLA, FS_PIEZA(true)); hace('sm', VS_MALLA, FS_NADA); hace('sc', VS_CUERPO, FS_NADA); hace('sp', VS_PIEZA, FS_NADA); hace('hueco', VS_PLENO, FS_HUECO); hace('limpia', VS_PLENO, FS_LIMPIA); hace('estela', VS_ESTELA, FS_ESTELA); hace('halo', VS_PLENO, FS_HALO); hace('suma', VS_PLENO, FS_SUMA); hace('sala', VS_FONDO, FS_SALA)
    const bu = (d: AllowSharedBufferSource, k: number = g.ARRAY_BUFFER, uso: number = g.STATIC_DRAW) => { const b = g.createBuffer()!; g.bindBuffer(k, b); g.bufferData(k, d, uso); return b }
    this.vCuerpo = g.createVertexArray()!; g.bindVertexArray(this.vCuerpo); const at = (i: number, n: number, t: number, nz: boolean, st = 0, o = 0) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, nz, st, o) }
    this.bPos = bu(c.pos, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); at(0, 4, g.SHORT, true); this.bDato = bu(c.dato, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); at(1, 4, g.BYTE, false); bu(c.peso); at(2, 4, g.UNSIGNED_BYTE, false, 8, 0); at(3, 4, g.UNSIGNED_BYTE, true, 8, 4); bu(c.trato); at(4, 4, g.UNSIGNED_BYTE, true); bu(c.uv); at(5, 2, g.UNSIGNED_SHORT, true); if (c.mueca) { bu(c.mueca); for (let i = 0; i < 5; i++) at(8 + i, 3, g.BYTE, true, 16, i * 3) } bu(c.tri, g.ELEMENT_ARRAY_BUFFER)
    this.tHu = g.createTexture()!; g.activeTexture(g.TEXTURE15); g.bindTexture(g.TEXTURE_2D, this.tHu); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, 3, c.rig.piel.length); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
    this.inst = g.createBuffer()!; this.vacio = g.createVertexArray()!
    const vao = (v: number[]) => { const a = g.createVertexArray()!; g.bindVertexArray(a); bu(new Float32Array(v)); at(0, 3, g.FLOAT, false, 24, 0); at(1, 3, g.FLOAT, false, 24, 12); g.bindBuffer(g.ARRAY_BUFFER, this.inst); for (const [i, n, o] of [[2, 3, 0], [3, 4, 12], [4, 3, 28], [5, 1, 40]] as const) { at(i, n, g.FLOAT, false, 44, o); g.vertexAttribDivisor(i, 1) } return [a, v.length / 6] as const }
    this.formas = [vao(cajaBiselada()), vao(torno(CIL, 40)), vao(torno(DIS, 64)), vao(torno(CIL, 120))]
    g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE)
    this.tex = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, this.tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, LS, LS); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]] as const) g.texParameteri(g.TEXTURE_2D, k, v)
    const an = g.getExtension('EXT_texture_filter_anisotropic'); g.pixelStorei(g.UNPACK_ALIGNMENT, 1)
    this.piel = (c.piel ?? []).map(() => g.createTexture()!); const sube = (b: ImageBitmap, i: number) => { const t = this.piel[i]!; g.activeTexture(g.TEXTURE8 + i); g.bindTexture(g.TEXTURE_2D, t); if (i > 4 || i === 3) g.texImage2D(g.TEXTURE_2D, 0, i === 3 ? g.RGBA8 : g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, b); else g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, b); if (i === 4) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); return } g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4) }; this.faltan = (c.piel ?? []).map((b, i) => () => sube(b, i)); if (!poco) this.faltan.splice(0).forEach((f) => f()); g.activeTexture(g.TEXTURE0)
    this.fb = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.tex, 0); g.drawBuffers([g.NONE]); g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0)
  }
  /** Lienzos del hueco, a media definición; se rehacen si cambia el tamaño */
  private huecos(w: number, h: number) {
    const g = this.g, v = this.ao; if (v && v.w === w && v.h === h) return v
    if (v) { for (const t of [v.z, v.a, v.b, v.c, v.p, v.q, v.n]) g.deleteTexture(t); for (const f of [v.fz, v.fa, v.fb, v.fc, v.fp, v.fq, v.fn]) g.deleteFramebuffer(f) }
    const te = (f: number, m: number, w_ = w, h_ = h) => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, f, w_, h_); for (const [k, q] of [[g.TEXTURE_MIN_FILTER, m], [g.TEXTURE_MAG_FILTER, m], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, q); return t }
    const fr = (t: WebGLTexture, k: number) => { const f = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, k, g.TEXTURE_2D, t, 0); if (k === g.DEPTH_ATTACHMENT) g.drawBuffers([g.NONE]); return f }
    g.activeTexture(g.TEXTURE5); const z = te(g.DEPTH_COMPONENT24, g.NEAREST), a = te(g.RGBA8, g.NEAREST), b = te(g.RGBA8, g.LINEAR), kk = 260 / Math.max(w, h, 260), w2 = Math.max(8, Math.round(w * kk)), h2 = Math.max(8, Math.round(h * kk)), c = te(g.RGBA8, g.LINEAR), p = te(g.RGBA8, g.LINEAR, w2, h2), q = te(g.RGBA8, g.LINEAR, w2, h2), n = te(g.RGBA8, g.LINEAR, w2, h2), fc = fr(c, g.COLOR_ATTACHMENT0); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, z, 0)
    return this.ao = { w, h, z, a, b, fz: fr(z, g.DEPTH_ATTACHMENT), fa: fr(a, g.COLOR_ATTACHMENT0), fb: fr(b, g.COLOR_ATTACHMENT0), c, fc, w2, h2, p, q, fp: fr(p, g.COLOR_ATTACHMENT0), fq: fr(q, g.COLOR_ATTACHMENT0), n, fn: fr(n, g.COLOR_ATTACHMENT0) }
  }
  private vaoDe(q: Malla) { let v = this.mallas.get(q.clave); if (!v) { const g = this.g, a = g.createVertexArray()!; g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, derecha(q.v), g.STATIC_DRAW); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [6, 1, 24]] as const) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 28, o) } this.mallas.set(q.clave, v = [a, q.v.length / 7, q.rotulo ? this.letras(q.rotulo) : null]) } return v }
  private letras(q: Rotulo) { const g = this.g, l = document.createElement('canvas'); l.width = q.ancho; l.height = q.alto; const x = l.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, l.width, l.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; q.pinta(x); const t = g.createTexture()!; g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, l); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.activeTexture(g.TEXTURE0); return t }
  /** Espera a que la gráfica acabe de compilar, sin parar la pantalla mientras tanto */
  async lista() {
    const g = this.g, x = g.getExtension('KHR_parallel_shader_compile'), ps = Object.entries(this.pr)
    if (x) for (let i = 0; i < 400 && !g.isContextLost() && !ps.every(([, q]) => g.getProgramParameter(q.p, x.COMPLETION_STATUS_KHR)); i++) await new Promise((f) => setTimeout(f, 25))
    for (const f of this.faltan.splice(0)) { await new Promise((s) => setTimeout(s, 12)); if (g.isContextLost()) return; f() } g.activeTexture(g.TEXTURE0)
    for (const [n, q] of ps) if (!g.isContextLost() && !g.getProgramParameter(q.p, g.LINK_STATUS)) throw new Error(n + ': ' + g.getProgramInfoLog(q.p) + (g.getAttachedShaders(q.p) ?? []).map((s) => g.getShaderInfoLog(s)).join(' '))
  }
  pintar(r: Resuelto, piezas: Pieza[], oro: Float32Array, pulso: number, e: Encuadre, hincha?: Float32Array) {
    const g = this.g, W = this.lienzo.width, H = this.lienzo.height, n4 = this.c.rig.cuerpo * 4
    if (this.carne.mueve(r, this.pos, this.dato, this.c.dato)) { g.bindBuffer(g.ARRAY_BUFFER, this.bPos); g.bufferSubData(g.ARRAY_BUFFER, 0, this.pos, 0, n4); g.bindBuffer(g.ARRAY_BUFFER, this.bDato); g.bufferSubData(g.ARRAY_BUFFER, 0, this.dato, 0, n4) }
    g.activeTexture(g.TEXTURE15); g.bindTexture(g.TEXTURE_2D, this.tHu); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 3, this.c.rig.piel.length, g.RGBA, g.FLOAT, this.carne.huesos); g.activeTexture(g.TEXTURE0)
    const mus = new Float32Array(46 * 4), dos = oro.length > 46; for (let i = 0; i < 46; i++) mus.set([oro[i]!, dos ? oro[46 + i]! : oro[i]!, hincha?.[i] ?? 0, hincha?.[46 + i] ?? 0], i * 4)
    const cg = Math.cos(e.giro), sg = Math.sin(e.giro), ca = Math.cos(e.alza), sa = Math.sin(e.alza), z: V = [ca * sg, sa, ca * cg], [ma, mb] = e.marco ?? [0, 0], libre = 1 - ma - mb, f = 1 / (e.lente ?? LENTE), asp = W / H / libre, fy = f * libre, yc = mb - ma, dist = (e.radio * f) / Math.min(1, asp), ojo = mas(e.centro, por(z, dist)), n = Math.max(0.5, dist - 40), l = dist + 60, P = new Float32Array([f / asp, 0, 0, 0, 0, fy, 0, 0, 0, -yc, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]), uV = mult(P, mira(ojo, z, [0, 1, 0])); this.uV = uV
    const gc = Math.cos(e.giro), gs = Math.sin(e.giro), LZ: V = [gc * LZ0[0] + gs * LZ0[2], LZ0[1], -gs * LZ0[0] + gc * LZ0[2]]
    const q = 17, uL = mult(new Float32Array([1 / q, 0, 0, 0, 0, 1 / q, 0, 0, 0, 0, -1 / 40, 0, 0, 0, 0, 1]), mira(e.centro, LZ, [0, 1, 0]))
    const [a, b, px, pz] = e.peana, grupos = (['caja', 'cil', 'disco'] as const).map((f) => piezas.filter((p) => p.f === f)), hechas = piezas.filter((p) => p.f === 'malla'), todas: Pieza[] = [...grupos.flat(), { f: 'cil', c: [px, -0.24, pz] as V, q: hacia([1, 0, 0], [0, 1, 0]), s: [0.24, Math.max(a, b) * 1.75, Math.max(a, b) * 1.75] as V, m: 0 }], dat = new Float32Array(todas.length * 11); todas.forEach((p, i) => dat.set([...p.c, ...p.q, ...p.s, p.m], i * 11)); g.bindBuffer(g.ARRAY_BUFFER, this.inst); g.bufferData(g.ARRAY_BUFFER, dat, g.DYNAMIC_DRAW)
    const tr = r.p['esp1'] ?? e.centro, usa = (k: string, m: M4) => { const p = this.pr[k]!; g.useProgram(p.p); g.uniformMatrix4fv(p.u('uV'), false, m); g.uniformMatrix4fv(p.u('uL'), false, uL); g.uniform3fv(p.u('uOjo'), ojo); g.uniform3fv(p.u('uLz'), LZ); g.uniform1i(p.u('uS'), 0); g.uniform1i(p.u('uAo'), 5); g.uniform2f(p.u('uPx'), 1 / W, 1 / H); g.uniform1i(p.u('uRo'), 4); g.uniform4f(p.u('uCala'), tr[0], tr[1], tr[2], e.cala ?? 0); g.uniform2f(p.u('uGi'), gc, gs); return p }
    const cuerpo = (k: string, m: M4) => { const p = usa(k, m); g.uniform1i(p.u('uHu'), 15); g.uniform1f(p.u('uE'), this.c.escala); const ge = this.c.gesto, x = e.gesto; g.uniform1f(p.u('uGe'), ge?.escala ?? 0); g.uniform4f(p.u('uGes'), x?.aprieta ?? 0, x?.cierra ?? 0, x?.sonrie ?? 0, ((x?.aire ?? 1) - 1) / 2); g.uniform3fv(p.u('uGlo'), ge?.ojo ?? [0, 0, 0]); g.uniform4fv(p.u('uMus'), mus); this.piel.forEach((_, i) => g.uniform1i(p.u(['uPu', 'uPv', 'uPf', 'uPt', 'uPm', 'uPz'][i]!), 8 + i)); g.uniform1f(p.u('uPulso'), pulso); if (k !== 'sc') { const q = e.mal; g.uniform1f(p.u('uMalo'), q?.w ?? 0); if (q) g.uniform4f(p.u('uMal'), q.p[0], q.p[1], q.p[2], q.r) } g.bindVertexArray(this.vCuerpo); /* la espalda del cuerpo no se ve: ni se pinta */ if (m === uV) g.enable(g.CULL_FACE); g.drawElements(g.TRIANGLES, this.c.tri.length, this.c.ancho === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, 0); g.disable(g.CULL_FACE) }
    const tanda = (fo: number, de: number, k: number) => { if (!k) return; const [v, vs] = this.formas[fo]!; g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, this.inst); for (const [i, n, o] of [[2, 3, 0], [3, 4, 12], [4, 3, 28], [5, 1, 40]] as const) g.vertexAttribPointer(i, n, g.FLOAT, false, 44, o + de * 44); g.drawArraysInstanced(g.TRIANGLES, 0, vs, k) }
    const cristal = (e.cala ?? 0) > 0, cosas = (k: string, m: M4) => { if (m === uV) g.enable(g.CULL_FACE); const p = usa(k, m); let de = 0; grupos.forEach((q, f) => { g.uniform1f(p.u('uForma'), f); tanda(f, de, q.length); de += q.length })
      if (!hechas.length) { g.disable(g.CULL_FACE); return } const w = usa(k === 'pieza' ? cristal ? 'cristal' : 'malla' : 'sm', m); g.uniform1f(w.u('uForma'), 4); for (const q of hechas) { const [v, n, t] = this.vaoDe(q.g!), ro = q.g!.rotulo; if (t && k === 'pieza') { g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.activeTexture(g.TEXTURE0); g.uniform1i(w.u('uRo'), 4); const z = ro!.zona; g.uniform4f(w.u('uZona'), z[0], z[1], z[2], ro!.cara === 'x' ? -z[3] : z[3] + 50) } g.uniform1f(w.u('uMovil'), q.movil ? 1 : 0); g.uniform2f(w.u('uCo'), q.flexa ?? 0, q.flexa === undefined ? 0 : e.comba ?? 0); g.uniform3fv(w.u('uC'), q.c); g.uniform4fv(w.u('uQ'), q.q); g.bindVertexArray(v); g.drawArrays(g.TRIANGLES, 0, n) } g.disable(g.CULL_FACE) }
    g.enable(g.BLEND)
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, null); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, LS, LS); g.clear(g.DEPTH_BUFFER_BIT); g.disable(g.CULL_FACE); cuerpo('sc', uL); cosas('sp', uL)
    // Hueco: profundidad a media definición, oclusión y limpieza
    const h = this.huecos(Math.max(1, W >> 1), Math.max(1, H >> 1)); g.bindFramebuffer(g.FRAMEBUFFER, h.fz); g.viewport(0, 0, h.w, h.h); g.clear(g.DEPTH_BUFFER_BIT); cuerpo('sc', uV); cosas('sp', uV); usa('sp', uV); g.uniform1f(this.pr.sp!.u('uForma'), 3); tanda(3, todas.length - 1, 1)
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.bindVertexArray(this.vacio); for (const [k, f] of [['hueco', h.fa], ['limpia', h.fb]] as const) { const p = this.pr[k]!; g.bindFramebuffer(g.FRAMEBUFFER, f); g.useProgram(p.p); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, h.z); g.uniform1i(p.u('uZ'), 5); g.uniform4f(p.u('uPro'), P[0]!, P[5]!, P[10]!, P[14]!); g.uniform1f(p.u('uRa'), 1.5); g.uniform1f(p.u('uDes'), yc); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D, k === 'limpia' ? h.a : null); if (k === 'limpia') g.uniform1i(p.u('uA'), 6); g.drawArrays(g.TRIANGLES, 0, 3) }
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, h.b); g.activeTexture(g.TEXTURE0)
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, this.tex); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
    const fondo = () => { if (!e.sala || !this.tSala) return; const p = this.pr.sala!, m = mira(ojo, z, [0, 1, 0]); g.useProgram(p.p); g.depthFunc(g.LEQUAL); g.depthMask(false); g.disable(g.BLEND); g.bindVertexArray(this.vacio); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.tSala); g.uniform1i(p.u('uT'), 4); g.uniformMatrix3fv(p.u('uEje'), false, [m[0]!, m[4]!, m[8]!, m[1]!, m[5]!, m[9]!, m[2]!, m[6]!, m[10]!]); g.uniform3fv(p.u('uOjo'), ojo); g.uniform4f(p.u('uVe'), 1 / W, 1 / H, asp / f, 1 / fy); g.uniform3f(p.u('uDe'), yc, e.bruma ?? 0, 0.8 * e.sala); g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0); g.depthFunc(g.LESS); g.depthMask(true); g.enable(g.BLEND) }
    const suelo = () => { g.enable(g.CULL_FACE); g.uniform1f(usa('suelo', uV).u('uForma'), 3); tanda(3, todas.length - 1, 1); g.disable(g.CULL_FACE) }
    // primero lo que tapa: así ni la sala ni el suelo se calculan donde no se van a ver. Con una torre de cristal hace falta tener antes lo de detrás
    if (cristal) { fondo(); suelo(); cuerpo('cuerpo', uV); cosas('pieza', uV) } else { cuerpo('cuerpo', uV); cosas('pieza', uV); fondo(); suelo() }
    // Halo: solo lo que arde, tapado por lo que tenga delante, desenfocado a dos tamaños y sumado
    if ((e.mal?.w ?? 0) < 0.02 && !oro.some((v) => v > 0.3)) return
    g.bindFramebuffer(g.FRAMEBUFFER, h.fc); g.viewport(0, 0, h.w, h.h); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, null); g.clear(g.COLOR_BUFFER_BIT); g.depthMask(false); g.depthFunc(g.LEQUAL); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-1.5, -3); g.disable(g.BLEND); cuerpo('arde', uV); g.disable(g.POLYGON_OFFSET_FILL); g.depthFunc(g.LESS); g.disable(g.DEPTH_TEST)
    const ha = this.pr.halo!; g.useProgram(ha.p); g.bindVertexArray(this.vacio); g.uniform1i(ha.u('uT'), 7); g.activeTexture(g.TEXTURE7)
    const pasa = (de: WebGLTexture, a_: WebGLFramebuffer, dx: number, dy: number) => { g.bindFramebuffer(g.FRAMEBUFFER, a_); g.viewport(0, 0, h.w2, h.h2); g.bindTexture(g.TEXTURE_2D, de); g.uniform2f(ha.u('uTa'), 1 / h.w2, 1 / h.h2); g.uniform2f(ha.u('uPa'), dx / h.w2, dy / h.h2); g.uniform1f(ha.u('uK'), 1); g.uniform1f(ha.u('uGra'), 0); g.drawArrays(g.TRIANGLES, 0, 3) }
    pasa(h.c, h.fq, 1, 0); pasa(h.q, h.fn, 0, 1); pasa(h.n, h.fq, 3, 0); pasa(h.q, h.fp, 0, 3); pasa(h.p, h.fq, 5, 0); pasa(h.q, h.fp, 0, 5)
    const su = this.pr.suma!; g.useProgram(su.p); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.uniform2f(su.u('uTa'), 1 / W, 1 / H); g.bindTexture(g.TEXTURE_2D, h.n); g.uniform1i(su.u('uT'), 7); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D, h.p); g.uniform1i(su.u('uT2'), 6); g.drawArrays(g.TRIANGLES, 0, 3); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE7)
    g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.DEPTH_TEST); g.depthMask(true)
  }
  /** `k` es el punto de la repetición, `dir` hacia dónde va, `cola` cuánto brilla lo recién andado y `fuerza` si ahí se empuja */
  estela(todos: { x: V[]; ver: number }[], q: { k: number; dir: number; cola: number; fuerza: number }, grosor: number) {
    for (const uno of todos) { if (uno.ver < 0.02) continue
    const caminos = [uno.x], g = this.g, W = this.lienzo.width, H = this.lienzo.height, p = this.pr.estela!, dat: number[] = [], pon = (a: V, b: V, x: number, y: number, z: number) => dat.push(...a, ...b, x, y, z); let n = 0
    for (const c of caminos) { const u = c.length - 1; for (let i = 0; i < u; i++) { const a = c[i]!, b = c[i + 1]!, t0 = i / u, t1 = t0 + 1 / u, b2 = mas(b, menos(b, a)); for (const [r, s, t, y] of [[a, b, t0, -1], [a, b, t0, 1], [b, b2, t1, 1], [a, b, t0, -1], [b, b2, t1, 1], [b, b2, t1, -1]] as const) pon(r, s, t, y, 0); n += 6 } }
    let m = 0; for (const c of caminos) { const x = q.k * (c.length - 1), i = Math.min(c.length - 2, Math.floor(x)), a = mas(por(c[i]!, 1 - x + i), por(c[i + 1]!, x - i)); for (const [y, z] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) pon(a, a, z, y, z); m += 6 }
    this.vEst ??= g.createVertexArray()!; this.bEst ??= g.createBuffer()!; g.bindVertexArray(this.vEst); g.bindBuffer(g.ARRAY_BUFFER, this.bEst); g.bufferData(g.ARRAY_BUFFER, new Float32Array(dat), g.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 36, i * 12) }
    g.useProgram(p.p); g.uniformMatrix4fv(p.u('uV'), false, this.uV); g.uniform2f(p.u('uTam'), W, H); g.uniform1f(p.u('uK'), q.k); g.uniform1f(p.u('uDir'), q.dir); g.uniform1f(p.u('uCola'), q.cola); g.uniform1f(p.u('uFuerza'), q.fuerza); g.depthMask(false); g.disable(g.CULL_FACE)
    // detrás del cuerpo, un hilo; por delante, entera
    for (const [f, ve] of [[g.GREATER, 0.3], [g.LEQUAL, 1]] as const) { g.depthFunc(f); g.uniform1f(p.u('uVer'), uno.ver * ve); g.uniform1f(p.u('uPunto'), 0); g.uniform1f(p.u('uAncho'), grosor); g.drawArrays(g.TRIANGLES, 0, n); g.uniform1f(p.u('uPunto'), 1); g.uniform1f(p.u('uAncho'), grosor * 2.6); g.drawArrays(g.TRIANGLES, n, m) }
    g.depthFunc(g.LESS); g.depthMask(true) }
  }
  private tSala?: WebGLTexture
  ponSala(b: ImageBitmap) { if (this.tSala) return; const g = this.g, t = this.tSala = g.createTexture()!; g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, v); g.activeTexture(g.TEXTURE0) }
  soltar() { this.g.getExtension('WEBGL_lose_context')?.loseContext() }
}
