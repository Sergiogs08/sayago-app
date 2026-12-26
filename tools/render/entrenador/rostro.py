"""Ajusta la cabeza a los puntos de las fotos: identidad de MHR + gesto por foto + deformación suave simétrica."""
import bpy,sys,json; sys.path.insert(0,sys.argv[1]); from cuerpo import *; from mathutils.bvhtree import BVHTree; from mathutils import Vector; from scipy.optimize import least_squares; from scipy.spatial import cKDTree
B=Cuerpo(0); V=B.b['base_shape'].astype(float); f=B.f; top=V[:,1].max(); FL=json.load(open(AQ+'/fl/fl.json')); T=BVHTree.FromPolygons(V.tolist(),f.tolist())
# 1. cada punto de la cara, en la malla
hits=np.full((3,468,3),np.nan); cos=np.zeros((3,468)); tri=np.zeros((3,468),int); ANG=(-35,0,35); FN=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); FN/=np.linalg.norm(FN,axis=1,keepdims=True)
for q,a in enumerate(ANG):
    l=np.array(FL[f'r{a}.png']['l'])[:468,:2]; X=(l[:,0]-512)/1024*32; Y=top-13-(l[:,1]-512)/1024*32; c,s=np.cos(np.radians(a)),np.sin(np.radians(a))
    # u=(x,-z,y); giro a en el plano x,-z. cámara mira +y
    di=np.array([-0*c+1*s*0,0,0]); 
    for i in range(468):
        p=np.array([X[i],-60.]); d=np.array([0,1.]); Ri=np.array([[c,s],[-s,c]]); p=Ri@p; d=Ri@d; h=T.ray_cast(Vector((p[0],Y[i],-p[1])),Vector((d[0],0,-d[1])))
        if h[0] is not None: hits[q,i]=h[0]; tri[q,i]=h[2]; cos[q,i]=-(FN[h[2]]@np.array([d[0],0,-d[1]]))
w=np.maximum(cos,0)**3; w[1]*=2.5; ok=np.nansum(w,0)>.05; C=np.nansum(np.nan_to_num(hits)*w[...,None],0)/np.maximum(w.sum(0),1e-6)[:,None]; de=np.sqrt(np.nansum(w*np.nansum((hits-C)**2,2),0)/np.maximum(w.sum(0),1e-6)); print('puntos',ok.sum(),'dispersión cm',np.percentile(de[ok],[50,90]).round(2))
# simetría: pareja de cada punto
I=np.array([T.find_nearest(Vector(p))[2] for p in C]); W3=np.zeros((468,3)); P3=f[I]
for i in range(468): a,b,c=V[P3[i]]; M=np.stack([b-a,c-a],1); uv=np.linalg.lstsq(M,np.array(T.find_nearest(Vector(C[i]))[0])-a,rcond=None)[0]; W3[i]=[1-uv.sum(),*uv]
en=lambda Z:(Z[P3]*W3[...,None]).sum(1)
C=en(V); par=cKDTree(C).query(C*[-1,1,1])[1]; SV=B.sv.astype(float); ID=list(range(20,40)); BI=np.stack([en(SV[k]) for k in ID]); BE=np.stack([en(SV[45+k]) for k in range(72)])
vis={}; Fs=[f'f{i}.png' for i in range(7)]; L={k:np.array(FL[k]['l'])[:468,:2] for k in Fs}; H={k:FL[k]['h'] for k in Fs}
def rot(r): a=np.linalg.norm(r); 
def rod(r):
    a=np.linalg.norm(r)+1e-12; k=r/a; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
c0=C.mean(0)
def proy(X,cam,h): # cam: r3, t2, log f/d, 1/d
    P=(X-c0)@rod(cam[:3]).T; z=1-P[:,2]*cam[6]; return np.c_[P[:,0],-P[:,1]]/z[:,None]*np.exp(cam[5])+cam[3:5]
