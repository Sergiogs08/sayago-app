"""El armazón nuevo: huesos de piel derivados del esqueleto del motor, con torsión repartida y correcciones de MHR."""
import json; from cuerpo import *
D=json.load(open(AQ+'/poses.json')); HU=D['huesos']; iH={h:i for i,h in enumerate(HU)}; IDS=D['ids']; EQ=np.array(D['q']); EP=np.array(D['p'])
import ajusta as A
JM={k:np.array(v) for k,v in A.J.items()}; SU=A.SU
P0=np.load(AQ+'/pose.npy'); JP0=junt(P0); T0,Q0,S0=esq(JP0)
inv=lambda q:q*np.array([-1,-1,-1,1]); 
def slerp(a,b,t):
    d=(a*b).sum(-1); b=b*(1 if d>=0 else -1); d=min(1,abs(d)); 
    if d>.9999: r=a+(b-a)*t; return r/np.linalg.norm(r)
    o=np.arccos(d); return (np.sin((1-t)*o)*a+np.sin(t*o)*b)/np.sin(o)
def euler_de(M): # M=Rz Ry Rx
    b=np.arcsin(np.clip(-M[2,0],-1,1)); return np.array([np.arctan2(M[2,1],M[2,2]),b,np.arctan2(M[1,0],M[0,0])])
MAPA={}
for l in 'lr':
    L=l.upper(); MAPA.update({f'{l}_clavicle':f'clav.{L}',f'{l}_uparm':f'bra2.{L}',f'{l}_lowarm':None,f'{l}_wrist':f'mano.{L}',f'{l}_upleg':f'mus2.{L}',f'{l}_lowleg':f'pie1.{L}',f'{l}_talocrural':f'pie.{L}',f'{l}_subtalar':f'pie.{L}',f'{l}_transversetarsal':f'pie.{L}',f'{l}_ball':f'dedos.{L}'})
    for i,a in enumerate(('thumb','index','middle','ring','pinky')):
        for k in (1,2,3): MAPA[f'{l}_{a}{k}']=f'd{i+1}{k}.{L}'
        MAPA[f'{l}_{a}0']=f'mano.{L}'; MAPA[f'{l}_{a}_null']=f'd{i+1}3.{L}'
