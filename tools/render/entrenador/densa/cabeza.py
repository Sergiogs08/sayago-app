"""Cuello y fondo del cráneo a partir de dos cabezas escaneadas; las facciones no se tocan. `posa` ajusta cada escaneo a las medidas de la figura (base/cabeza-posada.npz ya lo guarda) y `mezcla` lo une a la cara. Para volver a posar: cabeza.py entrada.bin, con cabeza.ply y cabeza2.ply al lado"""
from forma import *; from atl import BASE,PUB; import trimesh; from scipy.interpolate import RBFInterpolator
OJ=np.array([.365,8.255,1.42])
# cada cabeza: escala de ancho y de fondo, centro, párpado (altura y fondo), alturas y anchos de más, y ensanche de boca y nariz
CAB=[dict(f='cabeza.ply',ux=.857,uz=.857,cx=-.06,z0=1.27,boca=(7.15,.06),nariz=(7.6,.05),
  Y=[(4.3,5.0),(6.2,6.60),(6.6,6.95),(6.75,7.07),(7.15,7.40),(7.47,7.745),(7.95,8.235),(8.07,8.33),(8.3,8.50),(8.8,8.95),(9.45,9.50)],AN=[(6.0,1.0),(6.6,1.05),(6.95,1.10),(7.3,1.09),(7.7,1.03),(8.0,1.0),(8.4,.97),(9.0,.98),(9.5,1.0)]),
 dict(f='cabeza2.ply',ux=.716,uz=.79,cx=0,z0=1.27,boca=(6.75,-.05),nariz=(7.15,.0),
  Y=[(3.0,4.6),(5.6,6.60),(6.05,6.94),(6.3,7.09),(6.75,7.40),(7.02,7.745),(7.28,7.88),(7.8,8.235),(7.88,8.33),(8.18,8.50),(8.7,8.92),(9.45,9.50)],AN=[(5.0,1.1),(6.0,1.10),(6.5,1.13),(6.9,1.10),(7.4,1.02),(7.8,1.0),(8.4,1.02),(9.0,1.05),(9.5,1.05)])]
def lleva(X,c):
    """de una cabeza a las medidas de la figura"""
    X=X-[c['cx'],0,0]; y=np.interp(X[:,1],*np.array(c['Y']).T); x=X[:,0]*c['ux']*np.interp(X[:,1],*np.array(c['AN']).T); z=OJ[2]+(X[:,2]-c['z0'])*c['uz']
    bo=np.exp(-(X[:,0]/.45)**4)*np.exp(-((X[:,1]-c['boca'][0])/.22)**2)*su(1.0,1.3,X[:,2]); x*=1+c['boca'][1]*bo; n=c['nariz']; na=np.exp(-(X[:,0]/.30)**4)*su(.5,.15,np.abs(X[:,1]-n[0]))*su(1.25,1.45,X[:,2]); x*=1+n[1]*na; z+=n[1]*na
    return np.c_[x,y,z]
def simetrica(m,pt=.75):
    """la mitad de cada lado, casi igualadas"""
    v=m.vertices; e=v*[-1,1,1]; q,d,_=trimesh.proximity.closest_point(m,e); return q*[-1,1,1]
def puntos(m,L):
    o=np.array([(x,y,5.) for x,y in L]); loc,i,_=m.ray.intersects_location(o,np.tile([0,0,-1.],(len(o),1)),multiple_hits=False); r=np.full((len(o),3),np.nan); r[i]=loc; return r
def lateral(m,L):
    """silueta: el punto más a la derecha a la altura y y el fondo z"""
    o=np.array([(5.,y,z) for y,z in L]); loc,i,_=m.ray.intersects_location(o,np.tile([-1.,0,0],(len(o),1)),multiple_hits=False); r=np.full((len(o),3),np.nan); r[i]=loc; return r
def malla(M,V=None):
    nc=M.r['cuerpo']; T=M.tri.astype(int); T=T[(T<nc).all(1)]; V=M.V if V is None else V; k=(V[T,1]>5.6).all(1); return trimesh.Trimesh(V[:nc],T[k],process=True)
