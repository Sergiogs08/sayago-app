"""Escultura v2: las piezas originales de Z-Anatomy, músculo a músculo y cabeza a cabeza. Limpia, da volumen, viste cabeza, manos y pies con su piel, coloca la postura.
uso: 2-piezas.py salida.npz volumen carpeta_de_1-abrir"""
import sys,json,math,bpy,numpy as np
DATOS=sys.argv[3] if len(sys.argv)>3 else '.'
def zan():
    J=json.load(open(DATOS+'/z.json')); v=np.fromfile(DATOS+'/z.v','f4').reshape(-1,3); f=np.fromfile(DATOS+'/z.f','u4').reshape(-1,3).astype('i8'); i=np.fromfile(DATOS+'/z.i','i4'); m=np.fromfile(DATOS+'/z.m','i4'); v=np.c_[v[:,0],-v[:,2],v[:,1]]
    nom={}; 
    for s in J['s']:
        for q in s.get('meshes',[]): nom[q]=s['id']
    return v,f,i,m,nom,J['mat']

from scipy import sparse; from scipy.spatial import cKDTree
# parte: (grupo de la app, volumen en mm, estructuras)
P=dict(
 pec_clavicular=('pecho_superior',10,'clavicular_head_of_pectoralis_major_muscle'), pec_esternal=('pecho_medio',9.5,'sternocostal_head_of_pectoralis_major_muscle'), pec_abdominal=('pecho_medio',4,'abdominal_part_of_pectoralis_major_muscle'),
 delt_anterior=('deltoides_anterior',11,'clavicular_part_of_deltoid_muscle'), delt_lateral=('deltoides_lateral',14,'acromial_part_of_deltoid_muscle'), delt_posterior=('deltoides_posterior',11,'scapular_spinal_part_of_deltoid_muscle'),
 # en el atlas de origen las etiquetas ascendente y descendente del trapecio están cambiadas: manda la geometría
 trap_ascendente=('trapecio_medio',13,'descending_part_of_trapezius_muscle'), trap_transverso=('trapecio_medio',8,'transverse_part_of_trapezius_muscle'), trap_descendente=('trapecio_superior',13,'ascending_part_of_trapezius_muscle'), romboides=('trapecio_medio',4,'rhomboid_major_muscle rhomboid_minor_muscle'),
 dorsal=('dorsal',12,'latissimus_dorsi_muscle'), redondo_mayor=('dorsal',9,'teres_major_muscle'), infraespinoso=('manguito',6,'infraspinatus_muscle'), redondo_menor=('manguito',5,'teres_minor_muscle'),
 erectores=('lumbar',9,'iliocostalis_lumborum_muscle longissimus_thoracis_muscle iliocostalis_thoracis_muscle spinalis_thoracis_muscle multifidus_lumborum_muscle'),
 biceps_larga=('biceps',13,'long_head_of_biceps_brachii'), biceps_corta=('biceps',13,'short_head_of_biceps_brachii'), braquial=('braquial',9,'brachialis_muscle'), braquiorradial=('braquial',8,'brachioradialis_muscle'),
 triceps_larga=('triceps',14,'long_head_of_triceps_brachii'), triceps_lateral=('triceps',13,'lateral_head_of_triceps_brachii'), triceps_medial=('triceps',9,'medial_head_of_triceps_brachii'),
 flexores=('antebrazo',6,'flexor_carpi_radialis humeral_head_of_flexor_carpi_ulnaris ulnar_head_of_flexor_carpi_ulnaris humero_ulnar_head_of_flexor_digitorum_superficialis radial_head_of_flexor_digitorum_superficialis palmaris_longus_muscle superficial_head_of_pronator_teres deep_head_of_pronator_teres flexor_digitorum_profundus flexor_pollicis_longus pronator_quadratus'),
 extensores=('antebrazo',6,'extensor_carpi_radialis_brevis extensor_carpi_radialis_longus extensor_digiti_minimi extensor_digitorum humeral_head_of_extensor_carpi_ulnaris ulnar_head_of_extensor_carpi_ulnaris anconeus_muscle abductor_pollicis_longus extensor_pollicis_brevis extensor_pollicis_longus extensor_indicis supinator'),
 recto_abdominal=('abdomen',11,'rectus_abdominis_muscle pyramidalis_muscle'), oblicuo=('oblicuos',3,'external_abdominal_oblique_muscle'), serrato=('serrato',5,'serratus_anterior_muscle'),
 gluteo_mayor=('gluteo_mayor',12,'gluteus_maximus_muscle'), gluteo_medio=('gluteo_medio',8,'gluteus_medius_muscle gluteus_minimus_muscle'), tensor=('gluteo_medio',6,'tensor_fasciae_latae'),
 recto_femoral=('cuadriceps',10,'rectus_femoris_muscle'), vasto_externo=('cuadriceps',11,'vastus_lateralis_muscle'), vasto_interno=('cuadriceps',10,'vastus_medialis_muscle'), vasto_intermedio=('cuadriceps',4,'vastus_intermedius_muscle'),
 biceps_femoral=('isquios',9,'long_head_of_biceps_femoris short_head_of_biceps_femoris'), semitendinoso=('isquios',8,'semitendinosus_muscle'), semimembranoso=('isquios',7,'semimembranosus_muscle'),
 aductor_largo=('aductores',6,'adductor_longus adductor_brevis'), aductor_mayor=('aductores',7,'adductor_magnus adductor_minimus'), gracil=('aductores',5,'gracilis_muscle'), pectineo=('aductores',5,'pectineus_muscle'),
 gemelo_interno=('gemelos',12,'medial_head_of_gastrocnemius'), gemelo_externo=('gemelos',11,'lateral_head_of_gastrocnemius'), soleo=('soleo',7,'soleus_muscle'), tibial=('tibial',5,'tibialis_anterior_muscle'),
 sartorio=(None,5,'sartorius_muscle'), peroneos=(None,4,'fibularis_longus_muscle fibularis_brevis_muscle fibularis_tertius_muscle extensor_digitorum_longus extensor_hallucis_longus flexor_digitorum_longus flexor_hallucis_longus tibialis_posterior_muscle popliteus_muscle'),
 cuello=(None,4,'sternocleidomastoid_muscle sternohyoid_muscle omohyoid_muscle sternothyroid_muscle thyrohyoid_muscle scalenus_medius_muscle scalenus_anterior_muscle scalenus_posterior_muscle splenius_capitis_muscle splenius_colli_muscle levator_scapulae anterior_belly_of_digastric_muscle mylohyoid_muscle'),
 fondo=(None,1.5,'iliacus_muscle psoas_major supraspinatus_muscle subscapularis_muscle coracobrachialis_muscle external_intercostal_muscles internal_intercostal_muscles pectoralis_minor_muscle subclavius_muscle serratus_posterior_inferior_muscle quadratus_femoris_muscle obturator_internus piriformis_muscle internal_abdominal_oblique_muscle quadratus_lumborum_muscle plantaris_muscle semispinalis_thoracis_muscle'),
 tendon=(None,1.5,'linea_alba inguinal_ligament calcaneal_tendon iliotibial_tract posterior_layer_of_thoracolumbar_fascia lateral_patellar_retinaculum medial_patellar_retinaculum'),
 hueso=(None,0,'clavicle scapula body_of_sternum manubrium_of_sternum xiphoid_process coccyx hyoid_bone humerus radius ulna hip_bone sacrum femur patella tibia fibula first_rib second_rib third_rib fourth_rib fifth_rib sixth_rib seventh_rib eighth_rib ninth_rib tenth_rib eleventh_rib twelfth_rib'),
)
PIEL='frontal_region eyebrow mastoid_region occipital_region parietal_region temporal_region buccal_region infra_orbital_region mental_region mentolabial_sulcus nasal_region nasolabial_sulcus oral_region angle_of_mouth labial_commissure philtrum tubercle_of_upper_lip orbital_region parotideomasseteric_region zygomatic_region submental_triangle submandibular_triangle'.split()
OREJA='auricle helix antihelix tragus concha fossa_antihelica scapha lobule auricular triangular_fossa eminentia intertragic apex_of_auricle cymba_conchae'.split()
MANO='dorsum_of_hand palm dorsal_surfaces_of_digits_of_hand nail_plate perionyx palmar_surfaces_of_digits_of_hand anterior_region_of_wrist posterior_region_of_wrist radial_foveola'.split()
PIE_='dorsum_of_foot heel_region lateral_border_of_foot medial_border_of_foot metatarsal_region hallucial_eminence dorsal_surfaces_of_digits_of_foot nail_plate_foot perionyx_foot plantar_surfaces_of_digits_of_foot sole distal_transverse_arch_of_foot lateral_part_of_longitudinal_arch_of_foot medial_part_of_longitudinal_arch_of_foot proximal_transverse_arch_of_foot anterior_region_of_ankle lateral_malleolus medial_malleolus lateral_retromalleolar_region medial_retromalleolar_region'.split()
v,f,i,m,nom,M=zan(); kind=np.array([x['kind'] for x in M])[m]
est={}; 
for k,n in nom.items():
    s,r=n.split('.',1); r=r.rsplit('/',1)[-1]
    if r.endswith('_r'): continue
    est.setdefault(r[:-2] if r.endswith('_l') else r,[]).append((s,k))
