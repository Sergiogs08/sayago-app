"""Oclusión por vértice, a dos distancias, con Embree. uso: luz.py piezas.npz salida.npz [suelto]
suelto: cada miembro por su cuenta, para el maniquí que se mueve"""
import sys,time,numpy as np; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh; from multiprocessing import Pool
D=np.load(sys.argv[1]); V,F=D['v'].astype('f4'),D['f'].astype('i4')
n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
for a in range(3):
    for e in range(3): N[:,e]+=np.bincount(F[:,a],n[:,e],len(V))
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
nomb=[str(x) for x in D['nomb']]; pz=D['p'].astype(int); BR=[nomb.index(k) for k in ('biceps_larga','biceps_corta','braquial','braquiorradial','triceps_larga','triceps_lateral','triceps_medial','flexores','extensores')]; ax=np.abs(V[:,0]); en_brazo=np.isin(pz,BR)|(np.isin(pz,[nomb.index(k) for k in ('hueso','tendon','piel','fondo','relleno')])&(ax>.175)&(V[:,2]>.7)&(V[:,2]<1.33)); FB=en_brazo[F].any(1); FD=np.isin(pz[F[:,0]],[nomb.index(k) for k in ('delt_anterior','delt_lateral','delt_posterior')]); xm=V[F].mean(1); BA=xm[:,2]<.77
def tarea(q):
    a,b,mod=q; esc=rs.EmbreeScene(); TriangleMesh(esc,V[F if mod==0 else F[FB|FD] if mod==1 else F[~FB&~(BA&(xm[:,0]<0))] if mod==2 else F[~FB&~(BA&(xm[:,0]>0))]]); r=np.random.default_rng(a); K=40 if mod==0 else 28; ce=np.zeros(b-a); le=np.zeros(b-a); p,m=V[a:b],N[a:b]
    for k in range(K):
        d=r.standard_normal(p.shape).astype('f4'); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d*.999+m; d/=np.linalg.norm(d,axis=1,keepdims=True); t=esc.run((p+m*.0006).astype('f4'),d.astype('f4'),dists=np.full(len(p),.12,'f4'),query='DISTANCE'); ce+=np.clip(t/.022,0,1); le+=np.clip(t/.10,0,1)
    return ce/K,le/K
if __name__=='__main__':
    t0=time.time(); su=len(sys.argv)>3; c=np.linspace(0,len(V),5).astype(int)
    with Pool(4) as po:
        if su:
            R=[]
            for m in (1,2,3): r=po.map(tarea,[(a,b,m) for a,b in zip(c[:-1],c[1:])]); R.append((np.concatenate([x[0] for x in r]),np.concatenate([x[1] for x in r])))
            q=np.where(en_brazo,0,np.where(V[:,0]>=0,1,2)); ce,le=(np.choose(q,[r[k] for r in R]) for k in (0,1))
        else: R=po.map(tarea,[(a,b,0) for a,b in zip(c[:-1],c[1:])]); ce,le=np.concatenate([x[0] for x in R]),np.concatenate([x[1] for x in R])
    np.savez(sys.argv[2],cerca=ce.astype('f4'),lejos=le.astype('f4')); print(time.time()-t0,np.percentile(ce,[5,25,50,90]),np.percentile(le,[5,25,50,90]))
