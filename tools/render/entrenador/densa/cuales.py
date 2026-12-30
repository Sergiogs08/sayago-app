"""Qué músculo hay en cada punto del brazo: fronteras siguiendo los surcos de la forma nueva. f: 0 hombro, 1 codo, 2 muñeca; t: giro (0 delante, 90 fuera, 180 detrás, 270 dentro)"""
from forma import *
I=lambda f,*p:np.interp(f,*zip(*p))
def cual(f,t,q,r,carne):
    """q: el que tenía. Devuelve el nuevo"""
    t=np.asarray(t)%360; s=np.where(t>200,t-360,t); o=q.copy(); br=(carne>.35)&(r<1.6)
    fd=I(s,(-75,.20),(-50,.27),(-25,.31),(0,.33),(45,.385),(75,.415),(95,.41),(120,.36),(150,.29),(185,.22)); de=br&(f<fd)&(f>.02)&(s>-32)&(s<172)&np.isin(q,(4,5,6,16,17,18,20,21,22)); o[de&(s<=40)]=4; o[de&(s>40)&(s<=106)]=5; o[de&(s>106)]=6
    a=br&(f>=np.where((s>-75)&(s<185),fd,.24))&(f<1.95)&(np.isin(q,(4,5,6,16,17,18,19,20,21,22,23,24))|(f>.62)); u=np.where(t<200,t+360,t)      # u: 200…560
    b1=I(f,(.3,292),(.5,286),(.7,281),(.95,289)); b2=I(f,(.35,40),(.5,45),(.7,46),(.85,42),(.95,28),(1.02,12),(1.08,0)); b3=I(f,(.40,46),(.5,60),(.6,74),(.8,79),(1.0,74)); b4=I(f,(.25,148),(.5,167),(.65,165),(.8,158),(1.0,160)); b5=I(f,(.58,286),(.7,262),(.85,236),(1.0,224))
    l=I(f,(.86,75),(.90,58),(.97,26),(1.07,8),(1.3,-4),(1.6,-6),(1.9,-4)); d=I(f,(.86,76),(1.0,78),(1.3,81),(1.6,76),(1.9,64)); ul=I(f,(1.0,192),(1.2,198),(1.6,202),(1.9,205)); co=I(s,(-75,1.02),(-15,1.02),(10,1.06),(60,1.0),(78,.98),(150,1.0),(200,1.03))
    arr=a&(f<co); S=np.where(t>b4+30,t-360,t)                                                                                        # de −(…) a b4
    n=np.full(f.shape,20); n=np.where((S>b1-360)&(S<=-17),17,n); n=np.where((S>-17)&(S<=b2),16,n); n=np.where((S>b2)&(S<=b3),18,n); n=np.where((S>b3)&(S<=b4),21,n); n=np.where((f>.58)&(t>b5)&(t<=b1),22,n); n=np.where((f>.74)&(t>b1-9)&(t<=b1+I(f,(.74,0),(.9,12),(1.02,16))),18,n); n=np.where((f>.86)&(s>l)&(s<=d),19,n)
    aba=a&~arr; m=np.where((t>d)&(t<=ul),24,23); m=np.where((s>l)&(s<=d),19,m); o=np.where(arr,n,o); return np.where(aba,m,o)