def ini(k):
    best=None; l=L[k]
    for y in (-.8,-.4,0,.4,.8):
        x0=np.r_[0,y,0,l.mean(0),np.log((l[:,1].max()-l[:,1].min())/np.ptp(C[:,1])),1/55]; r=least_squares(lambda x:np.r_[((proy(C,x,0)-l)/H[k]*100).ravel(),(x[6]-1/55)*300],x0,max_nfev=60)
        if best is None or r.cost<best.cost: best=r
    return best.x
cams={k:ini(k) for k in Fs}; nE=20; # gestos con más peso
orden=np.argsort(-np.linalg.norm(BE,axis=2).max(1))
def peso(k,X,cam): 
    P=(X-c0)@rod(cam[:3]).T; n=np.cross(P[TRIG[:,1]]-P[TRIG[:,0]],P[TRIG[:,2]]-P[TRIG[:,0]]) if 0 else None; return None
Nn=np.zeros_like(V); [np.add.at(Nn,f[:,i],np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]])) for i in range(3)]; NC=en(Nn); NC/=np.linalg.norm(NC,axis=1,keepdims=True)
fia=1/(1+(de/.18)**2)
def vispeso(cam): n=NC@rod(cam[:3]).T; return np.clip((n[:,2]-.1)/.4,0,1)*ok*fia
wv={k:vispeso(cams[k]) for k in Fs}; q0=np.r_[np.zeros(20),np.concatenate([np.r_[cams[k],np.zeros(72)] for k in Fs])]
FO={'f3.png':.6,'f6.png':.5,'f2.png':1.}
def res(q,dl=0):
    a=q[:20]; X0=C+np.tensordot(a,BI,1)+dl; o=[a*.75]
    for i,k in enumerate(Fs): b=q[20+i*79:20+(i+1)*79]; X=X0+np.tensordot(b[7:],BE,1); o+= [((proy(X,b[:7],0)-L[k])/H[k]*100*wv[k][:,None]*FO.get(k,1.)).ravel()*.8,b[7:]*1.5,[(b[6]-1/55)*200]]
    return np.concatenate(o)
from scipy.sparse import lil_matrix
def spar():
    m=len(res(q0)); S_=lil_matrix((m,len(q0)),dtype=int); r=0; S_[:, :20]=1; r=20
    for i in range(7): S_[r:r+468*2+73,20+i*79:20+(i+1)*79]=1; r+=468*2+73
    return S_
r=least_squares(res,q0,jac_sparsity=spar(),x_scale='jac',max_nfev=40); q=r.x; print('identidad',q[:20].round(2))
err=lambda q,dl=0:{k:round(float(np.sqrt((((proy(C+np.tensordot(q[:20],BI,1)+dl+np.tensordot(q[20+i*79+7:20+(i+1)*79],BE,1),q[20+i*79:27+i*79],0)-L[k])[wv[k]>.5]/H[k]*100)**2).sum(1).mean())),2) for i,k in enumerate(Fs)}
print('error % alto',err(q0),err(q)); print({k:(np.degrees(q[20+i*79:23+i*79]).round(),round(1/q[26+i*79])) for i,k in enumerate(Fs)})
# 2. lo que la identidad no alcanza: desplazamiento suave y simétrico de cada punto
D2=np.linalg.norm(C[:,None]-C[None],axis=2); K=np.exp(-(D2/2.4)**2); ev,U=np.linalg.eigh(K); k=ev>.15*ev.max()*0.03; U=U[:,k]*np.sqrt(ev[k]); print('modos',k.sum())
nm=U.shape[1]
def dl(z): Z=U@z.reshape(nm,3); Z=(Z+Z[par]*[-1,1,1])/2; return Z
def res2(z):
    d=dl(z); o=[z*.9]; X0=C+np.tensordot(q[:20],BI,1)+d
    for i,k in enumerate(Fs): b=q[20+i*79:20+(i+1)*79]; o.append(((proy(X0+np.tensordot(b[7:],BE,1),b[:7],0)-L[k])/H[k]*100*wv[k][:,None]*FO.get(k,1.)).ravel()*.8)
    return np.concatenate(o)