def ojo(X): return su(1.75,1.05,np.sqrt(((np.abs(X[:,0])-.345)/.30)**2+((X[:,1]-8.235)/.17)**2+((X[:,2]-1.42)/.45)**2))      # 1 en párpados y ojos
def ore(P): return su(.70,.84,np.abs(P[:,0]))*su(7.62,7.78,P[:,1])*su(8.75,8.62,P[:,1])*su(.70,.60,P[:,2])*su(-.35,-.15,P[:,2])
def cuello(P):
    """0..1: por debajo de la nuca solo se toca el cuello; el trapecio y la espalda se quedan"""
    return su(6.45,6.90,P[:,1])*(1-su(7.35,6.95,P[:,1])*np.maximum(su(.70,.95,np.abs(P[:,0])),su(-.05,-.35,P[:,2])))
def posa(M,c,G,F,a):
    s=trimesh.load(c['f']); s=trimesh.Trimesh(lleva(s.vertices,c),s.faces); s=s.subdivide() if len(s.faces)<60000 else s; s.vertices=.5*(s.vertices+simetrica(s)); s=trimesh.Trimesh(s.vertices,s.faces)
    ce=[((0,7.10),(0,7.07)),((0,7.24),(0,7.20)),((0,7.40),(0,7.33)),((0,7.47),(0,7.40)),((0,7.53),(0,7.47)),((0,7.73),(0,7.745)),((0,7.83),(0,7.87)),((0,8.05),(0,8.08)),((0,8.27),(0,8.32)),((0,8.48),(0,8.50)),((0,8.9),(0,8.90))]
    la=[((.24,7.49),(.292,7.385)),((.17,7.80),(.205,7.80)),((.36,8.48),(.38,8.50)),((.36,7.95),(.36,7.95)),((.5,7.6),(.55,7.55)),((.3,7.15),(.34,7.12)),((.5,8.85),(.5,8.87))]
    A=np.r_[puntos(a,[p for p,_ in ce]),puntos(a,[p for p,_ in la])]; B=np.r_[puntos(s,[p for _,p in ce]),puntos(s,[p for _,p in la])]
    pe=[((7.3,.6),(7.22,.45)),((7.6,.8),(7.6,.7)),((8.6,.0),(8.6,-.3)),((9.1,.2),(9.05,.1)),((8.6,.7),(8.6,.7)),((8.0,1.0),(8.0,1.0)),((7.0,.2),(7.0,.2))]
    A=np.r_[A,lateral(a,[p for p,_ in pe])]; B=np.r_[B,lateral(s,[p for _,p in pe])]
    at=lambda m,L:np.array([m.ray.intersects_location([(0,y,-5.)],[(0,0,1.)],multiple_hits=False)[0][0] for y in L]); A=np.r_[A,at(a,(7.6,8.0,8.5,9.0)),[[0,a.bounds[1][1],.6]]]; B=np.r_[B,at(s,(7.6,8.0,8.5,9.0)),[[0,9.50,.35]]]
    A=np.r_[A,[[.86,8.55,.42],[.84,7.88,.45],[.98,8.3,.2],[.84,8.2,.55]]]; B=np.r_[B,[[.90,8.56,.32],[.88,7.80,.36],[1.02,8.3,.08],[.88,8.2,.46]]]           # oreja: entera, sin deformarla
    A=np.r_[A,[(0,7.04,1.42),(0,7.02,1.11),(0,7.10,.81),(0,6.93,.67),(0,6.73,.65)]]; B=np.r_[B,[(0,6.93,1.50),(0,6.80,1.24),(0,6.72,1.00),(0,6.55,.88),(0,6.45,.82)]]     # bajo la barbilla
    ok=np.isfinite(A).all(1)&np.isfinite(B).all(1); print('puntos perdidos',np.flatnonzero(~ok)); A,B=A[ok],B[ok]
    fx=[(x,y,1.42) for x in(.10,.2,.36,.52,.6) for y in(8.12,8.25,8.36)]+[(.3,6.25,.78),(0,6.25,.85),(.8,6.4,.3),(.6,6.5,-.6),(0,6.5,-.8),(0,7.0,-.5),(1.2,6.6,0),(.95,6.85,-.1)]          # los ojos no se mueven; el tronco, tampoco
    A=np.r_[A,fx]; B=np.r_[B,fx]; k=A[:,0]>.02; A=np.r_[A,A[k]*[-1,1,1]]; B=np.r_[B,B[k]*[-1,1,1]]; f=RBFInterpolator(A,B-A,kernel='thin_plate_spline',smoothing=2e-3)
    X=M.B.copy(); w=su(6.30,6.60,X[:,1]); k=w>0; X[k]+=f(X[k])*(w[k]*(1-ojo(X[k])))[:,None]
    w=cuello(X)*(1-ojo(M.B))*(1-ore(X)); k=np.flatnonzero(w>.001)
    for v in range(7):
        n=normales(X,F); p,d,t=trimesh.proximity.closest_point(s,X[k]); bi=su(-.1,.4,(s.face_normals[t]*n[k]).sum(1))*su(.45,.25,d); D=np.zeros_like(X); D[k]=(p-X[k])*(w[k]*bi)[:,None]
        for _ in range((14,10,7,4,3,2,1)[v]): D=.35*D+.65*(G@D)
        D*=np.minimum(1,w*4)[:,None]; X=X+D
    print(c['f'],'separación media mm',(d*w[k]).mean()*100); return X,w
