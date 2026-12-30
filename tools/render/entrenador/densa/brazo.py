"""Pasa a la malla de la app los brazos de la escultura medida en base/brazo-escultura.npz. Lo llama todo.py"""
from forma import *; from atl import BASE,PUB; from scipy.ndimage import gaussian_filter
from escultura import FI,TH
REAL=1.25; HOM=1.34
CO=np.array([(.0,46),(.30,45),(.45,43.5),(.55,43.0),(.65,41.5),(.75,38.5),(.85,34.5),(.95,31.0),(1.02,29.8),(1.12,31.5),(1.25,32.5),(1.38,31.5),(1.5,28.5),(1.65,23.8),(1.8,19.6),(1.95,17.4),(2.0,17.2),(2.2,18.5)])
def lee_mapa(z,que='9a7b36',giro=((0,0),(1,0),(1.5,8),(1.95,28))):
    R=z[que].copy(); me=np.nanmedian(R,1,keepdims=True); mal=~(R<1.5*me); 
    R=np.where(mal,np.nan,R)
    for i in range(len(R)):                                   # huecos (axila, mano): se cierran con lo de alrededor
        k=np.isfinite(R[i]); R[i]=np.interp(TH,TH[k],R[i][k],period=2*np.pi)
    malo=gaussian_filter(mal.astype(float),(3,3),mode=('nearest','wrap')); R=gaussian_filter(R,(1.0,.6),mode=('nearest','wrap'))
    g=np.radians(np.interp(FI,*zip(*giro))); R=np.stack([np.interp(TH-g[i],TH,R[i],period=2*np.pi) for i in range(len(R))]); return R,malo
def en(Z,f,t):
    a=np.clip((f-FI[0])/.01,0,len(FI)-1.001); b=(np.radians(t)%(2*np.pi))/TH[1]; i,j=a.astype(int),b.astype(int); u,v=a-i,b-j; n=len(TH); return (Z[i,j%n]*(1-v)+Z[i,(j+1)%n]*v)*(1-u)+(Z[i+1,j%n]*(1-v)+Z[i+1,(j+1)%n]*v)*u
def lleva(M,R,malo):
    br=Brazo(M); L=np.where(M.B[:,:1]<0,[-1,1,1],[1,1,1]); X=M.B*L; f,t,r,q,i=br.sitio(X); c=delBrazo(M)
    pe=np.array([np.sum(np.hypot(*(np.diff(np.c_[a*np.cos(TH),a*np.sin(TH)],axis=0,append=[[a[0],0]]).T)))*10 for a in R]); K=np.interp(FI,*CO.T)/pe; k0=np.mean(K[(FI>.46)&(FI<.56)]); K=np.where(FI<.5,k0+(HOM-k0)*su(.50,.24,FI),K); K=gaussian_filter(K,4,mode='nearest'); lo=gaussian_filter(R,(9,5),mode=('nearest','wrap')); R=lo+REAL*(R-lo)
    ha=en(R*K[:,None],f,t); w=su(-.05,.30,f)*su(2.0,1.78,f)*su(1.5,1.25,r)*(X[:,0]>1.7)*su(.15,.60,c)*(1-su(.03,.35,en(malo,f,t))*(f<.6)); D=q*((ha/np.maximum(r,1e-4)-1)*w)[:,None]; return D*L,w,f,t,np.clip(ha/np.maximum(r,1e-4),.6,1.2),br
def brazos(M,sal):
    R,malo=lee_mapa(np.load(BASE+'brazo-escultura.npz')); DB,w,f,t,kb,br=lleva(M,R,malo); G=red(M); kb=1+(kb-1)*w; X=M.B+DB
    for _ in range(4): kb=.5*kb+.5*(G@kb)
    bo=np.clip(4*w*(1-w),0,1)*(f<.6)                         # junta con el hombro, el pecho y la axila
    for _ in range(10): X=X+bo[:,None]*.5*(G@X-X)
    for _ in range(3): X=X+.5*(G@X-X)*w[:,None]; X=X-.515*(G@X-X)*w[:,None]
    DB=X-M.B; nc=M.r['cuerpo']; b=(M.bx/255.)[:,None]; DV=np.zeros_like(M.V); DV[:nc]=DB[M.ba[:,0]]*(1-b)+DB[M.ba[:,1]]*b; nw=np.maximum(w,bo); nv=np.zeros(len(M.V)); nv[:nc]=nw[M.ba[:,0]]*(1-b[:,0])+nw[M.ba[:,1]]*b[:,0]
    nB=normales(X,tejido(M)); nN=np.zeros_like(M.V); nN[:nc]=nB[M.ba[:,0]]*(1-b)+nB[M.ba[:,1]]*b; print('mueve hasta',np.linalg.norm(DB,axis=1).max()*10,'cm'); mueve(M,DB,DV,kb,nv,nN); M.guarda(sal)
