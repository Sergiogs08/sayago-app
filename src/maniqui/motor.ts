import type { Reposo, Resuelto } from './esqueleto.ts'
import { gira, hacia, largo, mas, menos, por, uni, type Q, type V } from './mates.ts'

/** 0 tapizado azul noche, 1 oro, 2 acero, 3 mármol, 4 pintura del bastidor, 5 goma, 6 hierro, 7 hierro con letras en relieve, 8 acero moleteado */
export type Mat = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
/** Pieza modelada: posición, normal y material de cada vértice */
export interface Malla { clave: string; v: Float32Array; lo: V; hi: V; rotulo?: Rotulo }
/** Letras en relieve: se pintan en un lienzo y se proyectan de lado (`x`, los discos) o de frente (`z`, las placas) sobre la zona [x0, y0, x1, y1] */
export interface Rotulo { cara: 'x' | 'z'; zona: [number, number, number, number]; ancho: number; alto: number; pinta: (x: CanvasRenderingContext2D) => void }
export interface Pieza { f: 'caja' | 'cil' | 'disco' | 'malla'; g?: Malla; /** cuánto la levanta el cable con la carga arriba */ sube?: number; c: V; q: Q; /** medios lados; cilindro y disco van a lo largo de X */ s: V; m: Mat }
export interface Cuerpo extends Reposo { v: number; t: number; escala: number; ancho: 2 | 4; pos: Int16Array; peso: Uint8Array; /** sombra propia, tela (128 es el dobladillo), pelo y porción de músculo */ trato: Uint8Array; /** normal y veta */ dato: Int8Array; tri: Uint16Array | Uint32Array }
export interface Encuadre { giro: number; alza: number; centro: V; radio: number; /** medio ancho y medio fondo de la peana, y su centro */ peana: [number, number, number, number] }

let cuerpo: Promise<Cuerpo> | null = null
const trae = async (r: string) => { const x = await fetch(r); if (!x.ok) throw new Error('Sin modelo'); return x }
// Va comprimida; si el servidor ya la abrió, o el móvil es antiguo y no sabe abrirla, se usa tal cual
const malla = async () => { if (typeof DecompressionStream === 'undefined') return (await trae('/maniqui/cuerpo.bin')).arrayBuffer(); const b = await (await trae('/maniqui/cuerpo.sgz')).arrayBuffer(), u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b }
export const cargarCuerpo = () => cuerpo ??= malla().then(leerCuerpo).catch((e) => { cuerpo = null; throw e })
export function leerCuerpo(b: ArrayBuffer): Cuerpo {
  const n = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Cuerpo; let o = 4 + n
  const pos = new Int16Array(b, o, c.v * 4); o += c.v * 8; const peso = new Uint8Array(b, o, c.v * 8); o += c.v * 8; const trato = new Uint8Array(b, o, c.v * 4); o += c.v * 4; const dato = new Int8Array(b, o, c.v * 4); o += c.v * 4
  return { ...c, pos, peso, trato, dato, tri: c.ancho === 4 ? new Uint32Array(b, o, c.t * 3) : new Uint16Array(b, o, c.t * 3) }
}
// ——— piezas ———
export const tubo = (a: V, b: V, r: number, m: Mat): Pieza => { const d = menos(b, a), l = largo(d); return { f: 'cil', c: mas(a, por(d, 0.5)), q: hacia([1, 0, 0], uni(d)), s: [l / 2, r, r], m } }
export const disco = (a: V, b: V, r: number, m: Mat = 0): Pieza => ({ ...tubo(a, b, r, m), f: 'disco' })
export const caja = (c: V, s: V, m: Mat, q: Q = [0, 0, 0, 1]): Pieza => ({ f: 'caja', c, q, s, m })

export const piezaMalla = (g: Malla, c: V = [0, 0, 0], q: Q = [0, 0, 0, 1], sube?: number): Pieza => ({ f: 'malla', g, c, q, s: [1, 1, 1], m: 4, sube })

