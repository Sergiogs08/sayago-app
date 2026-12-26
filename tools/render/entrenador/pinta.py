"""Color de la piel nueva: foto CC0 de MakeHuman llevada al atlas + ojos, cejas, barba y degradado pintados pelo a pelo. Ninguna foto de Sergio se usa aquí."""
import bpy,sys; sys.path.insert(0,sys.argv[1]); from musculo import *; from PIL import Image; import cv2; from hornea import raster
rng=np.random.default_rng(11); S=sys.argv[2]; AT=np.load(AQ_+'/atlas.npz'); m1=np.load(AQ_+'/m1.npz'); V,F=m1['V'],m1['F']; LM=np.load(AQ_+'/ojos.npz')['LM']; n=normales(V,F)
T=S+'/mhn/x/opt/makehuman/data/skins/textures/'; im=np.asarray(Image.open(T+'young_lightskinned_male_diffuse2.png').convert('RGB')).astype('f4')/255
mu=AT['mu']; C=cv2.remap(im,(mu[...,0]*2048-.5).astype('f4'),((1-mu[...,1])*2048-.5).astype('f4'),cv2.INTER_LINEAR)
N4=4096; fn=AQ_+'/r4.npz'
if not os.path.exists(fn): t,b,l=raster(N4); np.savez(fn,t=t.astype('i4'),b=b.astype('f4'),l=l)
z=np.load(fn); tri,bar,ll=z['t'],z['b'],z['l']; C=cv2.resize(C,(N4,N4),interpolation=cv2.INTER_CUBIC).clip(0,1)
FTc=F[tri]; en=lambda A:sum(A[FTc[...,k]]*bar[...,k,None] for k in range(3)); P=en(V.astype('f4')); X,Y,Z=P[...,0],P[...,1],P[...,2]
lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4); srg=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
C=lin(C).astype('f4')
# tono: iguala la luz horneada de la foto a gran escala y lo lleva a un moreno natural
cab=s(148,156,Y)
UVs=np.load(AQ_+'/base1.npz')['texcoords']; FTt=np.load(AQ_+'/base1.npz')['texcoord_faces']; cm_=cv2.GaussianBlur(C,(0,0),12); pq=np.clip((UVs*[N4,N4]).astype(int),0,N4-1); cu_=cm_[N4-1-pq[:,1],pq[:,0]]; cv_=np.stack([np.bincount(F.ravel(),cu_[FTt.ravel(),c],len(V))/np.bincount(F.ravel(),minlength=len(V)).clip(1) for c in range(3)],1); G_=grafo(F,len(V))
for _ in range(60): cv_=.4*cv_+.6*(G_@cv_)
gr=en(cv_.astype('f4')); med=np.median(C[ll&(Y<140)&(Y>30)],axis=0); print('mediana',med)
C=C*(1-.85*(1-cab)[...,None]*(1-med/np.maximum(gr,.02)))
C=np.where((cab<.5)[...,None],med+(C-med)*.72,C)
obj=np.array([.50,.285,.185]); C*=(obj/med)*np.array([1,1,1]); 
OJ={'l':[362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398],'r':[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246]}
def mancha(col,m): 
    global C; C=C*(1-m[...,None])+np.array(col,'f4')*m[...,None]
poly=lambda P2,q:cv2.pointPolygonTest
def dist_pol(idx,m):
    """distancia con signo (cm, >0 dentro) al contorno visto de frente"""
    pg=LM[idx][:,:2]; o=np.full(X.shape,-9.,'f4'); x,y=X[m],Y[m]; d=np.full(len(x),9.); ins=np.zeros(len(x),bool)
    for i in range(len(pg)):
        a,b=pg[i],pg[(i+1)%len(pg)]; e=b-a; t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e),0,1); d=np.minimum(d,np.hypot(x-a[0]-t*e[0],y-a[1]-t*e[1])); k=((a[1]>y)!=(b[1]>y))&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1]+1e-12)+a[0]); ins^=k
    o[m]=np.where(ins,d,-d); return o
