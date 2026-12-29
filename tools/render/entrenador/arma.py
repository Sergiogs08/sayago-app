"""Junta las partes del entrenador en una sola malla con lo que necesita el motor. Todo en cm, reposo del motor, suelo 0."""
import bpy,sys; sys.path.insert(0,sys.argv[1]); from musculo import *; from rigsay import *; from mira import render
rng=np.random.default_rng(7)
m1=np.load(AQ+'/m1.npz'); V,F=m1['V'],m1['F']; N=len(V); B1=np.load(AQ+'/base1.npz'); UV,FT=B1['texcoords'],B1['texcoord_faces']; I,W=B1['skin_indices'],B1['skin_weights'].astype(float); o=np.argsort(-W,1)[:,:4]; I4=np.take_along_axis(I,o,1); W4=np.take_along_axis(W,o,1); W4/=W4.sum(1,keepdims=True); G=grafo(F,N); n=normales(V,F); ro=np.load(AQ+'/rostro.npz'); LM=np.load(AQ+'/ojos.npz')['LM']; J0=T0
def su(a,k):
    for _ in range(k): a=.5*a+.5*(G@a)
    return a
partes=[]   # cada parte: v,n,f,uv, (i,w) huesos, base: (a,b,c, pesos) de qué puntos del cuerpo hereda la corrección, tipo
def parte(tipo,v,f,uv,hi,hw,ba=None,bp=None,nn=None): partes.append(dict(tipo=tipo,v=np.asarray(v,float),f=np.asarray(f,int),uv=np.asarray(uv,float),hi=np.asarray(hi,int),hw=np.asarray(hw,float),ba=ba,bp=bp,n=nn)); print(tipo,len(v),'puntos',len(f),'caras')
# campo del pantalón: >0 dentro. cintura horizontal y bajo según el largo del muslo
hip=[T0[ij['l_upleg']],T0[ij['r_upleg']]]; kne=[T0[ij['l_lowleg']],T0[ij['r_lowleg']]]
la=V[:,0]>=0; t=np.where(la,((V-hip[0])@(kne[0]-hip[0]))/np.sum((kne[0]-hip[0])**2),((V-hip[1])@(kne[1]-hip[1]))/np.sum((kne[1]-hip[1])**2)); arm=np.isin(I4[:,0],[j for j in range(127) if any(k in NJ[j] for k in ('arm','wrist','thumb','index','middle','ring','pinky','clav'))])
HEM=.30; largo=np.linalg.norm(kne[0]-hip[0]); cint=98.6+.02*V[:,2]; campo=np.minimum(cint-V[:,1],(HEM-t)*largo); campo[arm]=-30
def corta(Fi,c):
    """triángulos con c>0, cortados justo en la frontera; puntos nuevos como mezcla de dos"""
    pt={}; ab=[]; tri=[]
    def id_(a,b,s_):
        k=(a,b) if a<b else (b,a)
        if k not in pt: pt[k]=len(ab); x=c[k[0]]/(c[k[0]]-c[k[1]]) if a!=b else 0; ab.append((k[0],k[1],x))
        return pt[k]
    for q in Fi:
        d=c[q]>0; m=d.sum()
        if m==0: continue
        L=[]
        for a in range(3):
            i,j=q[a],q[(a+1)%3]
            if c[i]>0: L.append(id_(i,i,0))
            if (c[i]>0)!=(c[j]>0): L.append(id_(i,j,0))
        for a in range(1,len(L)-1): tri.append((L[0],L[a],L[a+1]))
    return np.array(ab),np.array(tri)
# tela: superficie suave por fuera del cuerpo
dm=.42+.22*s(0,HEM,t)*s(95,86,V[:,1])+.15*s(97,91,V[:,1]); zona=campo>-4; S_=V.copy(); ini=su(np.where(campo>-6,1.,0.),4)
for it in range(140):
    S_=S_+((G@S_)-S_)*.6*(ini[:,None]>.3)*(campo>-1.5)[:,None]; d=((S_-V)*n).sum(1); f_=np.maximum(dm-d,0)*(campo>-6); S_+=n*f_[:,None]