const COMUN = `
vec3 gira(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`
const VS_CUERPO = `#version 300 es
precision highp float; layout(location=0) in vec4 p; layout(location=1) in vec4 n; layout(location=2) in vec4 h; layout(location=3) in vec4 w; layout(location=4) in vec4 t;
uniform mat4 uV, uL; uniform vec4 uD[HH]; uniform float uE, uOro[46], uPulso, uEsp; out vec3 vP, vN, vR; out vec4 vL, vA; out float vG; ${COMUN}
void main(){ vec3 r=p.xyz*uE, m=normalize(n.xyz); float o=mix(uOro[int(t.w*255.+.5)],uOro[int(p.w*32767.+.5)],n.w/127.); vec3 q0=r+m*o*uPulso*.06;
  vec4 a=vec4(0.),b=vec4(0.); vec4 e=uD[int(h.x)*2]; for(int i=0;i<4;i++){ int k=int(h[i])*2; float s=w[i]*(dot(uD[k],e)<0.?-1.:1.); a+=uD[k]*s; b+=uD[k+1]*s; }
  float l=length(a); a/=l; b/=l; vec3 d=2.*(a.w*b.xyz-b.w*a.xyz+cross(a.xyz,b.xyz)); vP=gira(a,q0)+d; vN=gira(a,m); vA=vec4(t.xyz,0.); vG=o;
  vL=uL*vec4(vP+vN*.06,1.); if(uEsp>.5) vP.y=-vP.y; vR=r; gl_Position=uV*vec4(vP,1.); }`