fi=i[f[:,0]]; orden=np.argsort(fi,kind='stable'); fs=fi[orden]
def cara(k): a,b=np.searchsorted(fs,[k,k+1]); return f[orden[a:b]]
def saca(noms,sist=None,red=2e5):
    q=[k for n in noms for s,k in est.get(n,[]) if sist is None or s==sist]
    falta=[n for n in noms if n not in est]; 
    if falta: print('falta',falta)
    if not q: return None
    t=np.concatenate([cara(k) for k in q]); u,inv=np.unique(np.round(v[t.ravel()]*red).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); p=np.zeros((len(u),3)); te=np.zeros(len(u)); c=np.bincount(inv)
    for e in range(3): p[:,e]=np.bincount(inv,v[t.ravel()][:,e])/c
    te=np.bincount(inv,np.isin(kind[t.ravel()],['tendon','fascia','ligament','bone','cartilage']))/c; g=inv.reshape(-1,3); g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]; return p,g,te
def ady(n,g): a=np.r_[g[:,0],g[:,1],g[:,2]]; b=np.r_[g[:,1],g[:,2],g[:,0]]; A=sparse.coo_matrix((np.ones(len(a)),(a,b)),(n,n)).tocsr(); A=((A+A.T)>0).astype(float); return sparse.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def norm(p,g):
    n=np.cross(p[g[:,1]]-p[g[:,0]],p[g[:,2]]-p[g[:,0]]); N=np.zeros_like(p)
    for a in range(3):
        for e in range(3): N[:,e]+=np.bincount(g[:,a],n[:,e],len(p))
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
ss=lambda a,b,t: np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
VV,FF,PA,TE,CAPA=[],[],[],[],[]; nv=0; nomb=list(P)+['piel','pelo']; grupo=[P[k][0] or '' for k in P]+['','']
def mete(p,g,te,k,espejar=True):
    global nv
    for s in ((1,-1) if espejar else (1,)):
        q=p*[s,1,1]; VV.append(q); FF.append((g if s>0 else g[:,::-1])+nv); PA.append(np.full(len(p),nomb.index(k),np.int16)); TE.append(te); nv+=len(p)
