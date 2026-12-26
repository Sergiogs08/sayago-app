"""MHR (Meta, Apache 2.0) en numpy: forma, postura y corrección por postura."""
import sys, numpy as np, os
AQ=sys.argv[1]; R=dict(np.load(AQ+'/act/rig.npz')); NP=[str(x) for x in R['parameter_names']]; NJ=[str(x) for x in R['joint_names']]; PA=R['joint_parents']; ip={n:i for i,n in enumerate(NP)}; ij={n:i for i,n in enumerate(NJ)}
def qm(a,b): x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0); return np.stack((w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2),-1)
def gi(q,v): a=q[...,:3]; w=q[...,3:]; c=np.cross(a,v); return v+2*(w*c+np.cross(a,c))
def eu(e): r,p,y=np.moveaxis(e,-1,0); cy,sy,cp,sp,cr,sr=np.cos(y/2),np.sin(y/2),np.cos(p/2),np.sin(p/2),np.cos(r/2),np.sin(r/2); return np.stack((sr*cp*cy-cr*sp*sy,cr*sp*cy+sr*cp*sy,cr*cp*sy-sr*sp*cy,cr*cp*cy+sr*sp*sy),-1)
def mat(q): I=np.eye(3); return np.stack([gi(q,np.broadcast_to(I[k],q.shape[:-1]+(3,))) for k in range(3)],-1)
def junt(par): x=np.zeros(321); x[:len(par)]=par; return (R['parameter_transform']@x).reshape(-1,7)
def esq(jp):
    t=jp[:,:3]+R['joint_offsets']; q=qm(R['joint_prerotations'],eu(jp[:,3:6])); s=np.exp2(jp[:,6:]).copy(); t=t.copy(); q=q.copy()
    for j in range(len(PA)):
        p=PA[j]
        if p>=0: t[j]=t[p]+s[p]*gi(q[p],t[j]); q[j]=qm(q[p],q[j]); s[j]=s[p]*s[j]
    return t,q,s
def rasgo(jp):
    e=jp[2:,3:6]; c,s=np.cos(e),np.sin(e); cx,cy,cz=c.T; sx,sy,sz=s.T
    M=np.stack([cy*cz,-cx*sz+sx*sy*cz,sx*sz+cx*sy*cz,cy*sz,cx*cz+sx*sy*sz,-sx*cz+cx*sy*sz,-sy,sx*cy,cx*cy],-1).reshape(-1,3,3); f=np.concatenate([M[:,:,0],M[:,:,1]],1); f[:,0]-=1; f[:,4]-=1; return f.ravel()
def activa(jp): f=rasgo(jp); i=R['0.sparse_indices']; return np.maximum(np.bincount(i[0],R['0.sparse_weight']*f[i[1]],3000),0)
class Cuerpo:
    def __init__(s,l=1): s.b=dict(np.load(AQ+f'/base{l}.npz')); s.f=s.b['faces']; s.C=np.load(AQ+'/corr1.npy',mmap_mode='r') if l==1 else None; s.sv=s.b['shape_vectors']
    def forma(s,ide): return s.b['base_shape']+np.tensordot(ide,s.sv[:len(ide)],1)
    def corr(s,jp): a=activa(jp); k=np.flatnonzero(a>1e-6); return np.tensordot(a[k],s.C[k],1) if len(k) else 0
    def pon(s,V,par,corr=True):
        jp=junt(par); t,q,e=esq(jp); IB=R['inverse_bind_pose']; T=t+e*gi(q,IB[:,:3]); Q=qm(q,IB[:,3:7]); E=e*IB[:,7:]; M=mat(Q)*E[...,None]; V=V+(s.corr(jp) if corr else 0); I,W=s.b['skin_indices'],s.b['skin_weights']; o=np.zeros_like(V,dtype=float)
        for k in range(I.shape[1]): j=I[:,k]; o+=W[:,k:k+1]*(np.einsum('nij,nj->ni',M[j],V)+T[j])
        return o,t