cara=(Y>150)&(Z>6)&ll; print('cara',cara.sum()); np.save(AQ_+'/r4_P.npy',P.astype('f2'))
# labios y ojeras suaves
lab=dist_pol([61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],cara&(Y<162)); ml=s(-.12,.18,lab)*.55; mancha([.36,.165,.125],ml)
ojos=np.zeros(X.shape,'f4'); 
for g,l in ((1,'l'),(-1,'r')):
    m=cara&(np.abs(X-g*3.15)<2.2)&(np.abs(Y-165.94)<1.6); d=dist_pol(OJ[l],m); c=LM[OJ[l]].mean(0); cx=LM[OJ[l],0]; cen=np.array([(cx.min()+cx.max())/2-g*.03,c[1]+.10]); r=np.hypot(X-cen[0],Y-cen[1]); th=np.arctan2(Y-cen[1],X-cen[0]); R=.60
    den=s(-.02,.03,d); piel_=s(-.42,-.03,d)*(1-den); C*=(1-piel_[...,None]*np.array([.12,.20,.22])*.8)
    # línea de las pestañas: más arriba que abajo
    arr=s(-.05,.12,Y-c[1]); C*=1-(np.exp(-((d+.03)/.055)**2)*(.35+.5*arr))[...,None]
    esc=.80*np.stack([.60-.08*s(.5,1.4,np.abs(X-cen[0])),.545-.13*s(.4,1.3,np.abs(X-cen[0])),.50-.14*s(.4,1.3,np.abs(X-cen[0]))],-1); lag=np.exp(-((X-(c[0]-g*1.24))**2/.03+(Y-c[1]+.03)**2/.03)); esc=esc*(1-lag[...,None])+np.array([.50,.20,.16])*lag[...,None]
    som=.45+.55*s(.0,.34,d+.10*(1-arr)); fib=.5+.5*np.sin(th*41+3*np.sin(th*7))*np.sin(th*23+1.3); rr=r/R; iris=np.array([.075,.098,.108])*(.75+.75*fib[...,None]*s(.25,.6,rr)[...,None]); iris=iris+np.array([.10,.065,.02])*np.exp(-((rr-.45)/.13)**2)[...,None]; iris*=(1-.80*s(.78,1.,rr))[...,None]; iris*=(1-.96*(1-s(.33,.41,rr)))[...,None]
    k=1-s(.95,1.05,rr); oj=esc*(1-k[...,None])+iris*k[...,None]; oj*=som[...,None]; C=np.where(m[...,None],C*(1-den[...,None])+oj*den[...,None],C); ojos=np.maximum(ojos,np.where(m,den,0))
import types, os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pelo.py')).read().split('def siembra')[0].split('rng=')[0].split('from musculo')[0]+'\n'+'O=np.array([0,167.,5.])\n'+open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pelo.py')).read().split('O=np.array([0,167.,5.])')[1].split('def siembra')[0])
zc_=np.flatnonzero((Y>150)&ll); LL,dl,azl=largo(P.reshape(-1,3)[zc_].astype(float)); cu=np.zeros(N4*N4,'f4'); fun=s(.0,1.6,LL)*.75+.25*s(0,.35,LL); cu[zc_]=np.where(dl>0,s(0,.9+3.6*s(100,140,azl),dl)*(.48+.52*fun),0); cu=cu.reshape(N4,N4); g_=C.mean(-1,keepdims=True); sin=s(154,158,Y)*s(4,1,Z)+s(170.5,172.5,Y); sin=np.clip(sin,0,1)[...,None]*(1-cu[...,None]); C=C*(1-sin)+(np.array([1.62,.93,.61])*np.clip(g_,.20,.36)*1.0)*sin; mancha([.045,.027,.016],cu*.90)
# pelo a pelo: el trazo camina por la superficie en 3D y se deposita en el atlas
zona=np.flatnonzero((Y>148)&ll); Pz=P.reshape(-1,3)[zona]; KT=cKDTree(Pz); Nn=en(n.astype('f4')).reshape(-1,3)[zona]; acu=np.zeros(N4*N4,'f4')
def trazos(raiz,dirs,largo,curva,fuerza,pas=.012):
    """raiz (n,3), dirs (n,3), largo (n,) cm"""
    p=raiz.copy(); d=dirs.copy(); K=int(largo.max()/pas); 
    for i in range(K):
        viv=i*pas<largo; 
        if not viv.any(): break
        dd,j=KT.query(p[viv],k=2); nn=Nn[j[:,0]]; p[viv]=Pz[j[:,0]]*.3+p[viv]*.7; q=d[viv]; q=q-(q*nn).sum(1)[:,None]*nn+curva[viv]*pas; q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9; d[viv]=q; t=(i*pas/largo[viv]); w=fuerza[viv]*(1-t**2)
        for kk in range(2): np.maximum.at(acu,zona[j[:,kk]],w*np.exp(-(dd[:,kk]/.012)**2))
        p[viv]+=q*pas
def en_zona(m,nn): i=rng.choice(np.flatnonzero(m.reshape(-1)[zona]),nn); return i
def aplica(col,k):
    global C,acu; a=np.clip(acu.reshape(N4,N4)*k,0,1); mancha(col,a); acu=np.zeros(N4*N4,'f4')
