"""De base/atleta23 a public/maniqui/atleta24: malla densa del cuello al tobillo y brazos y espalda esculpidos. La cara y las manos no se tocan. Uso: python esculpe.py"""
from atl import *; from scipy.spatial import cKDTree; import scipy.sparse as sp, time, sys
t0=time.time(); LS=(.21,.21,.15,.105); s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); gau=lambda x,c,w:np.exp(-((x-c)/w)**2)
M=Malla(BASE+'atleta23.bin'); A=At(M); J=M.c['juntas']; H1,CO,MU=[np.array(J[k]) for k in('bra1.L','ant1.L','mano.L')]
mapa=lee('piel-m'); mapa=(mapa if mapa.ndim==2 else mapa[...,0]).copy(); P=A.lleva(M.V); q=(mapa.ravel()[A.idx]&63).astype(int); abs_=lambda X:X*np.where(X[:,:1]<0,[-1,1,1],[1,1,1])
def brazo(X):
    """a lo largo del brazo (0 hombro, 1 codo) y del antebrazo (0 codo, 1 muñeca), y dirección alrededor del hueso"""
    X=abs_(X); u=CO-H1; f=((X-H1)@u)/(u@u); v=MU-CO; g=((X-CO)@v)/(v@v); r=X-H1-np.outer(f,u); return f,g,r/(np.linalg.norm(r,axis=1,keepdims=True)+1e-9)
# --- primero, malla de sobra donde hay músculo que enseñar: del cuello al tobillo, sin manos ni cara
from densa import Densa
D=Densa(BASE+'atleta23.bin')
for L in LS:
    f,g,_=brazo(D.B); y=D.B[:,1]; ma=np.where((g>0)&(np.abs(D.B[:,0])>2.6),g<.86,True); fino=(np.abs(D.B[:,0])>1.75)&(y>2.6)&ma|((y>1.9)&(D.B[:,2]<.3)&(L>.12))
    D.parte((y<6.75)&(y>-5.5)&ma&(fino if L<.2 else True),L)
F=D.cara; nb=len(D.B); n0=normales(D.B,F); do=D.c['rig']['cuerpo']; ba=D.ba; bx=D.bx[:,None]/255.
class M_: pass
O=M; M=M_(); M.B,M.V,M.N,M.uv,M.c,M.r=D.B,D.V,D.N,D.UV*65535,O.c,D.c['rig']
_u=(CO-H1)/np.linalg.norm(CO-H1); E1=np.array([0,0,1.])-_u*_u[2]; E1/=np.linalg.norm(E1); E2=np.cross(E1,_u); E2*=np.sign(E2[1])
_f,_g,_=brazo(M.B); _r=abs_(M.B)-H1-np.outer(_f,CO-H1); _k=(np.linalg.norm(_r,axis=1)<1.25)&(_g<.05); _fc=np.linspace(.35,1.0,14); _c=[]
for a in _fc:
    z=_k&(abs(_f-a)<.05); x,y=_r[z]@E1,_r[z]@E2; _c.append([(np.percentile(x,3)+np.percentile(x,97))/2,(np.percentile(y,3)+np.percentile(y,97))/2])
_c=np.array(_c); _c=np.stack([np.poly1d(np.polyfit(_fc,_c[:,j],2)) (_fc) for j in(0,1)],1); print('centro',_c[::4].round(2).tolist())
def polar(X):
    f,g,_=brazo(X); r=abs_(X)-H1-np.outer(f,CO-H1); x=r@E1-np.interp(f,_fc,_c[:,0]); y=r@E2-np.interp(f,_fc,_c[:,1]); return f,g,np.degrees(np.arctan2(y,x)),np.hypot(x,y)
