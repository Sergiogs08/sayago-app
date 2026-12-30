"""Piezas comunes para dar forma al cuerpo: la línea del brazo, la red de vecinos y mover la malla con sus correcciones"""
import sys, scipy.sparse as sp; from malla import *; from scipy.spatial import cKDTree, ConvexHull
su=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); gau=lambda x,c,w:np.exp(-((x-c)/w)**2); gt=lambda t,c,w:np.exp(-(((t-c+180)%360-180)/w)**2)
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
def deQuien(M):
    """músculo de cada punto de la base"""
    nc=M.r['cuerpo']; o=np.zeros(len(M.B),int); v0=np.where(M.bx<128,M.ba[:,0],M.ba[:,1]); o[v0]=M.por[:nc]; return o
def delBrazo(M):
    """0..1: cuánto cuelga cada punto de la base de los huesos del brazo; el costado y el dorsal, nada"""
    nc=M.r['cuerpo']; h=np.array([('uparm' in n or 'lowarm' in n or 'wrist' in n) for n in M.r['piel']]); w=(M.peso[:nc,4:]*h[M.peso[:nc,:4]]).sum(1)/255.; o=np.zeros(len(M.B)); c=np.zeros(len(M.B)); [(np.add.at(o,M.ba[:,j],w),np.add.at(c,M.ba[:,j],1)) for j in(0,1)]; return o/np.maximum(c,1)
def tejido(M):
    """las caras de la malla densa, contadas sobre los puntos de la base (las del fichero son solo las de antes de partirla)"""
    nc=M.r['cuerpo']; v0=np.where(M.bx<128,M.ba[:,0],M.ba[:,1]).astype(int); T=M.tri.astype(int); T=v0[T[(T<nc).all(1)]]; return T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
def red(M):
    F=tejido(M); n=len(M.B); E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); G.data[:]=1; g=np.asarray(G.sum(1)).ravel(); return sp.diags(1/np.maximum(g,1))@G+sp.diags((g==0).astype(float))
def zonas(M):
    """dónde están en el fichero las correcciones por postura: [puntos, desplazamiento del bloque, k, p]"""
    r=M.r; o=M.of['bx'][0]+r['cuerpo']; o+=-o&3; q,w=r['filas'],r['pesos']; al=lambda n:n+(-n&3); o+=al(q*2); o+=q*4; o+=al(q*2); o+=al(w*2); o+=al(w*2); s=[]
    for z in r['zonas']: p=np.frombuffer(M.b,'<u2',z['p'],o).copy(); o+=al(z['p']*2)+z['k']*4+z['a']*z['k']*4; s.append((p.astype(int),o,z['k'],z['p'])); o+=al(z['k']*z['p']*3)
    assert o+al(r.get('madres',0)*4)==len(M.b),(o,len(M.b)); return s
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
