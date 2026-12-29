"""Escribe atleta18.bin (malla, huesos de piel, correcciones, gestos) y los mapas del atlas."""
import os; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../')
import bpy,sys,pickle,struct,json,gzip; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),sys.argv[1]]; from musculo import *; from rigsay import *; from hornea import par; from PIL import Image; import cv2; from talla import pelo; from zonas import reparte; DEST=sys.argv[2]; VER=sys.argv[3]
D_=pickle.load(open(AQ+'/partes.pkl','rb')); PT={q['tipo']:q for q in D_['partes']}; m1=np.load(AQ+'/m1.npz'); V,F=m1['V'].copy(),m1['F']; N=len(V);  G=grafo(F,N); n=normales(V,F); B1=np.load(AQ+'/base1.npz'); UVs,FT=B1['texcoords'],B1['texcoord_faces']
J0=T0.copy(); J0c=J0.copy()
# --- lo que se hereda de la escultura anatómica, por punto del cuerpo
b,C=A.b,A.C; o=4+A.n; nvv=C['v']; P,Fv,tr=viejo(); pw=np.frombuffer(b,'<i2',nvv*4,o).reshape(-1,4)[:,3].astype(int); da=np.frombuffer(b,'i1',nvv*4,o+nvv*20).reshape(-1,4)[:,3]; cal=np.frombuffer(open(RAIZ+'tools/render/entrenador/base/calor15.bin','rb').read(),'u1').astype(float); de=lambda Z:(Z[m1['bi']]*m1['bw'][...,None]).sum(1)
t,w=par(de(np.load(AQ+'/cuerpo.npz')['x']),P,Fv); dom=Fv[t,w.argmax(1)]; MU,VE,MZ=tr[dom,3].astype(int),pw[dom]&63,da[dom].astype(int); IN=((pw>>6)[Fv[t]]*w).sum(1); CA=(cal[Fv[t]]*w).sum(1)
cab=V[:,1]>150; IN[cab]=0
for q in range(3): IN=.5*IN+.5*(G@IN); CA=.6*CA+.4*(G@CA)
# trapecio superior: la escultura no lo traía por encima de la espina de la escápula. Del occipital y la nuca al tercio externo de la clavícula y el acromion
Vu=np.load(AQ+'/viejo.npz')['V'] # las fronteras se midieron sobre la primera figura: cada punto conserva su sitio de entonces
def trapecio(p,ids):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; y=y+2.4*s(147,157,y); bor=np.interp(y,[145,147,149,150.5,152,154,156,158,160.5],[17.5,15.5,13.2,11.4,9.6,7.6,6.0,3.8,1.6]); fr=np.interp(x,[0,3,5,7,10,13,16],[-1.,.4,1.4,2.6,4.2,4.6,4.0]); d=np.minimum.reduce([bor-x,(fr-z)*.9,160.5-y,y-143.]); return np.where(np.isin(ids&63,(0,9))|(y>146.5),d,-9)
# porción clavicular del pecho: la escultura la traía como una tira. Nace en la mitad interna de la clavícula y va al húmero; por debajo la separa de la esternal el surco que sale de la articulación con el esternón
def clavicular(p,ids):
    """cm hasta el borde: >0 dentro de la clavicular, y lo mismo medido solo contra el surco (negativo por debajo)"""
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; bajo=np.interp(x,[1.6,2.5,4,7,10,13,17,21],[142.4,140.9,138.7,136.1,134.3,133.2,132.7,132.6]); alto=np.interp(x,[2,2.8,5,8,10.5,12],[142.4,143.0,143.9,144.5,144.6,144.0]); mio=np.isin(ids,(1,2,3))|((ids==0)&(x<11.2)); d=np.minimum(y-bajo,np.where(x<11.2,alto-y,9)); return np.where(mio&(z>0)&(x>1.8)&(x<21),d,-9),np.where(np.isin(ids,(1,2,3))&(z>0),y-bajo,-9)
# fosa de la escápula: la escultura la tapaba con el dorsal. Del borde interno (x≈8) al húmero, por debajo del deltoides: infraespinoso, redondo menor en el borde externo y redondo mayor desde el ángulo inferior; el dorsal empieza debajo
def escapula(p,ids):
    """músculo que toca (0 si ninguno), cm hasta su borde, cm del dorsal hasta el suyo y altura sobre el borde externo"""
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; bo=np.interp(x,[7.6,7.9,8.4,9.1,10,11,14,18,20],[133.5,129.8,127.6,126.2,125.5,125.7,128.2,131.6,133.]); la=np.interp(x,[8.6,9,9.7,10.6,11.6,14,18,20],[126.9,125.1,123.3,122.2,121.8,122.9,126.2,127.6]); de=(z<3)&np.isin(ids,(11,12,13,14))&(x>7.4); me=bo-np.interp(x,[10,12,14.5],[0,.95,1.7])
    k=np.where(de&(y>bo),13,np.where(de&(x>10)&(y>me),14,np.where(de&(y>la)&(y<=me),12,0))); d=np.where(k==13,y-bo,np.where(k==14,np.minimum(bo-y,y-me)*1.6,np.where(k==12,np.minimum(me-y,y-la),-9))); return k,d,np.where((ids==11)&(k==0)&(x>7.4)&(z<3),la-y,99.),y-bo
