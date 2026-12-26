"""Registro no rígido: la malla MHR se adapta a la escultura anatómica con suavidad de placa (bilaplaciano) decreciente."""
import bpy,sys,numpy as np; sys.path.insert(0,sys.argv[1]); from musculo import *; from scipy.sparse.linalg import splu
import time
def lapl(f,N): G=grafo(f,N); return sparse.identity(N)-G
def cerca(T,F,nt,P,n,maxd,cosm):
    Q=np.zeros_like(P); w=np.zeros(len(P))
    for i in range(len(P)):
        h=T.find_nearest(Vector(P[i]),maxd)
        if h[0] is None: continue
        fi=F[h[2]]; nn=nt[fi].mean(0); c=nn@n[i]/(np.linalg.norm(nn)+1e-9)
        if c>cosm: Q[i]=h[0]; w[i]=min(1,(c-cosm)/.25)*(1-h[3]/maxd)
    return Q,w
def registra(V,f,P,F,m,pasos):
    N=len(V); L=lapl(f,N); K=(L.T@L).tocsc(); T=BVHTree.FromPolygons(P.tolist(),F.tolist()); nt=normales(P,F); X=V.copy(); yy=V[:,1]; anc=np.where(yy>120,s(149,156,yy)*.6,(1-m)*2)*np.where((np.abs(V[:,0])>40),(1-m)*2/np.maximum((1-m)*2,1e-9),1); anc=np.where((np.abs(V[:,0])>40)&(yy<125),(1-m)*2,anc)
    for lam,maxd,cosm,it in pasos:
        for _ in range(it):
            Q,w=cerca(T,F,nt,X,normales(X,f),maxd,cosm); w=w*m; q=w+1e-4+anc; D=splu((sparse.diags(q)+lam*K).tocsc())
            X=V+D.solve(w[:,None]*(Q-V))
        print(lam,'dist media',np.linalg.norm(Q-X,axis=1)[w>.2].mean().round(3),'w',w.mean().round(2),flush=True)
    return X
def mascara(V):
    y=V[:,1]; ax=np.abs(V[:,0]); a,c=A.tg('ant1.L'),A.tg('mano.L'); u=(a-c)/np.linalg.norm(a-c); Q=np.c_[ax,y,V[:,2]]; fr=s(-2,5,V[:,2]); cen=s(21,13,ax); m=(1-cen*s(137+5*fr,132+5*fr,y)*0-cen*s(131+6*fr,140+6*fr,y))*s(150,146,y)*s(19,27,y); return np.where((ax>40)&(y<125),m*s(1,6,(Q-c)@u),m)
if __name__=='__main__':
    t0=time.time(); ide=np.zeros(45); ide[:3]=(-1.25,-1.9,-2.6); P,F,_=viejo(); B1=Cuerpo(1); V1,_=B1.pon(B1.forma(ide),p); 
    X1=registra(V1,B1.f,P,F,mascara(V1),[(3000,9,.35,3),(300,7,.4,3),(30,5,.45,3),(4,3,.5,2)]); print(time.time()-t0)
    B,V=lod0(ide); T1=BVHTree.FromPolygons(V1.tolist(),B1.f.tolist()); D1=X1-V1; D=np.zeros_like(V)
    for i in range(len(V)):
        h=T1.find_nearest(Vector(V[i])); t=B1.f[h[2]]; a,b,c=V1[t]; M=np.stack([b-a,c-a],1); uv=np.linalg.lstsq(M,np.array(h[0])-a,rcond=None)[0]; D[i]=D1[t[0]]*(1-uv.sum())+D1[t[1]]*uv[0]+D1[t[2]]*uv[1]
    G=grafo(B.f,len(V)); 
    for _ in range(4): D=.5*D+.5*(G@D)
    X=registra(V+D,B.f,P,F,mascara(V),[(20,2.5,.5,1),(2,1.5,.55,1)]); print(time.time()-t0); np.savez(AQ_+'/reg.npz',V=V,X=X,f=B.f,ide=ide)
    from mira import render; render(AQ_+'/t5.png',[(X/100,B.f)],[0,35,90,180,215],H=1100,W=520,samples=10,zoom=1.82,cen=.89)
