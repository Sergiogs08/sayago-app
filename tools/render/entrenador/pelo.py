"""Pelo corto con textura: mechones guía sobre el cuero cabelludo. Dos salidas: láminas para el motor y hebras para los retratos."""
import bpy,sys,pickle; sys.path.insert(0,sys.argv[1]); from musculo import *; rng=np.random.default_rng(5)
m1=np.load(AQ_+'/m1.npz'); V,F=m1['V'],m1['F']; n=normales(V,F); O=np.array([0,167.,5.])
def linea(P):
    """altura de la línea del pelo según el giro alrededor de la cabeza, y largo del pelo en cada punto"""
    x,y,z=P.T; az=np.degrees(np.arctan2(np.abs(x),z-O[2])); L=np.interp(az,[0,20,38,50,58,66,76,84,100,118,135,180],[171.9,171.8,171.6,170.6,169.4,167.4,163.8,163.4,168.,160.5,157.,156.2])
    d=y-L; e=np.hypot((y-164.8)/3.6,(z-4.2)/3.1); o=s(1.35,.95,e)*s(6.9,7.4,np.abs(x)); d=d*(1-o)-2*o; return az,d
def largo(P):
    az,d=linea(P); y=P[:,1]; lado=s(48,70,az); atras=s(105,150,az); ar=s(170.0,174.5,y); L=4.5*(1-lado)+lado*(s(168.2,170.6,y)*1.6+2.4*ar); L=L*(1-atras)+atras*(s(158.5,165.5,y)*1.5+s(164,173,y)*2.0); L*=.45+.55*s(-.2,1.2,d); return np.where(d<0,0,L),d,az
def siembra(k,peso):
    A=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); c=V[F].mean(1); ok=(c[:,1]>155)
    w=A*ok*peso(c); i=rng.choice(len(F),k,p=w/w.sum()); r=np.sort(rng.random((k,2)),1); b=np.c_[r[:,0],r[:,1]-r[:,0],1-r[:,1]]; q=F[i]; N_=(n[q]*b[...,None]).sum(1); return (V[q]*b[...,None]).sum(1),N_/np.linalg.norm(N_,axis=1,keepdims=True)
fz=rng.normal(0,1,(9,3)); fp=rng.uniform(0,6.28,(9,2)); fk=rng.normal(0,.95,(9,3))
def ruido(P,j): return sum(np.sin(P@fk[a]+fp[a,j]) for a in range(9))/3
CO=np.array([.6,176.2,.2])
def guia(p,N,L,az,suelta=1.,K=6,var=.25):
    """camino de cada mechón: sale levantado, cae hacia delante desde la coronilla y se riza un poco"""
    r=p-CO; T=r-(r*N).sum(1)[:,None]*N; T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-6; ar=s(170.5,175,p[:,1]); T+=ar[:,None]*np.array([0,.0,.75]); T-=(T*N).sum(1)[:,None]*N; T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-6
    a=.75*ruido(p,0)*(.35+.65*ar)+rng.normal(0,var,len(p)); B=np.cross(N,T); T=T*np.cos(a)[:,None]+B*np.sin(a)[:,None]; B=np.cross(N,T); fre=s(166,173,p[:,1])*s(6,11,p[:,2]); lev=(.60+.42*ar+.22*fre+.24*ruido(p*1.4,1)*ar)*suelta; lev=np.clip(lev,.12,1.4); d=T*np.cos(lev)[:,None]+N*np.sin(lev)[:,None]; ph=rng.uniform(0,6.28,len(p)); am=(.35+.35*rng.random(len(p)))*ar; Q=[p-N*.08]; q=p.copy()
    for k in range(1,K):
        t=k/(K-1); q=q+d*(L/(K-1))[:,None]; Q.append(q.copy()); d=d+B*(am*np.cos(ph+t*5)*.55)[:,None]-N*(.30-.02*ar)[:,None]*(.5+t)+np.array([0,-.03,0]); d/=np.linalg.norm(d,axis=1,keepdims=True)
    return np.stack(Q,1),B
CASCO=BVHTree.FromPolygons(V.tolist(),F.tolist())
def fuera(Q,m0):
    """ningún mechón se mete en la cabeza"""
    for i in range(len(Q)):
        for k in range(1,Q.shape[1]):
            h=CASCO.find_nearest(Vector(Q[i,k])); g=(Vector(Q[i,k])-h[0]).dot(h[1]); mi=m0*(.35+.65*k/Q.shape[1])
            if g<mi: Q[i,k]+=np.array(h[1])*(mi-g)
    return Q
