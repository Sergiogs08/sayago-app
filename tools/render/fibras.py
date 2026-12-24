"""Coordenadas de fibra (u: de través, w: a lo largo) de cada punto, según el origen y la inserción de cada músculo.
Ejes: x fuera (se refleja), y atrás, z arriba, en metros."""
import numpy as np
AB=lambda *p: np.array(p,float)
def fan(I): return ('fan',AB(*I))
def tubo(A,B,R,g=0): return ('tubo',AB(*A),AB(*B),R,np.radians(g))
BR=((.236,-.005,1.38),(.262,.005,1.10)); AN=((.262,.0,1.10),(.285,-.05,.86)); MU=((.105,-.01,.92),(.10,-.012,.50)); PI=((.10,.0,.50),(.10,.02,.10)); TR=((0,-.03,1.4),(0,-.03,.9))
F=dict(pec_clavicular=fan((.235,-.05,1.315)),pec_esternal=fan((.235,-.06,1.325)),pec_abdominal=fan((.235,-.06,1.335)),
 delt_anterior=tubo(*BR,.055,-6),delt_lateral=tubo(*BR,.055),delt_posterior=tubo(*BR,.055,8),
 trap_ascendente=fan((.15,.06,1.43)),trap_transverso=fan((.42,-.0,1.44)),trap_descendente=fan((.21,-.02,1.40)),romboides=fan((.5,.07,1.0)),
 dorsal=fan((.215,.0,1.35)),redondo_mayor=fan((.24,.0,1.35)),infraespinoso=fan((.25,.02,1.39)),redondo_menor=fan((.25,.02,1.37)),erectores=tubo(*TR,.14),
 biceps_larga=tubo(*BR,.045),biceps_corta=tubo(*BR,.045),braquial=tubo(*BR,.045,12),braquiorradial=tubo(*AN,.04),triceps_larga=tubo(*BR,.045,-10),triceps_lateral=tubo(*BR,.045,22),triceps_medial=tubo(*BR,.045),flexores=tubo(*AN,.04,-8),extensores=tubo(*AN,.04,8),
 recto_abdominal=tubo(*TR,.13),oblicuo=tubo(*TR,.15,-42),serrato=tubo(*TR,.16,-62),gluteo_mayor=tubo((0,-.02,1),(0,-.02,.8),.14,48),gluteo_medio=fan((.175,.01,.86)),tensor=tubo(*MU,.075,-14),
 recto_femoral=tubo(*MU,.07,4),vasto_externo=tubo(*MU,.075,-17),vasto_interno=tubo(*MU,.07,30),vasto_intermedio=tubo(*MU,.07),biceps_femoral=tubo(*MU,.07,-7),semitendinoso=tubo(*MU,.07,4),semimembranoso=tubo(*MU,.07,10),
 aductor_largo=tubo(*MU,.07,-24),aductor_mayor=tubo(*MU,.07,-14),gracil=tubo(*MU,.07),pectineo=tubo(*MU,.07,-40),gemelo_interno=tubo(*PI,.05,8),gemelo_externo=tubo(*PI,.05,-8),soleo=tubo(*PI,.05,-16),tibial=tubo(*PI,.05,10))
def coordenadas(v,ide,pa):
    uw=np.zeros((len(v),2),'f4'); x=v.astype(float).copy(); x[:,0]=np.abs(x[:,0])
    for k,p in enumerate(pa,1):
        m=np.flatnonzero(ide==k)
        if not len(m): continue
        q=x[m]; f=F[p]; c=q.mean(0)
        if f[0]=='fan':
            I=f[1]; a=c-I; R=np.linalg.norm(a); a/=R; _,_,vt=np.linalg.svd(q[::max(1,len(q)//2000)]-c,full_matrices=False); n=vt[2]; n-=a*(n@a); n/=np.linalg.norm(n); b=np.cross(n,a); d=q-I; r=np.hypot(d@a,d@b)
            uw[m]=np.c_[np.arctan2(d@b,d@a)*R,r]
        else:
            _,A,B,R0,g=f; e=B-A; L=np.linalg.norm(e); e/=L; d=q-A; h=d@e; r=d-h[:,None]*e; m0=r.mean(0); m0-=e*(m0@e); m0/=np.linalg.norm(m0); m1=np.cross(e,m0); s=np.arctan2(r@m1,r@m0)*R0
            uw[m]=np.c_[s*np.cos(g)+h*np.sin(g),h*np.cos(g)-s*np.sin(g)]
    return uw
if __name__ == '__main__':
    import sys
    D = np.load(sys.argv[1]); np.save(sys.argv[2], coordenadas(D['v'], D['id'].astype(int), [str(x) for x in D['pa']]))
