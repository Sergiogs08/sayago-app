"""Pone al día los mapas de la piel con la forma nueva: pinta.py malla.bin atleta25.bin número piel-t25.webp salida. Lo llama todo.py"""
from forma import *; from atl import *; import cv2; from PIL import Image
P_=PUB; v=sys.argv[3]
M=Malla(sys.argv[1]); O=Malla(sys.argv[2]); A=At(O); nc=M.r['cuerpo']; b=(M.bx/255.)[:,None]; G=red(M); F=tejido(M)
le=lambda n,q:np.asarray(Image.open(P_+f'{n}{q}.webp')).copy()
aV=lambda B:np.r_[B[M.ba[:,0]]*(1-b)+B[M.ba[:,1]]*b,np.zeros((len(M.V)-nc,B.shape[1]))]
# curvatura de la forma nueva: hondo y saliente, a dos tamaños
def curva(B,k):
    X=B.copy(); 
    for _ in range(k): X=.5*X+.5*(G@X)
    n=normales(X,F); return ((X-G@X)*n).sum(1), n
Bz=M.B; X=Bz.copy(); 
for _ in range(40): X=.4*X+.6*(G@X)
n=normales(X,F); al=((Bz-X)*n).sum(1)                                              # cuánto sobresale (+) o se hunde (−), en dm
for _ in range(2): al=.5*al+.5*(G@al)
br=Brazo(M); L=np.where(M.B[:,:1]<0,[-1,1,1],[1,1,1]); f,_,r,_,_=br.sitio(M.B*L); zo=su(.08,.42,f)*su(2.0,1.75,f)*su(1.5,1.25,r)*su(.15,.6,delBrazo(M))
q=A.lleva(aV(np.c_[al,zo,M.B]).astype('f4')); H,Z=[A.imagen(q[:,i].astype('f4')) for i in(0,1)]; po=q[:,2:]
sa=lambda a,w:cv2.GaussianBlur(a*A.ll,(0,0),w)/np.maximum(cv2.GaussianBlur(A.ll.astype('f4'),(0,0),w),1e-3)
Z=sa(Z,3); H=sa(H,5); k=(Z>.5)&A.ll; print('relieve del brazo',np.percentile(H[k],[1,5,50,95,99]))
from cuales import cual
def de(X,q0,c): f,t,r,_,_=br.sitio(X*np.where(X[:,:1]<0,[-1,1,1],[1,1,1])); return cual(f,t,q0,r,c)
mp=le('piel-m','25'); mp=mp if mp.ndim==2 else mp[...,0]; px=mp.ravel()[A.idx]; ql=(px&63).astype(int); carne=A.lleva(aV(delBrazo(M)[:,None]).astype('f4'))[:,0]; pr=po.astype(float); k=np.flatnonzero((carne>.3)&(np.abs(pr[:,0])>1.5)); q2=ql.copy(); q2[k]=de(pr[k],ql[k],carne[k]); print('texeles que cambian de músculo',(q2!=ql).sum(),'de',len(k))
mm=mp.copy().ravel(); mm[A.idx]=(px&64)|q2; Image.fromarray(mm.reshape(2048,2048)).save(P_+f'piel-m{v}.webp',lossless=True,method=4)
# distancia de cada texel a la frontera de su músculo: 0 en el borde, 1 en el centro del vientre
za=k[::3]; dq=np.zeros(len(ql))
from concurrent.futures import ThreadPoolExecutor
def una(m):
    s=k[q2[k]==m]; otra=cKDTree(pr[za[q2[za]!=m]]); d=otra.query(pr[s],distance_upper_bound=.7)[0]; d[~np.isfinite(d)]=.7; return s,np.clip(d/max(np.percentile(d,90),.02),0,1)
with ThreadPoolExecutor(4) as ex:
    for s,d in ex.map(una,np.unique(q2[k])): dq[s]=d
va=M.V[:nc]; cv=(delBrazo(M)[M.ba[:,0]]*(1-b[:,0])+delBrazo(M)[M.ba[:,1]]*b[:,0]); por=M.por[:nc].astype(int); kv=np.flatnonzero((cv>.3)&(np.abs(va[:,0])>1.5)); nu=por.copy(); nu[kv]=de(va[kv],por[kv],cv[kv]); M.pos[:nc,3]=((M.inf[:nc].astype(int)<<6)|nu).astype('<u2').view('<i2'); x_=(16,17,18,19,20,21,22,23,24); w_=np.isin(nu,x_)&np.isin(M.trato[:nc,3],x_); M.trato[:nc,3]=np.where(w_,nu,M.trato[:nc,3]); M.pon('pos',M.pos); M.pon('trato',M.trato); M.guarda(sys.argv[5])
t=np.asarray(Image.open(sys.argv[4])).astype('f4')
sur=np.clip((-H-.006)/.035,0,1)*150; cre=np.clip(.62+H/.05,.30,.95)*255; t[...,2]=t[...,2]*(1-Z)+sur*Z; t[...,0]=t[...,0]*(1-Z)+cre*Z; t[...,1]=t[...,1]*(1-Z)+255*sa(A.imagen(dq.astype('f4')),3)*Z
# cabeza: el relieve horneado era de la cara de antes; se queda en un tercio (orejas y ojos, enteros)
yo=q[:,3]; xo=np.abs(q[:,2]); zz=q[:,4]; from cabeza import facciones; ca=(1-facciones(q[:,2:5]))*np.maximum(su(6.55,6.95,yo),np.maximum(su(5.95,6.1,yo)*su(.5,.3,xo)*su(.3,.5,zz),su(6.4,6.6,yo)*su(1.35,1.1,xo)*su(.45,.2,zz)))*(1-su(.72,.84,xo)*su(7.7,7.8,yo)*su(8.7,8.6,yo)*su(-.3,-.1,zz)); K=sa(A.imagen(ca.astype('f4')),4)
e=np.mgrid[0:2048,0:2048]; ojo=(e[1]>436)&(e[1]<542)&(e[0]>0)&(e[0]<69); K[ojo]=0; K=np.maximum(K,1.389*np.clip(sa(cv2.dilate(Z,np.ones((9,9)))*A.ll,4)*1.3,0,1))          # el brazo ya lleva todo su relieve en la malla
for n_ in('piel-u','piel-v'):
    g=le(n_,'25').astype('f4'); g_=g if g.ndim==2 else g[...,0]; m=.50196*255; g2=m+(g_-m)*(1-.72*K); Image.fromarray(np.clip(np.round(g2),0,255).astype('u1')).save(P_+f'{n_}{v}.webp',quality=86,method=6)
Image.fromarray(np.clip(np.round(t),0,255).astype('u1')).save(P_+f'piel-t{v}.webp',quality=90,method=6)