gt=lambda t,c,w:np.exp(-(((t-c+180)%360-180)/w)**2)
def cabezas(X):
    """altura (dm) de cada cabeza del brazo por sitio a lo largo y alrededor del hueso: 0 delante, 90 fuera, 180 detrás, -90 dentro"""
    f,g,t,r=polar(X); h=.115*gt(t,-4,40)*gau(f,.62,.19)-.022*gt(t,6,6)*gau(f,.56,.17)
    h+=.112*gt(t,118,31)*gau(f,.62,.18)+.110*gt(t,-142,32)*gau(f,.56,.21)+.045*gt(t,-108,20)*gau(f,.82,.11)+.030*gt(t,150,14)*gau(f,.76,.10)+.060*gt(t,67,11)*gau(f,.76,.15)
    en=s(.40,.52,f)*s(1.02,.90,f); h-=.045*gt(t,50,6.5)*en*s(.45,.6,f)+.050*gt(t,83,6.5)*en*s(.45,.6,f)+.045*gt(t,-70,8)*en
    w=8+17*s(.52,.80,f); h-=.075*gt(t,174,w)*s(.44,.62,f)*s(1.04,.94,f); return h*s(.24,.50,f)*s(1.12,.98,f)*(r<1.2)
# --- braquial: la tira entre el bíceps y la cabeza lateral del tríceps, de media altura al codo
fP,gP,_=brazo(P); re=np.zeros(len(P),bool); re[::7]=True; Pa=abs_(P)
def cerca(X,ids,qq=None,XX=None):
    XX=Pa if XX is None else XX; qq=q if qq is None else qq; k=np.isin(qq,ids)&re; return cKDTree(XX[k]).query(abs_(X),workers=-1)[0]
f_,g_,t_,r_=polar(P); z=(r_<1.2)&(f_>.40)&(f_<.97)&(g_<.02)&np.isin(q,(16,17,18,20,21,22)); q[z&(t_>4)&(t_<52)]=16; q[z&(t_<=4)&(t_>-68)]=17; k=z&(t_>=52)&(t_<82); q[k&(f_>.50)]=18; q[k&(f_<=.50)]=21; q[z&(t_>=82)&(t_<174)]=21; k=z&((t_>=174)|(t_<=-68)); q[k]=20; q[k&(t_<=-68)&(t_>-125)&(f_>.66)]=22
# las fronteras del brazo y el hombro venían a dientes: cada punto pasa a ser de quien más pesa en el centímetro de alrededor, medido sobre el cuerpo
z=np.flatnonzero(np.isin(q,(4,5,6,16,17,18,19,20,21,22))&(P[:,1]>2.5)); _,u_=np.unique(np.round(P[z]/.022).astype(np.int64)@[1,4096,4096**2],return_index=True); sm=z[u_]; tr_=cKDTree(P[sm]); d_,i_=tr_.query(P[sm],2*20,distance_upper_bound=.16,workers=-1); w_=np.where(np.isfinite(d_),np.exp(-(d_/.075)**2),0); qs=np.r_[q[sm],0][i_]; vo=np.stack([(w_*(qs==i)).sum(1) for i in range(25)],1)
for a_ in np.array_split(z,8):
    d_,i_=tr_.query(P[a_],6,workers=-1); w_=np.exp(-(d_/.03)**2)+1e-9; q[a_]=(vo[i_]*w_[...,None]).sum(1).argmax(1)
# --- distancia de cada punto al borde de su músculo (dm)
def borde(X,ids_x,qq,XX,tope=1.2):
    d=np.full(len(X),tope); X=abs_(X)
    for i in np.unique(ids_x):
        if i==0 or i>27: continue
        k=ids_x==i; p=X[k]; lo,hi=p.min(0)-.8,p.max(0)+.8; o=(qq!=i)&(XX>lo).all(1)&(XX<hi).all(1)
        if o.any(): d[k]=cKDTree(XX[o]).query(p,workers=-1)[0]
    return d
#      cuánto sale el vientre (dm), medio ancho en que sube (dm)
FU=1.45
SUBE={19:(.055,.30),23:(.045,.35),24:(.035,.30),9:(.030,.5),11:(.070,.75),15:(.030,.34)}
def manga(X,qq,d):
    """1 en el brazo, 0 en el tronco; el deltoides monta sobre las cabezas y se funde con ellas, sin escalón"""
    br=np.isin(qq,(16,17,18,19,20,21,22,23,24)); de=np.isin(qq,(4,5,6)); o=np.zeros(len(X)); o[br]=.42+.58*s(0,.34,cerca(X[br],(4,5,6))); o[de]=.42*s(.42,0,d[de]); return o