# porción abdominal: la franja de abajo, de la vaina del recto hacia la axila
def abdominal(p,ids): x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; return np.isin(ids,(2,3))&(z>0)&(x>1.6)&(x<17)&(y<np.interp(x,[1.6,3,5,7,9,11,13,15,17],[125.0,125.9,125.4,125.2,125.8,126.6,127.6,129.4,131.4]))
fuera=(np.isin(VE,(23,24,25,26))&(Vu[:,1]<102.5)); MU[fuera]=0; VE[fuera]=0; CA[fuera]=0; dt=trapecio(Vu,MU); viejo9=(MU==9)&(dt<=0)&(Vu[:,2]>-1); MU[viejo9]=0; VE[viejo9]=0; CA[viejo9]=0; MU=np.where(dt>0,9,MU); VE=np.where(dt>0,9,VE); CA=np.where(dt>-1,np.maximum(CA*(np.isin(MU,(9,))),255*s(-.2,2.6,dt)),CA)
dc,db=clavicular(Vu,MU); q1=dc>0; q2=(MU==1)&~q1&(Vu[:,2]>0); MU[q1]=1; VE[q1]=1; MU[q2]=2; VE[q2]=2; ek,ed,el,_=escapula(Vu,MU); resto=np.isin(MU,(12,13,14))&(ek==0); MU[resto]=11; VE[resto]=11; MU=np.where(ek>0,ek,MU); VE=np.where(ek>0,ek,VE); CA=np.where(ek>0,255*s(-.3,1.7,ed),np.where(el<9,np.minimum(CA,255*s(-.2,2.2,el)),CA)); qa=abdominal(Vu,MU); MU[(MU==3)&~qa]=2; VE[(VE==3)&~qa]=2; MU[qa]=3; VE[qa]=3; CA=np.where(q1,255*s(-.2,2.3,dc),np.where((db<=0)&(db>-9),np.minimum(CA,255*s(-.2,2.3,-db)),CA))
VT=np.load(AQ+'/t.npz')['V']; nT=normales(VT,F); MU=reparte(VT,nT,MU); VE=reparte(VT,nT,VE)
for q in range(4): CA=np.where(np.isin(MU,(1,2)),.5*CA+.5*(G@CA),CA)
for q in range(4): CA=np.where(MU==9,.5*CA+.5*(G@CA),CA)
# --- volumen de verdad en los músculos que la escultura traía planos: se mueve la malla, no solo la luz
AB={}; hv=1-(1-np.clip(CA/255,0,1))**2; ab=np.array([AB.get(int(k),0.) for k in MU])*hv; ab*=np.where(np.isin(MU,(1,2,3)),np.interp(Vu[:,1],[124,128,133,138,143],[.9,1.,.95,.55,.3]),1.); ab[cab]=0
for q in range(7): ab=.5*ab+.5*(G@ab)
DV=n*ab[:,None]; V=V+DV; n=normales(V,F); print('volumen cm',ab.max().round(2))
for q in D_['partes']:
    if q['tipo'] in('piel','tela'): a_,b_,x_=q['ba'][:,0],q['ba'][:,1],q['bp'][:,1:2]; do_=np.where(x_>.5,b_[:,None],a_[:,None])[:,0]; q['v']=q['v']+DV[a_]*(1-x_)+DV[b_]*x_; q['n']=n[a_] if q['tipo']=='piel' else q['n']
# --- correcciones por postura, comprimidas por zonas (correc.py deja geo.pkl)
geo,act=pickle.load(open(AQ+'/geo.pkl','rb')); act=np.maximum(act,-9); I4=np.take_along_axis(B1['skin_indices'],np.argsort(-B1['skin_weights'],1)[:,:4],1); W4=np.take_along_axis(B1['skin_weights'].astype(float),np.argsort(-B1['skin_weights'],1)[:,:4],1); W4/=W4.sum(1,keepdims=True)
ex=Piel(V,I4,W4); C1=np.load(AQ+'/corr1.npy',mmap_mode='r'); a0=activa(JP0)
def zona(j):
    m=NJ[j]
    if m[:2] in('l_','r_'):
        l=m[0]
        if any(k in m for k in('thumb','index','middle','ring','pinky')): return l+'mano'
        if any(k in m for k in('clavicle','arm','wrist')): return l+'brazo'
        return l+'pierna' if any(k in m for k in('leg','foot','talo','subtalar','transverse','ball')) else None
    return 'tronco' if m.startswith('c_spine') or m=='c_neck' or m=='c_head' or 'neck' in m else None
KZ={'mano':4,'brazo':14,'pierna':12,'tronco':6}; zonas=[]; filas=[]
for z in ('lpierna','rpierna','lbrazo','rbrazo','tronco','lmano','rmano'):
    idx=np.array([a for j in range(2,127) if zona(j)==z for a in range((j-2)*24,(j-1)*24)]); Ax=act[:,idx]; viva=np.abs(Ax).max(0)>1e-6; idx=idx[viva]; Az=Ax[:,viva]; Cz=np.asarray(C1[idx]).astype(float); Cz=np.einsum('nij,anj->ani',ex.M0,Cz); 
    if z!='tronco': Cz[:,cab]=0
    Cv=Cz.reshape(len(idx),-1); K=KZ[z if z=='tronco' else z[1:]]; gr=Cv@Cv.T; U,_,_=np.linalg.svd(Az@np.linalg.cholesky(gr+1e-6*np.trace(gr)/len(gr)*np.eye(len(gr))),full_matrices=False); Bk=(U[:,:K].T@Az)@Cv; q_,_=np.linalg.qr(Bk.T); B=q_.T.reshape(K,N,3); Pr=Cv@q_ # act -> coef
    m=np.abs(B).max((0,2)); co=Az@Pr; lim=np.abs(co).max(0); viv=np.flatnonzero((np.abs(B)*lim[:,None,None]).max((0,2))>.02); e=np.abs(B[:,viv]).max((1,2)); zonas.append(dict(z=z,K=K,pts=viv,e=e,B=np.round(B[:,viv]/e[:,None,None]*127).astype('i1'),Pr=Pr*e[None],idx=idx,co=co)); print(z,len(idx),len(viv),flush=True)
