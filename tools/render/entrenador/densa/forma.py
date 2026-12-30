"""Último paso de la malla: de public/maniqui/atleta25 (o el que se diga) a atleta26. Da a cada tramo del brazo el contorno de un brazo fuerte de verdad: ancho en el vientre, estrecho en el codo y en la muñeca.
Los puntos solo se mueven alrededor del hueso, así que las articulaciones, los agarres y las posturas quedan igual. Uso: python forma.py entrada.bin salida [cm]"""
import sys, scipy.sparse as sp; from malla import *; from scipy.spatial import cKDTree, ConvexHull
su=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); gau=lambda x,c,w:np.exp(-((x-c)/w)**2); gt=lambda t,c,w:np.exp(-(((t-c+180)%360-180)/w)**2)
# contorno (cm) a lo largo del brazo: 0 hombro, 1 codo, 2 muñeca
META=np.array([(.45,45.5),(.55,47.5),(.63,49.0),(.72,45.0),(.80,38.0),(.88,33.5),(.95,31.0),(1.0,30.3),(1.06,31.0),(1.15,33.0),(1.25,33.5),(1.35,32.0),(1.5,27.5),(1.65,22.8),(1.8,18.6),(1.95,17.3),(2.1,17.3)])
class Brazo:
    """la línea del brazo, del hombro a la muñeca, sin esquina en el codo, y el sitio de cada punto alrededor de ella"""
    def __init__(s,M):
        J=M.c['juntas']; H,C,U=[np.array(J[k]) for k in('bra1.L','ant1.L','mano.L')]; t=np.linspace(0,2.25,451); p=np.where(t[:,None]<1,H+(C-H)*t[:,None],C+(U-C)*(t[:,None]-1)); w=gau(np.arange(-60,61),0,28); w/=w.sum(); q=np.pad(p,((60,60),(0,0)),'reflect',reflect_type='odd'); s.t=t; s.c=np.stack([np.convolve(q[:,j],w,'valid') for j in range(3)],1)
        B=s.lado(M.B); 
        for _ in range(3):                                                                    # se centra en la carne, no en el hueso
            f,_,r,k,i=s.sitio(B); z=(r<1.25)&(f>.38)&(f<2.02); ce=np.zeros((451,3)); 
            for j in range(80,405,6):
                m=z&(abs(f-t[j])<.05); q=B[m]-s.c[j]; q-=np.outer(q@s.d[j],s.d[j]); a=np.arctan2(q@s.e2[j],q@s.e1[j]); g=np.floor(a/.35).astype(int); ce[j]=np.mean([q[g==h].mean(0) for h in np.unique(g)],0)
            x=np.arange(80,405,6); v=np.stack([np.interp(np.arange(451),x,np.convolve(np.pad(ce[x,h],4,'edge'),np.ones(9)/9,'valid')) for h in range(3)],1); s.c=s.c+v; s.arbol()
    def arbol(s):
        s.d=np.gradient(s.c,axis=0); s.d/=np.linalg.norm(s.d,axis=1,keepdims=True); e=np.array([0,0,1.]); s.e1=np.zeros_like(s.c); 
        for j in range(451): e=e-s.d[j]*(e@s.d[j]); e/=np.linalg.norm(e); s.e1[j]=e
        s.e2=np.cross(s.e1,s.d); s.e2*=np.sign(s.e2[100,1]); s.k=cKDTree(s.c)
    def lado(s,X): return X*np.where(X[:,:1]<0,[-1,1,1],[1,1,1])
    def sitio(s,X):
        if not hasattr(s,'k'): s.arbol()
        i=np.clip(s.k.query(X)[1],1,449); u=np.einsum('ij,ij->i',X-s.c[i],s.d[i]); f=s.t[i]+u/np.linalg.norm(np.gradient(s.c,axis=0),axis=1)[i]*(s.t[1]-s.t[0]); q=X-s.c[i]-u[:,None]*s.d[i]; return f,np.degrees(np.arctan2((q*s.e2[i]).sum(1),(q*s.e1[i]).sum(1))),np.linalg.norm(q,axis=1),q,i
