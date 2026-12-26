"""Mapa de normales: la definición muscular fina de la escultura (LOD0, relieve completo) sobre la malla ligera."""
import bpy,sys; sys.path.insert(0,sys.argv[1]); from hornea import *
A_=np.load(AQ_+'/cuerpo_d.npz'); B_=np.load(AQ_+'/cuerpo_ok.npz'); f0=A_['f']; n0=normales(A_['v'],f0); nb=normales(B_['v'],f0); b0=np.load(AQ_+'/base0.npz')['base_shape']; b1=np.load(AQ_+'/base1.npz')['base_shape']; at=np.load(AQ_+'/atlas.npz'); tri,bar,ll=at['tri'],at['bar'],at['ll']
FTc=F[tri]; en=lambda A:sum(A[FTc[...,k]]*bar[...,k,None] for k in range(3)).reshape(-1,3); t,w=par(en(b1),b0,f0); G0=grafo(f0,len(n0)); y0=A_['v'][:,1]; cab=s(146,152,y0)[:,None]
for q in range(2): n0=n0+.5*(G0@n0-n0)*(1-cab)
nn=n0*(1-cab)+nb*cab; N=(nn[f0[t]]*w[...,None]).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True); n1=normales(V,F); ng=en(n1); ng/=np.linalg.norm(ng,axis=1,keepdims=True)
# base tangente del atlas, por triángulo suavizada en vértices de UV
p,q=V[F],UV[FT]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=q[:,1]-q[:,0],q[:,2]-q[:,0]; r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(np.abs(r)<1e-12,1e-12,r); T_=(e1*d2[:,1:]-e2*d1[:,1:])/r[:,None]; T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9; B_=(e2*d1[:,:1]-e1*d2[:,:1])/r[:,None]; B_/=np.linalg.norm(B_,axis=1,keepdims=True)+1e-9
su=lambda A:np.stack([sum(np.bincount(FT[:,k],A[:,c],len(UV)) for k in range(3)) for c in range(3)],1); Tv,Bv=su(T_),su(B_); FT_=FT[tri]; eu=lambda A:sum(A[FT_[...,k]]*bar[...,k,None] for k in range(3)).reshape(-1,3); T=eu(Tv); T-=(T*ng).sum(1)[:,None]*ng; T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; B=np.cross(ng,T); B*=np.sign((B*eu(Bv)).sum(1))[:,None]
o=np.stack([(N*T).sum(1),(N*B).sum(1),(N*ng).sum(1)],-1).reshape(TAM,TAM,3); print('desvío medio grados',np.degrees(np.arccos(o[...,2][ll].clip(-1,1))).mean(),np.percentile(np.degrees(np.arccos(o[...,2][ll].clip(-1,1))),[50,95,99]))
o[...,2]=np.maximum(o[...,2],.4); np.save(AQ_+'/n_tan.npy',o.astype('f4')); Image.fromarray(((o*.5+.5)*255+.5).clip(0,255).astype('u1')).save(AQ_+'/tex/n.png')
