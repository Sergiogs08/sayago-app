"""Cuerpo de alta resolución en el reposo del motor + volumen y corte muscular de la escultura anatómica, bajo la piel."""
import bpy,sys,json,os,numpy as np; AQ_=sys.argv[1]; sys.path.insert(0,AQ_); from cuerpo import *; import ajusta as A
from scipy import sparse; from scipy.spatial import cKDTree; from mathutils.bvhtree import BVHTree; from mathutils import Vector
p=np.load(AQ_+'/pose.npy'); s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lod0(ide):
    B=Cuerpo(0); jp=junt(p); a=activa(jp); k=np.flatnonzero(a>1e-5); fn=AQ_+'/corr0_pose.npy'
    if not os.path.exists(fn): C=np.load(AQ_+'/act/lod0.npz')['corrective_blendshapes']; np.save(fn,np.tensordot(a[k],C[k],1))
    cd=np.load(AQ_+'/cara_delta.npz'); ide=ide.copy(); ide[20:40]=cd['ide']; g=grafo(B.f,len(cd['DH'])); DH=cd['DH'].copy(); [DH.__iadd__(.5*(g@DH-DH)) for _ in range(40)]; V=B.forma(ide)+DH+np.load(fn); return B,B.pon(V,p,False)[0]
def viejo():
    b,C=A.b,A.C; n=A.n; o=4+n; P=np.frombuffer(b,'<i2',C['v']*4,o).reshape(-1,4)[:,:3]*C['escala']/32767; tr=np.frombuffer(b,'u1',C['v']*4,o+C['v']*16).reshape(-1,4); F=np.frombuffer(b,'<u4' if C['ancho']==4 else '<u2',C['t']*3,o+C['v']*28).reshape(-1,3).astype(int); return (P-[0,C['suelo'],0])*10,F[(tr[F,2]!=228).all(1)],tr
def normales(V,f): n=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); o=np.stack([sum(np.bincount(f[:,k],n[:,q],len(V)) for k in range(3)) for q in range(3)],1); return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
def grafo(f,N): e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]; e=np.r_[e,e[:,::-1]]; G=sparse.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)); G.data[:]=1; return sparse.diags(1/np.asarray(G.sum(1)).ravel().clip(1))@G
if __name__=='__main__':
    ide=np.zeros(45); ide[:3]=(-1.25,-1.9,-2.6); B,V=lod0(ide); f=B.f; N=len(V); G=grafo(f,N); n=normales(V,f)
    P,F,tr=viejo(); print('viejo',len(F)); T=BVHTree.FromPolygons(P.tolist(),F.tolist()); nv=normales(P,F); d=np.zeros(N); w=np.zeros(N)
    for i in range(N):
        o=Vector(V[i]); q=Vector(n[i]); mej=None
        for sg in (1,-1):
            h=T.ray_cast(o-q*sg*.05,q*sg,5.5)
            if h[0] is not None and h[1].dot(q)>.45 and (mej is None or h[3]<abs(mej)): mej=sg*h[3]
        if mej is not None: d[i]=mej; w[i]=1
    np.savez(AQ_+'/dist.npz',d=d,w=w,V=V,ide=ide); print('con pareja',w.mean(),np.percentile(d[w>0],[1,25,50,75,99]).round(2))