def recorta(p,g,te,d):
    # recorta la malla por d=0 partiendo los triángulos
    P_=[p];T_=[te];G=[];nv_=len(p);cache={}
    def corte(a,b):
        nonlocal nv_
        k=(min(a,b),max(a,b))
        if k not in cache: t=d[a]/(d[a]-d[b]); P_.append((p[a]+(p[b]-p[a])*t)[None]); T_.append([te[a]+(te[b]-te[a])*t]); cache[k]=nv_; nv_+=1
        return cache[k]
    s_=d[g]>0; n_=s_.sum(1); G+=g[n_==3].tolist()
    for t,o in zip(g[(n_==1)|(n_==2)],s_[(n_==1)|(n_==2)]):
        solo=o.sum()==1; i_=int(np.nonzero(o if solo else ~o)[0][0]); a,b,c=t[i_],t[(i_+1)%3],t[(i_+2)%3]; x,y=corte(a,b),corte(a,c)
        G+= [[a,x,y]] if solo else [[x,b,c],[x,c,y]]
    p2,g2,t2=np.concatenate(P_),np.array(G),np.concatenate(T_); u,inv=np.unique(g2,return_inverse=True); return p2[u],inv.reshape(-1,3),t2[u]
rec=saca(['rectus_abdominis_muscle'])[0]; zb=np.arange(rec[:,2].min(),rec[:,2].max(),.006); bx=np.array([rec[np.abs(rec[:,2]-z)<.006][:,0].max() for z in zb]); from scipy.ndimage import gaussian_filter1d; bx=gaussian_filter1d(bx,3,mode='nearest')
FACT=float(sys.argv[2]) if len(sys.argv)>2 else 1.
for k,(gr,mm,ns) in P.items():
    for uno in ns.split():
        r=saca([uno],'skeletal' if k=='hueso' else 'muscular')
        if r is None: continue
        p,g,te=r; cen=np.abs(p[:,0].mean())<.004
        if k=='oblicuo': # la aponeurosis tapa el recto abdominal: se corta en la línea semilunar
            b=np.interp(p[:,2],zb,bx); d=np.where(p[:,1]<-.03,p[:,0]-b+.005,.05); p,g,te=recorta(p,g,te,d)
        # las piezas reflejadas traen las caras al revés: manda el volumen con signo
        c=p.mean(0); vol=np.einsum('ij,ij->i',p[g[:,0]]-c,np.cross(p[g[:,1]]-c,p[g[:,2]]-c)).sum()
        if vol<0: g=g[:,::-1]
        A=ady(len(p),g); n=norm(p,g)
        for _ in range(20): n=.3*n+.7*(A@n)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        if mm>2:
            U,S_,Vt=np.linalg.svd((p-c)[::max(1,len(p)//3000)],full_matrices=False); t=(p-c)@Vt[0]; lo,hi=np.percentile(t,[1,99]); t=np.clip((t-lo)/(hi-lo),0,1); vientre=np.sin(np.pi*t)**.55
            carne=1-te.copy()
            for _ in range(12 if k=='recto_abdominal' else 60): carne=.4*carne+.6*(A@carne)
            w=vientre*np.clip(carne,0,1)**.8
            if k in('trap_descendente','trap_transverso','trap_ascendente','dorsal','oblicuo','serrato','pec_clavicular','pec_esternal','gluteo_mayor','recto_abdominal','erectores'): w=np.clip(carne,0,1)*ss(0,.18,np.minimum(t,1-t)+.03)
        else: w=1
        if uno=='iliotibial_tract':
            ap=np.concatenate([a_ for a_,q_ in zip(VV,PA) if nomb[q_[0]] in('vasto_externo','biceps_femoral','tensor','gluteo_medio','gluteo_mayor') and a_[:,0].mean()>0]); ar=cKDTree(ap); dn,jn=ar.query(p,k=12); wn=1/(dn+.002)**2; ob=(ap[jn]*wn[...,None]).sum(1)/wn.sum(1)[:,None]; q_=p.copy(); q_[:,0]=np.minimum(q_[:,0],ob[:,0]+.0025); q_[:,1]=q_[:,1]*.5+ob[:,1]*.5; mv=q_-p
            for _ in range(25): mv=.4*mv+.6*(A@mv)
            p=p+mv
        p=p+n*(np.asarray(w)*mm*FACT/1000)[...,None]
        mete(p,g,te,k,not cen)
# ——— piel: cabeza, manos y pies ———
def piel(noms,k='piel',mm=0,cen=False):
    p,g,te=saca(noms,'regions'); A=ady(len(p),g); n=norm(p,g); c=p.mean(0); 
    return p,g,A,n
def borde(p,g):
    e=np.sort(np.r_[g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]],1); u,c=np.unique(e,axis=0,return_counts=True); return np.unique(u[c==1])
todas=[n for n in est if any(q=='regions' for q,_ in est[n]) and not any(q in n for q in('hair','eyelash','pubic','urogenital','anal_'))]
p0,g0,_=saca(todas,'regions',1.2e4)
def orienta(p,g):
    import bmesh; m_=bpy.data.meshes.new('q'); m_.from_pydata(p.tolist(),[],g.tolist()); b_=bmesh.new(); b_.from_mesh(m_); bmesh.ops.recalc_face_normals(b_,faces=b_.faces); b_.to_mesh(m_); b_.free(); t=np.empty(len(m_.polygons)*3,int); m_.polygons.foreach_get('vertices',t); return t.reshape(-1,3)

def repara(p,g):
    # parches repetidos fuera y agujeros pequeños tapados con un abanico
    _,un=np.unique(np.sort(g,1),axis=0,return_index=True); g=g[np.sort(un)]; e=np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]); _,i_,c_=np.unique(np.sort(e,1),axis=0,return_index=True,return_counts=True); b=e[i_[c_==1]]; _,co_=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(b)),(b[:,0],b[:,1])),(len(p),len(p)))); P_,G_=[p],[g]; m=len(p); t=0
    for k in np.unique(co_[b[:,0]]):
        l=b[co_[b[:,0]]==k]
        if len(l)<=60: P_.append(p[np.unique(l)].mean(0)[None]); G_.append(np.c_[l[:,1],l[:,0],np.full(len(l),m)]); m+=1; t+=1
    print('agujeros tapados',t); return np.concatenate(P_),np.concatenate(G_)
