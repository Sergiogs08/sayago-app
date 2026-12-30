"""Último paso de la piel, sobre lo que deja esculpe.py (piel-t24, en base/): escribe piel-t25: cejas de pelo y barba de puntos, en vez de manchas. La forma, la densidad y el tono medio son los que ya tenía la cara; no se mueve ni un punto de la malla. Uso: python cara.py [carpeta para verlo]"""
import sys; from malla import *; import cv2; from PIL import Image; from scipy.spatial import cKDTree
import os; PUB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../public/maniqui/'); az=np.random.default_rng(25)
M=Malla(PUB+'atleta25.bin'); t=np.asarray(Image.open(PUB+'../../tools/render/entrenador/base/piel-t24.webp')).astype('f4'); nc=M.r['cuerpo']; T=M.tri[(M.tri<nc).all(1)]; V=M.V; T=T[(V[T][:,:,1]>6.4).all(1)]
# dónde cae cada texel de la cabeza (dm) y hacia dónde mira
P=np.zeros((2048,2048,3),'f4'); N=np.zeros_like(P); vivo=np.zeros((2048,2048),bool); UV=M.uv/65535*2048-.5
for tr in T:
    p=UV[tr]; x0,y0=np.maximum(np.floor(p.min(0)).astype(int)-1,0); x1,y1=np.minimum(np.ceil(p.max(0)).astype(int)+1,2047)
    if x1-x0>150 or y1-y0>150: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
    if abs(d)<1e-9: continue
    b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d; c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d; a=1-b-c; k=np.minimum(np.minimum(a,b),c)>-.15; w=np.stack([a,b,c],-1)[k]
    P[y0:y1+1,x0:x1+1][k]=w@V[tr]; N[y0:y1+1,x0:x1+1][k]=w@M.N[tr]; vivo[y0:y1+1,x0:x1+1][k]=True
pelo=t[...,2]/255; ojo=np.zeros_like(vivo); ojo[0:70,432:546]=True                 # los ojos son piezas aparte: no se tocan
C=P[vivo&~ojo]; print('texeles',len(C),'caja',C.min(0).round(2),C.max(0).round(2),'mm por texel',round(float(np.median(np.linalg.norm(np.diff(P,axis=1),axis=2)[vivo[:,1:]&vivo[:,:-1]]))*100,2))
delante=vivo&~ojo&(N[...,2]>-.35); x,y=P[...,0],P[...,1]; ti=t[...,0].copy(); su=lambda a,b,q:(lambda k:k*k*(3-2*k))(np.clip((q-a)/(b-a),0,1))
def media(a,m,s): w=cv2.GaussianBlur(m.astype('f4'),(0,0),s); return cv2.GaussianBlur(a*m,(0,0),s)/np.maximum(w,1e-3)
def pelos(ms,ks,an,la,gr,fu):
    """trazos finos en el atlas: desde cada raíz (fila, columna), un pelo de `la` dm en la dirección `an` vista de frente, de `gr` texeles en la raíz y que se afila"""
    E=4; o=np.zeros((2048,2048),'f4'); y0,y1,x0,x1=max(ms.min()-24,0),min(ms.max()+24,2047),max(ks.min()-24,0),min(ks.max()+24,2047); c=np.zeros(((y1-y0)*E,(x1-x0)*E),'f4')
    for i,j,a,l,g,f_ in zip(ms,ks,an,la,gr,fu):
        if not(delante[i,min(j+2,2047)] and delante[i,j-2] and delante[min(i+2,2047),j] and delante[i-2,j]): continue
        J=np.stack([(P[i,j+2]-P[i,j-2])/4,(P[i+2,j]-P[i-2,j])/4],1); d=np.array([np.cos(a),np.sin(a)]); q=np.linalg.lstsq(J[:2],d*l,rcond=None)[0]
        n=np.hypot(*q); q=q*min(1,26/max(n,1e-6)); p=np.array([j+.5-x0,i+.5-y0]); cu=np.array([-q[1],q[0]])*.10
        pt=[(p+q*u+cu*np.sin(np.pi*u))*E for u in(0,.34,.67,1.)]
        for k,w in enumerate((1.,.8,.5)):
            b=np.zeros(1); cv2.line(c,tuple(int(v*8) for v in pt[k]),tuple(int(v*8) for v in pt[k+1]),float(f_*(1-.18*k)),max(1,round(g*E*w)),cv2.LINE_AA,3)
    o[y0:y1,x0:x1]=cv2.resize(c,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); return o