def relieve(X,qq,d):
    """altura del vientre en cada punto, en dm"""
    f,g,r=brazo(X); Xa=abs_(X); h=np.zeros(len(X)); a=np.array([SUBE.get(i,(0,.4))[0] for i in range(64)])[qq]; R=np.array([SUBE.get(i,(0,.4))[1] for i in range(64)])[qq]; p=1-(1-np.clip(d/R,0,1))**2.1; en=np.ones(len(X))
    k=np.isin(qq,(16,17)); en[k]=(.25+1.05*gau(f,.60,.24))[k]                       # pico pasada la mitad, tendón largo al codo
    k=qq==21; en[k]=(.10+1.15*gau(f,.44,.20))[k]                                    # cabeza lateral: alta y por fuera
    k=qq==20; en[k]=(.10+1.10*gau(f,.42,.24))[k]                                    # cabeza larga: del omóplato a media altura
    k=qq==18; en[k]=(1.0*gau(f,.72,.20))[k]
    k=qq==19; en[k]=(.15+1.0*gau(g,.10,.24))[k]; k=np.isin(qq,(23,24)); en[k]=(.15+.95*gau(g,.24,.24))[k]
    k=qq==11; en[k]=(.25+.9*gau(Xa[:,1],3.7,.95))[k]
    h=a*p*en+FU*cabezas(X)*manga(X,qq,d)
    # tendón del tríceps: la herradura. Placa plana entre las dos cabezas, del centro del brazo al codo
    return h
bi=np.zeros(nb,int); v0=np.where(bx[:,0]<.5,ba[:,0],ba[:,1]); uvp=np.clip(np.round(M.uv[:do]/65535*2048-.5).astype(int),0,2047); im=np.zeros((2048,2048),int); im.ravel()[A.idx]=q; bi[v0]=im[uvp[:,1],uvp[:,0]]
su=q[re]; XX=Pa[re]; dB=borde(M.B,bi,su,XX)
def tendon(X):
    """0..1: cuánto es tendón. La línea media por detrás, donde se tocan las cabezas larga y lateral"""
    f,g,r=brazo(X); z=(f>.35)&(f<1.1)&(np.linalg.norm(abs_(X)-H1-np.outer(f,CO-H1),axis=1)<1.1); o=np.zeros(len(X)); D=np.maximum(cerca(X[z],(20,),q),cerca(X[z],(21,),q)); w=.05+.42*s(.50,.80,f[z]); o[z]=s(w*1.35,w*.65,D)*s(.46,.62,f[z])*s(1.06,.94,f[z]); return o