p0,g0=repara(p0,g0); gv=g0.copy(); g0=orienta(p0,g0); A0=ady(len(p0),g0); n0=norm(p0,g0)
print('piel',len(p0),p0.min(0),p0.max(0),'borde',len(borde(p0,g0)))
# muñeca y tobillo del modelo
rad=saca(['radius'],'skeletal')[0]; mu_=rad[rad[:,2]<rad[:,2].min()+.01].mean(0); hum=rad[rad[:,2]>rad[:,2].max()-.01].mean(0); eb=(mu_-hum)/np.linalg.norm(mu_-hum); print('muñeca',mu_)
z_=p0[:,2]; y_=p0[:,1]
DENTRO=dict(cabeza=(z_-(1.500+.45*np.clip(y_+.02,-.12,.1))), mano=np.where((p0-mu_)@eb>-.2,(p0-mu_)@eb+.012,-1)*np.where(p0[:,0]>.18,1,-1)-np.where(p0[:,0]>.18,0,1), pie=.088-z_)
for k,d in DENTRO.items():
    g_=gv; ok=(d[g_]>0).any(1); g=g_[ok]; nc_,cc_=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(g)*2),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),(len(p0),len(p0)))); g=g[cc_[g[:,0]]==np.bincount(cc_[g[:,0]]).argmax()] if k!='cabeza' else g; u,inv=np.unique(g,return_inverse=True); g=inv.reshape(-1,3); p,n,dd=p0[u].copy(),n0[u].copy(),d[u]
    pr=p.mean(0) if k!='cabeza' else np.array([0,p[:,1].mean(),1.62])
    if k=='cabeza':
        # cada parche de piel, con su cara hacia fuera: se separan por aristas que no casan de sentido
        e=np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]); fc=np.tile(np.arange(len(g)),3); N_=len(p); ka=e[:,0]*N_+e[:,1]; kb=e[:,1]*N_+e[:,0]; o_=np.argsort(ka); w_=np.clip(np.searchsorted(ka[o_],kb),0,len(ka)-1); ca_=ka[o_][w_]==kb; nc,co_=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(ca_.sum()),(fc[ca_],fc[o_][w_[ca_]])),(len(g),len(g))),directed=False)
        fn=np.cross(p[g[:,1]]-p[g[:,0]],p[g[:,2]]-p[g[:,0]]); ce_=p[g].mean(1); q_=((ce_-pr)*fn).sum(1); sg=np.bincount(co_,q_)<0; print('parches',[(int(c),bool(b),ce_[co_==i_].mean(0).round(3).tolist()) for i_,(c,b) in enumerate(zip(np.bincount(co_),sg)) if c>20]); gi=sg[co_]; g=g.copy(); g[gi]=g[gi][:,::-1]
    elif np.median(((p-pr)*norm(p,g)).sum(1))<0: g=g[:,::-1]
    n=norm(p,g)
    A=ady(len(p),g)
    for _ in range(6): n=.4*n+.6*(A@n)
    eje_=(mu_,eb) if k=='mano' else (np.array([p[dd<.01][:,0].mean() if k=='pie' else 0,p[dd<.01][:,1].mean(),0]),np.array([0,0,1.])); q=p-eje_[0]; q=q-(q@eje_[1])[:,None]*eje_[1]; rr=np.linalg.norm(q,axis=1,keepdims=True); p=p-q/(rr+1e-6)*np.minimum((1-ss(-.004,.026,dd))[:,None]*.013,rr*.6)
    if k=='cabeza':
        # ojos: un globo liso detrás de cada párpado
        pe=saca(['eyelashes'],'regions')[0]; print('pestañas',pe.min(0),pe.max(0)); oj=np.array([(pe[:,0].min()+pe[:,0].max())/2,pe[:,1].min()+.0045+.0122,(pe[:,2].min()+pe[:,2].max())/2-.001])
        th,ph=np.meshgrid(np.linspace(0,np.pi,25),np.linspace(0,2*np.pi,49)[:-1],indexing='ij'); q_=np.stack([np.sin(th)*np.cos(ph),np.sin(th)*np.sin(ph),np.cos(th)],-1).reshape(-1,3); ii=np.arange(24*48).reshape(24,48); jj=np.roll(ii,-1,1); go=np.r_[np.stack([ii,ii+48,jj],-1).reshape(-1,3),np.stack([jj,ii+48,jj+48],-1).reshape(-1,3)]; mete(oj+q_*.0122,go,np.zeros(len(q_)),'piel')
    print(k,len(p)); mete(p,g,np.zeros(len(p)),'piel')