S_=S_*(campo>-6)[:,None]+V*(campo<=-6)[:,None]
q_=s(5,1,campo)[:,None]; S_=S_*(1-q_)+(V+n*np.maximum(((S_-V)*n).sum(1),dm*(campo>-6))[:,None])*q_
S_=S_*(campo>-6)[:,None]+V*(campo<=-6)[:,None]
# el costado cae recto de la cinturilla al bajo: donde la cadera se mete, la tela no se mete con ella
for sg_ in (1,-1):
    e_=(campo>-1)&(S_[:,0]*sg_>4)&(S_[:,1]>78)&(S_[:,1]<99); ys_=np.arange(80.,98.6,.6); xm_=np.array([np.abs(S_[e_&(np.abs(S_[:,1]-y_)<.8),0]).max() if (e_&(np.abs(S_[:,1]-y_)<.8)).any() else np.nan for y_ in ys_]); ok_=np.isfinite(xm_); ys_,xm_=ys_[ok_],xm_[ok_]
    from scipy.spatial import ConvexHull
    hu_=ConvexHull(np.c_[np.r_[ys_,ys_[-1],ys_[0]],np.r_[xm_,0,0]]).vertices; hu_=np.sort(hu_[hu_<len(ys_)]); xl_=np.interp(ys_,ys_[hu_],xm_[hu_]); print('costado',sg_,'ancho',xm_[::4].round(1),'recto',xl_[::4].round(1))
    lad_=s(.35,.85,np.abs(n[:,0]))*(S_[:,0]*sg_>4)*(campo>-3); S_[:,0]+=sg_*lad_*np.interp(S_[:,1],ys_,xl_-xm_)*s(-3,.5,campo)
# en coordenadas de UV: cada esquina con su punto de textura
uvde=np.full(len(UV),-1); uvde[FT.ravel()]=F.ravel()
ab,ft=corta(FT,campo[uvde]); a,b,x=ab[:,0].astype(int),ab[:,1].astype(int),ab[:,2:]; mez=lambda A:A[uvde[a]]*(1-x)+A[uvde[b]]*x
vt=mez(S_); ut=UV[a]*(1-x)+UV[b]*x; ca=mez(campo[:,None])[:,0]
def pesos(a,b,x):
    P=np.zeros((len(a),127)); np.add.at(P,(np.arange(len(a))[:,None],I4[a]),W4[a]*(1-x)); np.add.at(P,(np.arange(len(a))[:,None],I4[b]),W4[b]*x); o=np.argsort(-P,1)[:,:4]; w=np.take_along_axis(P,o,1); return o,w/w.sum(1,keepdims=True)
hi,hw=pesos(uvde[a],uvde[b],x)
# vuelta de la tela hacia dentro en cintura y bajos
E={}; 
for q in ft:
    for k in range(3): e=(q[k],q[(k+1)%3]); E[e]=1
bor=[e for e in E if (e[1],e[0]) not in E and ca[e[0]]<.02 and ca[e[1]]<.02]; bi_={i:k for k,i in enumerate(sorted({i for e in bor for i in e}))}; bi_l=np.array(sorted(bi_)); cu=mez(V); nn_=mez(n); nn_/=np.linalg.norm(nn_,axis=1,keepdims=True); aba=np.where(vt[:,1:2]>92,1.,-1.)
dentro=cu[bi_l]+nn_[bi_l]*.08-np.c_[bi_l*0,aba[bi_l,0]*.9,bi_l*0]; nv=len(vt); inn=nv+np.arange(len(bi_l)); lb=[(bi_[e[0]],bi_[e[1]],*e) for e in bor]; ft2=[]
for i,j,p,q in lb: ft2+=[(q,p,inn[i]),(q,inn[i],inn[j])]
vt2=np.r_[vt,dentro]; ba=np.stack([uvde[a],uvde[b],uvde[a]],1); bp=np.c_[1-x,x,x*0]
# cinturilla recta: el borde sigue un plano y la distancia se mide sobre la tela ya puesta
zc_=lambda v:98.6+.02*v[:,2]; cin_=lambda v,c:(v[:,1]>90)
vt2[:nv][(ca<.02)&(vt[:,1]>92),1]=zc_(vt2[:nv][(ca<.02)&(vt[:,1]>92)]); 
for it_ in range(6):
    m_=(vt2[:nv,1]>94)&(ca>=.02); lim_=zc_(vt2[:nv])-.05; q_=m_&(vt2[:nv,1]>lim_); vt2[:nv][q_,1]=lim_[q_]
for i_h in (0,1):
    ax_=kne[i_h]-hip[i_h]; ld_=(vt[:,0]>=0)==(i_h==0); tt_=((vt2[:nv]-hip[i_h])@ax_)/(ax_@ax_); q_=ld_&(ca<.02)&(vt[:,1]<92); vt2[:nv][q_]+=((HEM-tt_)[q_,None])*ax_; q_=ld_&(ca>=.02)&(vt[:,1]<92)&(tt_>HEM-.004); vt2[:nv][q_]+=((HEM-.004-tt_)[q_,None])*ax_
    il_=np.isin(bi_l,np.flatnonzero(ld_&(vt[:,1]<92))); tv_=((vt2[nv:]-hip[i_h])@ax_)/(ax_@ax_); vt2[nv:][il_]+=((HEM-.02-tv_)[il_,None])*ax_
