/* El emblema de cada nivel y cada medalla sale de aquí. El de nivel es un disco de pesas forjado. Se calcula entero en la tarjeta gráfica: sin modelos, sin fotos y con las siluetas propias de SAYAGO.
   El metal cambia con cada escalón y las seis ventanas se encienden una a una. En un ascenso el disco se pone al rojo, recibe el golpe y se enfría ya en su metal nuevo. */
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`
const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 uR;uniform float uGiro,uAlza,uCalor,uLuces,uMetal,uFuera,uT,uForma,uAscua;uniform sampler2D uL,uD;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float az(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ru(p);p=p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
// las seis ventanas en arco, con las esquinas redondas
float ventana(vec2 p,out float cual){float a=atan(p.x,p.y),s=1.0471976;cual=mod(floor(a/s+.5)+6.,6.);a-=floor(a/s+.5)*s;float r=length(p);vec2 q=abs(vec2(a*r,r-.585))-vec2(.215,.072);return length(max(q,0.))+min(max(q.x,q.y),0.)-.035;}
// siluetas de las medallas: 1 disco, 2 hexágono, 3 engranaje, 4 escudo, 5 estrella, 6 octógono
float sil(vec2 p){float r=length(p),a=atan(p.x,p.y);
  if(uForma<1.5)return r-.97;
  if(uForma<2.5){vec2 q=abs(p.yx);return max(q.x,dot(q,vec2(.5,.8660254)))-.90;}
  if(uForma<3.5)return (r-.90-.065*smoothstep(-.35,.35,cos(a*16.)))*.85;
  if(uForma<4.5){vec2 q=vec2(abs(p.x),p.y-.02);float b=length(vec2(q.x+.3965,min(q.y-.13,0.)))-1.2165,t=q.y-.86+.10*q.x*q.x;return smax(b,t,.08);}
  if(uForma<5.5){float k=abs(fract(a/.7853982+.5)-.5)*2.;return (r-mix(1.0,.80,smoothstep(0.,1.,k)))*.72;}
  vec2 q=abs(p);return max(max(q.x,q.y),dot(q,vec2(.7071)))-.92;}
float medalla(vec3 p){float s=sil(p.xy),z=abs(p.z),d=smax(s,z-.105,.045);
  d=smax(d,-smax(s+.135,.070-z,.018),.022);                       // campo rebajado
  d=smin(d,smax(abs(s+.075)-.016,z-.122,.012),.018);              // cordón del borde
  return d*.86;}
float mapa(vec3 p){if(uForma>.5)return medalla(p);float r=length(p.xy),z=abs(p.z),c;
  float d=smax(r-1.,z-.115,.05);                                  // el disco
  float hondo=smax(smax(r-.80,.335-r,.03),.066-z,.03);            // el rebaje entre el aro y el cubo
  d=smax(d,-hondo,.03);
  d=smin(d,smax(abs(r-.90)-.018,z-.128,.012),.02);                // cordón del aro
  d=smin(d,smax(r-.245,z-.15,.03),.03);                           // cubo
  d=smax(d,-ventana(p.xy,c),.03);
  return d*.92;}
vec3 nor(vec3 p){vec2 e=vec2(.0016,0);return normalize(vec3(mapa(p+e.xyy)-mapa(p-e.xyy),mapa(p+e.yxy)-mapa(p-e.yxy),mapa(p+e.yyx)-mapa(p-e.yyx)));}
// plató: dos cajas de luz, una tira cálida y el suelo oscuro
vec3 sala(vec3 d,float ru_){float s=.05+.5*ru_;vec3 c=mix(vec3(.018,.019,.022),vec3(.07,.075,.085),smoothstep(-.4,1.,d.y));
  c+=vec3(1.5,1.5,1.55)*smoothstep(s,-s,abs(d.x+.42)-.16)*smoothstep(s,-s,abs(d.y-.45)-.36)*step(0.,d.z+.6);
  c+=vec3(.62,.66,.75)*smoothstep(s,-s,abs(d.x-.72)-.08)*smoothstep(s,-s,abs(d.y-.1)-.6);
  c+=vec3(1.7,.74,.22)*.5*smoothstep(s,-s,abs(d.y+.52)-.07);return c;}
vec3 brasa(float h){return vec3(4.2,1.05,.16)*pow(h,2.2)+vec3(1.6,1.5,1.1)*pow(max(0.,h-.55),2.)*6.;}
const vec3 M[7]=vec3[7](vec3(.10,.102,.108),vec3(.40,.41,.43),vec3(.62,.64,.67),vec3(.66,.36,.22),vec3(.76,.50,.22),vec3(1.0,.70,.29),vec3(1.0,.93,.80));
const float R[7]=float[7](.62,.44,.27,.30,.25,.20,.13);
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/min(uR.x,uR.y)*1.2;
  vec3 ro=vec3(0,0,5.6),rd=normalize(vec3(uv,-5.6)),lo;mat2 ry=rot(uGiro),rx=rot(uAlza);
  ro.yz=rx*ro.yz;rd.yz=rx*rd.yz;ro.xz=ry*ro.xz;rd.xz=ry*rd.xz;
  float b=dot(ro,rd),q=b*b-dot(ro,ro)+1.07;vec3 col=vec3(0);float al=0.,cerca=9.;
  if(q>0.){float t=-b-sqrt(q),fin=-b+sqrt(q);bool da=false;for(int i=0;i<72;i++){float h=mapa(ro+rd*t);cerca=min(cerca,h);if(h<.0012){da=true;break;}t+=h;if(t>fin)break;}
    al=da?1.:smoothstep(.012,0.,cerca);
    if(da){vec3 p=ro+rd*t,n=nor(p);float cara=step(.5,abs(n.z)),r=length(p.xy),c;
      vec2 tx=vec2(p.x*sign(p.z),p.y)*.5+.5;float e=.0022;
      bool dor=uForma>.5&&p.z<0.;
#define T(q) (dor?texture(uD,q):texture(uL,q))
      vec4 tl=T(tx);float l=tl.r;vec4 gx=T(tx+vec2(e,0))-T(tx-vec2(e,0)),gy=T(tx+vec2(0,e))-T(tx-vec2(0,e));
      // rojo: grabado hacia dentro; verde: relieve hacia fuera
      vec2 g=vec2(gx.r,gy.r)-2.6*vec2(gx.g,gy.g);float rel=tl.g*step(.5,uForma);
      n=normalize(n+vec3(g.x*sign(p.z),g.y,0)*.55*cara);
      int m0=int(floor(uMetal)),m1=min(6,m0+1);float mk=fract(uMetal);vec3 met=mix(M[m0],M[m1],mk);float ro_=mix(R[m0],R[m1],mk);
      float grano=fbm(p.xy*9.+3.),fino=ru(vec2(atan(p.x,p.y)*60.,r*150.));
      n=normalize(n+vec3(ru(p.xy*70.)-.5,ru(p.yx*70.+9.)-.5,0)*mix(.22,.03,smoothstep(0.,2.,uMetal))*cara);
      ro_+=(grano-.5)*.16+.05*fino;float hueco=uForma>.5?smoothstep(-.10,-.16,sil(p.xy))*(1.-rel):smoothstep(.115,.07,abs(p.z))*step(r,.8);met*=mix(1.,uForma>.5?.36:.42,hueco);ro_+=.12*hueco;float inc=l*cara*step(.5,uForma);met*=1.-.62*(l*cara-inc);float pul=max(rel*cara,.75*inc);met=mix(met,min(met*1.45+.10,vec3(1.)),pul);ro_=mix(ro_,ro_*.8+.03,pul);
      vec3 rf=reflect(rd,n);float nv=max(0.,-dot(n,rd)),oc=clamp(mapa(p+n*.09)/.083,0.,1.)*.6+.4;
      vec3 F=met+(1.-met)*pow(1.-nv,5.)*(1.-ro_)*.8;vec3 rw=rf;rw.xz=rot(-uGiro)*rw.xz;vec3 nw=n;nw.xz=rot(-uGiro)*nw.xz;
      col=F*sala(rw,ro_)*oc+met*(.10+.30*pul)*(.5+.5*nw.y)*oc;
      // las ventanas encendidas: la brasa está dentro y calienta los bordes
      float v=uForma>.5?9.:ventana(p.xy,c),en=clamp(uLuces-c,0.,1.);if(uForma>.5)en=0.;col+=brasa(.62*en)*smoothstep(.055,-.02,v)*(.65+.35*fbm(p.xy*14.+uT*.4));col+=vec3(1.,.34,.07)*en*exp(-max(0.,v)*20.)*.42;
      // el grado más alto guarda la brasa dentro del grabado
      col+=uAscua*cara*(brasa(.60)*max(l,rel*.55)*(.7+.3*fbm(p.xy*9.+uT*.4))+vec3(1.,.36,.08)*.10*hueco);
      // las letras cogen luz a partir de Élite
      col+=vec3(1.,.55,.2)*l*cara*smoothstep(3.5,5.,uMetal)*.35;
      float h=clamp(uCalor*(1.15-.35*r)+uCalor*(fbm(p.xy*5.+uT*.6)-.5)*.75,0.,1.);col=mix(col,col*.5,h*.6)+brasa(h*.86)*mix(1.,(.30+.70*pow(nv,1.6))*oc*(1.-.45*l*cara),.92);
    }else if(uForma<.5){vec3 p=ro-rd*(ro.z/rd.z);float c;float v=ventana(p.xy,c),en=clamp(uLuces-c,0.,1.);float d=smoothstep(.05,-.05,v)*step(length(p.xy),.8);col+=brasa(.52)*en*d*(.7+.3*fbm(p.xy*9.+uT*.5));}
  }
  // halo
  float hr=length(uv),ha=(.10*smoothstep(0.,6.,uLuces)*uLuces/6.+.75*uCalor)*exp(-max(0.,hr-.78)*4.2)*smoothstep(1.18,.84,hr)*smoothstep(.62,.95,hr)*uFuera;col+=vec3(1.,.42,.12)*ha*(1.-al);
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(.4545));o=vec4(col,max(al,max(col.r,max(col.g,col.b))));}`