FR={**{f'uparm_twist{k}_proc':('uparm',k/4) for k in range(5)},**{f'upleg_twist{k}_proc':('upleg',k/4) for k in range(5)}}
def globales(q,p):
    """giro (respecto al reposo) y posición de cada articulación MHR para una postura del motor (cm, suelo 0)"""
    n=len(NJ); G=np.zeros((n,4)); X=np.zeros((n,3)); e=lambda h:q[iH[h]]; pos=lambda h,c: (p[iH[h]]*10+gi(e(h),c-(JM[h]-[0,SU,0])*10))
    def pon(j,g,h): i=ij[j]; G[i]=g; X[i]=pos(h,T0[i])
    pon('body_world',e('pelvis'),'pelvis'); pon('root',e('pelvis'),'pelvis'); pon('c_spine0',slerp(e('pelvis'),e('esp1'),.5),'pelvis'); pon('c_spine1',e('esp1') if 0 else slerp(e('esp1'),e('esp2'),.25),'esp1'); pon('c_spine2',slerp(e('esp2'),e('esp3'),.4),'esp2'); pon('c_spine3',e('esp3'),'esp3'); pon('c_neck',slerp(e('esp3'),e('cuello'),.5),'cuello')
    k=ij['c_neck']; X[k]=pos('esp3',T0[k]) ; 
    for h in ('c_neck_twist0_proc','c_neck_twist1_proc'): j=ij[h]; G[j]=G[k]; X[j]=X[k]+gi(G[k],T0[j]-T0[k])
    for j in range(ij['c_head'],n): 
        if PA[j]>=0 and NJ[j]!='c_neck': G[j]=e('cuello'); X[j]=X[k]+gi(G[k],T0[ij['c_head']]-T0[k])+gi(e('cuello'),T0[j]-T0[ij['c_head']])
    for l in 'lr':
        L=l.upper()
        for j in NJ:
            if j.startswith(l+'_') and j in MAPA and MAPA[j]: pon(j,e(MAPA[j]),MAPA[j])
        # antebrazo: sin torsión; se la da la muñeca
        f0=T0[ij[l+'_wrist']]-T0[ij[l+'_lowarm']]; f0=f0/np.linalg.norm(f0); a1=e('ant1.'+L); a2=e('ant2.'+L); r=qm(inv(a1),a2); an=2*np.arctan2(r[:3]@f0,r[3]); an=(an+np.pi)%(2*np.pi)-np.pi; tw=an/.42; ej=lambda a:np.r_[f0*np.sin(a/2),np.cos(a/2)]; qb=qm(a1,ej(-tw*.2)); i=ij[l+'_lowarm']; G[i]=qb; X[i]=p[iH['ant1.'+L]]*10+gi(qb,T0[i]-(JM['ant1.'+L]-[0,SU,0])*10)
        for k_ in (1,2,3,4): j=ij[f'{l}_lowarm_twist{k_}_proc']; G[j]=qm(qb,ej(tw*k_/5)); X[j]=X[i]+gi(qb,T0[j]-T0[i])
        j=ij[l+'_wrist_twist']; G[j]=qm(qb,ej(tw)); X[j]=X[i]+gi(qb,T0[j]-T0[i])
        j=ij[l+'_foot']; G[j]=e('pie1.'+L); X[j]=X[ij[l+'_lowleg']]+gi(G[j],T0[j]-T0[ij[l+'_lowleg']])
        for k_ in (1,2,3,4): j=ij[f'{l}_lowleg_twist{k_}_proc']; G[j]=e('pie1.'+L); X[j]=X[ij[l+'_lowleg']]+gi(G[j],T0[j]-T0[ij[l+'_lowleg']])
        for s_,padre in (('uparm','clavicle'),('upleg',None)):
            a=ij[f'{l}_{s_}']; pa=PA[a]; loc=qm(inv(qm(G[pa],Q0[pa])),qm(G[a],Q0[a])); ev=euler_de(mat(qm(inv(R['joint_prerotations'][a]),loc))); 
            for k_ in range(5):
                j=ij[f'{l}_{s_}_twist{k_}_proc']; lt=qm(R['joint_prerotations'][a],eu(np.r_[ev[0]*k_/4,ev[1:]])); lr0=qm(R['joint_prerotations'][a],eu(np.r_[JP0[a,3]*k_/4,JP0[a,4:6]])); g=qm(G[pa],qm(Q0[pa],qm(lt,qm(inv(lr0),inv(Q0[pa]))))); G[j]=g; X[j]=X[a]+gi(G[a],T0[j]-T0[a])
    return G,X
def parametros(G):
    """ángulos locales de cada articulación, los que piden las correcciones"""
    jp=JP0.copy(); gl=qm(G,Q0)
    for j in range(2,len(NJ)): loc=qm(inv(gl[PA[j]]),gl[j]); jp[j,3:6]=euler_de(mat(qm(inv(R['joint_prerotations'][j]),loc)))
    return jp
IB=R['inverse_bind_pose']
class Piel:
    """V: forma en el reposo del motor. Se guarda sin postura para poder sumarle las correcciones de MHR."""
    def __init__(s,V,I,W): s.I,s.W=I,W; M,T=s.mezcla(mat(qm(Q0,IB[:,3:7]))*(S0*IB[:,7:])[...,None],T0+S0*gi(Q0,IB[:,:3])); s.M0,s.T0=M,T; s.V0=np.linalg.solve(M,(V-T)[...,None])[...,0]
    def mezcla(s,M,T): return np.einsum('nk,nkij->nij',s.W,M[s.I]),np.einsum('nk,nki->ni',s.W,T[s.I])
    def pon(s,G,X,co=0):
        Q=qm(G,Q0); M,T=s.mezcla(mat(qm(Q,IB[:,3:7]))*(S0*IB[:,7:])[...,None],X+S0*gi(Q,IB[:,:3])); return np.einsum('nij,nj->ni',M,s.V0+co)+T
