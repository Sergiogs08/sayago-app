"""Pasa el físico (fisico.py) al cuerpo articulado: cada punto va a su sitio en la escultura y el relieve fino se hornea desde la malla densa.
uso: escultura.py AQ AQ_origen   (después de neutra.py; guarda m1.npz, partes.pkl y n_esc.npy en AQ)"""
import bpy,sys,pickle; AQ_=sys.argv[1]; sys.path.insert(0,AQ_); from musculo import *; from registra import registra,mascara,lapl; from hornea import par; import fisico; from scipy.sparse.linalg import splu; from PIL import Image
import os; RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../'); m1=dict(np.load(AQ_+'/m1n.npz' if os.path.exists(AQ_+'/m1n.npz') else AQ_+'/m1.npz')); D_=pickle.load(open(AQ_+'/partesn.pkl' if os.path.exists(AQ_+'/partesn.pkl') else AQ_+'/partes.pkl','rb'))
if not os.path.exists(AQ_+'/m1n.npz'): np.savez(AQ_+'/m1n.npz',**m1); pickle.dump(D_,open(AQ_+'/partesn.pkl','wb'))
V0,F=m1['V'].astype(float),m1['F']; N=len(V0); G=grafo(F,N); de=lambda Z:(Z[m1['bi']]*m1['bw'][...,None]).sum(1); E,FE,_,_,P15=fisico.escultura()
# cuerpo: mismo punto de la escultura que ya le tocaba en el registro
t,w=par(de(np.load(AQ_+'/cuerpo.npz')['x']),P15,FE); T=(E[FE[t]]*w[...,None]).sum(1); m=np.maximum(mascara(V0),s(19,27,V0[:,1])*(np.abs(V0[:,0])<26)*(V0[:,1]>60))*(1-s(147,153,V0[:,1])); L=lapl(F,N); K=(L.T@L).tocsc()
X=V0+splu((sparse.diags(m*1.+1e-4+(1-m)*.6)+1.2*K).tocsc()).solve(m[:,None]*(T-V0)); print('cuerpo: movido cm',np.percentile(np.linalg.norm(X-V0,axis=1),[50,95,100]).round(2),'lejos',np.linalg.norm(X-T,axis=1)[m>.8].mean().round(3))
# cabeza y cuello: registro no rígido contra la de la escultura
cab=s(142,147.5,V0[:,1])[:,None]
# los 468 puntos de la cara en las dos: el del cuerpo articulado por su índice, el de la escultura por el rayo desde el frente
import json; from scipy.interpolate import RBFInterpolator; from scipy.spatial import cKDTree
BT0=BVHTree.FromPolygons(E.tolist(),FE.tolist()); LX=np.array(json.load(open(RAIZ+'tools/render/entrenador/base/cara-escultura.json'))); LM=np.load(AQ_+'/ojos.npz')['LM']; il=cKDTree(m1['V'] if False else np.load(sys.argv[2]+'/m1.npz')['V']).query(LM)[1]; pa=[]; pb=[]; nV=normales(V0,F)
for q,i in zip(LX,il):
    h=BT0.ray_cast(Vector((q[0],q[1],60)),Vector((0,0,-1)))
    if h[0] is not None and h[1][2]>.55 and nV[i][2]>.55: pa.append(V0[i]); pb.append(np.array(h[0]))
pa,pb=np.array(pa),np.array(pb); _,u=np.unique(np.round(pa,2),axis=0,return_index=True); pa,pb=pa[u],pb[u]; hs=E[E[:,1]>163]; hv=V0[V0[:,1]>163]
for k,g in ((1,1),(0,1),(0,-1),(2,-1)): # coronilla, sienes u orejas y occipital
    j=(hv[:,k]*g).argmax(); jj=(hs[:,k]*g).argmax(); pa=np.r_[pa,hv[j:j+1]]; pb=np.r_[pb,hs[jj:jj+1]]