export interface Estado { giro: number; alza: number; calor: number; /** ventanas encendidas, 0 a 6 */ luces: number; /** metal, 0 a 6, con decimales entre dos */ metal: number; t: number }
/** Lo que convierte el disco en medalla. `cara` y `dorso` llevan en rojo lo grabado y en verde lo que sobresale */
export interface Traje { forma: 1 | 2 | 3 | 4 | 5 | 6; cara: HTMLCanvasElement; dorso: HTMLCanvasElement; ascua: boolean }
export interface Disco { pinta: (e: Estado) => void; letras: (t: string) => void; viste: (t: Traje | null) => void; mide: () => void; suelta: () => void }
/** Letras del aro: se graban en el metal, no se pintan encima */
function grabado(t: string) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const r = N * 0.4255, px = 50; g.font = `800 extra-expanded ${px}px "Archivo Variable", sans-serif`
  const arco = (s: string, dir: 1 | -1) => { const w = [...s].map((q) => (g.measureText(q).width + px * 0.16) / r / 2); let a = -dir * w.reduce((x, y) => x + y, 0); [...s].forEach((q, i) => { a += dir * w[i]!; g.save(); g.translate(N / 2, N / 2); g.rotate(a); g.translate(0, -dir * r); g.fillText(q, 0, 0); g.restore(); a += dir * w[i]! }) }
  // abajo van del derecho, así que se recorren al revés
  arco('SAYAGO', 1); arco(t.toUpperCase(), -1)
  return c
}
export function disco(lz: HTMLCanvasElement, fuera = true): Disco | null {
  const g = lz.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !fuera }); if (!g) return null
  const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h) }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(p), ...g.getAttachedShaders(p)!.map((s) => g.getShaderInfoLog(s))); return null }
  g.useProgram(p); g.bindVertexArray(g.createVertexArray()); const u = (n: string) => g.getUniformLocation(p, n), U = Object.fromEntries(['uR', 'uGiro', 'uAlza', 'uCalor', 'uLuces', 'uMetal', 'uFuera', 'uT', 'uForma', 'uAscua', 'uL', 'uD'].map((n) => [n, u(n)]))
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); const texs = [g.createTexture(), g.createTexture()]
  const sube = (i: 0 | 1, c: HTMLCanvasElement) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, texs[i]!); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR) }
  const nada = document.createElement('canvas'); nada.width = nada.height = 4; sube(1, nada); g.uniform1i(U.uL!, 0); g.uniform1i(U.uD!, 1)
  const letras = (t: string) => sube(0, grabado(t)); let forma = 0, ascua = 0
  const viste = (t: Traje | null) => { forma = t?.forma ?? 0; ascua = t?.ascua ? 1 : 0; if (t) { sube(0, t.cara); sube(1, t.dorso) } }
  letras('')
  const mide = () => { const k = fuera ? Math.min(devicePixelRatio, 1.75) : 1, w = Math.round((lz.clientWidth || lz.width) * k), h = Math.round((lz.clientHeight || lz.height) * k); if (fuera && (lz.width !== w || lz.height !== h)) { lz.width = w; lz.height = h } }
  return {
    letras, viste, mide, suelta: () => { g.getExtension('WEBGL_lose_context')?.loseContext() },
    pinta: (e) => { mide(); g.viewport(0, 0, lz.width, lz.height); g.uniform2f(U.uR!, lz.width, lz.height); g.uniform1f(U.uGiro!, e.giro); g.uniform1f(U.uAlza!, e.alza); g.uniform1f(U.uCalor!, e.calor); g.uniform1f(U.uLuces!, e.luces); g.uniform1f(U.uMetal!, Math.min(6, e.metal)); g.uniform1f(U.uFuera!, fuera ? 1 : 0); g.uniform1f(U.uT!, e.t); g.uniform1f(U.uForma!, forma); g.uniform1f(U.uAscua!, ascua); g.drawArrays(g.TRIANGLES, 0, 3) },
  }
}