SI,SW=R['0.sparse_indices'],R['0.sparse_weight']; tod=np.concatenate([z['idx'] for z in zonas]); fil=[]; 
o_=np.lexsort((SI[1],SI[0])); SIo,SWo=SI[:,o_],SW[o_]; ini=np.searchsorted(SIo[0],np.arange(3001))
cols=[SIo[1,ini[a]:ini[a+1]] for a in tod]; vals=[SWo[ini[a]:ini[a+1]] for a in tod]
# --- huesos de piel
used=np.unique(I4[W4>0]); 
bones=list(np.unique(np.r_[used,[ij['c_head']],np.unique(np.concatenate([q['hi'][q['hw']>0] for q in D_['partes']]))])); ib={j:i for i,j in enumerate(bones)}; mapa=np.array([ib.get(j,0) for j in range(127)]); print('huesos de piel',len(bones))
# --- gestos
sv=B1['shape_vectors'][45:].astype(float); cie=(sv[12]+sv[13])*.80; apr=.75*(sv[0]+sv[1])+.55*(sv[4]+sv[5])+.55*(sv[28]+sv[29])+.40*(sv[60]+sv[61])+.22*(sv[40]+sv[41])+.5*(sv[62]+sv[63]+sv[64]+sv[65])+.25*(sv[6]+sv[7])
son=.52*(sv[32]+sv[33])+.38*(sv[4]+sv[5])+.30*(sv[28]+sv[29])+.10*(sv[58]+sv[59]) # sonrisa con la boca cerrada: suben las comisuras y las mejillas
cie,apr,son=[np.einsum('nij,nj->ni',ex.M0,q) for q in (cie,apr,son)]; ngS=normales(V+son,F)-n; ngA=normales(V+apr,F)-n; ngC=normales(V+cie,F)-n; LMy=np.load(AQ+'/ojos.npz')
if os.path.exists(AQ+'/parche.npz') and 'ojos' in np.load(AQ+'/parche.npz'): cie=cie*0 # el párpado de verdad es la pieza; la malla de debajo no se mueve
# --- hueco propio de cada punto
def hueco(P_,N_,otras,k=40):
    r=np.random.default_rng(3); d=r.normal(size=(k,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); o=np.zeros(len(P_))
    for i in range(len(P_)):
        q=Vector(P_[i]+N_[i]*.06); c=t=0
        for e in d:
            x=e if e@N_[i]>0 else -e; w=x@N_[i]; t+=w; h=otras.ray_cast(q,Vector(x),14.); c+=w*(1 if h[0] is None else min(1,h[3]/14)**.7)
        o[i]=c/t
    return o
Tc=BVHTree.FromPolygons(V.tolist(),F.tolist()); aoB=hueco(V,n,Tc); aoB=.5*aoB+.5*(G@aoB)
# --- junta
VS=[];NS=[];HI=[];HW=[];TR=[];UVv=[];TRI=[];CAL=[];ID=[];WP=[];MX=[];BA=[];BX=[]; base=0; ge_i=[];ge_d=[]
dentro=lambda x:np.clip(x,0,255)
if os.path.exists(AQ+'/mechones.npz'): # pelo largo: mechones con volumen, pegados a la cabeza; su color sale de un punto del atlas que es todo pelo
    z_=np.load(AQ+'/mechones.npz'); at_=np.load(AQ+'/atlas.npz'); to_=cv2.erode(np.load(AQ+'/tono.npy')*at_['ll'],np.ones((9,9))); yy,xx=np.unravel_index(to_.argmax(),to_.shape); print('tono del pelo',to_.max()); PT['pelo']=dict(tipo='pelo',**({k_:z_[k_] for k_ in ('cie','apr','glo') if k_ in z_}),v=z_['v'],n=z_['n'],f=z_['f'],uv=z_['uv'] if 'uv' in z_ else np.tile([(xx+.5)/2048,(yy+.5)/2048],(len(z_['v']),1)),hi=np.tile([ij['c_head'],0,0,0],(len(z_['v']),1)),hw=np.tile([1.,0,0,0],(len(z_['v']),1)),t=z_['t'])
for tipo in ('piel','tela','zapato','pelo'):
    if tipo not in PT: continue
    q=PT[tipo]; k=len(q['v']); v=q['v']; f=q['f']; nn=q['n'] if q['n'] is not None else normales(v,f); uv=q['uv'].copy(); T=np.zeros((k,4))
    if tipo in('piel','tela'):
        a,bb=q['ba'][:,0],q['ba'][:,1]; x=q['bp'][:,1]; do=np.where(x>.5,bb,a); uv[:,1]=1-uv[:,1]; T[:,3]=MU[do]; ve=VE[do]; mz=MZ[do]; inf=IN[a]*(1-x)+IN[bb]*x; ca=CA[a]*(1-x)+CA[bb]*x; ao=aoB[a]*(1-x)+aoB[bb]*x; BA.append(np.c_[a,bb]); BX.append(x)
        if tipo=='tela': n0=np.stack([n[a,c]*(1-x)+n[bb,c]*x for c in range(3)],1); T[:,2]=60; T[:,1]=dentro(q['campo']*8+20); ao=.25+.75*ao
    else:
        BA.append(np.full((k,2),65535)); BX.append(np.zeros(k)); ve=mz=inf=ca=np.zeros(k); 
        T[:,2]=228 if tipo=='zapato' else 0; ao=q.get('t',np.ones(k)); q['hi']=np.where(q['hw']>0,q['hi'],bones[0]); uv=q['uv']
    T[:,0]=dentro(ao*255); VS.append(v); NS.append(nn); o4=np.argsort(-q['hw'],1); hw=np.take_along_axis(q['hw'],o4,1); hi=np.take_along_axis(q['hi'],o4,1); hw=np.round(hw*255); hw[:,0]+=255-hw.sum(1); HI.append(mapa[np.where(hw>0,hi,bones[0])]); HW.append(hw); TR.append(T); UVv.append(uv); TRI.append(f+base); CAL.append(ca); ID.append(ve); WP.append(inf); MX.append(mz); 
    if tipo=='piel':
        do=q['ba'][:,0]; m=np.flatnonzero((np.linalg.norm(apr[do],axis=1)>.012)|(np.linalg.norm(cie[do],axis=1)>.012)|(np.linalg.norm(son[do],axis=1)>.012)); ge_i=m+base; ge_d=np.c_[apr[do[m]]/10,cie[do[m]]/10,son[do[m]]/10,ngA[do[m]],ngS[do[m]]]
    if tipo=='pelo' and 'cie' in q: # los párpados son una pieza: cierran sobre el globo y, al apretar, siguen a la piel y se entornan
        # cada punto sigue la media suave de la piel que tiene cerca (con un solo vecino, el párpado iba a saltos) y nunca entra en el globo
        m=np.flatnonzero(q['apr']>=0); dk,ik=cKDTree(V).query(q['v'][m],24); wk=np.exp(-(dk/.35)**2)+1e-6; wk/=wk.sum(1,keepdims=True); med=lambda a_:(lambda o_:(o_.__setitem__(m,np.einsum('nk,nkj->nj',wk,a_[ik])),o_)[1])(np.zeros_like(q['cie']))
        def fuera(d_,c_):
            g_=q.get('glo'); p_=q['v']+d_+c_*q['cie']; 
            if g_ is None: return d_
            e_=p_-g_[:,:3]; l_=np.linalg.norm(e_,axis=1); k_=(g_[:,3]>0)&(l_<g_[:,3]+.06); d_[k_]+=(e_/l_[:,None]*(g_[:,3]+.06-l_)[:,None])[k_]; return d_
        ap=fuera(med(apr)+.30*q['cie'],.16); ge_i=np.r_[ge_i,m+base]; so=fuera(med(son)+.16*q['cie'],.16); ge_d=np.vstack([ge_d,np.c_[ap[m]/10,q['cie'][m]/10,so[m]/10,np.zeros((len(m),6))]])
    base+=k
cat=np.concatenate; VS,NS,HI,HW,TR,UVv,TRI,CAL,ID,WP,MX,BA,BX=[cat(z) for z in (VS,NS,HI,HW,TR,UVv,TRI,CAL,ID,WP,MX,BA,BX)]
VS=VS/10+[0,C['suelo'],0]; esc=np.abs(VS).max()*1.0001; print('puntos',len(VS),'caras',len(TRI)); assert len(VS)<65535
pos=np.zeros((len(VS),4),'<i2'); pos[:,:3]=np.round(VS/esc*32767); pos[:,3]=(np.clip(np.round(WP),0,511).astype(int)<<6)|(ID.astype(int)&63)
# optimiza el orden de triángulos no hace falta: ya vienen por zonas
ge=np.asarray(ge_d); eg=np.abs(ge[:,:9]).max(); gb=np.zeros((len(ge),15),'i1'); gb[:,:9]=np.round(ge[:,:9]/eg*127); gb[:,9:]=np.clip(np.round(ge[:,9:]*127),-127,127)
nb=len(bones); cd=np.concatenate([np.full(len(c),0) for c in cols]) if 0 else None; ncol=np.array([len(c) for c in cols],'<u2'); cc=np.concatenate(cols).astype('<u2'); vv=np.concatenate(vals).astype('<f2')
rig=dict(nj=NJ,piel=[NJ[j] for j in bones],n=N,zonas=[dict(k=z['K'],p=len(z['pts']),a=len(z['idx'])) for z in zonas],filas=len(tod),pesos=len(cc),caras=len(F),cuerpo=int(sum(len(PT[q]['v']) for q in('piel','tela'))))
C['agarres']['puno'][:3]=[[round(x,4) for x in q] for q in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'base/pulgar.json')))] # el pulgar rodea la barra y monta sobre el índice (calculado por contacto)
H={k:C[k] for k in ('huesos','juntas','agarres','suelo')}; H.update(v=len(VS),t=len(TRI),ancho=2,escala=float(esc),gesto=dict(n=len(ge),escala=float(eg),ojo=C['gesto']['ojo']),rig=rig)
def par4(b): return b+b'\0'*(-len(b)&3)
h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*(-len(h)&3); out=struct.pack('<I',len(h))+h
out+=pos.tobytes()+np.c_[HI,HW].astype('u1').tobytes()+TR.astype('u1').tobytes()+np.c_[np.round(NS*127),MX].astype('i1').tobytes()+np.round(np.clip(UVv,0,1)*65535).astype('<u2').tobytes()+TRI.astype('<u2').tobytes(); out=par4(out); out+=np.asarray(ge_i).astype('<u4').tobytes()+gb.tobytes(); out=par4(out)
# rig: reposo de las 127 articulaciones en unidades del motor
f4=lambda a:np.asarray(a,'<f4').tobytes(); out+=np.asarray(PA,'<i4').tobytes()+f4(T0/10)+f4(Q0)+f4(R['joint_prerotations'])+f4(JP0[:,3:6])
Vb=np.round((V/10+[0,C['suelo'],0])/esc*32767).astype('<i2'); out+=par4(Vb.tobytes())+par4(F.astype('<u2').tobytes())+par4(BA.astype('<u2')[:rig['cuerpo']].tobytes())+par4(np.round(BX[:rig['cuerpo']]*255).astype('u1').tobytes())
out+=par4(tod.astype('<u2').tobytes())+f4(a0[tod])+par4(ncol.tobytes())+par4(cc.tobytes())+par4(vv.tobytes())
for z in zonas: out+=par4(z['pts'].astype('<u2').tobytes())+f4(np.ones(z['K'])/127*.1)+f4(z['Pr'])+par4(z['B'].tobytes())
open(DEST+f'/atleta{VER}.bin','wb').write(out); open(DEST+f'/atleta{VER}.sgz','wb').write(gzip.compress(out,9,mtime=0)); print('bin',len(out)/1e6,'gz',len(gzip.compress(out,9))/1e6)
np.savez(AQ+'/exp.npz',V=V,coef=np.concatenate([z['co']/z['e'][None] for z in zonas],1))
# --- mapas
VOL={}  # el vientre ya va en la escultura; aquí solo se afila el surco
def limpia(m):
    # islas sueltas: trozos pequeños de un músculo separados del resto
    for i in np.unique(m):
        if not i: continue
        k,l,st,_=cv2.connectedComponentsWithStats((m==i).astype('u1'),connectivity=8); ch=[j for j in range(1,k) if st[j,4]<min(900,.06*st[1:,4].max())]
        if ch: m[np.isin(l,ch)]=0
    return m