def luz(M):
    """cuánta luz llega a cada punto, contada con rayos sobre la forma nueva (cabeza, cuello y brazos)"""
    m=trimesh.Trimesh(M.B,tejido(M),process=False); n=normales(M.B,tejido(M)); az=np.random.default_rng(3); K=40; u,v=az.random((2,K)); r=np.sqrt(u); e=np.c_[r*np.cos(6.2832*v),r*np.sin(6.2832*v),np.sqrt(1-u)]; h=np.where(np.abs(n[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); t=np.cross(h,n); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; b=np.cross(n,t)
    c=np.zeros(len(M.B)); O=M.B+n*.02
    for q in e: d=t*q[0]+b*q[1]+n*q[2]; it,ir,loc=m.ray.intersects_id(O,d,multiple_hits=False,return_locations=True); c[ir]+=np.exp(-np.linalg.norm(loc-O[ir],axis=1)/.9)
    a=1-c/K; G=red(M)
    for _ in range(3): a=.5*a+.5*(G@a)
    nc=M.r['cuerpo']; b_=M.bx/255.; av=a[M.ba[:,0]]*(1-b_)+a[M.ba[:,1]]*b_; V=M.V[:nc]; vi=M.trato[:nc,0]/255.; k=(M.por[:nc]!=0)&(V[:,1]>2)&(V[:,1]<6)&(np.abs(V[:,0])<1.5); p=np.polyfit(av[k],vi[k],1); print('luz: ajuste',p.round(2),'parecido',np.corrcoef(av[k],vi[k])[0,1].round(2))
    w=np.maximum(su(5.95,6.2,V[:,1])*(1-facciones(V)),su(1.6,1.9,np.abs(V[:,0]))); M.trato[:nc,0]=np.round(255*np.clip(vi*(1-w)+w*(p[0]*av+p[1]),0,1)); M.pon('trato',M.trato)
def facciones(P):
    """1 en la cara elegida por Sergio, que no se toca: frente, ojos, nariz, boca, pómulo y barbilla"""
    y,z=P[:,1],P[:,2]; ax=np.abs(P[:,0]); k=su(7.32,7.10,y); return su(.10,.62,z+.30*su(8.8,9.2,y))*(1-k)+k*np.maximum(su(.80,1.25,z),.55*su(.3,.6,z))*su(6.45,6.8,y)
def mezcla(M,X1,X2,w,sal,q):
    G=red(M); F=tejido(M); nc=M.r['cuerpo']; b=(M.bx/255.)[:,None]; X=X1*(1-q)+X2*q; c=facciones(M.B)
    X=X*(1-c)[:,None]+M.B*c[:,None]; ju=np.maximum(np.clip(4*c*(1-c),0,1),su(7.12,7.0,M.B[:,1])*su(.5,.8,M.B[:,2])*.6)*su(6.35,6.6,M.B[:,1])*(1-ojo(M.B))*(1-ore(X))                     # la cara, la de siempre; la unión con el cráneo y el cuello, fundida
    for _ in range(45): X=X+(.5*ju)[:,None]*(G@X-X)
    z=su(6.3,6.8,X[:,1])*(1-ojo(M.B))*(1-c); cal=(1-c)*su(8.75,8.95,X[:,1]+.25*su(.6,-.2,X[:,2]))*(1-ore(X))
    for i in range(30): h=(.6*z if i<3 else 0)+cal*(i>=3); X=X+(.5*h)[:,None]*(G@X-X); X=X-(.5*h)[:,None]*(G@X-X)*1.02
    cr=su(8.62,8.9,X[:,1])*(1-ore(X))*su(1.05,.8,X[:,2])
    kk=np.flatnonzero((X[:,1]>8.55)&(np.abs(X[:,0])<.86)&(ore(X)<.1)); hu=trimesh.convex.convex_hull(X[kk]); ce_=np.array([0,8.3,.35]); di=X[kk]-ce_; L_=np.linalg.norm(di,axis=1,keepdims=True); di/=L_; loc,ir,_=hu.ray.intersects_location(np.repeat(ce_[None],len(kk),0),di,multiple_hits=False); s_=np.zeros(len(X)); s_[kk[ir]]=np.linalg.norm(loc-ce_,axis=1)-L_[ir,0]; s_=np.clip(s_,0,.35)*cr                 # la coronilla, sin vaguada entre la parte de antes y la nueva
    for _ in range(12): s_=.5*s_+.5*(G@s_)
    X[kk]+=di*s_[kk][:,None]
    ba_=su(7.65,7.35,X[:,1])*su(6.35,6.6,X[:,1])*su(.45,.2,X[:,2])*su(1.35,1.1,np.abs(X[:,0]))*(1-ore(X))
    for _ in range(22): X=X+(.5*ba_)[:,None]*(G@X-X)                 # el cuello entra en el trapecio sin pozo
    ga2=np.exp(-((X[:,1]-6.18)/.16)**4)*su(.45,.25,np.abs(X[:,0]))*su(.3,.6,X[:,2])
    for _ in range(25): X=X+(.5*ga2)[:,None]*(G@X-X)
    o=ore(X); X[:,0]=np.where(np.abs(X[:,0])>.80,np.sign(X[:,0])*(.80+(np.abs(X[:,0])-.80)*(1-.28*o)),X[:,0]); an=4*o*(1-o)*(np.abs(X[:,0])<.93)                 # orejas menos separadas y sin escalón al nacer
    ga=su(6.28,6.48,X[:,1])*su(6.85,6.6,X[:,1])*su(.7,.4,np.abs(X[:,0]))*su(.2,.5,X[:,2])
    for _ in range(40): X=X+(.5*np.maximum(ga,.6*an))[:,None]*(G@X-X)
    DB=X-M.B; DV=np.zeros_like(M.V); DV[:nc]=DB[M.ba[:,0]]*(1-b)+DB[M.ba[:,1]]*b
    ph=np.flatnonzero((np.arange(len(M.V))>=nc)&(M.V[:,1]>6.9)&(ojo(M.V)<.01)); d,j=cKDTree(M.V[:nc]).query(M.V[ph],6); w6=1/(d+.02)**2; DV[ph]=(DV[j]*w6[...,None]).sum(1)/w6.sum(1)[:,None]          # el pelo va con la piel de debajo
    nB=normales(X,F); nN=np.zeros_like(M.V); nN[:nc]=nB[M.ba[:,0]]*(1-b)+nB[M.ba[:,1]]*b; nv=np.zeros(len(M.V)); w=np.maximum(w*(1-c),np.maximum(ba_,ga2)); nv[:nc]=(w[M.ba[:,0]]*(1-b[:,0])+w[M.ba[:,1]]*b[:,0]); mueve(M,DB,DV,None,nv,nN); luz(M); M.guarda(sal); print('mueve hasta',np.linalg.norm(DB,axis=1).max()*10,'cm')
if __name__=='__main__':
    M=Malla(sys.argv[1]); a=malla(M); G=red(M); F=tejido(M); R=[posa(M,c,G,F,a) for c in CAB]; np.savez_compressed(BASE+'cabeza-posada.npz',X1=R[0][0].astype('f4'),X2=R[1][0].astype('f4'),w=np.maximum(R[0][1],R[1][1]).astype('f4'))