// Las piezas son sólidos biselados: cada vértice es una esquina más una normal, y el bisel mide lo mismo en todas
const VS_PIEZA = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 iC; layout(location=3) in vec4 iQ; layout(location=4) in vec3 iS; layout(location=5) in float iM;
uniform mat4 uV, uL; uniform float uEsp, uForma; out vec3 vP, vN, vR; out vec4 vL; flat out vec4 vS; ${COMUN}
void main(){ float t=min(iS.x,min(iS.y,iS.z)); vec3 N=n;
  if(uForma<.5){ float b=min(iM<.5?.26:.075,t*(iM<.5?.8:.42)); vR=p*(iS-b)+n*b; }
  else if(uForma<1.5){ float b=min(.055,t*.4); vR=vec3(p.x*(iS.x-b)+n.x*b,p.yz*(iS.y-b)+n.yz*b); }
  else if(uForma<2.5){ vR=vec3(p.x*iS.x,p.yz*iS.y); N=normalize(vec3(n.x*iS.y,n.yz*iS.x)); }
  else { float b=.12; vR=vec3(p.x*(iS.x-b)+n.x*b,p.yz*(iS.yz-b)+n.yz*b); N=normalize(vec3(n.x,n.yz/iS.yz*iS.y)); }
  vP=iC+gira(iQ,vR); vN=gira(iQ,N); vL=uL*vec4(vP+vN*.06,1.); if(uEsp>.5){ vP.y=-vP.y; vN.y=-vN.y; } vS=vec4(iS,iM); gl_Position=uV*vec4(vP,1.); }`
// Piezas de taller: ya traen su forma y sus materiales
const VS_MALLA = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=6) in float t;
uniform mat4 uV, uL; uniform float uEsp; uniform vec3 uC; uniform vec4 uQ; out vec3 vP, vN, vR; out vec4 vL; flat out vec4 vS; ${COMUN}
void main(){ vR=p; vP=uC+gira(uQ,p); vN=gira(uQ,n); vL=uL*vec4(vP+vN*.06,1.); if(uEsp>.5){ vP.y=-vP.y; vN.y=-vN.y; } vS=vec4(1.,1.,1.,t); gl_Position=uV*vec4(vP,1.); }`
const LUZ = `
precision highp float; precision highp sampler2DShadow; uniform sampler2DShadow uS; uniform vec3 uOjo, uLz; uniform float uOsc, uEsp; uniform vec2 uGi;
const float PI=3.14159;
float r3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ruido(p); p=p*2.03+vec3(17.1,9.2,5.7); a*=.5; } return s/.94; }
// Vetas de piedra: crestas finas de un ruido deformado, más marcadas a ratos
float veta(vec3 p, float fina){ vec3 q=p+1.6*vec3(fbm(p*.7),fbm(p*.7+4.1),fbm(p*.7+8.3)); float c=abs(fbm(q)-.5)*2.; return exp(-c*fina)*smoothstep(.42,.68,fbm(p*.55+21.)); }
float sombra(vec4 l, float nl){ if(uEsp>.5) return 1.; vec3 q=l.xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; q.z-=.0011+.0012*(1.-nl); float g=r3(vec3(gl_FragCoord.xy,1.))*6.283, s=0.; for(int i=0;i<12;i++){ float a=g+float(i)*2.39996, r=sqrt((float(i)+.5)/12.)*.0034; s+=texture(uS,vec3(q.xy+vec2(cos(a),sin(a))*r,q.z)); } return s/12.; }
// Estudio: cielo suave, gran ventana cálida arriba a la izquierda, tira fría detrás y relleno frontal
float foco(vec3 d, vec3 c, float a, float b){ return smoothstep(a,b,dot(d,normalize(c))); }
// El estudio está quieto y la peana gira: las luces acompañan a la cámara
vec3 est(vec3 d){ return vec3(uGi.x*d.x-uGi.y*d.z,d.y,uGi.y*d.x+uGi.x*d.z); }
vec3 estudio(vec3 d, float ru){ d=est(d); float e=ru*.35; vec3 c=mix(vec3(.10,.085,.075),vec3(.50,.50,.52),smoothstep(-.4,1.,d.y)); float az=atan(d.x,d.z); c*=.55+.9*smoothstep(-.35,.75,sin(az*2.+.9)+d.y*.5+.25*sin(az*5.)); c+=vec3(1.,.93,.82)*1.3*foco(d,vec3(-.35,.35,-1.),.80-e,.93); c+=vec3(1.,.95,.86)*2.6*foco(d,vec3(-.6,.62,.5),.70-e,.86+e*.3); c+=vec3(.72,.82,1.)*1.7*foco(d,vec3(.95,.25,-.35),.80-e,.94); c+=vec3(1.,.93,.8)*.8*foco(d,vec3(.3,.15,1.),.88-e,.97); return c; }
vec3 tono(vec3 c){ c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
float ggx(vec3 N, vec3 V, vec3 L, float r){ vec3 H=normalize(V+L); float a=r*r, a2=a*a, nh=max(0.,dot(N,H)), nv=max(.05,dot(N,V)), nl=max(0.,dot(N,L)), k=(r+1.)*(r+1.)/8., d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d)*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)); }
vec3 oro(vec3 N, vec3 V, float nl, float s, float a){ vec3 R=reflect(-V,N); float f=pow(1.-max(0.,dot(N,V)),5.); vec3 f0=vec3(1.,.66,.27); return mix(f0,vec3(1.,.95,.84),f*.7)*estudio(R,.35)*(.45+.55*s)*a+f0*(nl*s*.30+.05)*a+f0*ggx(N,V,uLz,.34)*s*1.1; }
const vec3 LF0=normalize(vec3(.92,.22,-.3));
#define LF vec3(uGi.x*LF0.x+uGi.y*LF0.z,LF0.y,-uGi.y*LF0.x+uGi.x*LF0.z)
`
const FS_CUERPO = `#version 300 es
${LUZ} in vec3 vP, vN, vR; in vec4 vL, vA; in float vG; out vec4 o; uniform float uPulso;
// cejas, ojos y labios se dibujan sobre la piel por fórmula: nítidos a cualquier distancia. Medidas en decímetros, desde la pelvis
vec3 cara(vec3 m, vec2 r, out float ojo){
  vec2 e=vec2(abs(r.x)-.32,r.y-7.722); float w=max(fwidth(r.y),.004), t=e.x/.122, k=max(0.,1.-t*t), up=.058*k, lo=-.044*k, luz=dot(m,vec3(.333));
  float b=(abs(r.x)-.11)/.43, yb=7.945+.035*sin(clamp(b,0.,1.)*2.3), gb=.034*smoothstep(-.06,.18,b)*(1.-.72*smoothstep(.45,1.02,b)); m=mix(m,vec3(.27,.185,.12),.86*(1.-smoothstep(gb-w*.5,gb+w+.006,abs(r.y-yb)))*step(-.06,b)*step(b,1.03));
  ojo=step(abs(t),1.)*smoothstep(-w,w,up-e.y)*smoothstep(-w,w,e.y-lo); float d=length(e-vec2(0.,.006)); vec3 g=mix(vec3(.80,.77,.73),vec3(.20,.125,.075),1.-smoothstep(.050-w,.050+w,d)); g=mix(g,vec3(.02),1.-smoothstep(.022-w,.022+w,d)); g*=mix(.55,1.,smoothstep(0.,.035,up-e.y)); m=mix(m,g,ojo);
  m=mix(m,vec3(.17,.11,.075),.9*step(abs(t),1.04)*(1.-smoothstep(.006,.008+w,abs(e.y-up-.003)))); m=mix(m,m*.72,step(abs(t),1.)*(1.-smoothstep(.003,.004+w,abs(e.y-lo+.002))));
  vec2 l=vec2(abs(r.x)/.255,r.y-7.135); float u=max(0.,1.-l.x*l.x), sup=(.052+.018*smoothstep(0.,.16,l.x)*(1.-smoothstep(.16,.5,l.x)))*u, inf=-.085*u*(.55+.45*u); m=mix(m,vec3(.72,.50,.42),.55*smoothstep(-.012,.012,sup-l.y)*smoothstep(-.014,.014,l.y-inf)*step(l.x,1.));
  return m; }
void main(){ if(uEsp>.5&&vP.y>-.02) discard; vec3 V=normalize(uOjo-vP), N=normalize(vN); if(uEsp>.5) N.y=-N.y;
  // el pantalón acaba en un filete de oro; al trabajar un músculo, el oro pasa por encima de la tela
  float a=mix(.16,1.,vA.x), mm=(vA.y*255.-128.)/3.1, w=max(fwidth(mm),.02), ing=(1.-smoothstep(.30,.75,abs(vR.x)))*smoothstep(-.03,.03,vR.y-mix(-1.12,-.86,smoothstep(0.,.45,abs(vR.x))))*(1.-smoothstep(-.12,.12,vR.y-mix(.25,.80,smoothstep(-.1,.3,vR.z)))), tela=max(smoothstep(-w,w,mm),smoothstep(.3,.5,ing)), fil=tela*(1.-smoothstep(2.6-w,2.6+w,mm)), or=smoothstep(.45,.6,vG)*(1.-smoothstep(.3,.5,ing)), tenue=smoothstep(.04,.24,vG)*(1.-step(.45,vG)); fil*=(1.-or)*max(smoothstep(.5,.8,abs(vR.x)),step(1.,vR.y)); tela*=1.-or;
  if(or>.0){ vec3 b=vec3(ruido(vR*15.),ruido(vR*15.+7.),ruido(vR*15.+19.))-.5; N=normalize(N+b*.10*or); }
  float nl=max(0.,dot(N,uLz)), s=sombra(vL,nl), env=clamp((dot(N,uLz)+.35)/1.35,0.,1.), f=pow(1.-max(0.,dot(N,V)),5.), hue=a*a; vec3 R=reflect(-V,N);
  // Piel de mármol: blanco cálido, sin vetas, y luz que se cuela un poco bajo la superficie
  float pel=smoothstep(.35,.65,vA.z); vec3 m=mix(vec3(.86,.755,.645),vec3(.27,.185,.12),pel); m=mix(m,vec3(.92,.66,.32),tenue*.55); m=mix(m,vec3(.020,.034,.095),tela); float ojo=0.; if(vR.y>6.95&&vR.z>.85) m=cara(m,vR.xy,ojo);
  vec3 luz=vec3(1.,.93,.82)*.92*mix(nl*s,env*env*(.35+.65*s),.30)+vec3(.60,.74,1.)*.34*max(0.,dot(N,LF))+vec3(1.,.9,.75)*.05*max(0.,dot(N,V));
  vec3 cielo=mix(vec3(.105,.085,.07),vec3(.30,.325,.38),.5+.5*N.y); vec3 som=mix(vec3(1.,.86,.74)*a,vec3(a),a);
  vec3 c=m*(luz*som*mix(.6,1.,a)+cielo*.85*som*a)+estudio(R,.6)*(.026+.32*f)*hue*(1.-.55*tela)*(1.-.8*pel)+ggx(N,V,uLz,.42)*s*.22*a*(1.-.6*tela);
  float ca=mix(.35,1.,a); vec3 q=oro(N,V,nl,s,ca)+vec3(1.,.60,.2)*uPulso*.13*ca; /* bajo la luz cenital el oro sigue siendo oro, no crema */ { float mx=max(q.r,max(q.g,q.b)), t2=smoothstep(.35,1.1,mx); q=mix(q,vec3(1.,.66,.25)*min(mx,.62+(mx-.62)*.3),t2*.72); } c=mix(c,q,max(or,fil)); if(ojo>.5) c+=vec3(.9)*(1.-smoothstep(.010,.016,length(vec2(abs(vR.x)-.302,vR.y-7.742))));
  o=vec4(tono(c),1.); if(uEsp>.5) o*=.42*smoothstep(-6.,0.,vP.y); }`