for noms in (['hairs_of_head'],['hairs_of_eyebrow']):
    p,g,te=saca(noms,'regions'); mete(p,g,te,'pelo',p[:,0].min()>-.01)
e=[k for n in est for s,k in est[n] if n in('sclera','cornea')]; print('ojos',len(e))
from scipy import ndimage as nd; from skimage import measure
BR={'braquiorradial','flexores','extensores','hueso','piel'}
for j_,q0 in enumerate(VV):
    n_=nomb[PA[j_][0]]; mx_=np.abs(q0[:,0]).mean(); lado=np.sign(q0[:,0].mean())
    if n_ in BR and mx_>.20 and q0[:,2].mean()<1.15:
        q=q0*[lado,1,1]; co=hum.copy(); co[2]=1.09; e=mu_-co; L_=np.linalg.norm(e); e/=L_; t_=np.clip(((q-co)@e)/L_,0,1); a=np.radians(74)*t_*t_*(3-2*t_); r_=q-co; ca_,sa_=np.cos(a)[:,None],np.sin(a)[:,None]; q0=(co+r_*ca_+np.cross(np.broadcast_to(e,r_.shape),r_)*sa_+e*((r_@e)[:,None])*(1-ca_))*[lado,1,1]
    ax=np.abs(q0[:,0]); q0=q0.copy(); q0[:,0]+=np.sign(q0[:,0])*.017*ss(.05,.17,ax)*(1. if mx_>.19 else ss(1.0,1.25,q0[:,2])); VV[j_]=q0
