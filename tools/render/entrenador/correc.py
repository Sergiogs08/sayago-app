"""Correcciones por postura de MHR, reducidas por zonas. Exactas en la activación; la base sale de las posturas de la biblioteca."""
import sys; sys.path.insert(0,sys.argv[1]); from rigsay import *; import time
m1=np.load(AQ+'/m1.npz'); V=m1['V']; N=len(V); B1=np.load(AQ+'/base1.npz'); I,W=B1['skin_indices'],B1['skin_weights'].astype(float)
# cuatro huesos por punto
o=np.argsort(-W,1)[:,:4]; I4=np.take_along_axis(I,o,1); W4=np.take_along_axis(W,o,1); print('peso que se queda con 4:',np.percentile(W4.sum(1),[0,1,5]).round(3)); W4/=W4.sum(1,keepdims=True)
C=np.load(AQ+'/corr1.npy',mmap_mode='r'); ex=Piel(V,I,W); 
SI=R['0.sparse_indices']; SW=R['0.sparse_weight']; 
def zona(j):
    n=NJ[j]
    if n[:2] in ('l_','r_'):
        l=n[0]
        if any(k in n for k in ('thumb','index','middle','ring','pinky')) : return l+'mano'
        if any(k in n for k in ('clavicle','arm','wrist')): return l+'brazo'
        if any(k in n for k in ('leg','foot','talo','subtalar','transverse','ball')): return l+'pierna'
        return None
    return 'tronco' if n.startswith('c_spine') or n in('c_neck','c_head') or 'neck' in n else None
ZO={}; 
for j in range(2,127): ZO.setdefault(zona(j),[]).extend(range((j-2)*24,(j-1)*24))
print({k:len(v)//24 for k,v in ZO.items()})
# activaciones de todas las posturas, y las espejadas
t0=time.time(); act=[]; geo=[]
for i in range(0,len(IDS)): G,X=globales(EQ[i],EP[i]); jp=parametros(G); act.append(activa(jp)); geo.append((G,X,jp))
act=np.array(act)-activa(JP0); print('posturas',len(act),time.time()-t0)
import pickle; pickle.dump((geo,act),open(AQ+'/geo.pkl','wb'))
M0=ex.M0; sal={}
for z,idx in ZO.items():
    if z is None: continue
    Cz=np.asarray(C[idx]).reshape(len(idx),-1); Cz=np.einsum('nij,anj->ani',M0,Cz.reshape(len(idx),N,3)).astype('f4'); Ax=act[:,idx]; viva=np.flatnonzero(np.abs(Ax).max(0)>1e-6); Az=Ax[:,viva]; Cv=Cz[viva].reshape(len(viva),-1)
    gr=Cv@Cv.T; # PCA en el espacio de activaciones: Y=A C ; Y Y^T = A gr A^T
    U,s_,_=np.linalg.svd(Az@np.linalg.cholesky(gr+1e-6*np.trace(gr)/len(gr)*np.eye(len(gr))),full_matrices=False); 
    res=[]
    for K in (4,8,12,16):
        Bk=(U[:,:K].T@Az)@Cv; q,_=np.linalg.qr(Bk.T); q=q.T; co=Az@(Cv@q.T); mx=[]
        for i in range(0,len(Az),37): e=(Az[i]@Cv-co[i]@q).reshape(N,3); mx.append(np.linalg.norm(e,axis=1).max())
        res.append((K,np.percentile(mx,[50,95,100]).round(2)))
    tam=np.linalg.norm((Az@Cv if 0 else np.abs(Az).max(0)@np.abs(Cv)).reshape(N,3),axis=1); print(z,'vivas',len(viva),'puntos',(tam>.05).sum(),'error cm',res,flush=True)