z=np.zeros(nm*3)
for _ in range(2):
    r2=least_squares(res2,z,max_nfev=6); z=r2.x; d=dl(z); q=least_squares(lambda x:res(x,d),q,jac_sparsity=spar(),x_scale='jac',max_nfev=10).x
print('con local',err(q,dl(z)),'mm',(np.linalg.norm(dl(z),axis=1)*10).max().round(1)); np.savez(AQ+'/rostro.npz',ide=q[:20],C=C,d=dl(z),q=q,ok=ok,P3=P3,W3=W3)
# 3. a toda la cabeza
from scipy.interpolate import RBFInterpolator
hd=np.flatnonzero(V[:,1]>140); s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); ok=ok&(de<.3); u=np.unique(np.round(C[ok]*4),axis=0,return_index=True)[1]; Cx=C[ok][u]; dx=dl(z)[ok][u]; far=V[hd][cKDTree(Cx).query(V[hd])[0]>5.][::25]
rb=RBFInterpolator(np.r_[Cx,far],np.r_[dx,far*0],kernel='thin_plate_spline',smoothing=.6,neighbors=60); DH=np.zeros_like(V); dist=cKDTree(Cx).query(V[hd])[0]; DH[hd]=rb(V[hd])*(1-s(1.5,6.,dist))[:,None]
np.savez(AQ+'/cara_delta.npz',ide=q[:20],DH=DH); N=V+np.tensordot(q[:20],SV[ID],1)+DH

from PIL import Image
def splat(k,i):
    b=q[20+i*79:20+(i+1)*79]; X=N+np.tensordot(b[7:],SV[45:],1); im=np.array(Image.open(AQ+'/fl/'+k).convert('RGB')).astype(float); h,w_=im.shape[:2]; o=np.full((h,w_,3),40.); zb=np.full((h,w_),-1e9); Rm=rod(b[:3])
    X=np.r_[X,(X[f[:,0]]+X[f[:,1]]+X[f[:,2]])/3,(X[f[:,0]]+X[f[:,1]])/2]; n=np.cross(N[f[:,1]]-N[f[:,0]],N[f[:,2]]-N[f[:,0]]); vn=np.stack([sum(np.bincount(f[:,j],n[:,c],len(N)) for j in range(3)) for c in range(3)],1); vn=np.r_[vn,n,n]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9; vn=vn@Rm.T; P=proy(X,b[:7],0); z=((X-c0)@Rm.T)[:,2]; sel=(vn[:,2]>0); sh=np.clip(vn@np.array([-.45,.5,.74]),0,1)*200+40
    u=np.round(P).astype(int)
    for dx in (-1,0,1):
        for dy in (-1,0,1):
            x=u[:,0]+dx; y=u[:,1]+dy; g=sel&(x>=0)&(y>=0)&(x<w_)&(y<h); idx=np.flatnonzero(g); idx=idx[np.argsort(z[idx])]; yy,xx=y[idx],x[idx]; up=z[idx]>zb[yy,xx]-.02; idx,yy,xx=idx[up],yy[up],xx[up]; o[yy,xx]=sh[idx][:,None]*[1,.85,.75]; zb[yy,xx]=z[idx]
    return Image.fromarray(np.vstack([im,o]).clip(0,255).astype('u1'))
ims=[splat(k,i) for i,k in enumerate(Fs) if k in ('f1.png','f2.png','f4.png','f5.png','f6.png')]; ims=[m.resize((int(m.width*1100/m.height),1100)) for m in ims]; sh_=Image.new('RGB',(sum(m.width for m in ims),1100)); x=0
for m in ims: sh_.paste(m,(x,0)); x+=m.width
sh_.save(AQ+'/t9.png')
from mira import render; render(AQ+'/t8.png',[(V/100,f),(N/100,f)],[0,35,90],H=760,W=620,samples=16,zoom=.34,cen=(top-14)/100,color=(.62,.42,.33))