manos=[nomb[q[0]]=='piel' and np.abs(w_[:,0]).mean()>.2 for q,w_ in zip(PA,VV)]
h=.002; VS_=[w_ for w_,x in zip(VV,manos)]; V=np.concatenate(VV); F=np.concatenate(FF); em=np.repeat(manos,[len(x) for x in FF]); tr=V[F[~em]]; tr=tr[tr[:,:,0].max(1)>-.06]; lo=np.array([-.06,-.24,-.02]); N=np.ceil((np.array([.40,.14,1.78])-lo)/h).astype(int); oc=np.zeros(N,bool)
larg=np.linalg.norm(tr-np.roll(tr,1,1),axis=2).max(1); K=np.clip(np.ceil(larg/(h*.8)).astype(int),1,40)
for q in np.unique(K):
    a,b=np.meshgrid(np.arange(q+1),np.arange(q+1)); m_=a+b<=q; a,b=a[m_]/q,b[m_]/q; t_=tr[K==q]; pt=(t_[:,None,0]*(1-a-b)[None,:,None]+t_[:,None,1]*a[None,:,None]+t_[:,None,2]*b[None,:,None]).reshape(-1,3); ii=np.floor((pt-lo)/h).astype(int); ii=ii[((ii>=0)&(ii<N)).all(1)]; oc[ii[:,0],ii[:,1],ii[:,2]]=True