def lima(m,sg=9):
    # el reparto entre músculos venía a escalones de triángulo: cada punto pasa a ser de quien más pesa a su alrededor, sin mirar fuera de su isla del atlas
    tela=m&64; q=m&63; mejor=np.full(m.shape,-1.,'f4'); sale=q.copy()
    for i in np.unique(q[ll]):
        g=cv2.GaussianBlur(((q==i)&ll).astype('f4'),(0,0),sg); k=(g>mejor)&ll; mejor[k]=g[k]; sale[k]=i
    return (sale|tela).astype('u1')
pub=RAIZ+'tools/render/entrenador/base/'; at=np.load(AQ+'/atlas.npz'); ou=at['ou']; ll=at['ll']; mx,my=(ou[...,0]*2048-.5).astype('f4'),(ou[...,1]*2048-.5).astype('f4'); lee=lambda n:np.asarray(Image.open(pub+n+'15.webp').convert('L')); guarda=lambda a,n,q=88:Image.fromarray(a).save(DEST+f'/{n}{VER}.webp',quality=q,method=6)
FTY=(V[F][...,1].mean(1))[at['tri']]; cabT=FTY>150
def claro():
    # el tono que se ve en la escultura (gris g, pelo t, claridad i), traducido a lo que mezcla el motor: así la cabeza tiene el mismo claro y oscuro en los dos sitios
    g,i=np.load(AQ+'/tono.npy').clip(0,1),np.load(AQ+'/ti.npy').clip(0,1); r=(((1-g)*.313+g*(.012*(1-i)+.30*i))/.313)**1.55; c=np.clip((.0772*r-.030*(1-g)-.004*g)/(.054*(1-g)+.046*g),0,1); return np.clip((.25+.70*(.5-np.sin(np.arcsin(1-2*c)/3)))*255,0,255)