D=pickle.load(open(AQ_+'/partes.pkl','rb')); D['partes']=[q for q in D['partes'] if q['tipo']!='pelo']; h=ij_=None
vs,ns,uvs,fs=[],[],[],[]; base=0; G=[]
for capa,(k,sl,an,fl,mo) in enumerate(((760,.45,.46,.62,.18),(900,1.,.34,1.,.35))):
    p,N=siembra(k,lambda c:np.where(largo(c)[0]>.6,np.where(capa==0,1,s(171,174,c[:,1])*1.3+.12),0)); L,d,az=largo(p); L=L*fl*rng.uniform(.75,1.15,k); Q,B=guia(p,N,L,az,sl); Q=fuera(Q,mo); G.append((Q,B,L,N)); K=Q.shape[1]
    t=np.linspace(0,1,K); w=an*np.array([.85,1.,.92,.70,.40,.0]); w=w[None]*np.clip(L/3,.45,1.1)[:,None]*rng.uniform(.75,1.2,(k,1)); tg=np.gradient(Q,axis=1); tg/=np.linalg.norm(tg,axis=2,keepdims=True)+1e-9; nor=np.cross(np.repeat(B[:,None],K,1),tg); nor*=np.sign((nor*N[:,None]).sum(2,keepdims=True)+1e-9); nor/=np.linalg.norm(nor,axis=2,keepdims=True)+1e-9; bi=np.cross(tg,nor); az_=rng.random(k)
    for q in range(k):
        # nuca rapada: ahí el pelo va pintado; un mechón de medio centímetro se ve como una mancha
        if az[q]>100 and L[q]<1.25: continue
        for r in range(K):
            c=Q[q,r]; 
            for sgn,al in ((-1,-.35),(0,.12),(1,-.35)):
                if r==K-1 and sgn: continue
                vs.append(c+bi[q,r]*w[q,r]*.5*sgn+nor[q,r]*w[q,r]*al*.6); m=nor[q,r]*.55+bi[q,r]*sgn*.45+N[q]*.8; ns.append(m/np.linalg.norm(m)); uvs.append(((sgn+1)*.5*.9+.05+int(az_[q]*61),t[r]*.98+.01))
        for r in range(K-2):
            a=base+r*3
            for e in (0,1): fs+=[(a+e,a+e+1,a+e+3),(a+e+1,a+e+4,a+e+3)]
        a=base+(K-2)*3; fs+=[(a,a+1,a+3),(a+1,a+2,a+3)]; base+=(K-1)*3+1
from rigsay import ij
vs=np.array(vs); vs[:,1]-=1.5; f=np.array(fs); nn=np.array(ns); g=np.cross(vs[f[:,1]]-vs[f[:,0]],vs[f[:,2]]-vs[f[:,0]]); m=(g*nn[f[:,0]]).sum(1)<0; f[m]=f[m][:,::-1]
D['partes'].append(dict(tipo='pelo',v=vs,f=f,uv=np.array(uvs),hi=np.tile([ij['c_head'],0,0,0],(len(vs),1)),hw=np.tile([1.,0,0,0],(len(vs),1)),ba=None,bp=None,n=nn)); print('pelo',len(vs),'puntos',len(f),'caras'); pickle.dump(D,open(AQ_+'/partes.pkl','wb'))
# hebras para retrato: alrededor de cada guía larga
p,N=siembra(34000,lambda c:np.where(largo(c)[0]>.15,1,0)); L,d,az=largo(p); 
Q0,_=guia(p,N,L*rng.uniform(.6,1.1,len(p)),az,.8,K=7,var=.16); Gq=np.concatenate([g[0] for g in G[1:]]+[G[0][0]]); 
from scipy.interpolate import interp1d
Gq=interp1d(np.linspace(0,1,6),Gq,axis=1)(np.linspace(0,1,7)); dd,j=cKDTree(Gq[:,0]).query(p); t=np.linspace(0,1,7)[None,:,None]; ag=.80*s(1.0,2.4,L)[:,None,None]; Q1=p[:,None]+(Gq[j]-Gq[j][:,:1])*(np.clip(L/np.linalg.norm(Gq[j]-np.roll(Gq[j],1,1),axis=2)[:,1:].sum(1),.4,1.2))[:,None,None]; Q=Q0*(1-ag*t**.5)+(Q1+(Gq[j][:,:1]-p[:,None])*.62*t)*ag*t**.5; Q=fuera(Q,.12); Q[...,1]-=1.5; np.save(AQ_+'/hebras.npy',Q.astype('f4')); print('hebras',len(Q))