def contorno(br,X,fs,k_=True):
    f,t,r,_,_=br.sitio(X); o=[]
    for a in fs:
        k=(abs(f-a)<.03)&(r<1.25)&k_; p=np.c_[r[k]*np.cos(np.radians(t[k])),r[k]*np.sin(np.radians(t[k]))]; o.append(ConvexHull(p).area*10 if k.sum()>8 else np.nan)
    return np.array(o)
# cada músculo: dónde nace, dónde tiene el vientre y dónde acaba (0 hombro, 1 codo, 2 muñeca); alto del vientre (dm); medio ancho en grados al principio, en el vientre y al final; hacia dónde mira en esos tres sitios (0 delante, 90 fuera, 180 detrás, -90 dentro)
MUSCULOS=dict(
 biceps=(.20,.62,1.00,.36,(40,54,20),(-14,-10,6)), braquial=(.46,.82,1.14,.21,(14,21,26),(66,64,44)),
 triceps_lateral=(.14,.46,.92,.36,(34,46,20),(98,110,142)), triceps_largo=(.10,.50,.94,.35,(40,50,24),(-132,-140,-156)), triceps_medial=(.64,.90,1.12,.17,(16,27,24),(-96,-98,-104)),
 braquiorradial=(.82,1.17,1.74,.30,(20,40,22),(78,62,26)), extensores=(.98,1.32,1.90,.24,(24,45,34),(128,126,116)), flexores=(.98,1.30,1.90,.30,(30,60,46),(-72,-80,-84)), cubital=(1.04,1.40,1.92,.17,(20,31,28),(-160,-156,-150)))
def musculos(f,t):
    """la carne sobre el hueso, en dm: unión de los vientres. Donde dos se tocan queda el surco"""
    e=[np.full(len(f),.05)]
    for a,p,b,h,w,c in MUSCULOS.values():
        x=np.where(f<p,(f-p)/(p-a),(f-p)/(b-p)); lo=np.where(abs(x)<1,np.cos(np.pi/2*np.clip(x,-1,1))**1.15,0); an=np.interp(f,(a,p,b),w); ce=np.interp(f,(a,p,b),c); d=((t-ce+180)%360-180)/an; e.append(h*lo*np.sqrt(np.clip(1-d*d,0,1)))
    d=((t-176+180)%360-180)/36; e.append(.17*su(.58,.72,f)*su(1.22,1.10,f)*np.clip(1-d**6,0,1)); e.append(.15*gau(f,1.12,.09)*gt(t,176,22))        # placa del tendón del tríceps y punta del codo
    k=.028; e=np.array(e); m=e.max(0); return m+k*np.log(np.exp((e-m)/k).sum(0))
def deQuien(M):
    """músculo de cada punto de la base"""
    nc=M.r['cuerpo']; o=np.zeros(len(M.B),int); v0=np.where(M.bx<128,M.ba[:,0],M.ba[:,1]); o[v0]=M.por[:nc]; return o
def delBrazo(M):
    """0..1: cuánto cuelga cada punto de la base de los huesos del brazo; el costado y el dorsal, nada"""
    nc=M.r['cuerpo']; h=np.array([('uparm' in n or 'lowarm' in n or 'wrist' in n) for n in HUESOS(M)]); w=(M.peso[:nc,4:]*h[M.peso[:nc,:4]]).sum(1)/255.; o=np.zeros(len(M.B)); c=np.zeros(len(M.B)); [(np.add.at(o,M.ba[:,j],w),np.add.at(c,M.ba[:,j],1)) for j in(0,1)]; return o/np.maximum(c,1)