hB=relieve(M.B,bi,dB); 
E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(nb,nb)).tocsr(); G.data[:]=1; G=sp.diags(1/np.maximum(G.sum(1).A1 if hasattr(G.sum(1),'A1') else np.asarray(G.sum(1)).ravel(),1))@G
# dónde se puede tocar: ni cara, ni manos, ni por debajo de la cintura; el pecho y el abdomen se quedan
Ba=abs_(M.B); fB,gB,_=brazo(M.B); vale=s(1.75,2.2,Ba[:,1])*s(7.2,6.7,Ba[:,1]); vale=np.where(gB>0,np.maximum(vale,1),vale)*s(.86,.62,gB); vale*=np.where(np.isin(bi,(1,2,3,25,26,27,0)),0,1)
hB*=vale
for _ in range(3): hB=.4*hB+.6*(G@hB)
B2=M.B+n0*hB[:,None]; n1=normales(B2,F); print('mm máx',hB.max()*100,'mín',hB.min()*100)
DV=B2-M.B; dn=n1-n0; V2=M.V.copy(); V2[:do]+=DV[ba[:,0]]*(1-bx)+DV[ba[:,1]]*bx; N2=M.N.copy(); N2[:do]+=dn[ba[:,0]]*(1-bx)+dn[ba[:,1]]*bx; N2/=np.linalg.norm(N2,axis=1,keepdims=True)+1e-9
# --- lo fino, que no cabe en la malla, al relieve
hP=relieve(P,q,borde(P,q,su,XX));  vP=A.lleva(vv:=np.where(np.arange(len(M.V))<do,1,0)[:,None].astype('f4')*0+np.r_[vale[v0],np.zeros(len(M.V)-do)][:,None])[:,0]; hv=np.r_[hB[ba[:,0]]*(1-bx[:,0])+hB[ba[:,1]]*bx[:,0],np.zeros(len(M.V)-do)][:,None]
fino=hP*vP-A.lleva(hv)[:,0]; Hf=A.imagen(fino.astype('f4')); al=cv2.GaussianBlur(A.ll.astype('f4'),(0,0),4); Hf=cv2.GaussianBlur(Hf,(0,0),4)/np.maximum(al,1e-3); TX=A.imagen(A.lleva(V2).astype('f4'))
def pend(H):
    o=[]
    for e in(1,0):
        k=np.roll(A.ll,-1,e)&np.roll(A.ll,1,e)&A.ll; m=np.linalg.norm((np.roll(TX,-1,e)-np.roll(TX,1,e))/2,axis=-1); k&=(m<.035)&(m>.0004); dh=(np.roll(H,-1,e)-np.roll(H,1,e))/2; o.append(np.where(k,-dh/np.maximum(m,.001),0))
    return o