const FS_PIEZA = `#version 300 es
${LUZ} in vec3 vP, vN, vR; in vec4 vL; flat in vec4 vS; out vec4 o; uniform float uForma; uniform sampler2D uRo; uniform vec4 uZona; ${COMUN}
void main(){ if(uEsp>.5&&vP.y>-.02) discard; vec3 V=normalize(uOjo-vP), N=normalize(vN); float nl=max(0.,dot(N,uLz)), s=sombra(vL,nl), f=pow(1.-max(0.,dot(N,V)),5.), pi=mix(.35,1.,smoothstep(0.,2.2,abs(vP.y))); vec3 R=reflect(-V,N), c;
  float r=length(vR.yz)/vS.y;
  if(vS.w<.5&&(uForma<.5||uForma>3.5)){ vec3 b=vec3(ruido(vR*21.),ruido(vR*21.+7.),ruido(vR*21.+13.))-.5; N=normalize(N+b*.10); R=reflect(-V,N); nl=max(0.,dot(N,uLz)); c=vec3(.007,.013,.044)*(vec3(1.,.95,.88)*3.*nl*s+vec3(.7,.8,1.)*1.3*max(0.,dot(N,LF))+(.5+.5*N.y)*.9+.25)+estudio(R,1.)*(.014+.16*f)*(.4+.6*s); }
  else if(vS.w<.5){ vec3 b=vec3(.0045,.008,.026); c=b*(1.+3.4*nl*s+1.2*max(0.,dot(N,LF)))+estudio(R,.5)*(.022+.32*f)*(.45+.55*s); if(uForma>1.5){ float an=smoothstep(.02,.0,abs(r-.86)-.012); c=mix(c,oro(N,V,nl,s,1.),an); } }
  else if(vS.w<1.5) c=oro(N,V,nl,s,1.);
  else if(vS.w<2.5){ float ce=.93+.14*ruido(vR*vec3(2.,60.,60.)); c=vec3(.52,.55,.60)*ce*estudio(R,.35)*(.45+.55*s)+vec3(.05,.055,.065)*(nl*s+.3)+ggx(N,V,uLz,.3)*s*.5; }
  else if(vS.w>7.5){ float an=atan(vR.z,vR.y)*5.; vec2 k=vec2(vR.x*26.+an*2.,vR.x*26.-an*2.); N=normalize(N+.16*vec3(cos(k.x)+cos(k.y),0.,0.)*(1.-smoothstep(40.,75.,length(uOjo-vP)))); R=reflect(-V,N); c=vec3(.40,.42,.46)*estudio(R,.55)*(.4+.6*s)+vec3(.05)*(nl*s+.3)+ggx(N,V,uLz,.35)*s*.4; }
  else if(vS.w>6.5){ bool la=uZona.w<0.; vec2 q=la?vec2(vR.z*(vR.x>0.?-1.:1.),vR.y):vR.xy; vec4 z=vec4(uZona.xyz,abs(uZona.w)); vec2 u=(q-z.xy)/(z.zw-z.xy); if(la) u=q/z.z*.5+.5; float h=texture(uRo,vec2(u.x,1.-u.y)).r; vec2 dh=vec2(dFdx(h),dFdy(h)); vec3 gx=dFdx(vP), gy=dFdy(vP); vec3 g=cross(gy,N)*dh.x+cross(N,gx)*dh.y; float de=dot(gx,cross(gy,N)); N=normalize(N-g*sign(de)*.05/max(1e-6,abs(de))*smoothstep(90.,20.,length(uOjo-vP)));
    vec3 b=vec3(ruido(vR*34.),ruido(vR*34.+7.),ruido(vR*34.+13.))-.5; N=normalize(N+b*.14*(1.-h)); nl=max(0.,dot(N,uLz)); R=reflect(-V,N); vec3 hi=mix(vec3(.030,.031,.036),vec3(.060,.066,.082),uOsc); c=mix(hi*(vec3(1.,.95,.88)*3.*nl*s+vec3(.7,.8,1.)*1.6*max(0.,dot(N,LF))+(.5+.5*N.y)*.9+.3)+estudio(R,.9)*(.022+.22*f)*(.45+.55*s)+ggx(N,V,uLz,.5)*s*.07,vec3(.55,.56,.58)*(.35+.75*nl*s)+estudio(R,.6)*.18,smoothstep(.35,.65,h)); }
  else if(vS.w>5.5){ float ce=.8+.3*ruido(vR*vec3(3.,40.,40.)); c=vec3(.10,.105,.115)*ce*(estudio(R,.7)*(.5+.5*s)+.5*nl*s+.12)+ggx(N,V,uLz,.42)*s*.22; }
  else if(vS.w>4.5) c=vec3(.011,.011,.013)*(1.+2.6*nl*s)+estudio(R,1.)*(.010+.10*f)*(.4+.6*s);
  // Pintura satinada del bastidor: grafito con brillo de barniz
  else if(vS.w>3.5){ vec3 b=mix(vec3(.030,.033,.042),vec3(.085,.10,.145),uOsc); float ch=r3(floor(vR*90.)); c=b*(1.05+.10*ch)*(vec3(1.,.95,.88)*2.7*nl*s+vec3(.7,.8,1.)*1.5*max(0.,dot(N,LF))+(.5+.5*N.y)*.9+.30)+estudio(R,.55)*(.045+.42*f)*(.45+.55*s)+ggx(N,V,uLz,.30)*s*.16; }
  else { float v=veta(vR*.5+vP*.1,26.); c=mix(vec3(.86,.82,.76),vec3(.5,.47,.46),v*.6)*(nl*s*1.05+.38)+estudio(R,.5)*(.03+.25*f); }
  o=vec4(tono(c*pi),1.); if(uEsp>.5) o*=.30*smoothstep(-6.,0.,vP.y); }`