oc=np.concatenate([oc[:9:-1][:-1][-9:],oc[10:]],0) if False else oc
edt=lambda b: nd.distance_transform_edt(b).astype('f4')*h*1000
d=edt(~oc); zz=lo[2]+np.arange(N[2])*h; xx=lo[0]+np.arange(N[0])*h
def cierra(R): et,_=nd.label(d>R); fu=et==et[-1,0,-1]; return np.where(fu,-1.,edt(~fu)-R)
dentro=cierra(9.)-np.clip((.80-zz)/.01,0,1)[None,None,:]*np.clip((.05-np.abs(xx))/.01,0,1)[:,None,None]*(zz>.55)[None,None,:]*14; pel=np.clip(np.minimum((zz-.80)/.03,(.99-zz)/.03),0,1)*26-26; dentro=np.maximum(dentro,cierra(24.)+pel[None,None,:]-(np.clip((np.abs(xx)-.09)/.03,0,1)*26)[:,None,None]); cu_=np.clip((zz-1.38)/.02,0,1)*26-26; es_=np.clip(np.minimum((zz-1.195)/.02,(1.27-zz)/.015),0,1)*32-32; dentro=np.maximum(dentro,cierra(30.)+es_[None,None,:]-(np.clip((np.abs(xx)-.022)/.012,0,1)*36)[:,None,None]); dentro=np.maximum(dentro,cierra(20.)+cu_[None,None,:]-(np.clip((np.abs(xx)-.06)/.02,0,1)*26)[:,None,None])
# la ingle y la axila cierran más
dentro=dentro-(np.clip((zz-1.49)/.03,0,1)*7)[None,None,:]; fi=nd.gaussian_filter(dentro.astype('f4'),1.6); np.save('sdf.npy',fi); fi-=3.5
va,ca,_,_=measure.marching_cubes(fi,0.); va=va*h+lo+h/2; ca=ca[:,::-1]; ok=(va[ca][:,:,0]>-.001).any(1); ca=ca[ok]; u,inv=np.unique(ca,return_inverse=True); print('relleno',len(u)); 
if 'relleno' not in nomb: nomb.append('relleno'); grupo.append('')
mete(va[u],inv.reshape(-1,3),np.zeros(len(u)),'relleno')
V=np.concatenate(VV); F=np.concatenate(FF); PA=np.concatenate(PA); TE=np.concatenate(TE); print('piezas',len(V),len(F))
# se suelda la línea media
V[np.abs(V[:,0])<.0007,0]=0; _,pr,inv=np.unique(np.c_[np.round(V*2e5),PA],axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V,PA,TE=V[pr],PA[pr],TE[pr]; F=inv[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
# los muslos se rozan sin atravesarse, y el relleno no asoma entre ellos
_,co_=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(V),len(V)))); sd=np.sign(np.bincount(co_,V[:,0]))[co_]; z=V[:,2]; w=np.clip((z-.50)/.03,0,1)*np.clip((.795-z)/.02,0,1); x_=V[:,0]*sd; lim=.0025; k_=.010; q_=np.where(x_<lim+k_,lim+k_*np.exp((x_-lim-k_)/k_),x_); no=np.array([n in('relleno','fondo') for n in nomb])[PA]; mu_s=np.array([n in('gracil','semimembranoso','semitendinoso','aductor_largo','aductor_mayor','pectineo','sartorio') for n in nomb])[PA]; V[:,0]=np.where(~mu_s,V[:,0],(x_+(q_-x_)*w)*sd)
F=F[~((no&(np.abs(V[:,0])<.020)&(z>.54)&(z<.775))[F].all(1))]
np.savez(sys.argv[1],v=V.astype('f4'),f=F.astype('i4'),p=PA,t=TE.astype('f4'),nomb=nomb,grupo=grupo)