t_=cv2.remap(lee('piel-t'),mx,my,cv2.INTER_LINEAR); t_=cv2.GaussianBlur(t_,(0,0),3) # en la cabeza, claro u oscuro de cada pelo, del ojo y de la piel
m=cv2.remap(lee('piel-m'),mx,my,cv2.INTER_NEAREST); tz=(Vu[F][...,2].mean(1))[at['tri']]; ty=(Vu[F][...,1].mean(1))[at['tri']]; enTX=lambda Z:np.stack([sum(Z[F][...,k,c][at['tri']]*at['bar'][...,k] for k in range(3)) for c in range(3)],-1); TX=enTX(Vu); wc_=s(150,157,enTX(V)[...,1]); t_=(t_*(1-wc_)+claro()*wc_).astype('u1'); m[(ty>157.5)|((ty>147)&(tz>5.5))|((ty>152)&(tz>3.5))]=0; dT=trapecio(TX,m); m[np.isin(m&63,(23,24,25,26))&(TX[...,1]<103.0)]=0; m[((m&63)==9)&(dT<=0)&(TX[...,1]>143)&(TX[...,2]>-1)]=0; dT=np.where(np.isfinite(dT),dT,-9); bT=cv2.GaussianBlur((dT>0).astype('f4'),(0,0),7)/np.maximum(cv2.GaussianBlur(ll.astype('f4'),(0,0),7),.05); zt=(np.abs(TX[...,1]-147)<7)&ll; m=np.where(np.where(zt,bT>.5,dT>0),9,np.where(zt&((m&63)==9),0,m)).astype('u1'); dC,dB=clavicular(TX,m&63); m=np.where((dC>0)&ll,1,np.where((m==1)&(TX[...,2]>0),2,m)).astype('u1'); qa=abdominal(TX,m&63); m[m==3]=2; m[qa]=3; m=cv2.medianBlur(m,9); m=lima(m); q=np.where(ll,m&63,0); eK,eD,_,eB=escapula(TX,q); m[np.isin(q,(12,13,14))&(eK==0)]=11; m=np.where(eK>0,eK,m).astype('u1'); m=limpia(m); q=m&63; te=((m&64)>0)&ll; ax=np.abs(TX[...,0]); y_=TX[...,1]; lo=1.7+.60*(y_-74); ba=te&(TX[...,2]>3)&np.isin(q,(0,38,39,41))&(ax>lo)&(ax<lo+np.interp(y_,[72,76,80,83.5],[4.6,4.6,3.4,.6]))&(y_<83.5); en=te&np.isin(q,(38,39,41))&(TX[...,2]>3)&~ba; m[ba]=64|38; m[en]=64 # a través del pantalón, los aductores se encendían en la entrepierna
# cada frontera se arrima al surco que tiene al lado en la figura de verdad: se deja libre una franja y se rellena desde los dos lados hasta el fondo del surco
TV=TX; TX=enTX(V); nt_=np.load(AQ+'/n_esc.npy'); gx_,gy_=nt_[...,0]/nt_[...,2],-nt_[...,1]/nt_[...,2]; cv_=lambda x,g:cv2.GaussianBlur(x.astype('f4'),(0,0),g); hon=np.clip(-(np.gradient(cv_(gx_,4),axis=1)+np.gradient(cv_(gy_,4),axis=0))*22,0,1)+1.2*cv_(np.load(AQ+'/cav.npy'),4)
def arrima(q,libre=1.15):
    from scipy.spatial import cKDTree; from skimage.segmentation import watershed
    d=np.full(q.shape,9.,'f4'); red=np.zeros(q.shape,bool); red[::3,::3]=True; re_=red&ll; P_,Q_=TX[re_],q[re_]
    for i in np.unique(q[ll]):
        k=(q==i)&ll; p=TX[k]; o=(Q_!=i)&(P_>p.min(0)-2).all(1)&(P_<p.max(0)+2).all(1)
        if o.any(): d[k]=cKDTree(P_[o]).query(p,workers=-1)[0]
    ma=np.where(d>libre,q+1,0); 
    for i in np.unique(q[ll]):  # los estrechos no se pierden: guardan su centro
        k=(q==i)&ll; b=min(libre,np.percentile(d[k],60)); ma[k&(d>b)]=i+1
    zona=ll&(FTY<150)&(np.abs(TX[...,0])<50); ma=np.where(zona,ma,0); w=watershed(hon+.10*np.clip(d/libre,0,1)*0,ma,mask=zona)-1; return np.where(zona&(w>=0),w,q).astype('u1')