# --- cejas: salen hacia arriba junto a la nariz y se tumban hacia la sien
ax=np.abs(x); caja=delante&(ax>.10)&(ax<.74)&(y>8.27)&(y<8.56)&(N[...,2]>.1); lisa=media(pelo,delante,1.5); ce=caja&(lisa>.10); s_=(ax-.14)/.52
i,j=np.nonzero(caja); w=np.clip(lisa[i,j]-.10,0,1)*np.interp(s_[i,j],[-.1,.12,.35,.8,1.15],[.25,.7,1,.9,.45]); e=az.choice(len(i),900,p=w/w.sum(),replace=False); i,j=i[e],j[e]; u=np.clip(s_[i,j],0,1)
cen=np.array([np.average(y[ce&(np.abs(s_-q)<.08)],weights=lisa[ce&(np.abs(s_-q)<.08)]) for q in np.linspace(0,1,9)]); alto=np.clip((y[i,j]-np.interp(u,np.linspace(0,1,9),cen))/.05,-1,1)
an=np.radians(np.interp(u,[0,.15,.4,.7,1],[74,48,20,-8,-26])-24*alto*su(.05,.3,u)+az.normal(0,7,len(u))); an=np.where(x[i,j]<0,np.pi-an,an)
tr=pelos(i,j,an,np.interp(u,[0,.3,.8,1],[.055,.080,.075,.055])*az.uniform(.8,1.2,len(u)),az.uniform(.6,1.,len(u)),az.uniform(.45,.95,len(u)))
fu=su(.0,.12,cv2.GaussianBlur((caja&(lisa>.08)).astype('f4'),(0,0),5)); pel=pelo.copy(); nu=np.clip(.40*lisa+.46*tr,0,.74); pel=pel*(1-fu)+nu*fu; piel_=float(np.median(ti[delante&(y>8.6)&(y<8.9)&(ax<.4)])); ti=ti*(1-fu)+fu*(piel_-(piel_-60)*np.clip(.36*lisa+.40*tr,0,1))
# --- barba de dos días: la misma cantidad en cada sitio, en puntos
labio=cv2.dilate((delante&(ax<.36)&(y>7.30)&(y<7.62)&(N[...,2]>.2)&(cv2.GaussianBlur(ti,(0,0),2.5)<172)).astype('u1'),np.ones((7,7)))>0; nariz=cv2.dilate((delante&(pelo>.8)&(y<8)).astype('u1'),np.ones((9,9)))>0
ba=vivo&~ojo&(y<8.20)&(y>6.75)&~labio&~nariz&(P[...,2]>-.1); d=media(pelo,ba,9.)*ba; fb=cv2.GaussianBlur(ba.astype('f4'),(0,0),2.)*su(8.20,8.05,y)*su(6.98,7.14,y)*(~labio)*(~nariz)*ba
i,j=np.nonzero(ba&(d>.02)); w=d[i,j]; e=np.flatnonzero(az.random(len(i))<w*.115); i,j=i[e],j[e]; print('puntos de barba',len(i))
an=np.radians(-90+az.normal(0,22,len(i)))+np.where(x[i,j]<0,-1,1)*.35; tb=pelos(i,j,an,az.uniform(.010,.022,len(i)),az.uniform(.9,1.35,len(i)),az.uniform(.55,1.,len(i)))
k=ba&(d>.05); fa=.42*d[k].mean()/max(tb[k].mean(),1e-3); print('cuánto pesa cada punto',round(float(fa),2),'pelo medio antes y ahora',round(float(pel[k].mean()),3),end=' '); nu=np.clip(.58*d+min(fa,1.1)*tb,0,.95); pel=pel*(1-fb)+nu*fb; ti_l=media(t[...,0],ba,9.); ti=ti*(1-fb)+(ti_l+6-34*np.clip(tb,0,1))*fb; print(round(float(pel[k].mean()),3))
# --- labios: con su color y su borde, sin barba dentro. El de abajo, más lleno
ar=7.485+.022*np.exp(-((ax-.075)/.05)**2)-.012*np.exp(-(ax/.03)**2)-.30*np.clip(ax-.10,0,1)**1.5; ab=7.325+1.15*np.clip(ax-.03,0,1)**2; la_=(delante&(ax<.33)&(N[...,2]>.0)).astype('f4')*su(ab-.012,ab+.012,y)*su(ar+.010,ar-.010,y)*su(.30,.25,ax); la_=cv2.GaussianBlur(la_,(0,0),1.2); linea=np.exp(-((y-7.425)/.010)**2)*la_
pel=pel*(1-la_); ti=ti*(1-la_)+la_*(140-24*su(7.42,7.44,y)-46*linea)
t[...,2]=np.clip(pel*255,0,255); t[...,0]=np.clip(ti,0,255); im=Image.fromarray(np.round(t).astype('u1')); im.save(PUB+'piel-t26.webp',quality=92,method=6)
if len(sys.argv)>1: np.savez(sys.argv[1]+'/cab.npz',P=P,N=N,vivo=vivo,pelo=pel,ti=ti)