cf=np.r_[ca,ca[bi_l]]; k_=vt2[:,1]>92; cf[k_]=np.maximum(0,(zc_(vt2)-vt2[:,1])[k_]); vt2[nv:][vt[bi_l,1]>92,1]=zc_(vt2[nv:][vt[bi_l,1]>92])-.9
parte('tela',vt2,np.r_[ft,np.array(ft2)],np.r_[ut,ut[bi_l]],np.r_[hi,hi[bi_l]],np.r_[hw,hw[bi_l]],np.r_[ba,ba[bi_l]],np.r_[bp,bp[bi_l]]); partes[-1]['campo']=cf
_,jn=np.unique(np.round(vt2[:nv],3),axis=0,return_inverse=True); jn=jn.ravel(); nt_=normales(vt2,np.array(ft)); na=np.stack([np.bincount(jn,nt_[:nv,c]) for c in range(3)],1)[jn]; na/=np.linalg.norm(na,axis=1,keepdims=True)+1e-9; nn_t=np.r_[na,na[bi_l]*.5+np.c_[bi_l*0,aba[bi_l,0],bi_l*0]*.5]; partes[-1]['n']=nn_t/np.linalg.norm(nn_t,axis=1,keepdims=True)
# cuerpo sin lo que tapan pantalón y zapatilla
pieY=np.minimum(V[:,1],99); quita=(campo>2.6)|(V[:,1]<23.2); ok=~quita[F].all(1)
# ojos: el hueco se hunde y delante va el globo
OJ={'l':[362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398],'r':[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246]}; ojo=[]
cl=(LM[OJ['l']].mean(0)+LM[OJ['r']].mean(0)*[-1,1,1])/2; an=(np.ptp(LM[OJ['l'],0])+np.ptp(LM[OJ['r'],0]))/2; R_=1.22; EYF=float(sys.argv[3]) if len(sys.argv)>3 else .06
Vc=V.copy()
for g,l in ((1,'l'),(-1,'r')):
    P=LM[OJ[l]]; c=cl*[g,1,1]; d=(V[:,:2]-c[:2]); tt=(d[:,0]/(an/2+.02)); cer=np.abs(tt)<1; fr=V[:,2]>c[2]-1.2
    # contorno: párpado de arriba y de abajo como curvas
    xs=(P[:,0]-c[0])/(an/2); up=P[8:],P[:9]; hh=np.sort(P[:,1]); 
    def curva(sel): q=P[sel]; k=np.polyfit((q[:,0]-c[0])/(an/2),q[:,1]-c[1],4); return k
    ka=curva([8,9,10,11,12,13,14,15,0]); kb=curva([0,1,2,3,4,5,6,7,8]); alt,baj=np.polyval(ka,np.clip(tt,-1,1)),np.polyval(kb,np.clip(tt,-1,1)); den=cer&fr&(d[:,1]<alt-.0)&(d[:,1]>baj+.0); zc=V[den,2].max(); print(l,'puntos del ojo',den.sum(),'frente',zc.round(2),c.round(2))
    ojo.append((c,zc,den))
zc=(ojo[0][1]+ojo[1][1])/2
for (c,_,den),g in zip(ojo,(1,-1)): ojo[0 if g>0 else 1]=(np.array([c[0],c[1]+.02,zc-R_+EYF]),zc,den)
pz_=V[:,1]<26.5; Vc[pz_]-=n[pz_]*(.7*(1-s(24.2,26.2,V[pz_,1])))[:,None] # bajo el calcetín la piel se mete: así no asoma al flexionar el tobillo
usa,inv=np.unique(FT[ok],return_inverse=True); vi=uvde[usa]
parte('piel',Vc[vi],inv.reshape(-1,3),UV[usa],I4[vi],W4[vi],np.stack([vi]*3,1),np.c_[np.ones(len(vi)),np.zeros((len(vi),2))],nn=n[vi])
# globo del ojo: casquete delantero; la textura del iris va en el hueco libre del atlas
EU,EV,ER=.945,.967,.030; h=ij['c_head']
for (c,_,_) in []:
    nr,ns=12,28; v=[(0,0,1.)]; uv=[(0,0)]
    for r in range(1,nr+1):
        th=r/nr*1.25
        for k_ in range(ns): p_=2*np.pi*k_/ns; v.append((np.sin(th)*np.cos(p_),np.sin(th)*np.sin(p_),np.cos(th))); uv.append((r/nr*np.cos(p_),r/nr*np.sin(p_)))
    f=[(0,1+k_,1+(k_+1)%ns) for k_ in range(ns)]
    for r in range(nr-1):
        for k_ in range(ns): a_=1+r*ns+k_; b_=1+r*ns+(k_+1)%ns; f+=[(a_,a_+ns,b_),(b_,a_+ns,b_+ns)]
    v=np.array(v); cor=1+.055*np.exp(-(np.arccos(v[:,2])/.36)**4); parte('ojo',c+v*R_*cor[:,None],f,np.array(uv)*ER+[EU,EV],np.tile([h,0,0,0],(len(v),1)),np.tile([1.,0,0,0],(len(v),1)))
