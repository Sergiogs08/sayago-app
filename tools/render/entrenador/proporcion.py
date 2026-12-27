"""Proporciones de un hombre de 1,75 m y 85 kg con mucho músculo: hombro y brazo menos anchos, cintura y cuello con cuerpo, cabeza de 7,5 alturas.
Las articulaciones no se mueven, así que ningún ejercicio cambia. Lee `m1_base.npz` y escribe `m1.npz`. uso: proporcion.py AQ"""
import sys; from rigsay import *
M=dict(np.load(AQ+'/m1_base.npz')); X=M['V'].astype(float).copy(); F=M['F']; n=len(X); B1=np.load(AQ+'/base1.npz'); I,W=B1['skin_indices'],B1['skin_weights'].astype(float)
import scipy.sparse as sp; E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A_=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); A_.data[:]=1; G_=sp.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); g=lambda x,c,w:np.exp(-((x-c)/w)**2)
def peso(f,q=6):
    k=np.array([bool(f(j)) for j in NJ]); w=(W*k[I]).sum(1)
    for _ in range(q): w=.5*w+.5*(G_@w)
    return w
j=lambda q:T0[ij[q]]; sg=np.where(X[:,0]>=0,1,-1.); Y=X*np.c_[sg,np.ones(n),np.ones(n)]; D=np.zeros_like(Y)
def radial(w,a,b,k):
    """encoge o engorda alrededor de un hueso; k(t) da la escala a lo largo"""
    u=b-a; L=np.linalg.norm(u); u=u/L; d=Y-a; t=d@u/L; r=d-np.outer(d@u,u); return r*((k(t)-1)*w)[:,None]
PR=dict(hombro=.68,brazo=.90,ante=.955,pecho=.925,cintura=1.085,cintz=1.07,cuello=1.33,trap=2.0,cabeza=1.055,baja=1.3,gemelo=.95,muslo=1.03); PR.update(json.loads(sys.argv[2]) if len(sys.argv)>2 else {})
up=peso(lambda q:'uparm' in q); lo=peso(lambda q:'lowarm' in q); t0=lambda t:PR['hombro']+(PR['brazo']-PR['hombro'])*s(.15,.62,t)+(.99-PR['brazo'])*s(.8,1.05,t)
D+=radial(up,j('l_uparm'),j('l_lowarm'),t0)+radial(lo,j('l_lowarm'),j('l_wrist'),lambda t:.99+(PR['ante']-.99)*np.exp(-((t-.32)/.28)**2))
D+=radial(peso(lambda q:'lowleg' in q),j('l_lowleg'),j('l_foot'),lambda t:1+(PR['gemelo']-1)*np.exp(-((t-.3)/.28)**2))+radial(peso(lambda q:'upleg' in q),j('l_upleg'),j('l_lowleg'),lambda t:1+(PR['muslo']-1)*np.exp(-((t-.45)/.3)**2))
tr=peso(lambda q:'spine' in q or 'clavicle' in q or q=='root'); x,y,z=Y.T
D[:,0]+=tr*(x*(PR['pecho']-1)*s(120,128,y)*s(150,144,y)*s(4,15,x)+x*(PR['cintura']-1)*g(y,109,9.5)); D[:,2]+=tr*(z-1.5)*(PR['cintz']-1)*g(y,109,9.5)
cu=peso(lambda q:'c_neck' in q,10); ce=peso(lambda q:q=='c_head' or (PA[ij[q]]>=0 and ij[q]>ij['c_head'] and (q.startswith('c_') or 'eye' in q)),4)
D[:,0]+=cu*x*(PR['cuello']-1); D[:,1]+=PR['trap']*g(x,8.2,3.6)*g(y,147,4.2)*s(6,1,z)
c=np.array([0,156.5,3.]); D+=ce[:,None]*((Y-c)*(PR['cabeza']-1)-[0,PR['baja'],0]); D[:,1]-=cu*PR['baja']*.5
for _ in range(3): D=.4*D+.6*(G_@D)
# codo: el olécranon salía como un pico
Z_=Y+D; ro=np.exp(-(np.linalg.norm(Z_-(j('l_lowarm')+[0,0,-3.5]),axis=1)/5.2)**2)[:,None]
for _ in range(14): Z_=Z_+.55*ro*(G_@Z_-Z_)
D=Z_-Y
D[np.abs(x)<1e-4,0]=0; X+=D*np.c_[sg,np.ones(n),np.ones(n)]; print('mayor cambio',np.linalg.norm(D,axis=1).max().round(2),'cm; alto',X[:,1].max().round(1)); M['V']=X.astype(M['V'].dtype); np.savez(AQ+'/m1.npz',**M)