// La peana es mármol azul noche pulido con vetas de oro; deja ver el reflejo que se pintó debajo
const FS_SUELO = `#version 300 es
${LUZ} in vec3 vP, vN, vR; in vec4 vL; flat in vec4 vS; out vec4 o; uniform sampler2D uB; ${COMUN}
void main(){ vec3 V=normalize(uOjo-vP), N=normalize(vN); vec2 q=vR.yz/vS.yz; float d=(length(q)-1.)/max(1e-3,length(q/vS.yz)/max(1e-3,length(q)));
  float s=sombra(vL,1.), f=pow(1.-max(0.,dot(N,V)),5.), v, v2, nube; vec4 pi=texture(uB,vP.xz/28.+.5); v=pi.x; v2=pi.y; nube=pi.z; vec3 b=mix(vec3(.0025,.005,.017),vec3(.008,.015,.046),nube); b=mix(b,vec3(.055,.068,.11),v2*.28);
  vec3 R=reflect(-V,N); vec3 c=b*(.55+2.3*s)+estudio(R,.2)*(.007+.20*f)*(.35+.65*s); vec3 au=vec3(1.,.66,.27); c=mix(c,au*(.10+.42*s)+au*estudio(R,.5)*.18,clamp(v*1.1,0.,.85));
  float filo=smoothstep(.035,.0,abs(d+.30)-.035); c=mix(c,au*(.14+.62*s)+au*estudio(R,.4)*.25,filo*step(.5,N.y)); float w=max(max(filo,v),0.); o=vec4(tono(c),1.); o*=N.y>.5?mix(.955,1.,w):1.; }`
