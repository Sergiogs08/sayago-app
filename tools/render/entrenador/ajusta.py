"""Lleva MHR al reposo del motor: mismas articulaciones, mismo suelo."""
import os; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../')
import sys,json,numpy as np; sys.path.insert(0,sys.argv[1]); from cuerpo import *; from scipy.optimize import least_squares
b=open(RAIZ+'tools/render/entrenador/base/atleta15.bin','rb').read(); n=int.from_bytes(b[:4],'little'); C=json.loads(b[4:4+n]); J=C['juntas']; SU=C['suelo']; tg=lambda k: (np.array(J[k])-[0,SU,0])*10
PAR={'l_uparm':'bra1.L','l_lowarm':'ant1.L','l_wrist':'mano.L','l_upleg':'mus1.L','l_lowleg':'pie1.L','l_talocrural':'pie.L','l_ball':'dedos.L','c_neck':'cuello'}
DED={f'l_{a}{k}':f'd{i+1}{k}.L' for i,a in enumerate(('thumb','index','middle','ring','pinky')) for k in (1,2,3)}
L=[n for n in NP[:136] if n.startswith('l_') and 'flexible' not in n]; brazo=[n for n in L if not any(d in n for d in ('thumb','index','middle','ring','pinky'))]; dedo=[n for n in L if n not in brazo]
CEN=['root_ty','root_tz','root_rx','spine_bend0','spine_bend1','neck_bend','head_bend','root_rz','spine_lean0','head_lean','neck_lean']
ESC=[n for n in NP[136:204] if not n.startswith('scale_eye') and 'null' not in n and not n.startswith('scale_r_')]
var=['root_ty','root_tz','root_rx','spine_bend0','spine_bend1','neck_bend','head_bend']+brazo+dedo+ESC
def arma(x):
    p=np.zeros(204)
    for n,v in zip(var,x):
        p[ip[n]]=v
        if n.startswith('l_'): p[ip['r_'+n[2:]]]=v
        if n.startswith('scale_l_'): p[ip['scale_r_'+n[8:]]]=v
    return p
ID=np.zeros(20); TG={ij[a]:tg(q) for a,q in {**PAR,**DED}.items()}; k=list(TG); T=np.array([TG[q] for q in k]); W=np.array([1.]*len(PAR)+[.55]*len(DED))[:,None]
reg=np.array([.02 if n.startswith('root_t') else .25 if n in ('root_ry','root_rz') else 6. if n.startswith('scale') or n.endswith('flexible') else 2. if 'spine' in n or 'root_r' in n or 'neck' in n or 'head' in n else .5 for n in var])
def res(x): t,_,_=esq(junt(arma(x))); return np.r_[((t[k]-T)*W).ravel(),x*reg]
if __name__=='__main__':
    t,_,_=esq(junt(np.zeros(204))); print({a:(t[ij[a]].round(1).tolist(),tg(q).round(1).tolist()) for a,q in PAR.items()})
    r=least_squares(res,np.zeros(len(var)),method='trf',max_nfev=60); p=arma(r.x); t,_,_=esq(junt(p)); e=np.linalg.norm(t[k]-T,axis=1); print('error cm',dict(zip([NJ[q] for q in k],e.round(2)))); print({n:round(v,2) for n,v in zip(var,r.x) if abs(v)>.12}); np.save(sys.argv[1]+'/pose.npy',p)
    B=Cuerpo(1); i=np.zeros(20); i[:3]=(-1.1,-1.9,-2.6); V,_=B.pon(B.forma(i),p); print(V.min(0).round(1),V.max(0).round(1)); np.savez(sys.argv[1]+'/v3.npz',v=V)
    P=np.frombuffer(b,'<i2',C['v']*4,4+n).reshape(-1,4)[:,:3]*C['escala']/32767; o=4+n+C['v']*(8+8+4+4+4); F=np.frombuffer(b,'<u4' if C['ancho']==4 else '<u2',C['t']*3,o).reshape(-1,3).astype(int); P=(P-[0,SU,0])/10; print('viejo',P.min(0).round(3),P.max(0).round(3))
    from mira import render; render(sys.argv[1]+'/t3.png',[(P,F),(V/100,B.f)],[0,60,180],H=900,W=620,samples=8)
