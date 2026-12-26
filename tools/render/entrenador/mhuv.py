"""Lleva cada punto de la piel nueva a su sitio en la piel fotográfica CC0 de MakeHuman."""
import bpy,sys,subprocess; sys.path.insert(0,sys.argv[1]); from registra import *; import ajusta as AJ; from scipy.optimize import least_squares; from mira import render; S=sys.argv[2]
Vm=[];Tm=[];Fm=[];Ft=[];J={};g=''
for l in open(S+'/mh/base.obj'):
    if l.startswith('v '): Vm.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): Tm.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f '):
        q=[x.split('/') for x in l.split()[1:]]; ii=[int(x[0])-1 for x in q]
        if g=='body': tt=[int(x[1])-1 for x in q]; Fm+=[[ii[0],ii[1],ii[2]],[ii[0],ii[2],ii[3]]]; Ft+=[[tt[0],tt[1],tt[2]],[tt[0],tt[2],tt[3]]]
        elif g.startswith('joint'): J.setdefault(g,set()).update(ii)
Vm=np.array(Vm); Tm=np.array(Tm); Fm=np.array(Fm); Ft=np.array(Ft); TD=S+'/mhn/x/opt/makehuman/data/targets/'
for n in ('macrodetails/caucasian-male-young','macrodetails/universal-male-young-maxmuscle-averageweight'):
    for l in open(TD+n+'.target'):
        if l.strip() and l[0]!='#': a=l.split(); Vm[int(a[0])]+=[float(x) for x in a[1:4]]
Vm*=10; Vm[:,1]-=Vm[Fm.ravel(),1].min(); j=lambda n:Vm[list(J['joint-'+n])].mean(0)
if len(sys.argv)>3 and sys.argv[3]=='cara':
    # imagen de la cara de MakeHuman para buscarle los mismos puntos
    from PIL import Image
    eye=(j('l-eye')+j('r-eye'))/2; print('ojos',eye); render(AQ_+'/fl/mh.png',[(Vm/100,Fm)],[0],H=1024,W=1024,samples=12,zoom=.32,cen=(eye[1]-3)/100,color=(.62,.42,.33)); np.save(AQ_+'/fl/mh_c.npy',[eye[1]-3]); sys.exit()
TGm={'l_uparm':'l-shoulder','l_lowarm':'l-elbow','l_wrist':'l-hand','l_upleg':'l-upper-leg','l_lowleg':'l-knee','l_talocrural':'l-ankle','l_ball':'l-foot-1','c_neck':'neck','l_eye':'l-eye','c_head_null':'head-2'}
for i,a in enumerate(('thumb','index','middle','ring','pinky')):
    for k_ in (1,2,3): TGm[f'l_{a}{k_}']=f'l-finger-{i+1}-{k_}'
ks=[ij[a] for a in TGm]; T=np.array([j(b) for b in TGm.values()]); W=np.array([.5 if 'l-finger' in b else 1 for b in TGm.values()])[:,None]
def res(x): t,_,_=esq(junt(AJ.arma(x))); return np.r_[((t[ks]-T)*W).ravel(),x*AJ.reg*.5]
r=least_squares(res,np.zeros(len(AJ.var)),max_nfev=60); pm=AJ.arma(r.x); t,_,_=esq(junt(pm)); print('juntas cm',np.linalg.norm(t[ks]-T,axis=1).round(1))
B1=Cuerpo(1); ide=np.zeros(45); ide[:3]=(-.6,-.9,-1.); V1,_=B1.pon(B1.forma(ide),pm); f=B1.f
# cara: los mismos puntos en las dos
import json; from scipy.interpolate import RBFInterpolator
FL=json.load(open(AQ_+'/fl/fl.json')); ro=np.load(AQ_+'/rostro.npz'); B0=np.load(AQ_+'/base0.npz'); Bm=BVHTree.FromPolygons(Vm.tolist(),Fm.tolist()); cy=np.load(AQ_+'/fl/mh_c.npy')[0]; lm=np.array(FL['mh.png']['l'])[:468,:2]; ok=ro['ok'].copy(); Q=np.zeros((468,3))
for i in range(468):
    h=Bm.ray_cast(Vector(((lm[i,0]-512)/1024*32,cy-(lm[i,1]-512)/1024*32,60)),Vector((0,0,-1)))
    if h[0] is None: ok[i]=False
    else: Q[i]=h[0]; ok[i]&=h[1][2]>.45
Cb=(B0['base_shape'][ro['P3']]*ro['W3'][...,None]).sum(1); t1=BVHTree.FromPolygons(B1.b['base_shape'].tolist(),f.tolist()); P=np.zeros((468,3))
for i in range(468):
    h=t1.find_nearest(Vector(Cb[i])); q=f[h[2]]; a,b,c=B1.b['base_shape'][q]; uv=np.linalg.lstsq(np.stack([b-a,c-a],1),np.array(h[0])-a,rcond=None)[0]; P[i]=V1[q[0]]*(1-uv.sum())+V1[q[1]]*uv[0]+V1[q[2]]*uv[1]
ok&=np.linalg.norm(P-P.mean(0),axis=1)<12; DQ=Q-P; nn=cKDTree(P[ok]).query(P,14)[1]; med=np.median(DQ[ok][nn],axis=1); ok&=np.linalg.norm(DQ-med,axis=1)<.7; print(ok.sum(),'buenos'); print('cara: distancia antes',np.linalg.norm((P-Q)[ok],axis=1).mean().round(2)); u=np.unique(np.round(P[ok]*5),axis=0,return_index=True)[1]; rb=RBFInterpolator(P[ok][u],(Q-P)[ok][u],kernel='thin_plate_spline',smoothing=1.,neighbors=120)
D=np.zeros_like(V1); hd=V1[:,1]>j('neck')[1]-4; dd=cKDTree(P[ok]).query(V1[hd])[0]; w=s(j('neck')[1]-4,j('neck')[1]+7,V1[hd,1]); D[hd]=np.clip(rb(V1[hd]),-5,5)*(1-s(2,9,dd))[:,None]*w[:,None]; G=grafo(f,len(V1)); Vi=V1+D
for _ in range(25): D=.5*D+.5*(G@D)
yy=V1[:,1]
def reg_(V,pasos,ancla):
    N=len(V); L=lapl(f,N); K=(L.T@L).tocsc(); nt=normales(Vm,Fm); X=V.copy()
    for lam,maxd,cosm,it in pasos:
        for _ in range(it): Qq,w=cerca(Bm,Fm,nt,X,normales(X,f),maxd,cosm); w=w*ancla; X=V+splu((sparse.diags(w+1e-4)+lam*K).tocsc()).solve(w[:,None]*(Qq-V))
        print(lam,np.linalg.norm(Qq-X,axis=1)[w>.2].mean().round(3),w.mean().round(2))
    return X
X=reg_(Vi,[(3000,8,.3,3),(300,6,.35,3),(30,4,.4,3),(3,3,.4,2)],np.ones(len(V1)))
# sitio de cada vértice en la foto
UV=np.zeros((len(X),2)); 
np.savez(AQ_+'/mh.npz',X=X,Vm=Vm,Fm=Fm,Ft=Ft,Tm=Tm); render(AQ_+'/t12.png',[(Vm/100,Fm),(V1/100,f),(Vi/100,f),(X/100,f)],[0,60],H=700,W=500,samples=8,zoom=.36,cen=1.6)
