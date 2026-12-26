"""Atlas: para cada téxel, triángulo y baricéntricas; de ahí, piel fotográfica (MakeHuman CC0), músculo y fibra (escultura) y normal fina."""
import os; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../')
import bpy,sys; sys.path.insert(0,sys.argv[1]); from musculo import *; from PIL import Image; from multiprocessing import Pool; import time
TAM=2048; m1=np.load(AQ_+'/m1.npz'); V,F,bi,bw=m1['V'],m1['F'],m1['bi'],m1['bw']; B1=np.load(AQ_+'/base1.npz'); UV,FT=B1['texcoords'],B1['texcoord_faces']; de=lambda A:(A[bi]*bw[...,None]).sum(1)
def raster(n):
    tri=np.full((n,n),-1,int); bar=np.zeros((n,n,3),'f4'); P=UV*n; P=np.c_[P[:,0]-.5,n-P[:,1]-.5]
    for t in range(len(FT)):
        a,b,c=P[FT[t]]; x0,y0=np.maximum(np.floor(np.minimum(np.minimum(a,b),c)).astype(int),0); x1,y1=np.minimum(np.ceil(np.maximum(np.maximum(a,b),c)).astype(int),n-1); X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-12: continue
        u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; v=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d; g=(u>=-.02)&(v>=-.02)&(u+v<=1.02); y,x=Y[g],X[g]; tri[y,x]=t; bar[y,x]=np.stack([1-u-v,u,v],-1)[g]
    from scipy.ndimage import distance_transform_edt as edt
    lleno=tri>=0; i=edt(~lleno,return_distances=False,return_indices=True); return tri[i[0],i[1]],bar[i[0],i[1]],lleno
def busca(a):
    q,Vv,Ff,Tt,Ftt=a; T=BVHTree.FromPolygons(Vv.tolist(),Ff.tolist()); o=np.zeros((len(q),2),'f4'); ti=np.zeros(len(q),int); w=np.zeros((len(q),3),'f4')
    for i,p in enumerate(q):
        h=T.find_nearest(Vector(p)); t=Ff[h[2]]; A,B,C=Vv[t]; e1,e2,r=B-A,C-A,np.array(h[0])-A; d11,d12,d22,r1,r2=e1@e1,e1@e2,e2@e2,r@e1,r@e2; D=d11*d22-d12*d12+1e-18; u=(d22*r1-d12*r2)/D; v=(d11*r2-d12*r1)/D; ti[i]=h[2]; w[i]=[1-u-v,u,v]
    return ti,w
def par(Q,Vv,Ff):
    ch=np.array_split(Q,4)
    with Pool(4) as p: r=p.map(busca,[(c,Vv,Ff,None,None) for c in ch])
    return np.concatenate([x[0] for x in r]),np.concatenate([x[1] for x in r])
if __name__=='__main__':
    t0=time.time(); tri,bar,ll=raster(TAM); print('raster',time.time()-t0,ll.mean(),flush=True)
    M=np.load(AQ_+'/mh.npz'); en=lambda A:(A[F[tri]]*bar[...,None]).sum(2).reshape(-1,3); t,w=par(en(M['X']),M['Vm'],M['Fm']); mu=(M['Tm'][M['Ft'][t]]*w[...,None]).sum(1); print('mh',time.time()-t0,flush=True)
    b,C=A.b,A.C; o=4+A.n; nv=C['v']; P,Fv,tr=viejo(); old_uv=np.frombuffer(b,'<u2',nv*2,o+nv*24).reshape(-1,2)/65535; cal=np.frombuffer(open(RAIZ+'tools/render/entrenador/base/calor15.bin','rb').read(),'u1')
    XH=np.load(AQ_+'/cuerpo.npz')['x']; t2,w2=par(en(de(XH)),P,Fv); ou=(old_uv[Fv[t2]]*w2[...,None]).sum(1); oc=(cal[Fv[t2]]*w2).sum(1); print('viejo',time.time()-t0)
    np.savez(AQ_+'/atlas.npz',tri=tri.astype('i4'),bar=bar,ll=ll,mu=mu.reshape(TAM,TAM,2).astype('f4'),ou=ou.reshape(TAM,TAM,2).astype('f4'),oc=oc.reshape(TAM,TAM).astype('f4'))