def HUESOS(M): return M.r['piel']
def tejido(M):
    """las caras de la malla densa, contadas sobre los puntos de la base (las del fichero son solo las de antes de partirla)"""
    nc=M.r['cuerpo']; v0=np.where(M.bx<128,M.ba[:,0],M.ba[:,1]).astype(int); T=M.tri.astype(int); T=v0[T[(T<nc).all(1)]]; return T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
def red(M):
    F=tejido(M); n=len(M.B); E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); G.data[:]=1; g=np.asarray(G.sum(1)).ravel(); return sp.diags(1/np.maximum(g,1))@G+sp.diags((g==0).astype(float))
def talla(M):
    qB=deQuien(M); suyo=np.isin(qB,range(16,25)); br=Brazo(M); B=br.lado(M.B); fs=META[:,0]; carne=delBrazo(M)>.5; hay=contorno(br,B,fs,carne); K0=META[:,1]/hay
    print('contorno de antes',dict(zip(fs.tolist(),hay.round(1).tolist())))
    f,t,r,_,_=br.sitio(B); z=(f>.2)&(f<2.2)&(r<1.35)&suyo; cara_=cKDTree(B[suyo|np.isin(qB,(1,2,3,4,5,6,9,10,11,12))]); es=np.append(suyo[suyo|np.isin(qB,(1,2,3,4,5,6,9,10,11,12))],0).astype(float); T=np.radians(t[z]); arb=cKDTree(np.c_[f[z]*2.7,.75*np.cos(T),.75*np.sin(T)]); rz=r[z]
    def campo(X,K):
        lado=np.where(X[:,:1]<0,[-1,1,1],[1,1,1]); Y=X*lado; f,t,r,q,i=br.sitio(Y); en=su(.08,.50,f)*su(2.10,1.92,f)*su(1.42,1.20,r)*(Y[:,0]>1.7); c=np.flatnonzero((en>0)&(f<1)); d,j=cara_.query(Y[c],60,distance_upper_bound=.42); w=np.where(np.isfinite(d),np.exp(-(d/.24)**2),0); en[c]*=su(.05,.95,(w*es[j]).sum(1)/np.maximum(w.sum(1),1e-9)); k=np.flatnonzero(en>0); T=np.radians(t[k]); d,j=arb.query(np.c_[f[k]*2.7,.75*np.cos(T),.75*np.sin(T)],160,distance_upper_bound=.55); w=np.where(np.isfinite(d),np.exp(-(d/.26)**2),0); rs=(w*np.append(rz,0)[j]).sum(1)/np.maximum(w.sum(1),1e-9); rs=np.where(w.sum(1)>1e-6,rs,r[k])
        # a partir de media altura manda la forma nueva; en la muñeca y bajo el hombro, la de siempre
        nu=su(.20,.46,f[k])*su(1.90,1.66,f[k]); ha=np.interp(f[k],fs,K,left=K[0])*(rs*(1-nu)+nu*(.36+1.12*musculos(f[k],t[k]))); en=en*su(.02,.3,en); D=np.zeros_like(X); D[k]=q[k]*(ha/np.maximum(r[k],1e-4)-1)[:,None]*en[k][:,None]; k2=np.ones(len(X)); k2[k]=1+(np.clip(ha/np.maximum(r[k],1e-4),.6,1.2)-1)*en[k]; return D*lado,k2
    K=K0.copy()
    for _ in range(6): D,_k=campo(M.B,K); K*=META[:,1]/contorno(br,br.lado(M.B+D),fs,carne)
    print('contorno de ahora',contorno(br,br.lado(M.B+D),fs,carne).round(1).tolist()); return campo,K
def zonas(M):
    """dónde están en el fichero las correcciones por postura: [puntos, desplazamiento del bloque, k, p]"""
    r=M.r; o=M.of['bx'][0]+r['cuerpo']; o+=-o&3; q,w=r['filas'],r['pesos']; al=lambda n:n+(-n&3); o+=al(q*2); o+=q*4; o+=al(q*2); o+=al(w*2); o+=al(w*2); s=[]
    for z in r['zonas']: p=np.frombuffer(M.b,'<u2',z['p'],o).copy(); o+=al(z['p']*2)+z['k']*4+z['a']*z['k']*4; s.append((p.astype(int),o,z['k'],z['p'])); o+=al(z['k']*z['p']*3)
    assert o+al(r.get('madres',0)*4)==len(M.b),(o,len(M.b)); return s