CS,CI=(([336,296,334,293,300]),([285,295,282,283,276])),(([107,66,105,63,70]),([55,65,52,53,46]))
for g,(su_,in_) in ((1,CS),(-1,CI)):
    A=LM[su_]; B=LM[in_]; M_=(A+B)/2-np.array([0,.14,0]); al=np.array([.50,.50,.46,.34,.12]); nn=1500; t=rng.beta(1.0,1.15,nn)*3.98; i=t.astype(int); f=(t-i)[:,None]; ce=M_[i]*(1-f)+M_[i+1]*f; h=al[i]*(1-f[:,0])+al[i+1]*f[:,0]; u=np.clip(rng.normal(0,.5,nn),-1,1); h=h*np.clip(.45+t*.9,0,1); p=ce+rng.normal(0,.05,(nn,3))+np.c_[0*u,u*h,0*u]; tan=M_[i+1]-M_[i]; tan/=np.linalg.norm(tan,axis=1,keepdims=True); d=tan*(.55+.35*f)+np.c_[0*u,(.75-.28*t)*(1-.8*np.maximum(u,0)),0*u]; d/=np.linalg.norm(d,axis=1,keepdims=True); trazos(p,d,rng.uniform(.35,.75,nn),np.c_[g*1.2*np.ones(nn),-.9*np.ones(nn),0*u],rng.uniform(.45,.95,nn))
aplica([.060,.032,.018],.95)
for su_,in_ in (CS,CI):
    q=np.r_[LM[su_]+[0,-.02,0],LM[in_[::-1]]+[0,-.20,0]]; LMb=LM; LM=np.r_[LM[:0],q]; mc=.95*s(-.16,.34,dist_pol(list(range(len(q))),cara&(Y>165.5)&(Y<171))); LM=LMb; C*=(1-mc[...,None]*np.array([.42,.52,.56]))
# barba corta: bigote, mentón y mandíbula; patilla que se funde
ov=[454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234]
bl=lab; hy=LM[2]; men=LM[152]; az=np.abs(X); comis=LM[61][1]
big=0
borde=LM[ov]; o_=np.argsort(borde[:,0]); mandi=np.interp(X,borde[o_,0],borde[o_,1])
alto=np.interp(az,[0,2.4,3.6,5.0,6.2,7.0],[comis-.9,comis-.5,comis-.1,comis+1.6,comis+4.2,comis+6.5]); bajo=np.interp(az,[0,2,4,5.5,6.6],[men[1]-1.6,men[1]-1.3,men[1]+.6,men[1]+3.6,men[1]+5.2])
mej=s(-.3,1.7,alto-Y); cue=s(-1.4,.5,Y-bajo+.10*(Z-10)); lat=s(3.0,5.2,Z); den=mej*cue*lat
bigo=s(3.5,2.5,az)*s(hy[1]-.02,hy[1]-.55,Y)*s(comis-1.0,comis-.1,Y)*(.55+.45*s(.15,.7,az)); lados=s(4.0,3.3,az)*s(2.3,2.9,az)*s(comis+.8,comis,Y)*s(comis-2.5,comis-1.2,Y); mosca=np.exp(-(X/.8)**2)*s(comis-2.6,comis-1.7,Y)*s(comis-.95,comis-1.25,Y)
cc=s(2.0,3.2,az); den=den*(cc+(1-cc)*s(comis-1.5,comis-2.4,Y)); den=np.maximum.reduce([den,bigo,lados*.9,mosca*.9])*s(-.02,-.24,lab); den*=(Y>148)&(Z>1.5); den*=.50+.50*s(comis+2.0,comis-1.5,Y)
den=np.where(ll,den,0); print('barba',(den>.5).sum()); C*=(1-(den*.60)[...,None]*np.array([.80,.97,1.05]))
pr=den.reshape(-1)[zona]; nb=52000; j=rng.choice(len(zona),nb,p=pr/pr.sum()); p=Pz[j]; d=np.c_[np.sign(p[:,0])*.35+rng.normal(0,.25,nb),-1+rng.normal(0,.2,nb),rng.normal(0,.2,nb)+.25]; d/=np.linalg.norm(d,axis=1,keepdims=True); trazos(p,d,rng.uniform(.14,.42,nb),rng.normal(0,1.5,(nb,3)),rng.uniform(.3,.9,nb)); aplica([.105,.044,.019],.92)
np.save(AQ_+'/barba.npy',cv2.resize(den.astype('f4'),(2048,2048),interpolation=cv2.INTER_AREA))
# fuera de cada isla se prolonga el color de dentro: si no, la costura se ve como una raya
_,l_=cv2.distanceTransformWithLabels((~cv2.erode(ll.astype('u1'),np.ones((3,3),'u1')).astype(bool)).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ij_=np.zeros(l_.max()+1,int); den_=cv2.erode(ll.astype('u1'),np.ones((3,3),'u1')).astype(bool); ij_[l_[den_]]=np.flatnonzero(den_); C=C.reshape(-1,3)[ij_[l_]]; ojos=ojos.reshape(-1)[ij_[l_]]
sal=srg(C.clip(0,1)); Image.fromarray((sal*255+.5).astype('u1')).save(AQ_+'/tex/c4.png'); Image.fromarray((ojos*255).astype('u1')).save(AQ_+'/tex/ojo4.png'); Image.open(AQ_+'/tex/c4.png').resize((1000,1000)).save(AQ_+'/s5.png')