VT=np.load(AQ+'/t.npz')['V']; m=(np.where(ll,reparte(enTX(VT),enTX(normales(VT,F)),m&63),m&63)|(m&64)).astype('u1'); Image.fromarray(m).save(AQ+'/tex/m0.png'); q_=arrima(m&63,.8); q_=lima(q_,12); Image.fromarray(q_).save(AQ+'/tex/m1.png'); print('texeles que cambian de músculo',((q_!=(m&63))&ll).sum()/ll.sum()); m=(q_|(m&64)).astype('u1'); m=limpia(m)
def calienta(q):
    # por dónde arde cada músculo: centímetros hasta lo más cercano que no es él, medidos sobre el cuerpo y no sobre el atlas, para que las costuras no se noten. 0 en el borde, 1 en el centro del vientre
    from scipy.spatial import cKDTree
    sa=np.zeros(q.shape,'f4'); red=np.zeros(q.shape,bool); red[::2,::2]=True; re_=red&ll; P_,Q_=TX[re_],q[re_]
    for i in np.unique(q[ll]):
        if not i: continue
        k=(q==i)&ll; p=TX[k]; o=(Q_!=i)&(P_>p.min(0)-2).all(1)&(P_<p.max(0)+2).all(1); d=np.maximum(cKDTree(P_[o]).query(p,workers=-1)[0]-.12,0); sa[k]=np.clip(d/max(np.percentile(d,90),.2),0,1)
    # se alisa sin mezclar con lo de fuera de la isla, y fuera se prolonga lo más cercano
    g=lambda x:cv2.GaussianBlur(x,(0,0),5); a=ll.astype('f4'); sa=g(sa*a)/np.maximum(g(a),1e-3); _,l=cv2.distanceTransformWithLabels((~ll).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); de=np.zeros(l.max()+1,'f4'); de[l[ll]]=sa[ll]; return de[l]
kk=np.clip(calienta(m&63)*255,0,255).astype('u1'); Image.fromarray(kk).save(AQ+'/tex/calor.png'); 
def surcos(q):
    # el dibujo entre dos músculos: raya de ancho fijo en centímetros. Donde un músculo acaba en piel (cuello, codo, rodilla) no hay raya, y sube al cuello apagándose
    from scipy.spatial import cKDTree
    d=np.full(q.shape,9.,'f4'); red=np.zeros(q.shape,bool); red[::2,::2]=True; re_=red&ll&(q>0); P_,Q_=TX[re_],q[re_]
    for i in np.unique(q[ll]):
        if not i: continue
        k=(q==i)&ll; p=TX[k]; o=(Q_!=i)&(P_>p.min(0)-2).all(1)&(P_<p.max(0)+2).all(1)
        if o.any(): d[k]=cKDTree(P_[o]).query(p,workers=-1)[0]
    r=.45*s(.6,.10,d)*ll*s(149,143,FTY); g=lambda x:cv2.GaussianBlur(x,(0,0),2.5); a=ll.astype('f4'); r=g((r*a).astype('f4'))/np.maximum(g(a),1e-3)
    _,l=cv2.distanceTransformWithLabels((~ll).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); de=np.zeros(l.max()+1,'f4'); de[l[ll]]=r[ll]; return de[l]