gx,gy=[(lee(n).astype('f4')/255-.50196)*2 for n in('piel-u','piel-v')]; gx,gy=[g if g.ndim==2 else g[...,0] for g in(gx,gy)]; px,py=pend(Hf); ZA=A.imagen((vP*s(-.02,.16,gP)*0+vP*s(.12,.30,fP)*(np.linalg.norm(abs_(P)-H1-np.outer(np.clip(fP,0,1.1),CO-H1),axis=1)<1.25)*np.where(gP>0,s(.18,-.02,gP),1)).astype('f4')); ZA=cv2.GaussianBlur(ZA,(0,0),6)
ZE=A.imagen((s(.1,-.25,P[:,2])*s(1.75,2.1,P[:,1])*s(6.9,6.4,P[:,1])*s(2.3,1.9,np.abs(P[:,0]))).astype('f4'))*(1-ZA); ZE=cv2.GaussianBlur(ZE,(0,0),6)
def suave(g,w): return cv2.GaussianBlur(g*A.ll,(0,0),w)/np.maximum(cv2.GaussianBlur(A.ll.astype('f4'),(0,0),w),1e-3)
gx,gy=[g*(1-ZA)+(.80*suave(g,3.2))*ZA for g in(gx,gy)]                       # brazo: queda la forma, se van los bultos sin nombre
gx,gy=[g*(1-ZE)+np.clip(1.45*suave(g,5),-.9,.9)*ZE for g in(gx,gy)]          # espalda: más hondo cada surco y sin arrugas de papel
px,py=[1.15*x for x in(px,py)]; print('pendiente fina',np.abs(px).max(),np.percentile(np.abs(px[A.ll]),99))
# el brazo tiene el atlas muy estirado y a triángulos: su relieve pasa a la normal de cada punto, que con la malla nueva lo aguanta y no deja facetas
Tu,Bv=A.base(O.V,O.N); tt=A.tri.ravel()[A.idx]; za=ZA.ravel()[A.idx]; kz=np.flatnonzero(za>.02); kz=kz[::5]; dl=(Tu[tt[kz]]*gx.ravel()[A.idx][kz][:,None]+Bv[tt[kz]]*gy.ravel()[A.idx][kz][:,None])*za[kz][:,None]; vz=np.flatnonzero((np.abs(M.V[:do,0])>1.4)&(M.V[:do,1]>2)); di,ii=cKDTree(P[kz]).query(M.V[vz],24,distance_upper_bound=.09,workers=-1); w=np.where(np.isfinite(di),np.exp(-(di/.035)**2),0); dd=np.vstack([dl,[0,0,0]])[ii]; dd=(dd*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-6)[:,None]; N3=N2.copy(); N3[vz]+=dd; N3/=np.linalg.norm(N3,axis=1,keepdims=True)+1e-9
gx,gy,px,py=[g*(1-ZA) for g in(gx,gy,px,py)]
# --- ficheros del móvil
VER=24; from concurrent.futures import ThreadPoolExecutor
assert np.abs(V2).max()<=D.c['escala']; D.V=V2; D.N=N3; D.B=B2; x_=(16,17,18,20,21,22); D.cual[:do,2]=np.where(np.isin(bi[v0],x_)&np.isin(D.cual[:do,2],x_),bi[v0],D.cual[:do,2])
mm=np.zeros(2048*2048,'u1'); mm[:]=mapa.ravel(); mm[A.idx]=(mapa.ravel()[A.idx]&64)|q; mm=mm.reshape(2048,2048)
brz=np.isin(q,(16,17,18,20,21,22)); dq=np.zeros(len(q)); dq[brz]=borde(P[brz],q[brz],su,XX,.6); ca=np.zeros(len(q)); 
for i in (16,17,18,20,21,22): k=q==i; ca[k]=np.clip(dq[k]/max(np.percentile(dq[k],90),.02),0,1)
t_=lee('piel-t').copy(); mk=A.imagen(brz.astype('f4')); mk_=cv2.GaussianBlur(mk,(0,0),3); n_=np.maximum(mk_,1e-3); gg=cv2.GaussianBlur(A.imagen((ca*brz).astype('f4')),(0,0),3)/n_*255; ss=cv2.GaussianBlur(A.imagen((.45*s(.07,.012,dq)*brz*s(.36,.46,fP)).astype('f4')),(0,0),2.5)/n_*255; w=s(.35,.9,mk_)[...,None]
t_=np.dstack([t_[...,0],t_[...,1]*(1-w[...,0])+np.clip(gg,0,255)*w[...,0],t_[...,2]*(1-w[...,0])+np.clip(ss,0,255)*w[...,0]]).astype('u1')
# el surco se oscurece donde el relieve se hunde de verdad; la raya pintada de ancho fijo solo queda insinuada
def hondo(a,b,w): a,b=[cv2.GaussianBlur(np.clip(x,-1,1)*A.ll,(0,0),w)/np.maximum(cv2.GaussianBlur(A.ll.astype('f4'),(0,0),w),1e-3) for x in(a,b)]; return np.clip(-(np.gradient(a,axis=1)+np.gradient(b,axis=0)),0,None)
HO=hondo(gx+px,gy+py,2.5)*.6+hondo(gx+px,gy+py,6)*1.6; cz=np.zeros(2048*2048,'f4'); cz[A.idx]=s(7.0,6.4,P[:,1])*np.where(gP>0,s(.8,.6,gP),1)*s(-5.6,-5.2,P[:,1])*((mapa.ravel()[A.idx]&64)==0); cz=cv2.GaussianBlur(cz.reshape(2048,2048),(0,0),4); print('hondura p99',np.percentile(HO[cz>.5],[50,90,99]))
b_=t_[...,2].astype('f4'); t_[...,2]=np.clip(b_*(1-cz)+cz*np.clip(.18*b_+HO*2600,0,190),0,255).astype('u1')
GX,GY=[np.clip(np.round((x/2+.50196)*255),0,255).astype('u1') for x in(gx+px,gy+py)]
wb=lambda a,n,**k:Image.fromarray(a).save(PUB+f'{n}{VER}.webp',**k)
with ThreadPoolExecutor(4) as ex: r=[ex.submit(wb,mm,'piel-m',lossless=True,method=4),ex.submit(wb,GX,'piel-u',quality=86,method=6),ex.submit(wb,GY,'piel-v',quality=86,method=6),ex.submit(wb,t_,'piel-t',quality=90,method=6),ex.submit(D.guarda,PUB+f'atleta{VER}')]; [x.result() for x in r]
import shutil; shutil.copy(BASE+'piel-f23.webp',PUB+f'piel-f{VER}.webp'); print(round(time.time()-t0,1),'s')