def su_(M,n,G):
    for _ in range(1): n=.6*n+.4*(G@n); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    return n
def mueve(M,DB,DV,k=None,nueva=None,n2=None):
    """aplica un desplazamiento a base y piel, con sus normales"""
    F=M.cara.astype(int); T=M.tri.astype(int); e=M.c['escala']; nv=normales(M.V,T); V2=M.V+DV; dn=normales(V2,T)-nv; k_=np.linalg.norm(DV,axis=1)>1e-6; k_[np.unique(T[k_[T].any(1)])]=True
    # las costuras del atlas repiten punto: la normal nueva se reparte entre los que están en el mismo sitio
    _,g=np.unique(np.round(M.V/2e-3).astype(np.int64),axis=0,return_inverse=True); g=g.ravel(); c=np.bincount(g); dn=np.stack([np.bincount(g,dn[:,j])/c for j in range(3)],1)[g]
    N=M.N.copy(); N[k_]+=dn[k_]
    if nueva is not None: n2/=np.linalg.norm(n2,axis=1,keepdims=True)+1e-9; N=N*(1-nueva[:,None])+n2*nueva[:,None]      # donde la forma es nueva no queda nada del relieve de antes
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; M.B=M.B+DB; M.V=V2; M.N=N; assert max(np.abs(M.B).max(),np.abs(M.V).max())<=e
    M.pos[:,:3]=np.round(M.V/e*32767); M.base[:]=np.round(M.B/e*32767); M.dato[:,:3]=np.round(np.clip(N,-1,1)*127); [M.pon(n,a) for n,a in(('pos',M.pos),('base',M.base),('dato',M.dato))]
    if k is not None:
        for p,o,kk,n in zonas(M): b=np.frombuffer(M.b,'i1',kk*n*3,o).reshape(kk,n,3); x=np.round(b*k[p][None,:,None]).clip(-127,127).astype('i1').tobytes(); M.b[o:o+len(x)]=x
def cabeza(X):
    """cuánto se mueve cada punto de la cabeza (dm) para tener las proporciones elegidas: cráneo más estrecho, mandíbula y barbilla más anchas, orejas más bajas, labios con cuerpo y cejas en arco"""
    x,y,z=X.T; ax=np.abs(x); sg=np.sign(x); D=np.zeros_like(X); es=su(6.72,7.0,y)*(ax<1.4)
    ancho=np.interp(y,(6.9,7.02,7.12,7.24,7.36,7.465,7.7,7.92,8.1,8.4,8.8,9.2),(1.27,1.25,1.21,1.165,1.13,1.10,1.045,1.0,.955,.93,.915,.93))-1
    D[:,0]+=np.where(ancho>0,ancho*ax*su(.02,.30,ax)*np.maximum(su(.15,.75,z),su(7.25,7.5,y)*su(-.5,.1,z)),ancho*ax*su(.52,.85,ax))*sg      # ancho de cada altura; ojos, nariz y boca no se estiran
    D[:,1]-=.07*su(7.36,7.02,y)*su(.35,.85,z)                                                                                              # barbilla
    D[:,1]-=.13*su(.56,.86,ax)*su(7.62,7.95,y)*su(8.95,8.55,y)*su(.75,.45,z)*su(-.75,-.35,z); D[:,1]-=.05*su(8.9,9.4,y)                    # orejas y coronilla
    na=gau(y,7.70,.11)*su(1.42,1.60,z)*su(.36,.22,ax); D[:,0]+=.10*x*na                                                                    # aletas de la nariz
    bo=su(.30,.06,ax)*su(1.15,1.35,z); D[:,2]-=.012*gau(y,7.08,.11)*su(.45,.15,ax)*su(1.0,1.35,z); D[:,1]-=.030*gau(y,7.36,.05)*bo; D[:,2]+=(.034*gau(y,7.36,.045)+.026*gau(y,7.475,.040)-.014*gau(y,7.42,.016)-.004*gau(y,7.25,.05))*bo     # labios
    D[:,1]+=np.interp(ax,(.10,.22,.39,.52,.63,.74),(.030,.036,.050,.048,.020,0))*gau(y,8.42,.13)*su(.9,1.2,z)                            # cejas en arco
    return D*es[:,None]