SU=surcos(m&63); SU=np.maximum(SU,np.clip(np.load(AQ+'/cav.npy')*1.3,0,1)*s(145,141,FTY)); TO=np.load(AQ+'/tono.npy'); SU=np.clip(np.where(FTY>150,TO,SU)*255,0,255).astype('u1'); Image.fromarray(SU).save(AQ+'/tex/surco.png')
pt_=PT['tela']; ut_=pt_['uv'].copy(); ut_[:,1]=1-ut_[:,1]; cub=np.zeros(m.shape,'u1'); [cv2.fillConvexPoly(cub,np.round(ut_[c_]*2048-.5).astype('i4'),1) for c_ in pt_['f'] if np.ptp(ut_[c_],axis=0).max()<.05]; m[(cub>0)&np.isin(m&63,(30,31,32,33))]=64 # el cuádriceps se enciende desde donde acaba el pantalón, no a través de él
m[:75,440:585][~ll[:75,440:585]]=0; m[:130,436:568][~ll[:130,436:568]]=0; Image.fromarray(m).save(DEST+f'/piel-m{VER}.webp',lossless=True,method=6); print('músculos',np.unique(m).size)
f=cv2.remap(lee('piel-f'),mx,my,cv2.INTER_LINEAR); cu_f=s(147.5,151.5,TX[...,1]); f=(f*(1-cu_f)+128*cu_f).astype('u1'); # la cara no lleva fibras
rf=np.random.default_rng(4).normal(size=4096); ru=lambda u:np.interp(u%4095,np.arange(4096),rf); TX_=TX; TX=TV; cT=TX[...,1]+.80*np.abs(TX[...,0])+.35*np.sin(np.abs(TX[...,0])*.5); fT=128+46*ru(cT*5.5+400)+26*ru(cT*13+900)+14*ru(np.abs(TX[...,0])*2+cT*4+1500); kT=s(-.1,.5,np.where(ll,dT,-9)); an=np.arctan2(TX[...,1]-133.6,19.5-np.abs(TX[...,0]))*13; ra=np.hypot(TX[...,1]-133.6,19.5-np.abs(TX[...,0])); fC=128+46*ru(an*5.5+700)+26*ru(an*13+300)+14*ru(ra*.5+an*4+2500); kC=s(-.1,.5,np.where(ll,dC,-9)); f=f*(1-kC)+fC*kC; ei=np.arctan2(TX[...,1]-138.5,20.5-np.abs(TX[...,0]))*11; fE=np.where(eK==13,128+46*ru(ei*5.5+1700)+26*ru(ei*13+1300),128+46*ru(eB*5.5+2700)+26*ru(eB*13+3300)); kE=s(-.1,.4,np.where(ll,eD,-9)); f=f*(1-kE)+fE*kE; f=np.clip(f*(1-kT)+fT*kT,0,255).astype('u1'); mun_=np.exp(-((np.abs(enTX(VT)[...,0])-65.6)/1.9)**2)*ll; f=(f*(1-mun_)+150*mun_).astype('u1'); guarda(f,'piel-f',72); TX=TX_
# --- relieve: el horneado de la escultura, el vientre de cada músculo y el pelo tallado, todo como pendiente sobre la superficie
nt=np.load(AQ+'/n_esc.npy'); gx,gy=nt[...,0]/nt[...,2],-nt[...,1]/nt[...,2]; ca_=s(152,158,FTY)
def baseapp(gx,gy):
    # la escultura guarda la inclinación en una base suavizada; el móvil la lee en la base de cada triángulo. En la cabeza, donde el relieve es fino, se pasa de una a otra
    un=lambda A:A/(np.linalg.norm(A,axis=-1,keepdims=True)+1e-9); k=np.flatnonzero((ll&(FTY>150)).ravel()); tr=at['tri'].ravel()[k]; ba=at['bar'].reshape(-1,3)[k]; uv=np.c_[UVs[:,0],1-UVs[:,1]]; Nn=normales(V,F); N=un(sum(Nn[F[tr][:,q]]*ba[:,q,None] for q in range(3)))
    p,q=V[F],UVs[FT]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=q[:,1]-q[:,0],q[:,2]-q[:,0]; r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(np.abs(r)<1e-12,1e-12,r)[:,None]; su=lambda A_:np.stack([sum(np.bincount(FT[:,j],A_[:,z],len(UVs)) for j in range(3)) for z in range(3)],1); en=lambda A_:sum(A_[FT[tr][:,j]]*ba[:,j,None] for j in range(3))
    T=en(su(un((e1*d2[:,1:]-e2*d1[:,1:])/r))); T=un(T-(T*N).sum(1)[:,None]*N); B=np.cross(N,T); B*=np.sign((B*en(su(un((e2*d1[:,:1]-e1*d2[:,:1])/r)))).sum(1))[:,None]
    W=N+T*gx.ravel()[k,None]-B*gy.ravel()[k,None]; w=uv[FT[tr]]; a,b=w[:,1]-w[:,0],w[:,2]-w[:,0]; c2,c1=np.cross(e2[tr],N),np.cross(N,e1[tr]); sg=np.sign((e1[tr]*c2).sum(1))[:,None]; Tu,Bv=[un(c2*a[:,z:z+1]+c1*b[:,z:z+1])*sg for z in (0,1)]
    c=(Tu*Bv).sum(1); D=W-N; x,y=(D*Tu).sum(1),(D*Bv).sum(1); de=np.maximum(1-c*c,.08); o=np.stack([(x-c*y)/de,(y-c*x)/de],1); l=np.linalg.norm(o,axis=1,keepdims=True); o*=np.minimum(1,1.3/np.maximum(l,1e-6)); print('base del móvil, cambia',np.abs(o-np.c_[gx.ravel()[k],gy.ravel()[k]]).mean().round(3)); gx,gy=gx.copy(),gy.copy(); gx.ravel()[k]=o[:,0]; gy.ravel()[k]=o[:,1]; return gx,gy
gx,gy=baseapp(gx,gy)
def pendiente(H):
    """lo que inclina la normal un relieve H (cm) pintado en el atlas; se mide dentro de cada isla"""
    o=[]
    for e in (1,0):
        k=np.roll(ll,-1,e)&np.roll(ll,1,e)&ll; dP=(np.roll(TX,-1,e)-np.roll(TX,1,e))/2; m_=np.linalg.norm(dP,axis=-1); k&=(m_<.35)&(m_>.004); dh=(np.roll(H,-1,e)-np.roll(H,1,e))/2; o.append(np.where(k,-dh/np.maximum(m_,.01),0))
    return o
kf=kk/255.; mi=m&63; piel_=ll&((m&64)==0); ho=np.array([VOL.get(int(i),.14) for i in range(64)])[mi]; H=np.where(piel_&(mi>0),ho*(1-(1-kf)**2.4),0).astype('f4'); H=cv2.GaussianBlur(H,(0,0),3.2); a_=cv2.GaussianBlur(piel_.astype('f4'),(0,0),3.2); H=H/np.maximum(a_,.2); hx,hy=pendiente(H); li=lambda x,y,t_:(lambda l:(x*np.minimum(1,t_/np.maximum(l,1e-4)),y*np.minimum(1,t_/np.maximum(l,1e-4))))(np.hypot(x,y)); hx,hy=li(hx,hy,.55); gx,gy=gx+hx*(1-ca_),gy+hy*(1-ca_)
# manos: nudillos, tendones, venas, pliegues y uñas
import manos; nTT=enTX(nT); nTT/=np.linalg.norm(nTT,axis=-1,keepdims=True)+1e-9; XT=enTX(VT); ma_=ll&(np.abs(XT[...,0])>66.5); hm_,cm_,un_=[np.zeros(ll.shape,'f4') for _ in range(3)]; hm_[ma_],cm_[ma_],un_[ma_]=manos.relieve(XT[ma_],nTT[ma_]); hx,hy=pendiente(hm_); hx,hy=li(hx*1.25,hy*1.25,.85); gx,gy=gx+hx,gy+hy; SU=np.maximum(SU,(cm_*150).astype('u1')); print('manos',ma_.sum(),'uña',(un_>.5).sum())
# pelo rapado: grano corto que sale del remolino, con el borde limpio
dP_,_=pelo(TX,float(m1['tope']),float(m1['zc'])); gorro=np.zeros_like(dP_,dtype='f4'); lat=s(13.2,8.2,float(m1['tope'])-TX[...,1]); gorro*=(.45+.55*lat).astype('f4')
bx_=np.abs(TX[...,0]); by_=164.55+.55*s(1.2,4.2,bx_)-1.0*s(4.0,5.9,bx_); gce=.41*s(.9,1.6,bx_)*(1-.72*s(3.6,6.0,bx_))+1e-3; ceja=np.where(ll&(TX[...,2]>9)&(bx_>1.0)&(bx_<6.0),s(1.25,.45,np.abs(TX[...,1]-by_)/gce),0).astype('f4')
re_=TX-np.array([1.2,float(m1['tope'])-1.2,-1.0]); an_=np.arctan2(re_[...,0],np.abs(re_[...,2])*.35+re_[...,2]*.65+9)*60; lar=np.linalg.norm(re_,axis=-1); lado_=s(5.0,7.2,np.abs(TX[...,0])); u_=an_*(1-lado_)+(TX[...,2]*4.4+TX[...,1]*1.1)*lado_; me=lambda f_,b_:np.interp((u_*f_+np.sin(lar*b_+u_*.13)*1.1*f_*.22)%4095,np.arange(4096),rf); corto=np.interp((lar*9+u_*7.3)%4095,np.arange(4096),rf); HP=(.007*me(3.7,.6)+.012*me(8.5,.9)*(.35+corto)+.006*corto)*gorro+.05*gorro; cb_=np.interp(((bx_*9-TX[...,1]*7)*1.3+300)%4095,np.arange(4096),rf); HP=cv2.GaussianBlur(HP.astype('f4'),(0,0),.8); px,py=pendiente(HP); px,py=li(px,py,.42); gx,gy=gx+px,gy+py
# el bajo del pantalón de la escultura de origen dejó un pliegue de un píxel en el muslo, que ahora se ve: lo que se sale de su entorno se cambia por él
zo_=ll&(FTY>62)&(FTY<92)&(np.abs(TX[...,0])<26); rs=[]
for q_ in (gx,gy):
    a_=q_.astype('f4'); lo_=np.clip((a_+1)*127.5,0,255).astype('u1'); me_=cv2.medianBlur(lo_,25).astype('f4')/127.5-1; rs.append((a_,me_))