# zapatilla y calcetín propios (los del maniquí anterior, modelados por SAYAGO)
b,C=A.b,A.C; of=4+A.n; nvv=C['v']; P,_,tr=viejo(); Fv=np.frombuffer(b,'<u4' if C['ancho']==4 else '<u2',C['t']*3,of+nvv*28).reshape(-1,3).astype(int); pz=np.frombuffer(b,'u1',nvv*8,of+nvv*8).reshape(-1,8); uvv=np.frombuffer(b,'<u2',nvv*2,of+nvv*24).reshape(-1,2)/65535; nrm=np.frombuffer(b,'i1',nvv*4,of+nvv*20).reshape(-1,4)[:,:3]/127.
Fz=Fv[(tr[Fv,2]==228).all(1)]; us,iv=np.unique(Fz,return_inverse=True); M_={'pie':'talocrural','dedos':'ball','pie1':'lowleg','mus2':'upleg'}; mapa=np.array([ij.get({'L':'l_','R':'r_'}.get(h_[-1],'')+M_.get(h_[:-2],''),0) for h_ in C['huesos']]); w=pz[us,4:]/255.; 
Pz_=P[us].copy(); q_=np.where(Pz_[:,0]>0,1,-1.); Pz_[:,0]=q_*19.6+(Pz_[:,0]-q_*19.6)*.94; Pz_[:,2]=1.5+(Pz_[:,2]-1.5)*.925; Tb=BVHTree.FromPolygons(V.tolist(),F.tolist()); mv=0
for i in np.flatnonzero(Pz_[:,1]>12.5): # la caña del calcetín se ciñe a la pierna que haya
    h_=Tb.find_nearest(Vector(Pz_[i])); g_=(Vector(Pz_[i])-h_[0]).dot(h_[1]); k_=float(s(12.5,16.5,Pz_[i,1])); Pz_[i]=(np.array(h_[0])+np.array(h_[1])*min(max(g_,.60+.22*float(s(16,22,Pz_[i,1]))),.86))*k_+Pz_[i]*(1-k_)
for i in np.flatnonzero(Pz_[:,1]>7.5):
    h_=Tb.find_nearest(Vector(Pz_[i])); g_=(Vector(Pz_[i])-h_[0]).dot(h_[1]); mi=.42
    if g_<mi: Pz_[i]=np.array(h_[0])+np.array(h_[1])*mi; mv+=1
print('calcetín ajustado',mv); hz,wz=mapa[pz[us,:4]].copy(),(w/w.sum(1,keepdims=True)).copy(); from scipy.spatial import cKDTree as _K; al_=np.flatnonzero(Pz_[:,1]>15.5); cv_=_K(V).query(Pz_[al_])[1]; hz[al_],wz[al_]=I4[cv_],W4[cv_] # la caña se mueve con la pierna, no con el pie: de puntillas, el gemelo la atravesaba
parte('zapato',Pz_,iv.reshape(-1,3),uvv[us],hz,wz,nn=nrm[us]); print('zapato alto',P[us,1].max().round(1),'huesos',{C['huesos'][q] for q in np.unique(pz[us,:4][pz[us,4:]>0])})
CUELLO=lambda y:0*y
for q in partes: q['v'][:,1]-=CUELLO(q['v'][:,1])
import pickle; pickle.dump(dict(partes=partes,ojo=[q[0] for q in ojo],campo=campo,t=t,Vc=Vc,n=n),open(AQ+'/partes.pkl','wb'))
if len(sys.argv)>2 and sys.argv[2]=='ojo':
    render(AQ+'/t14.png',[(np.concatenate([partes[1]['v'],partes[2]['v'],partes[3]['v']])/100,np.concatenate([partes[1]['f'],partes[2]['f']+len(partes[1]['v']),partes[3]['f']+len(partes[1]['v'])+len(partes[2]['v'])]))],[0,40,75],H=700,W=900,samples=16,zoom=.10,cen=1.66,color=(.62,.42,.33))
elif len(sys.argv)>2:
    vv=np.concatenate([q['v'] for q in partes]); ff=[]; k_=0
    for q in partes: ff.append(q['f']+k_); k_+=len(q['v'])
    render(AQ+'/t13.png',[(vv/100,np.concatenate(ff))],[0,35,90,180],H=1100,W=620,samples=12,zoom=1.82,cen=.89)