// Mapas: de cuatro planos grises a normal + luz ambiente
const VS_PLENO = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`
const FS_LOSA = `#version 300 es
${LUZ} out vec4 o; void main(){ vec3 p=vec3((gl_FragCoord.xy/1024.-.5)*28.,0.).xzy; o=vec4(veta(p*vec3(.24,.24,.30)+7.,58.),veta(p*.62+31.,40.),fbm(p*.42+2.),1.); }`
const FS_NADA = `#version 300 es
precision highp float; void main(){}`

type M4 = Float32Array
const mult = (a: M4, b: M4): M4 => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i]! * b[j * 4]! + a[4 + i]! * b[j * 4 + 1]! + a[8 + i]! * b[j * 4 + 2]! + a[12 + i]! * b[j * 4 + 3]!; return r }
const mira = (ojo: V, z: V, arriba: V): M4 => { const x = uni([arriba[1] * z[2] - arriba[2] * z[1], arriba[2] * z[0] - arriba[0] * z[2], arriba[0] * z[1] - arriba[1] * z[0]]), y: V = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], p = (a: V) => -(a[0] * ojo[0] + a[1] * ojo[1] + a[2] * ojo[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, p(x), p(y), p(z), 1]) }
const LS = 2048
const LZ0 = uni([-0.62, 1, 0.62])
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

export class Escultura {
  private g: WebGL2RenderingContext; private pr: Record<string, { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }> = {}
  private vCuerpo; private formas; private inst; private tex; private losa; private fb; private mallas = new Map<string, readonly [WebGLVertexArrayObject, number, WebGLTexture | null]>(); readonly HU: number
  constructor(public lienzo: HTMLCanvasElement, private c: Cuerpo) {
    const g = lienzo.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!g) throw new Error('Sin WebGL')
    this.g = g; this.HU = c.huesos.length
    const hace = (n: string, v: string, f: string) => { const p = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const q = g.createShader(k)!; g.shaderSource(q, s.replace('HH', String(this.HU * 2))); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(n + ': ' + g.getShaderInfoLog(q)); g.attachShader(p, q) } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(n + ': ' + g.getProgramInfoLog(p)); const m = new Map<string, WebGLUniformLocation | null>(); this.pr[n] = { p, u: (k) => { if (!m.has(k)) m.set(k, g.getUniformLocation(p, k)); return m.get(k)! } } }
    hace('cuerpo', VS_CUERPO, FS_CUERPO); hace('pieza', VS_PIEZA, FS_PIEZA); hace('suelo', VS_PIEZA, FS_SUELO); hace('malla', VS_MALLA, FS_PIEZA); hace('sm', VS_MALLA, FS_NADA); hace('sc', VS_CUERPO, FS_NADA); hace('sp', VS_PIEZA, FS_NADA); hace('losa', VS_PLENO, FS_LOSA)
    const bu = (d: AllowSharedBufferSource, k: number = g.ARRAY_BUFFER) => { const b = g.createBuffer()!; g.bindBuffer(k, b); g.bufferData(k, d, g.STATIC_DRAW); return b }
    this.vCuerpo = g.createVertexArray()!; g.bindVertexArray(this.vCuerpo); const at = (i: number, n: number, t: number, nz: boolean, st = 0, o = 0) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, nz, st, o) }
    bu(c.pos); at(0, 4, g.SHORT, true); bu(c.dato); at(1, 4, g.BYTE, false); bu(c.peso); at(2, 4, g.UNSIGNED_BYTE, false, 8, 0); at(3, 4, g.UNSIGNED_BYTE, true, 8, 4); bu(c.trato); at(4, 4, g.UNSIGNED_BYTE, true); bu(c.tri, g.ELEMENT_ARRAY_BUFFER)
    this.inst = g.createBuffer()!
    const vao = (v: number[]) => { const a = g.createVertexArray()!; g.bindVertexArray(a); bu(new Float32Array(v)); at(0, 3, g.FLOAT, false, 24, 0); at(1, 3, g.FLOAT, false, 24, 12); g.bindBuffer(g.ARRAY_BUFFER, this.inst); for (const [i, n, o] of [[2, 3, 0], [3, 4, 12], [4, 3, 28], [5, 1, 40]] as const) { at(i, n, g.FLOAT, false, 44, o); g.vertexAttribDivisor(i, 1) } return [a, v.length / 6] as const }
    this.formas = [vao(cajaBiselada()), vao(torno(CIL, 40)), vao(torno(DIS, 64)), vao(torno(CIL, 120))]
    const te = (w: number, h: number, f: number, min: number) => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, min === g.LINEAR_MIPMAP_LINEAR ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, min === g.NEAREST ? g.NEAREST : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t }
    g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE)
    const cuece = (pinta: () => void) => { const t = te(1024, 1024, g.RGBA8, g.LINEAR_MIPMAP_LINEAR), f = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, 1024, 1024); g.clearColor(0, 0.5, 0.5, 0.5); g.clear(g.COLOR_BUFFER_BIT); g.bindTexture(g.TEXTURE_2D, null); pinta(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); return t }
    this.losa = cuece(() => { g.useProgram(this.pr.losa!.p); g.drawArrays(g.TRIANGLES, 0, 3) })
    this.tex = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, this.tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, LS, LS); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]] as const) g.texParameteri(g.TEXTURE_2D, k, v)
    this.fb = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.tex, 0); g.drawBuffers([g.NONE]); g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0)
  }
  private vaoDe(q: Malla) { let v = this.mallas.get(q.clave); if (!v) { const g = this.g, a = g.createVertexArray()!; g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, q.v, g.STATIC_DRAW); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [6, 1, 24]] as const) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 28, o) } this.mallas.set(q.clave, v = [a, q.v.length / 7, q.rotulo ? this.letras(q.rotulo) : null]) } return v }
  private letras(q: Rotulo) { const g = this.g, l = document.createElement('canvas'); l.width = q.ancho; l.height = q.alto; const x = l.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, l.width, l.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; q.pinta(x); const t = g.createTexture()!; g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, l); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.activeTexture(g.TEXTURE0); return t }
  pintar(r: Resuelto, piezas: Pieza[], oro: Float32Array, pulso: number, e: Encuadre, oscuro: boolean) {
    const g = this.g, W = this.lienzo.width, H = this.lienzo.height, J = this.c.juntas, D = new Float32Array(this.HU * 8)
    this.c.huesos.forEach((h, i) => { const k = h.startsWith('pie2') ? h.replace('pie2', 'pie1') : h, q = r.q[k]!, p = r.p[k]!, t = menos(p, gira(q, J[k]!)); D.set(q, i * 8); D.set([0.5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]), 0.5 * (-t[0] * q[2] + t[1] * q[3] + t[2] * q[0]), 0.5 * (t[0] * q[1] - t[1] * q[0] + t[2] * q[3]), -0.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2])], i * 8 + 4) })
    const cg = Math.cos(e.giro), sg = Math.sin(e.giro), ca = Math.cos(e.alza), sa = Math.sin(e.alza), z: V = [ca * sg, sa, ca * cg], f = 1 / Math.tan(0.24), asp = W / H, dist = (e.radio * f) / Math.min(1, asp), ojo = mas(e.centro, por(z, dist)), n = Math.max(0.5, dist - 40), l = dist + 60, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]), uV = mult(P, mira(ojo, z, [0, 1, 0]))
    const gc = Math.cos(e.giro - 0.62), gs = Math.sin(e.giro - 0.62), LZ: V = [gc * LZ0[0] + gs * LZ0[2], LZ0[1], -gs * LZ0[0] + gc * LZ0[2]]
    const q = 17, uL = mult(new Float32Array([1 / q, 0, 0, 0, 0, 1 / q, 0, 0, 0, 0, -1 / 40, 0, 0, 0, 0, 1]), mira(e.centro, LZ, [0, 1, 0]))
    const [a, b, px, pz] = e.peana, grupos = (['caja', 'cil', 'disco'] as const).map((f) => piezas.filter((p) => p.f === f)), hechas = piezas.filter((p) => p.f === 'malla'), todas: Pieza[] = [...grupos.flat(), { f: 'cil', c: [px, -0.24, pz] as V, q: hacia([1, 0, 0], [0, 1, 0]), s: [0.24, a, b] as V, m: 0 }], dat = new Float32Array(todas.length * 11); todas.forEach((p, i) => dat.set([...p.c, ...p.q, ...p.s, p.m], i * 11)); g.bindBuffer(g.ARRAY_BUFFER, this.inst); g.bufferData(g.ARRAY_BUFFER, dat, g.DYNAMIC_DRAW)
    const usa = (k: string, m: M4, esp: number) => { const p = this.pr[k]!; g.useProgram(p.p); g.uniformMatrix4fv(p.u('uV'), false, m); g.uniformMatrix4fv(p.u('uL'), false, uL); g.uniform1f(p.u('uEsp'), esp); g.uniform3fv(p.u('uOjo'), ojo); g.uniform3fv(p.u('uLz'), LZ); g.uniform1f(p.u('uOsc'), oscuro ? 1 : 0); g.uniform1i(p.u('uS'), 0); g.uniform1i(p.u('uB'), 3); g.uniform1i(p.u('uRo'), 4); g.uniform2f(p.u('uGi'), gc, gs); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.losa); g.activeTexture(g.TEXTURE0); return p }
    const cuerpo = (k: string, m: M4, esp: number) => { const p = usa(k, m, esp); g.uniform4fv(p.u('uD'), D); g.uniform1f(p.u('uE'), this.c.escala); g.uniform1fv(p.u('uOro'), oro); g.uniform1f(p.u('uPulso'), pulso); g.bindVertexArray(this.vCuerpo); g.drawElements(g.TRIANGLES, this.c.tri.length, this.c.ancho === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, 0) }
    const tanda = (fo: number, de: number, k: number) => { if (!k) return; const [v, vs] = this.formas[fo]!; g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, this.inst); for (const [i, n, o] of [[2, 3, 0], [3, 4, 12], [4, 3, 28], [5, 1, 40]] as const) g.vertexAttribPointer(i, n, g.FLOAT, false, 44, o + de * 44); g.drawArraysInstanced(g.TRIANGLES, 0, vs, k) }
    const cosas = (k: string, m: M4, esp: number) => { const p = usa(k, m, esp); let de = 0; grupos.forEach((q, f) => { g.uniform1f(p.u('uForma'), f); tanda(f, de, q.length); de += q.length })
      if (!hechas.length) return; const w = usa(k === 'pieza' ? 'malla' : 'sm', m, esp); g.uniform1f(w.u('uForma'), 4); for (const q of hechas) { const [v, n, t] = this.vaoDe(q.g!), ro = q.g!.rotulo; if (t && k === 'pieza') { g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.activeTexture(g.TEXTURE0); g.uniform1i(w.u('uRo'), 4); const z = ro!.zona; g.uniform4f(w.u('uZona'), z[0], z[1], z[2], ro!.cara === 'x' ? -z[3] : z[3]) } g.uniform3fv(w.u('uC'), q.c); g.uniform4fv(w.u('uQ'), q.q); g.bindVertexArray(v); g.drawArrays(g.TRIANGLES, 0, n) } }
    g.enable(g.BLEND)
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, null); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, LS, LS); g.clear(g.DEPTH_BUFFER_BIT); g.disable(g.CULL_FACE); cuerpo('sc', uL, 0); cosas('sp', uL, 0)
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, this.tex); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
    // Reflejo, losa encima y después lo de verdad
    if (sa > 0) { cuerpo('cuerpo', uV, 1); cosas('pieza', uV, 1); g.clear(g.DEPTH_BUFFER_BIT) }
    g.enable(g.CULL_FACE); g.uniform1f(usa('suelo', uV, 0).u('uForma'), 3); tanda(3, todas.length - 1, 1); g.disable(g.CULL_FACE); cuerpo('cuerpo', uV, 0); cosas('pieza', uV, 0)
  }
  soltar() { this.g.getExtension('WEBGL_lose_context')?.loseContext() }
}