ba=np.flatnonzero((V0[:,1]>139)&(V0[:,1]<148)&(np.abs(V0[:,0])<16)); ba=ba[::max(1,len(ba)//160)]; pa=np.r_[pa,V0[ba]]; pb=np.r_[pb,X[ba]]
print('puntos de cara',len(pa),'desfase',(pb-pa).mean(0).round(2)); f_=RBFInterpolator(pa,pb-pa,smoothing=.6,kernel='thin_plate_spline',degree=1); W1=np.zeros_like(V0); ic=V0[:,1]>141; W1[ic]=f_(V0[ic]); Y=X*(1-cab)+(V0+np.clip(W1,-6,6))*cab
def reg(V,pasos):
    BT=BVHTree.FromPolygons(E.tolist(),FE.tolist()); nt=normales(E,FE); X_=V.copy(); mm=np.maximum(m,s(143,149,V0[:,1])); anc=(1-mm)*3+.0
    from registra import cerca
    for lam,maxd,cosm,it in pasos:
        S_=splu
        for _ in range(it):
            Q,ww=cerca(BT,FE,nt,X_,normales(X_,F),maxd,cosm); ww=ww*mm; q=ww+1e-4+anc; X_=V+S_((sparse.diags(q)+lam*K).tocsc()).solve(ww[:,None]*(Q-V))
        print(lam,'cabeza a',np.linalg.norm(Q-X_,axis=1)[ww>.2].mean().round(3),flush=True)
    return X_
X=reg(Y,[(60,2.5,.5,4),(8,1.5,.6,4),(1.5,1.,.65,3),(.25,.8,.7,3)])
# donde la malla ligera se arruga (cuello, axila, ingle) se plancha
for vez in range(3):
    nx=normales(X,F); arr=1-np.linalg.norm(G@nx,axis=1); a_=s(.05,.16,arr)*(1-s(151,154,V0[:,1]))*(V0[:,1]>60)*np.maximum(s(144,148,V0[:,1])*(np.abs(V0[:,0])<20),s(13,15.5,np.abs(V0[:,0]))*(np.abs(V0[:,0])<27)*s(114,119,V0[:,1])*(V0[:,1]<139)*(V0[:,2]<9))
    for _ in range(3): a_=np.maximum(a_,G@a_)
    a_=np.clip(a_*1.6,0,1)[:,None]
    for _ in range(14): X=X+.55*a_*(G@X-X)
    print('arrugas',(arr>.12).sum())
plancha=a_
sim=__import__('scipy.spatial',fromlist=['cKDTree']).cKDTree(V0).query(V0*[-1,1,1])[1]; X=np.where((V0[:,1]>146)[:,None],(X+X[sim]*[-1,1,1])/2,X)
m1['V']=X; m1['tope']=fisico.escultura.tope; m1['zc']=fisico.escultura.zc; np.savez(AQ_+'/m1.npz',**m1); DV=X-V0; n=normales(X,F)
for q in D_['partes']:
    if q['tipo'] in('piel','tela'): a,b,x=q['ba'][:,0],q['ba'][:,1],q['bp'][:,1:2]; q['v']=X[a]*(1-x)+X[b]*x if q['tipo']=='piel' else q['v']+DV[a]*(1-x)+DV[b]*x; q['n']=n[a] if q['tipo']=='piel' else q['n']
    if q['tipo']=='zapato':
        CU=lambda y:1.5*s(141,157,y); Tb=BVHTree.FromPolygons(X.tolist(),F.tolist()); mv=0
        gz=grafo(q['f'],len(q['v'])); _,jz=np.unique(np.round(q['v'],2),axis=0,return_inverse=True); jz=jz.ravel(); nz=np.bincount(jz)
        for vez in range(6):
            for i in np.flatnonzero(q['v'][:,1]>9):
                h=Tb.find_nearest(Vector(q['v'][i])); g=(Vector(q['v'][i])-h[0]).dot(h[1])
                if g<.5: q['v'][i]=np.array(h[0])+np.array(h[1])*.5; mv+=1
            if vez<5: L_=.5*(gz@q['v'])+.5*q['v']; L_[:,1]=q['v'][:,1]; q['v']=np.where((q['v'][:,1]>13)[:,None],L_,q['v']); q['v']=np.stack([np.bincount(jz,q['v'][:,c])/nz for c in range(3)],1)[jz]
        print('calcetín',mv)
pickle.dump(D_,open(AQ_+'/partes.pkl','wb'))
# relieve: la normal de la malla densa vista desde la ligera
at=np.load(AQ_+'/atlas.npz'); tri,bar,ll=at['tri'],at['bar'],at['ll']; TAM=len(ll); B1=np.load(AQ_+'/base1.npz'); UV,FT=B1['texcoords'],B1['texcoord_faces']; Fc=F[tri]; en=lambda A:sum(A[Fc[...,k]]*bar[...,k,None] for k in range(3)).reshape(-1,3)
t,w=par(en(X),E,FE); nE=normales(E,FE); Nn=(nE[FE[t]]*w[...,None]).sum(1); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True); ng=en(n); ng/=np.linalg.norm(ng,axis=1,keepdims=True); mt=np.maximum(m,s(147,153,V0[:,1]))*(1-.85*np.clip(plancha[:,0],0,1)); mt=en(np.repeat(mt[:,None],3,1))[:,:1]; ok=((Nn*ng).sum(1)>.35)[:,None]; di=np.linalg.norm((E[FE[t]]*w[...,None]).sum(1)-en(X),axis=1)[:,None]; mt=mt*ok*s(.40,.12,di)
import cv2; q_=at['ll'].reshape(-1,1); mi_=cv2.erode((mt*q_+(1-q_)).reshape(len(at['ll']),-1).astype('f4'),np.ones((9,9))); mt=np.minimum(mt,cv2.GaussianBlur(mi_,(0,0),7).reshape(-1,1))
p,q=X[F],UV[FT]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=q[:,1]-q[:,0],q[:,2]-q[:,0]; r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(np.abs(r)<1e-12,1e-12,r); T_=(e1*d2[:,1:]-e2*d1[:,1:])/r[:,None]; T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9; B_=(e2*d1[:,:1]-e1*d2[:,:1])/r[:,None]; B_/=np.linalg.norm(B_,axis=1,keepdims=True)+1e-9
su=lambda A:np.stack([sum(np.bincount(FT[:,k],A[:,c],len(UV)) for k in range(3)) for c in range(3)],1); Tv,Bv=su(T_),su(B_); Fu=FT[tri]; eu=lambda A:sum(A[Fu[...,k]]*bar[...,k,None] for k in range(3)).reshape(-1,3); T=eu(Tv); T-=(T*ng).sum(1)[:,None]*ng; T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; B=np.cross(ng,T); B*=np.sign((B*eu(Bv)).sum(1))[:,None]
o=np.stack([(Nn*T).sum(1),(Nn*B).sum(1),(Nn*ng).sum(1)],-1); man=(np.abs(en(V0)[:,:1])>40)|(en(V0)[:,1:2]<27); vieja=np.where(man,np.load(AQ_+'/n_tan.npy').reshape(-1,3),[0,0,1.]); o=o*mt+vieja*(1-mt); o=o.reshape(TAM,TAM,3); o[...,2]=np.maximum(o[...,2],.35); np.save(AQ_+'/n_esc.npy',o.astype('f4')); print('desvío',np.degrees(np.arccos(o[...,2][ll].clip(-1,1))).mean().round(2))
np.savez(AQ_+'/visto.npz',V=X,F=F)
