"""El físico de la figura: proporciones de la escultura 15, masa de la 8 repartida por zonas, y vientre y surco en cada músculo."""
import json,struct,numpy as np
from talla import pelo; from cincel import cincela; from scipy import sparse; from scipy.spatial import cKDTree
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'base/')
def lee(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; C=json.loads(b[4:4+n]); o=4+n; v=C['v']; f4=lambda t,c,o:np.frombuffer(b,t,v*c,o).reshape(-1,c)
    P=f4('<i2',4,o)[:,:3]*C['escala']/32767; tr=f4('u1',4,o+16*v); uv=f4('<u2',2,o+24*v)/65535
    F=np.frombuffer(b,'<u4' if C['ancho']==4 else '<u2',C['t']*3,o+v*28).reshape(-1,3).astype(int); return (P-[0,C['suelo'],0])*10,F,tr,uv,C
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normales(V,f): n=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); o=np.stack([sum(np.bincount(f[:,k],n[:,q],len(V)) for k in range(3)) for q in range(3)],1); return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
def grafo(f,N): e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]; e=np.r_[e,e[:,::-1]]; G=sparse.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)); G.data[:]=1; return sparse.diags(1/np.asarray(G.sum(1)).ravel().clip(1))@G
def escultura(masa=1.,corte=1.75,vien=2.1):
    """La escultura de músculo sobre la de proporciones: masa por zonas y surcos reforzados. Devuelve malla soldada y a qué punto de la 15 corresponde cada uno."""
    P,F,tr,uv,C=lee(R+'atleta15.bin'); Q,_,_,uq,_=lee(R+'atleta8.bin'); i=cKDTree(uq).query(uv)[1]; Q=Q[i]
    ok=(tr[F,2]!=228).all(1); F=F[ok]; _,k,inv=np.unique(np.round(P,2),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); P2,Q2=P[k],Q[k]; F2=inv[F]; F2=F2[(F2[:,0]!=F2[:,1])&(F2[:,1]!=F2[:,2])&(F2[:,0]!=F2[:,2])]; us=np.unique(F2); re=np.full(len(P2),-1); re[us]=np.arange(len(us)); F2=re[F2]; P2,Q2=P2[us],Q2[us]; orig=k[us]; N=len(P2); ok_v=np.flatnonzero(re[inv]>=0); G=grafo(F2,N)
    D=Q2-P2; x,y,z=np.abs(P2[:,0]),P2[:,1],P2[:,2]; J=C['juntas']; tg=lambda q:(np.array(J[q])-[0,C['suelo'],0])*10; c,e,h=tg('ant1.L'),tg('mano.L'),tg('bra1.L')
    br=sm(17,23,x)*(y>95); u=(e-c)/np.linalg.norm(e-c); X=np.c_[x,y,z]; ta=(X-c)@u; L=np.linalg.norm(e-c)
    a=np.interp(y,[14,24,45,60,72,96,104,112,124,134,146,152],[0,.15,.35,.35,.50,.35,.20,.45,.85,1.05,.8,0])*masa; a=np.where(br>0,a*(1-br)+br*masa*np.interp(ta,[-26,-14,-4,6,L-9,L-3],[1.35,1.2,1.05,1.0,.5,0]),a); a[(x>30)&(ta>L-3)]=0
    d=np.linalg.norm(D,axis=1); a=np.where(d>6,0,a)
    for _ in range(12): a=.5*a+.5*(G@a)
    V=P2+D*a[:,None]
    # cintura: del último par de costillas a la cresta, sin tocar el recto del abdomen
    ci=sm(97,107,y)*(1-sm(112,128,y))*(1-br); V[:,0]*=1-.12*ci; V[:,2]=V[:,2]-(V[:,2]-V[:,2].mean())*.03*ci
    # corte: lo que cada punto sobresale o se hunde respecto a su entorno, en tres escalas
    n=normales(V,F2); w=sm(16,24,y)*(1-sm(149,155,y))*(1-br*sm(L-8,L-3,ta)); B=V.copy(); ant=V.copy(); dz=np.zeros(N)
    for it,f in ((6,.55),(30,1.),(110,.55)):
        for _ in range(it): B=B+.5*(G@B-B)
        dz+=f*((ant-B)*n).sum(1); ant=B.copy()
    # vientre y surco de cada músculo, por su distancia al vecino
    cal=np.frombuffer(open(R+'calor15.bin','rb').read(),'u1').astype(float); mu=tr[:,3]&63; nu=np.zeros(N); c1=np.zeros(N); np.add.at(nu,re[inv[ok_v]],1); np.add.at(c1,re[inv[ok_v]],cal[ok_v]); c1/=np.maximum(nu,1)*255; m1=mu[orig]
    amp=np.array([{0:0.,4:.12,5:.12,6:.12,7:.15,8:.15}.get(int(q),.42) for q in m1])*(y<149); be=1-(1-np.clip(c1,0,1))**2.2; H=amp*(be-.42)*(m1>0)
    for _ in range(3): H=.5*H+.5*(G@H)
    dz=np.clip(dz*corte,-1.25,1.)*w; dz=.5*dz+.5*(G@dz); dz+=H*w*vien; V=V+n*dz[:,None]
    # malla el doble de fina para que quepa el detalle, y el cincel encima
    e=np.sort(np.r_[F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]],1); eu,ei=np.unique(e,axis=0,return_inverse=True); ei=ei.ravel().reshape(3,-1)+N; md=lambda A:np.r_[A,(A[eu[:,0]]+A[eu[:,1]])/2]; V,P2,x,y,br=map(md,(V,P2,x,y,br)); a,b,c=F2.T; F2=np.r_[np.c_[a,ei[0],ei[2]],np.c_[ei[0],b,ei[1]],np.c_[ei[2],ei[1],c],np.c_[ei[0],ei[1],ei[2]]]; N=len(V); G=grafo(F2,N); orig=None
    li=(sm(30,40,y)*(1-sm(140,146,y))*(1-.7*br)+.12).clip(0,1)[:,None]
    for _ in range(16): V=V+.5*li*(G@V-V); V=V-.52*li*(G@V-V)
    li=np.maximum(sm(41,48,y)*(1-sm(88,94,y)),sm(3.6,2.2,x)*(P2[:,2]<4)*(y<142)*sm(92,98,y))[:,None]*(1-br[:,None]); li=np.maximum(li,(sm(24,30,y)*(1-sm(41,48,y))*.35)[:,None])
    for _ in range(60): V=V+.5*li*(G@V-V)
    n=normales(V,F2); co=cincela(V,n,br)
    for _ in range(2): co=.5*co+.5*(G@co)
    V=V+n*co[:,None]
    # cráneo de calvo: de la frente a la nuca se rehace como una sola superficie tensada desde el borde, sin rastro del pelo que traía
    z=V[:,2]; bor=np.interp(z,[-9,-4,2,6,9,12,15],[156,160.5,168,166.6,165.4,166.6,167.4]); q=(y>bor)&~((V[:,1]<166.6)&(x>7.95)&(z>-4)&(z<5)); a0=V[q]; zf,zb=a0[:,2].max(),a0[:,2].min(); ce=np.array([0,163.,(zf+zb)/2]); ra=np.array([7.9,a0[:,1].max()-.5-163,(zf-zb)/2]); e_=(V-ce)/ra; T_=ce+e_/np.maximum(np.linalg.norm(e_,axis=1,keepdims=True),.2)*ra; L=sparse.identity(N)-G; K=(L.T@L).tocsr(); a_,b_=np.flatnonzero(q),np.flatnonzero(~q)
    from scipy.sparse.linalg import splu
    U=splu((K[a_][:,a_]+.0006*sparse.identity(len(a_))).tocsc()).solve(.0006*T_[a_]-(K[a_][:,b_]@V[b_])); h0=V[a_][:,1].max(); V=V.copy(); V[a_]=U; print('cráneo',len(a_),h0.round(1),U[:,1].max().round(1))
    # cabeza: pómulo, mandíbula, arco de la ceja y mentón con hueso; encima, pelo corto con volumen arriba y degradado en los lados
    n=normales(V,F2); ax=np.abs(V[:,0]); d=np.zeros(N)
    for (cx,cy,cz),(rx,ry,rz),q in (((5.7,155.6,6.),(2.3,2.4,3.2),.42),((5.5,160.6,12.2),(1.9,1.0,2.6),.38),((5.1,157.6,12.),(1.7,1.7,2.4),-.20),((3.2,162.9,14.8),(1.9,1.0,2.4),-.30),((2.7,164.6,15.5),(2.4,.6,2.2),.36),((.9,164.2,16.),(.7,.7,1.6),.22),((0,164.9,16.),(.35,1.1,1.5),-.16),((3.2,163.2,14.6),(1.6,.45,1.8),-.14),((0,151.6,15.),(1.7,1.3,2.4),.18),((2.5,153.2,14.),(1.6,1.0,2.4),.10)): d+=q*np.exp(-(((ax-cx)/rx)**2+((V[:,1]-cy)/ry)**2+((V[:,2]-cz)/rz)**2))
    d*=1.7
    V=V+n*d[:,None]; escultura.tope,escultura.zc=V[:,1].max(),6.8; n=normales(V,F2); da,al=pelo(V,escultura.tope,escultura.zc); al=al*0
    for _ in range(2): al=.5*al+.5*(G@al)
    V=V+n*al[:,None]
    # cuello de quien entrena y cabeza a la medida del cuerpo
    V[:,0]*=1-.07*sm(150,153,V[:,1])*(1-sm(156,161,V[:,1])); q=sm(144,149,V[:,1])*(1-sm(153,158,V[:,1]))*(np.abs(V[:,0])<11); V[:,0]*=1+.13*q; V[:,2]+=(V[:,2]-5.)*.05*q; k=sm(149,156,V[:,1])[:,None]; c=np.array([0,151.,6.]); V=V+(V-c)*-.115*k; escultura.tope=c[1]+(escultura.tope-c[1])*.885
    return V,F2,orig,G,P2