mal=zo_&((np.abs(rs[0][0]-rs[0][1])>.10)|(np.abs(rs[1][0]-rs[1][1])>.10)); mal=cv2.GaussianBlur(cv2.dilate(mal.astype('f4'),np.ones((7,7))),(0,0),2)*ll; gx,gy=[a_*(1-mal)+cv2.GaussianBlur(me_,(0,0),2)*mal for a_,me_ in rs]
if os.path.exists(AQ+'/parche.npz'): # hebras de las greñas, en un hueco libre del atlas
    y0_,x0_,h_,w_=np.load(AQ+'/parche.npz')['c']; z0=(slice(y0_-3,y0_+h_+3),slice(x0_-3,x0_+w_+3)) if y0_>=3 else (slice(0,y0_+h_+3),slice(x0_-3,x0_+w_+3)); no_=np.load(AQ+'/n_esc.npy')[z0]; gx[z0]=no_[...,0]/no_[...,2]; gy[z0]=0; t_[z0]=claro()[z0]; oj_='ojos' in np.load(AQ+'/parche.npz'); gx[z0]*=(0 if oj_ else 1); SU[z0]=np.clip(TO[z0]*255,0,255) if oj_ else 255; gorro[z0]=0; kk[z0]=0
gx,gy=gx*(1-mun_),gy*(1-mun_); SU=(SU*(1-mun_)+60*mun_).astype('u1') # en la muñeca se juntan dos islas del atlas: ahí el relieve se apaga por los dos lados y la unión no se ve
# el relieve de detrás de la oreja traía una arruga de la malla de partida, y el del gemelo, un corte de lado a lado: se aplanan
x_,y_,z_=np.abs(TX[...,0]),TX[...,1],TX[...,2]; pl_=.92*s(4.0,5.0,x_)*s(2.2,1.3,z_-.13*(y_-163))*s(154,157,y_)*s(170,167,y_)*ll; ge_=s(1.0,-1.5,z_)*s(23,27,y_)*s(45,39,y_)*ll; gx=gx*(1-pl_)*(1-.50*ge_); gy=gy*(1-pl_)*(1-.72*ge_)
nn_=np.dstack([gx,-gy,np.ones_like(gx)]); nn_/=np.linalg.norm(nn_,axis=-1,keepdims=True); Image.fromarray(np.clip(np.round((nn_*.5+.5)*255),0,255).astype('u1')).save(AQ+'/tex/n.png'); go_=np.where(FTY>150,np.clip(TO,0,1),0)*255; go_[:75,440:585]=np.where(ll[:75,440:585],go_[:75,440:585],255)
if os.path.exists(AQ+'/parche.npz'): go_[z0]=SU[z0]; go_[4:66,440:538]=np.clip((go_[4:66,440:538].astype('f4')-100)*255/155,0,255) # el blanco del ojo, tan claro como la piel
Image.fromarray(go_.astype('u1')).save(AQ+'/tex/gorro.png'); guarda(np.clip(np.round((gx/2+.50196)*255),0,255).astype('u1'),'piel-u',86); guarda(np.clip(np.round((gy/2+.50196)*255),0,255).astype('u1'),'piel-v',86); t_=np.where(un_>0,t_*(1-un_)+np.maximum(t_,232)*un_,t_); tt=np.where(gorro>.02,np.clip(205+HP*650,110,255),t_); cl_=np.where((FTY>150)|(SU==255),t_,200)
tir_=np.clip(np.load(AQ+'/ti.npy')*255,0,255); cl_=np.where((FTY>153)&(SU<255)|((FTY>153)&(un_==0)),tir_,cl_) # la estatua lee la claridad tal cual, sin la corrección del móvil
if os.path.exists(AQ+'/parche.npz'): cl_[z0]=tir_[z0]
Image.fromarray(cl_.astype('u1')).save(AQ+'/tex/claro.png'); guarda(np.dstack([np.where(gorro>.02,t_*(1-gorro)+tt*gorro,t_).astype('u1'),kk,SU]),'piel-t',90)
import shutil; shutil.copy(pub+'zapato15.webp',DEST+f'/zapato{VER}.webp')