def reposo(M,cierra,sonrie,aprieta=0):
    """deja en la cara quieta una parte de sus propios gestos: párpado algo caído y comisuras relajadas"""
    o=M.of['tri'][0]+M.tri.size*M.tri.itemsize; o+=-o&3; q=M.c['gesto']['n']; i=np.frombuffer(M.b,'<u4',q,o).astype(int); d=np.frombuffer(M.b,'i1',q*15,o+q*4).reshape(q,5,3)/127*M.c['gesto']['escala']
    D=np.zeros_like(M.V); D[i]=d[:,1]*cierra+d[:,2]*sonrie+d[:,0]*aprieta; nc=M.r['cuerpo']; DB=np.zeros_like(M.B); c=np.zeros(len(M.B)); v0=np.where(M.bx<128,M.ba[:,0],M.ba[:,1]); np.add.at(DB,v0,D[:nc]); np.add.at(c,v0,1); return DB/np.maximum(c,1)[:,None],D
if __name__=='__main__':
    M=Malla(sys.argv[1]); campo,K=talla(M); DB,kb=campo(M.B,K); G=red(M); pb=su(.25,.75,delBrazo(M)); DB*=pb[:,None]; kb=1+(kb-1)*pb
    f,_,r,_,_=Brazo(M).sitio(M.B*np.where(M.B[:,:1]<0,[-1,1,1],[1,1,1])); nu=su(.22,.48,f)*su(1.90,1.66,f)*pb
    for _ in range(4): kb=.5*kb+.5*(G@kb)
    arr=su(.72,.50,f)*su(-.1,.12,f)*(r<1.6)                                                     # bajo el hombro y en la axila, la forma nueva entra poco a poco
    for _ in range(22): DB=DB+arr[:,None]*.5*(G@DB-DB)
    X=M.B+DB
    for _ in range(9): X=X+.5*(G@X-X)*nu[:,None]; X=X-.515*(G@X-X)*nu[:,None]                # alisa sin encoger
    for _ in range(2): X=X+.4*(G@X-X)*nu[:,None]
    co=nu*gau(f,1.03,.20)                                                                     # en el codo la piel va tirante: sin escalones al estirar el brazo
    for _ in range(26): X=X+.5*(G@X-X)*co[:,None]; X=X-.47*(G@X-X)*co[:,None]
    DB=X-M.B; nc=M.r['cuerpo']; b=(M.bx/255.)[:,None]; DV=np.zeros_like(M.V); DV[:nc]=DB[M.ba[:,0]]*(1-b)+DB[M.ba[:,1]]*b; nv=np.zeros(len(M.V)); nv[:nc]=nu[M.ba[:,0]]*(1-b[:,0])+nu[M.ba[:,1]]*b[:,0]; print('mueve hasta',round(float(np.linalg.norm(DB,axis=1).max())*10,1),'cm'); nB=normales(X,tejido(M)); nB=su_(M,nB,G); nN=np.zeros_like(M.V); nN[:nc]=nB[M.ba[:,0]]*(1-b)+nB[M.ba[:,1]]*b; mueve(M,DB,DV,kb,nv,nN); 
    DB,DV=reposo(M,.11,.18); mueve(M,DB,DV); mueve(M,cabeza(M.B),cabeza(M.V)); M.guarda(sys.argv[2])
