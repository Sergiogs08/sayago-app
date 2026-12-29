"""Relieve de las manos: nudillos, tendones, venas, pliegues y uñas, dibujado sobre la mano abierta (postura en T, palma abajo: x a lo largo del brazo, z hacia el pulgar). Anatomía general, sin copiar ninguna mano"""
import numpy as np
s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); g=lambda d,w:np.exp(-(d/w)**2)
# nudillo, punta y dónde caen las otras dos articulaciones (parte del largo); ancho del dedo
DEDOS=[((77.7,4.75),(86.05,4.85),(.44,.71),.70),((78.0,2.55),(87.2,2.25),(.43,.71),.72),((77.7,.60),(86.05,-.75),(.44,.71),.68),((76.9,-1.15),(83.5,-2.75),(.43,.70),.58),((74.2,6.9),(77.0,10.75),(.50,),.78)]
VENAS=[[(68.5,2.9),(70.5,3.3),(72.6,2.9),(74.6,3.7),(76.6,3.75)],[(72.6,2.9),(74.3,1.9),(76.4,1.6)],[(67.5,.2),(69.8,-.1),(72.0,.4),(74.2,-.3),(76.2,-.25)],[(72.0,.4),(73.4,1.3),(74.3,1.9)]]
PALMA=[([(76.6,5.6),(75.4,3.9),(73.4,2.6),(71.0,2.2),(69.6,2.4)],1.),([(76.4,5.5),(75.6,3.6),(74.6,1.6),(73.9,-.6)],.8),([(77.7,3.7),(76.7,2.4),(76.4,.6),(76.7,-1.9)],.9)]
def linea(x,z,P):
    """distancia a una línea quebrada y en qué parte de ella cae"""
    d=np.full(x.shape,99.); t=np.zeros(x.shape); P=np.array(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    for a,b,l0,l1 in zip(P[:-1],P[1:],L[:-1],L[1:]): v=b-a; q=np.clip(((x-a[0])*v[0]+(z-a[1])*v[1])/(v@v),0,1); e=np.hypot(x-a[0]-q*v[0],z-a[1]-q*v[1]); k=e<d; d=np.where(k,e,d); t=np.where(k,(l0+q*(l1-l0))/L[-1],t)
    return d,t
def suave(P,n=24):
    P=np.array(P,float); u=np.linspace(0,len(P)-1,n); i=np.minimum(u.astype(int),len(P)-2); f=(u-i)[:,None]; Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); a,b,c,d=Q[i],Q[i+1],Q[i+2],Q[i+3]; return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def relieve(X,N):
    """X, N: punto y normal de cada texel en la postura en T. Devuelve altura (cm), pliegue (0 a 1) y uña (0 a 1)"""
    x,y,z=np.abs(X[...,0]),X[...,1],X[...,2]; ny=N[...,1]; do,pa=s(.05,.45,ny),s(-.05,-.45,ny); H=np.zeros(x.shape); C=np.zeros(x.shape); U=np.zeros(x.shape)
    palma=s(66.5,69.,x)*s(79.4,78.4,x); dorso=np.zeros(x.shape)
    for i,(a,b,ar,w) in enumerate(DEDOS):
        a,b=np.array(a),np.array(b); L=np.linalg.norm(b-a); v=(b-a)/L; u=(x-a[0])*v[0]+(z-a[1])*v[1]; q=(z-a[1])*v[0]-(x-a[0])*v[1]; mio=s(w*1.35,w*1.05,np.abs(q))*(u>.6); 
        if i<4: # tendón extensor, del nudillo a la muñeca, y el valle a su lado
            m=np.array([69.0,1.5+(1.5-i)*.42]); d,t=linea(x,z,[a-v*.2,(a*.5+m*.5)+[0,(1.5-i)*.12],m]); dorso+=(.050*g(d,.15)*s(0,.08,t)-.034*g(np.abs(d)-.48,.24)*s(.0,.15,t))*s(1.,.72,t)*do
            H+=(.075*g(np.hypot(u+.05,q*1.05),.50)-.030*g(np.hypot(u+.05,np.abs(q)-1.0),.36))*do
            for k,e in ((-.10,.030),(.16,.022)): f=e*g(u-1.55-k*2,.05)*pa*s(1.0,.7,np.abs(q)); H-=f; C+=f*22
        for n,f in enumerate(ar):
            c=u-f*L; es=1. if n==0 and i<4 else .7; H+=mio*do*.030*es*g(np.hypot(c,q*.9),.42)
            for k,e in ((-.24,.6),(-.08,1.),(.09,.9),(.25,.55)): r=e*es*.024*g(c-k-.10*(q/w)**2*np.sign(k),.036)*s(.62,.30,np.abs(q))*mio*do; H-=r; C+=r*26
            for k,e in ((-.05,1.),(.10,.6)) if n==0 else ((0,1.),): r=e*.030*g(c-k,.05)*mio*pa; H-=r; C+=r*22
        # uña: lámina curva con su surco alrededor y la lúnula
        lu=.60 if i<3 else (.50 if i==3 else .72); an=w*(.62 if i<4 else .66); c=u-(L-lu-.12); e=(np.abs(c/lu)**2.6+np.abs(q/an)**2.6)**(1/2.6); m=mio*s(-.05,.25,ny); U=np.maximum(U,m*s(1.03,.95,e)); r=g(e-1.05,.085)*m; H-=.034*r; C+=.9*r*m; H+=.022*m*g(np.hypot((e-1.28)*1.4,np.maximum(c-.1,0)*2),.16)
    H+=dorso
    for P in VENAS: d,t=linea(x,z,suave(P)); H+=.036*g(d,.095)*s(0,.12,t)*s(1,.85,t)*do
    for P,e in PALMA: d,t=linea(x,z,suave(P)); r=e*.034*g(d,.055)*s(0,.10,t)*s(1,.85,t)*pa*palma; H-=r; C+=r*22
    en=s(66.8,68.6,x); return (H*en).astype('f4'),np.clip(C*en,0,1).astype('f4'),(U*en).astype('f4')
