import sys,os,tempfile
from malla import *; import cv2; from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__)); BASE=os.path.join(AQ,'../base/'); PUB=os.path.join(AQ,'../../../../public/maniqui/')
def lee(n,v=23):
    a=np.asarray(Image.open(BASE+f'{n}{v}.webp')); return a[...,0] if a.ndim==3 and n!='piel-t' else a
def raster(M):
    """por texel: triángulo y baricéntricas del cuerpo y la ropa (no pelo ni zapatos)"""
    nc=M.r['cuerpo']; T=M.tri[(M.tri<nc).all(1)]; uv=M.uv/65535*2048-.5; tri=np.full((2048,2048),-1,'i4'); bar=np.zeros((2048,2048,3),'f4')
    for i,t in enumerate(T):
        p=uv[t]; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); 
        if x1-x0>120 or y1-y0>120: continue
        x0,y0=max(x0-1,0),max(y0-1,0); x1,y1=min(x1+1,2047),min(y1+1,2047); X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9: continue
        b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d; c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d; a=1-b-c; k=(np.minimum(np.minimum(a,b),c)>-.12); s=tri[y0:y1+1,x0:x1+1]; dentro=np.minimum(np.minimum(a,b),c)>-1e-4; k&=(s<0)|dentro; s[k]=i; B=bar[y0:y1+1,x0:x1+1]; B[k]=np.stack([a,b,c],-1)[k]
    return T,tri,bar
class At:
    def __init__(s,M):
        s.M=M; f=os.path.join(tempfile.gettempdir(),'sayago-ras23.npz')
        if os.path.exists(f): z=np.load(f); s.T,s.tri,s.bar=z['T'],z['tri'],z['bar']
        else: s.T,s.tri,s.bar=raster(M); np.savez(f,T=s.T,tri=s.tri,bar=s.bar)
        s.ll=s.tri>=0; s.idx=np.flatnonzero(s.ll.ravel()); s.tt=s.T[s.tri.ravel()[s.idx]]; s.bb=s.bar.reshape(-1,3)[s.idx]
    def lleva(s,A): return sum(A[s.tt[:,k]]*s.bb[:,k:k+1] for k in range(3))   # atributo por vértice → por texel vivo (n,c)
    def imagen(s,a):
        o=np.zeros((2048*2048,)+a.shape[1:],a.dtype); o[s.idx]=a; return o.reshape((2048,2048)+a.shape[1:])
    def base(s,V,N):
        p=V[s.T]; q=s.M.uv[s.T]/65535.; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=q[:,1]-q[:,0],q[:,2]-q[:,0]; r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(abs(r)<1e-12,1e-12,r)[:,None]
        un=lambda a:a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-12); Tu=un((e1*d2[:,1:]-e2*d1[:,1:])/r); Bv=un((e2*d1[:,:1]-e1*d2[:,:1])/r); return Tu,Bv
def vista(P,N,C,giro,alza,centro,radio,W=420,H=520,pt=1):
    """puntos con normal y color → imagen, con luz lateral alta de estudio"""
    g,a=np.radians(giro),np.radians(alza); Z=np.array([np.cos(a)*np.sin(g),np.sin(a),np.cos(a)*np.cos(g)]); X=np.array([np.cos(g),0,-np.sin(g)]); Y=np.cross(Z,X); q=P-np.array(centro); e=H/2/radio; x=(q@X*e+W/2).astype(int); y=(H/2-q@Y*e).astype(int); z=q@Z; k=(x>=1)&(x<W-1)&(y>=1)&(y<H-1)&((N@Z)>0)
    L=X*-.45+Y*.75+Z*.5; L/=np.linalg.norm(L); L2=X*.9+Y*.1-Z*.2; L2/=np.linalg.norm(L2); h=L+Z; h/=np.linalg.norm(h); n=N[k]; lu=.10+.75*np.clip(n@L,0,1)+.35*np.clip(n@L2,0,1)**1.5+.30*np.clip(n@h,0,1)**24
    im=np.full((H,W,3),30,'f4'); zb=np.full((H,W),-1e9,'f4'); X_,Y_,z_=x[k],y[k],z[k]; col=np.clip(C[k]*lu[:,None],0,255)
    for dx,dy in((0,0),(1,0),(0,1),(1,1)):
        i=(Y_+dy)*W+X_+dx; o=np.argsort(z_,kind='stable'); ii,zz,cc=i[o],z_[o],col[o]; m=np.full(W*H,-1); m[ii]=np.arange(len(ii)); u=np.flatnonzero(m>=0); s=m[u]; me=zz[s]>zb.ravel()[u]+ (0 if dx==dy==0 else .15); zb.ravel()[u[me]]=zz[s[me]]; im.reshape(-1,3)[u[me]]=cc[s[me]]
    return im.astype('u1')
